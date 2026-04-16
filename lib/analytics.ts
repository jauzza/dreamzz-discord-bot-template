import { track } from '@vercel/analytics'

let _sessionId: string | null = null
function getSessionId() {
  if (_sessionId) return _sessionId
  if (typeof window === 'undefined') return 'server'
  _sessionId = sessionStorage.getItem('_sid')
  if (!_sessionId) {
    _sessionId = crypto.randomUUID()
    sessionStorage.setItem('_sid', _sessionId)
  }
  return _sessionId
}

export function trackEvent(
  name: string,
  data?: Record<string, string | number | boolean | null>
) {
  if (typeof window === 'undefined') return
  track(name, data)
  fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      data: { ...data, _sid: getSessionId() },
    }),
    keepalive: true,
  }).catch(() => {})
}

export const AnalyticsEvents = {
  // Page-level
  PAGE_VIEW: 'Page View',
  PAGE_EXIT: 'Page Exit',
  SCROLL_DEPTH: 'Scroll Depth',
  SCROLL_HESITATION: 'Scroll Hesitation',
  MOUSE_IDLE: 'Mouse Idle',

  // Home / pricing
  CTA_BECOME_MEMBER: 'CTA Become Member',
  PRICING_MODAL_OPEN: 'Pricing Modal Open',
  PRICING_MODAL_CLOSE: 'Pricing Modal Close',
  PLAN_CLICK: 'Plan Click',
  PLAN_HOVER: 'Plan Hover',
  PLAN_VIEWED: 'Plan Viewed',
  PRICING_SESSION: 'Pricing Session',
  CTA_SUPPORT_HOME: 'CTA Support Home',

  // Support modal
  SUPPORT_MODAL_OPEN: 'Support Modal Open',
  SUPPORT_TELEGRAM: 'Support Telegram Click',
  SUPPORT_DISCORD: 'Support Discord Click',
  SUPPORT_EMAIL: 'Support Email Click',
  SUPPORT_MANAGE_SUBSCRIPTION: 'Support Manage Subscription Click',
  SUPPORT_BACK: 'Support Back',

  // Success page
  SUCCESS_VIEW: 'Success Page View',
  SUCCESS_DISCORD_BTN: 'Success Discord Button',
  SUCCESS_TELEGRAM_BTN: 'Success Telegram Button',
  SUCCESS_VIEW_DISCORD: 'Success View Discord Code',
  SUCCESS_VIEW_TELEGRAM: 'Success View Telegram Link',
  SUCCESS_COPY_DISCORD: 'Success Copy Discord Code',
  SUCCESS_COPY_TELEGRAM: 'Success Copy Telegram Link',
  SUCCESS_JOIN_DISCORD: 'Success Join Discord',
  SUCCESS_JOIN_TELEGRAM: 'Success Join Telegram',
  SUCCESS_SUPPORT: 'Success Support Click',
  SUCCESS_BACK_HOME: 'Success Back Home',
  SUCCESS_ACCESS_DENIED: 'Success Access Denied',
} as const
