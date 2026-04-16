#!/usr/bin/env python3
"""
Broadcast a billing/cancel link to everyone who has emailed your inbox.

Features:
- Reads unique sender emails from IMAP INBOX
- Sends a message in BCC batches via SMTP
- Supports dry-run mode (no emails sent)
- Saves recipient list to a local file

Environment variables (recommended):
  EMAIL_ADDRESS=you@yourdomain.com
  EMAIL_PASSWORD=your_password_or_app_password
  IMAP_HOST=mail.privateemail.com
  IMAP_PORT=993
  SMTP_HOST=mail.privateemail.com
  SMTP_PORT=465
"""

from __future__ import annotations

import argparse
import imaplib
import re
import smtplib
import ssl
import sys
import time
from email import message_from_bytes
from email.header import decode_header, make_header
from email.message import EmailMessage
from email.utils import getaddresses, parseaddr
from pathlib import Path
from typing import Iterable, List, Set
import os


DEFAULT_LINK = "https://billing.stripe.com/p/login/YOUR_PORTAL_LINK"
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DEFAULT_EXCLUDED_LOCALPARTS = {"no-reply", "noreply", "mailer-daemon", "postmaster"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Broadcast Stripe billing link to inbox senders")
    parser.add_argument("--email", default=os.getenv("EMAIL_ADDRESS"), help="Mailbox login email")
    parser.add_argument("--password", default=os.getenv("EMAIL_PASSWORD"), help="Mailbox password/app password")
    parser.add_argument("--imap-host", default=os.getenv("IMAP_HOST", "mail.privateemail.com"))
    parser.add_argument("--imap-port", type=int, default=int(os.getenv("IMAP_PORT", "993")))
    parser.add_argument("--smtp-host", default=os.getenv("SMTP_HOST", "mail.privateemail.com"))
    parser.add_argument("--smtp-port", type=int, default=int(os.getenv("SMTP_PORT", "465")))
    parser.add_argument("--folder", default="INBOX", help="IMAP folder/mailbox name")
    parser.add_argument(
        "--since",
        default=None,
        help="Only include senders from emails since this date (DD-Mon-YYYY), e.g. 01-Jan-2025",
    )
    parser.add_argument("--batch-size", type=int, default=80, help="BCC recipients per email batch")
    parser.add_argument("--pause-seconds", type=float, default=3.0, help="Pause between batches")
    parser.add_argument("--subject", default="Manage or cancel your subscription")
    parser.add_argument(
        "--link",
        default=DEFAULT_LINK,
        help="Subscription management link to include",
    )
    parser.add_argument(
        "--body-file",
        default=None,
        help="Optional path to a UTF-8 text file used as full email body",
    )
    parser.add_argument(
        "--from-name",
        default="Phouse Support",
        help='Friendly From display name, e.g. "Phouse Support"',
    )
    parser.add_argument(
        "--to-self",
        default=None,
        help="To-address for the email (default: --email). BCC gets the real recipients.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Collect recipients and show batches without sending",
    )
    parser.add_argument(
        "--output",
        default="email_broadcast_recipients.txt",
        help="File path to save deduped recipients",
    )
    parser.add_argument(
        "--exclude",
        action="append",
        default=[],
        help="Email to exclude (can be passed multiple times)",
    )
    parser.add_argument(
        "--insecure-smtp",
        action="store_true",
        help="Disable SMTP TLS certificate verification (use only if needed)",
    )
    parser.add_argument(
        "--send-log",
        default="email_send_log.txt",
        help="Log file path for batches + recipients",
    )
    parser.add_argument(
        "--yes",
        action="store_true",
        help="Skip interactive confirmation prompt and send immediately",
    )
    parser.add_argument(
        "--from-file",
        default=None,
        help="Read recipient emails from this file (one per line); skip IMAP inbox scan",
    )
    parser.add_argument(
        "--append-sent",
        action="store_true",
        help="After each batch, append a copy of the message to IMAP Sent folder (so Sent shows in webmail)",
    )
    parser.add_argument(
        "--sent-folder",
        default="Sent",
        help='IMAP folder name for copies (try "Sent" or "INBOX.Sent")',
    )
    parser.add_argument(
        "--insecure-imap",
        action="store_true",
        help="Disable IMAP TLS certificate verification (use only if needed)",
    )
    return parser.parse_args()


def decode_header_value(value: str | None) -> str:
    if not value:
        return ""
    try:
        return str(make_header(decode_header(value)))
    except Exception:
        return value


def normalize_email(addr: str) -> str | None:
    addr = addr.strip().lower()
    if not addr:
        return None
    if not EMAIL_REGEX.match(addr):
        return None
    return addr


def should_auto_exclude(addr: str) -> bool:
    local = addr.split("@", 1)[0].strip().lower()
    return local in DEFAULT_EXCLUDED_LOCALPARTS


def chunked(items: List[str], size: int) -> Iterable[List[str]]:
    for i in range(0, len(items), size):
        yield items[i : i + size]


def load_recipients_from_file(path: Path) -> List[str]:
    lines = path.read_text(encoding="utf-8").splitlines()
    out: List[str] = []
    for line in lines:
        e = normalize_email(line)
        if e:
            out.append(e)
    return sorted(set(out))


def fetch_unique_senders(
    email_address: str,
    password: str,
    host: str,
    port: int,
    folder: str,
    since: str | None,
) -> List[str]:
    print(f"[IMAP] Connecting to {host}:{port}")
    conn = imaplib.IMAP4_SSL(host, port)
    conn.login(email_address, password)
    conn.select(folder)

    criteria = ["ALL"] if not since else ["SINCE", since]
    status, data = conn.search(None, *criteria)
    if status != "OK":
        conn.logout()
        raise RuntimeError("Failed to search mailbox")

    ids = data[0].split()
    print(f"[IMAP] Found {len(ids)} messages to scan")

    seen: Set[str] = set()
    for idx, msg_id in enumerate(ids, start=1):
        status, msg_data = conn.fetch(msg_id, "(BODY.PEEK[HEADER.FIELDS (FROM)])")
        if status != "OK" or not msg_data or not msg_data[0]:
            continue

        raw = msg_data[0][1]
        if not raw:
            continue
        msg = message_from_bytes(raw)
        from_header = decode_header_value(msg.get("From"))
        _, parsed = parseaddr(from_header)
        candidates = [parsed] if parsed else [e for _, e in getaddresses([from_header])]

        for candidate in candidates:
            normalized = normalize_email(candidate)
            if normalized:
                seen.add(normalized)

        if idx % 500 == 0:
            print(f"[IMAP] Scanned {idx}/{len(ids)} messages...")

    conn.close()
    conn.logout()

    recipients = sorted(seen)
    print(f"[IMAP] Unique valid sender emails: {len(recipients)}")
    return recipients


def build_message(
    from_name: str,
    from_email: str,
    to_email: str,
    subject: str,
    link: str,
    custom_body: str | None = None,
) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = f"{from_name} <{from_email}>"
    msg["To"] = to_email
    msg["Subject"] = subject

    text = custom_body if custom_body is not None else (
        "Hi,\n\n"
        "You can now manage or cancel your subscription using this secure Stripe link:\n"
        f"{link}\n\n"
        "If this message is not relevant for you, you can ignore it.\n"
        "If you no longer want updates, reply with STOP.\n\n"
        "Best,\n"
        "Phouse Support\n"
    )
    msg.set_content(text)
    return msg


def append_sent_copy(
    imap_host: str,
    imap_port: int,
    email_address: str,
    password: str,
    sent_folder: str,
    insecure_imap: bool,
    msg: EmailMessage,
) -> None:
    ctx = ssl._create_unverified_context() if insecure_imap else ssl.create_default_context()
    conn = imaplib.IMAP4_SSL(imap_host, imap_port, ssl_context=ctx)
    conn.login(email_address, password)
    conn.append(sent_folder, "\\Seen", None, msg.as_bytes())
    conn.logout()


def send_batches(
    recipients: List[str],
    email_address: str,
    password: str,
    smtp_host: str,
    smtp_port: int,
    batch_size: int,
    pause_seconds: float,
    subject: str,
    link: str,
    from_name: str,
    to_self: str,
    body_text: str | None,
    insecure_smtp: bool,
    send_log_path: Path,
    append_sent: bool,
    imap_host: str,
    imap_port: int,
    sent_folder: str,
    insecure_imap: bool,
) -> None:
    context = ssl._create_unverified_context() if insecure_smtp else ssl.create_default_context()
    print(f"[SMTP] Connecting to {smtp_host}:{smtp_port}")
    with smtplib.SMTP_SSL(smtp_host, smtp_port, context=context) as smtp:
        smtp.login(email_address, password)
        print("[SMTP] Authenticated")

        total_batches = (len(recipients) + batch_size - 1) // batch_size
        for i, batch in enumerate(chunked(recipients, batch_size), start=1):
            with send_log_path.open("a", encoding="utf-8") as f:
                f.write(f"\n=== SENT BATCH {i}/{total_batches} ({len(batch)} recipients) ===\n")
                for r in batch:
                    f.write(f"{r}\n")
            msg = build_message(
                from_name=from_name,
                from_email=email_address,
                to_email=to_self,
                subject=subject,
                link=link,
                custom_body=body_text,
            )
            print(
                f"[SMTP] Sending batch {i}/{total_batches} ({len(batch)} BCC) — "
                "can take 1–5 minutes on large batches; wait…",
                flush=True,
            )
            smtp.send_message(msg, from_addr=email_address, to_addrs=[to_self, *batch])
            print(
                f"[SMTP] Batch {i}/{total_batches} accepted by server ({len(batch)} BCC).",
                flush=True,
            )
            if append_sent:
                print(f"[IMAP] Saving copy to folder {sent_folder!r}…", flush=True)
                try:
                    append_sent_copy(
                        imap_host, imap_port, email_address, password,
                        sent_folder, insecure_imap, msg,
                    )
                    print(f"[IMAP] Appended copy to folder {sent_folder!r}", flush=True)
                except Exception as exc:
                    print(f"[IMAP] Could not append to Sent ({exc})", flush=True)
            if i < total_batches:
                time.sleep(pause_seconds)


def main() -> int:
    args = parse_args()

    need_password = not (args.from_file and args.dry_run)
    if not args.email or (need_password and not args.password):
        print("Missing credentials. Use --email and --password or set EMAIL_ADDRESS/EMAIL_PASSWORD.")
        return 1

    to_self = args.to_self or args.email
    if args.batch_size < 1:
        print("--batch-size must be >= 1")
        return 1

    body_text: str | None = None
    if args.body_file:
        body_path = Path(args.body_file)
        if not body_path.exists():
            print(f"Body file not found: {body_path}")
            return 1
        body_text = body_path.read_text(encoding="utf-8")

    if args.from_file:
        fp = Path(args.from_file)
        if not fp.exists():
            print(f"--from-file not found: {fp}")
            return 1
        try:
            recipients = load_recipients_from_file(fp)
            print(f"[FILE] Loaded {len(recipients)} recipients from {fp}")
        except Exception as exc:
            print(f"Failed to read --from-file: {exc}")
            return 1
    else:
        try:
            recipients = fetch_unique_senders(
                email_address=args.email,
                password=args.password,
                host=args.imap_host,
                port=args.imap_port,
                folder=args.folder,
                since=args.since,
            )
        except Exception as exc:
            print(f"Failed to fetch senders: {exc}")
            return 1

    if not recipients:
        print("No recipients found.")
        return 0

    # Always exclude sender mailbox itself + user-provided excludes
    excludes = {args.email.strip().lower()}
    for e in args.exclude:
        if isinstance(e, str) and e.strip():
            excludes.add(e.strip().lower())
    before = len(recipients)
    recipients = [r for r in recipients if r.lower() not in excludes and not should_auto_exclude(r)]
    removed = before - len(recipients)
    if removed > 0:
        print(f"Excluded {removed} recipient(s) (self/exclude/auto-exclude).")

    output_path = Path(args.output)
    output_path.write_text("\n".join(recipients) + "\n", encoding="utf-8")
    print(f"Saved recipient list to: {output_path}")
    one_row_path = Path("email_broadcast_recipients_one_row.txt")
    one_row_path.write_text(",".join(recipients), encoding="utf-8")
    print(f"One-row copy (comma-separated): {one_row_path}")
    send_log_path = Path(args.send_log)
    send_log_path.write_text(
        f"Email broadcast log\nRecipients total after exclusions: {len(recipients)}\n",
        encoding="utf-8",
    )
    print(f"Send log file: {send_log_path}")

    total_batches = (len(recipients) + args.batch_size - 1) // args.batch_size
    print(f"Recipients: {len(recipients)} | Batch size: {args.batch_size} | Batches: {total_batches}")

    if args.dry_run:
        print("Dry run enabled; no emails sent.")
        for i, batch in enumerate(chunked(recipients, args.batch_size), start=1):
            print(f"  Batch {i}: {len(batch)} recipients")
            with send_log_path.open("a", encoding="utf-8") as f:
                f.write(f"\n--- DRY RUN BATCH {i}/{total_batches} ({len(batch)} recipients) ---\n")
                for r in batch:
                    f.write(f"{r}\n")
        return 0

    if not args.yes:
        confirm = input("Send now? Type YES to continue: ").strip()
        if confirm != "YES":
            print("Cancelled.")
            return 0

    try:
        send_batches(
            recipients=recipients,
            email_address=args.email,
            password=args.password,
            smtp_host=args.smtp_host,
            smtp_port=args.smtp_port,
            batch_size=args.batch_size,
            pause_seconds=args.pause_seconds,
            subject=args.subject,
            link=args.link,
            from_name=args.from_name,
            to_self=to_self,
            body_text=body_text,
            insecure_smtp=args.insecure_smtp,
            send_log_path=send_log_path,
            append_sent=args.append_sent,
            imap_host=args.imap_host,
            imap_port=args.imap_port,
            sent_folder=args.sent_folder,
            insecure_imap=args.insecure_imap,
        )
    except Exception as exc:
        print(f"Failed while sending: {exc}")
        return 1

    print("Done.")
    print("\n--- RECIPIENTS (one row, comma-separated) ---")
    print(",".join(recipients))
    print("--- end ---")
    return 0


if __name__ == "__main__":
    sys.exit(main())

