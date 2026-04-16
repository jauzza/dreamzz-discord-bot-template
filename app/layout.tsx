import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google"
import "./globals.css"
import { cn } from "@/lib/utils"
import dynamic from "next/dynamic"
import { AuthProvider } from "./contexts/AuthContext"
import { Analytics } from "@vercel/analytics/next"
import EmergencyLock from "@/components/EmergencyLock"

const V0Setup = dynamic(() => import("@/components/v0-setup"))

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
})

const isV0 = process.env["VERCEL_URL"]?.includes("vusercontent.net") ?? false

export const metadata: Metadata = {
  title: {
    template: "%s | Dreamzzz",
    default: "Dreamzzz - Exclusive Community",
  },
  description:
    "Unlock premium Discord and Telegram access. Private channels, VIP community benefits, and exclusive member perks. Limited spots available.",
  keywords: ["Dreamzzz", "community", "exclusive", "discord", "telegram", "membership"],
  authors: [{ name: "Dreamzzz" }],
  creator: "Dreamzzz",
  publisher: "Dreamzzz",
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://yourdomain.com',
    siteName: 'Dreamzzz',
    title: 'Dreamzzz - Exclusive Community',
    description: 'Unlock premium Discord and Telegram access. Private channels, VIP community benefits, and exclusive member perks. Limited spots available.',
    images: [
      {
        url: '/opengraph-phouse-new.png?t=1759453000',
        width: 1200,
        height: 630,
        alt: 'Dreamzzz - Exclusive Community',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dreamzzz - Exclusive Community',
    description: 'Unlock premium Discord and Telegram access. Private channels, VIP community benefits, and exclusive member perks. Limited spots available.',
    images: ['/opengraph-phouse-new.png?t=1759453000'],
  },
  robots: {
    index: true,
    follow: true,
  },
  generator: 'v0.app'
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn(geistSans.variable, geistMono.variable, instrumentSerif.variable)}>
        <AuthProvider>
          {children}
          {isV0 && <V0Setup />}
        </AuthProvider>
        <EmergencyLock />
        <Analytics />

        {/* Hash fallback modals - work without JS when main bundle fails */}
        <div id="pricing" className="fixed inset-0 z-[100] overflow-x-hidden overflow-y-auto overscroll-contain bg-black/50 backdrop-blur-md" style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}>
          <a href="#" className="fixed top-3 right-3 z-[101] flex items-center justify-center w-12 h-12 rounded-full bg-black/40 hover:bg-black/60 text-white border border-white/30 transition-colors shadow-xl touch-manipulation" style={{ top: 'max(0.75rem, env(safe-area-inset-top))', right: 'max(0.75rem, env(safe-area-inset-right))' }} aria-label="Close">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </a>
          <div className="flex flex-col justify-between gap-3 sm:gap-2 w-full max-w-md mx-auto px-4 py-4 pb-8 relative" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))', minHeight: '100dvh' }}>
            <div className="liquid-glass flex-1 min-h-0 flex flex-col p-4 rounded-xl border border-white/20 relative">
              <div className="absolute top-2 right-2 flex gap-1.5 pointer-events-none opacity-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </div>
              <h3 className="text-base font-semibold mb-1 text-foreground">Monthly</h3>
              <p className="text-xl font-bold mb-2 text-foreground">€14.99<span className="text-sm font-normal">/month</span></p>
              <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                <li>• Access to all premium channels</li>
                <li>• Priority customer support</li>
                <li>• Cancel anytime</li>
                <li>• Discord and Telegram access</li>
              </ul>
              <a href="https://buy.stripe.com/YOUR_PAYMENT_LINK" target="_blank" rel="noopener noreferrer" id="payment-monthly" className="flex items-center justify-center rounded-md bg-primary text-primary-foreground px-4 py-3 min-h-[48px] text-sm font-medium hover:opacity-90 w-full touch-manipulation" suppressHydrationWarning>Choose Monthly</a>
            </div>
            <div className="liquid-glass flex-1 min-h-0 flex flex-col p-4 rounded-xl border-2 border-amber-400/60 relative shadow-lg ring-2 ring-amber-400/30" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(168,85,247,0.1) 50%, rgba(236,72,153,0.15) 100%)' }}>
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 rounded-full shadow-lg">
                <span className="text-[10px] font-bold text-white">🔥 LIMITED SALE</span>
              </div>
              <div className="absolute top-2 right-2 flex gap-1.5">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </div>
              <h3 className="text-base font-semibold mb-1 mt-2 text-foreground">Lifetime Access</h3>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <p className="text-sm text-foreground/60 line-through">$100.00</p>
                  <p className="text-xl font-bold text-foreground">$25<span className="text-sm font-normal"> once</span></p>
                </div>
                <div id="hash-timer" className="flex flex-col items-end">
                  <p className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider mb-0.5">Deal ends in</p>
                  <div className="flex items-center gap-1">
                    <span id="hash-timer-h" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                    <span className="text-foreground/50">:</span>
                    <span id="hash-timer-m" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                    <span className="text-foreground/50">:</span>
                    <span id="hash-timer-s" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                  </div>
                </div>
              </div>
              <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                <li className="text-pink-300/90 font-medium">• Private request bot • 200,000+ model packages</li>
                <li className="text-pink-300/90 font-medium">• Exclusive content site • 500,000+ packages</li>
                <li>• Lifetime access to all channels</li>
                <li>• Exclusive lifetime perks</li>
                <li>• Priority support</li>
              </ul>
              <a href="https://buy.stripe.com/YOUR_PAYMENT_LINK" target="_blank" rel="noopener noreferrer" id="payment-lifetime" className="flex items-center justify-center rounded-md bg-primary text-primary-foreground px-4 py-3 min-h-[48px] text-sm font-medium hover:opacity-90 w-full touch-manipulation" suppressHydrationWarning>Get Lifetime Access</a>
            </div>
            <div className="liquid-glass flex-1 min-h-0 flex flex-col p-4 rounded-xl border-2 border-violet-400/60 relative shadow-lg ring-2 ring-violet-400/30" style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(168,85,247,0.12) 50%, rgba(236,72,153,0.1) 100%)' }}>
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 rounded-full shadow-lg">
                <span className="text-[10px] font-bold text-white">✨ ULTRA</span>
              </div>
              <div className="absolute top-2 right-2 flex gap-1.5">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </div>
              <h3 className="text-base font-semibold mb-1 mt-2 text-foreground">Ultra Lifetime</h3>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <p className="text-sm text-foreground/60 line-through">$150.00</p>
                  <p className="text-xl font-bold text-foreground">$45<span className="text-sm font-normal"> once</span></p>
                </div>
                <div id="hash-timer-ultra" className="flex flex-col items-end">
                  <p className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider mb-0.5">Deal ends in</p>
                  <div className="flex items-center gap-1">
                    <span id="hash-timer-ultra-h" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                    <span className="text-foreground/50">:</span>
                    <span id="hash-timer-ultra-m" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                    <span className="text-foreground/50">:</span>
                    <span id="hash-timer-ultra-s" className="text-xs font-mono font-bold text-foreground tabular-nums" suppressHydrationWarning>--</span>
                  </div>
                </div>
              </div>
              <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                <li className="text-violet-300/90 font-medium">• Everything from Lifetime</li>
                <li className="text-violet-300/90 font-medium">• Unlimited requests for life</li>
                <li className="text-violet-300/90 font-medium">• 3 months early access to all new products</li>
                <li className="text-violet-300/90 font-medium">• Private personal request bot — instant content</li>
                <li>• Priority support</li>
              </ul>
              <a href="https://buy.stripe.com/YOUR_PAYMENT_LINK" target="_blank" rel="noopener noreferrer" id="payment-ultra-lifetime" className="flex items-center justify-center rounded-md bg-primary text-primary-foreground px-4 py-3 min-h-[48px] text-sm font-medium hover:opacity-90 w-full touch-manipulation" suppressHydrationWarning>Get Ultra Lifetime</a>
            </div>
          </div>
        </div>

        <div id="support" className="fixed inset-0 z-[100] items-center justify-center p-4 overflow-y-auto bg-black/50 backdrop-blur-md">
          <div className="liquid-glass rounded-3xl p-6 sm:p-8 max-w-lg w-full mx-auto my-8 max-h-[90vh] overflow-y-auto text-foreground">
            <a href="#" className="liquid-glass-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-serif text-foreground/90 hover:text-foreground hover:bg-white/10 transition-all mb-6"
              style={{ textDecoration: 'none' }}>← Go Back</a>
            <h3 className="text-2xl font-serif italic text-center text-foreground mb-2">Support</h3>
            <p className="text-center text-foreground/70 text-sm mb-6">Need help? Contact us through one of these channels:</p>
            <div className="space-y-3 mb-6">
              <a href="https://t.me/your_support" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-2xl bg-[#0088cc]/90 hover:bg-[#0088cc] text-white transition-all shadow-lg w-full" style={{ textDecoration: 'none' }}>
                <svg className="w-6 h-6 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                <div className="text-left">
                  <div className="font-semibold">Telegram Support</div>
                  <div className="text-sm text-white/80">@your_support</div>
                </div>
              </a>
              <a href="https://discord.com/users/YOUR_USER_ID" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 rounded-2xl bg-[#5865F2]/90 hover:bg-[#5865F2] text-white transition-all shadow-lg w-full" style={{ textDecoration: 'none' }}>
                <svg className="w-6 h-6 shrink-0 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>
                <div className="text-left">
                  <div className="font-semibold">Discord Support</div>
                  <div className="text-sm text-white/80">Direct Message</div>
                </div>
              </a>
            </div>
            <div className="border-t border-white/10 pt-6 mb-6">
              <p className="text-sm text-foreground/70 mb-3">Or send us an email:</p>
              <a href="mailto:support@example.com" className="liquid-glass-btn flex items-center gap-3 p-4 rounded-2xl text-foreground hover:bg-white/15 transition-all w-full" style={{ textDecoration: 'none' }}>
                <svg className="w-5 h-5 shrink-0 text-foreground/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <span className="font-medium">support@example.com</span>
              </a>
            </div>
            <div className="mb-6">
              <h4 className="font-semibold text-foreground mb-2">Response Times</h4>
              <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
                <li>Telegram: Within 24 hours</li>
                <li>Discord: Within 24 hours</li>
                <li>Email: Within 24-48 hours</li>
              </ul>
            </div>
            <div className="mb-6">
              <h4 className="font-semibold text-foreground mb-2">Verification Times</h4>
              <p className="text-sm text-foreground/80 mb-2">After receiving your verification code:</p>
              <ul className="text-sm text-foreground/80 space-y-2 list-disc list-inside">
                <li>Discord: Instant access when using your verification code. If you lose your code, it may take up to 24 hours for us to assist you.</li>
                <li>Telegram: Instant access via join link</li>
              </ul>
              <p className="text-sm text-foreground/80 mt-2">If you lose your Discord verification code, please contact support immediately. We will assist you within 24 hours.</p>
            </div>
            <p className="text-xs text-foreground/60 text-center">When contacting support, please include your order details, transaction ID, or verification code for faster assistance.</p>
          </div>
        </div>

        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
document.addEventListener('DOMContentLoaded',function(){
  var base=window.location.origin;
  ['weekly','monthly','lifetime','ultra-lifetime'].forEach(function(p){
    var el=document.getElementById('payment-'+p);
    if(el&&el.href){
      var sp=p==='weekly'?'monthly':p;
      var su=encodeURIComponent(base+'/success?plan='+sp+'&session_id={CHECKOUT_SESSION_ID}');
      var cu=encodeURIComponent(base);
      el.href=el.href+(el.href.indexOf('?')>=0?'&':'?')+'success_url='+su+'&cancel_url='+cu;
    }
  });
  var end=Date.now()+48*36e5;
  fetch('/api/get-timer').then(function(r){return r.json();}).then(function(d){
    if(d&&d.endTime)end=d.endTime;
    startTimer();
  }).catch(startTimer);
  function startTimer(){
    function fmt(){
      var diff=Math.max(0,end-Date.now());
      var h=Math.floor(diff/36e5);var m=Math.floor((diff%36e5)/6e4);var s=Math.floor((diff%6e4)/1e3);
      var hs=document.getElementById('hash-timer-h');
      var ms=document.getElementById('hash-timer-m');
      var ss=document.getElementById('hash-timer-s');
      if(hs)hs.textContent=String(h).padStart(2,'0');
      if(ms)ms.textContent=String(m).padStart(2,'0');
      if(ss)ss.textContent=String(s).padStart(2,'0');
      var uH=document.getElementById('hash-timer-ultra-h');
      var uM=document.getElementById('hash-timer-ultra-m');
      var uS=document.getElementById('hash-timer-ultra-s');
      if(uH)uH.textContent=String(h).padStart(2,'0');
      if(uM)uM.textContent=String(m).padStart(2,'0');
      if(uS)uS.textContent=String(s).padStart(2,'0');
    }
    fmt();setInterval(fmt,1000);
  }
});
`,
          }}
        />
      </body>
    </html>
  )
}
