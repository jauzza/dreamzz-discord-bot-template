'use client'

import { useEffect, useRef } from 'react'
import { trackEvent, AnalyticsEvents } from '@/lib/analytics'

function getDevice(): 'mobile' | 'tablet' | 'desktop' {
  const w = window.innerWidth
  if (w < 768) return 'mobile'
  if (w < 1024) return 'tablet'
  return 'desktop'
}

function getReferrerSource(): string {
  const ref = document.referrer
  if (!ref) return 'direct'
  try {
    const host = new URL(ref).hostname.replace('www.', '')
    if (host.includes('t.co') || host.includes('twitter.com') || host.includes('x.com')) return 'twitter'
    if (host.includes('discord.com') || host.includes('discord.gg')) return 'discord'
    if (host.includes('telegram') || host.includes('t.me')) return 'telegram'
    if (host.includes('google')) return 'google'
    if (host.includes('tiktok')) return 'tiktok'
    if (host.includes('instagram')) return 'instagram'
    if (host.includes('reddit')) return 'reddit'
    if (host.includes('youtube')) return 'youtube'
    if (host.includes('stripe.com') || host.includes('buy.stripe.com')) return 'stripe'
    if (host.includes('yourdomain.com')) return 'internal'
    return host
  } catch {
    return 'unknown'
  }
}

function isReturning(): boolean {
  const key = '_ph_visited'
  const visited = localStorage.getItem(key)
  if (visited) return true
  localStorage.setItem(key, '1')
  return false
}

export function SessionTracker() {
  const landedAt = useRef(Date.now())
  const maxScroll = useRef(0)
  const lastScrollY = useRef(0)
  const lastScrollTime = useRef(0)
  const hesitationFired = useRef(false)
  const lastMoveTime = useRef(Date.now())
  const idleFired = useRef(false)
  const depthMilestones = useRef(new Set<number>())
  const exitFired = useRef(false)

  useEffect(() => {
    const path = window.location.pathname + window.location.hash
    const device = getDevice()
    const referrer = getReferrerSource()
    const returning = isReturning()

    trackEvent(AnalyticsEvents.PAGE_VIEW, {
      path,
      device,
      referrer,
      returning,
    })

    // -- Scroll depth + hesitation --
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight
      if (docH <= 0) return
      const pct = Math.round((window.scrollY / docH) * 100)
      if (pct > maxScroll.current) maxScroll.current = pct

      const milestones = [25, 50, 75, 100]
      for (const m of milestones) {
        if (pct >= m && !depthMilestones.current.has(m)) {
          depthMilestones.current.add(m)
          trackEvent(AnalyticsEvents.SCROLL_DEPTH, { depth: m, path })
        }
      }

      const now = Date.now()
      const dy = window.scrollY - lastScrollY.current
      const dt = now - lastScrollTime.current
      if (dy < -30 && dt < 800 && !hesitationFired.current && window.scrollY > 100) {
        hesitationFired.current = true
        trackEvent(AnalyticsEvents.SCROLL_HESITATION, {
          at_depth: pct,
          path,
          seconds_on_page: Math.round((now - landedAt.current) / 1000),
        })
      }
      lastScrollY.current = window.scrollY
      lastScrollTime.current = now
    }

    // -- Mouse/touch idle (5s no move) --
    const onMove = () => {
      lastMoveTime.current = Date.now()
      idleFired.current = false
    }
    const idleInterval = setInterval(() => {
      if (Date.now() - lastMoveTime.current > 5000 && !idleFired.current) {
        idleFired.current = true
        trackEvent(AnalyticsEvents.MOUSE_IDLE, {
          path,
          seconds_on_page: Math.round((Date.now() - landedAt.current) / 1000),
        })
      }
    }, 2000)

    // -- Page exit (time on site) --
    const onExit = () => {
      if (exitFired.current) return
      exitFired.current = true
      const seconds = Math.round((Date.now() - landedAt.current) / 1000)
      trackEvent(AnalyticsEvents.PAGE_EXIT, {
        seconds_on_page: seconds,
        max_scroll_depth: maxScroll.current,
        path,
        device,
        referrer,
        returning,
      })
    }

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') onExit()
      if (document.visibilityState === 'visible') exitFired.current = false
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('touchstart', onMove, { passive: true })
    window.addEventListener('beforeunload', onExit)
    document.addEventListener('visibilitychange', onVisChange)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchstart', onMove)
      window.removeEventListener('beforeunload', onExit)
      document.removeEventListener('visibilitychange', onVisChange)
      clearInterval(idleInterval)
    }
  }, [])

  return null
}
