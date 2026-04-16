import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'

const JWT_SECRET =
  process.env.AUTH_JWT_SECRET ||
  process.env.JWT_SECRET ||
  'e8efe8cfc13c653d924188c076e7ae7d8fbd532b71751c8de00108a6258f7c39d3884cd205d62ed3cd00e859e25a5c66976e8e6632968c69493df55bc76794fc'

async function assertAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-token')?.value
  if (!token) throw new Error('no token')
  const secret = new TextEncoder().encode(JWT_SECRET)
  await jwtVerify(token, secret)
}

function getSupabase() {
  const url = process.env.SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  if (!url || !key) throw new Error('supabase not configured')
  return createClient(url, key)
}

export async function GET(request: NextRequest) {
  try {
    await assertAuth()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const view = searchParams.get('view') || 'overview'
  const days = Math.min(Number(searchParams.get('days')) || 7, 90)

  const supabase = getSupabase()
  const since = new Date(Date.now() - days * 86_400_000).toISOString()

  if (view === 'events') {
    const eventName = searchParams.get('event_name')?.trim() || null
    const limit = Math.min(Number(searchParams.get('limit')) || 200, 500)
    let query = supabase
      .from('analytics_events')
      .select('id, event_name, event_data, path, created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (eventName) query = query.eq('event_name', eventName)
    const { data } = await query
    return NextResponse.json({ events: data || [] })
  }

  // overview: fetch all events in range, aggregate in JS
  const { data: rows } = await supabase
    .from('analytics_events')
    .select('event_name, event_data, created_at')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(5000)

  const events = rows || []

  // Unique sessions
  const sessions = new Set<string>()
  for (const e of events) {
    const sid = (e.event_data as Record<string, unknown>)?._sid
    if (typeof sid === 'string') sessions.add(sid)
  }

  // Event count by name
  const countByName: Record<string, number> = {}
  for (const e of events) {
    countByName[e.event_name] = (countByName[e.event_name] || 0) + 1
  }

  // Avg time on site from Page Exit events
  const pageExits = events.filter((e) => e.event_name === 'Page Exit')
  const avgTimeOnSite =
    pageExits.length > 0
      ? Math.round(
          pageExits.reduce(
            (s, e) =>
              s + (Number((e.event_data as Record<string, unknown>)?.seconds_on_page) || 0),
            0
          ) / pageExits.length
        )
      : 0

  // Avg pricing session duration
  const pricingSessions = events.filter((e) => e.event_name === 'Pricing Session')
  const avgPricingDuration =
    pricingSessions.length > 0
      ? Math.round(
          pricingSessions.reduce(
            (s, e) =>
              s +
              (Number((e.event_data as Record<string, unknown>)?.duration_seconds) || 0),
            0
          ) / pricingSessions.length
        )
      : 0

  // Pricing sessions with clicked_plan != 'none'
  const converted = pricingSessions.filter(
    (e) => (e.event_data as Record<string, unknown>)?.clicked_plan !== 'none'
  ).length
  const conversionRate =
    pricingSessions.length > 0 ? Math.round((converted / pricingSessions.length) * 100) : 0

  // Plan click breakdown
  const planClicks: Record<string, number> = {}
  for (const e of events.filter((e) => e.event_name === 'Plan Click')) {
    const plan = String((e.event_data as Record<string, unknown>)?.plan || 'unknown')
    planClicks[plan] = (planClicks[plan] || 0) + 1
  }

  // Events over time (per day)
  const eventsByDay: Record<string, number> = {}
  const visitorsByDay: Record<string, Set<string>> = {}
  for (const e of events) {
    const day = e.created_at.slice(0, 10)
    eventsByDay[day] = (eventsByDay[day] || 0) + 1
    const sid = (e.event_data as Record<string, unknown>)?._sid
    if (typeof sid === 'string') {
      if (!visitorsByDay[day]) visitorsByDay[day] = new Set()
      visitorsByDay[day].add(sid)
    }
  }
  const timeSeries = Object.keys(eventsByDay)
    .sort()
    .map((day) => ({
      date: day,
      events: eventsByDay[day],
      visitors: visitorsByDay[day]?.size || 0,
    }))

  // Most common scroll depths
  const scrollEvents = events.filter((e) => e.event_name === 'Scroll Depth')
  const scrollDepths: Record<number, number> = {}
  for (const e of scrollEvents) {
    const d = Number((e.event_data as Record<string, unknown>)?.depth) || 0
    scrollDepths[d] = (scrollDepths[d] || 0) + 1
  }

  // Page views
  const pageViews = events.filter((e) => e.event_name === 'Page View').length

  // Pricing modal opens
  const pricingOpens = events.filter((e) => e.event_name === 'Pricing Modal Open').length

  // Hesitations
  const hesitations = events.filter((e) => e.event_name === 'Scroll Hesitation').length

  // Mouse idle
  const mouseIdles = events.filter((e) => e.event_name === 'Mouse Idle').length

  // -- Funnel (per unique session) --
  const sessionEventNames = new Map<string, Set<string>>()
  for (const e of events) {
    const sid = (e.event_data as Record<string, unknown>)?._sid
    if (typeof sid !== 'string') continue
    if (!sessionEventNames.has(sid)) sessionEventNames.set(sid, new Set())
    sessionEventNames.get(sid)!.add(e.event_name)
  }
  const totalSessions = sessionEventNames.size
  const countWith = (name: string) => {
    let c = 0
    for (const names of sessionEventNames.values()) if (names.has(name)) c++
    return c
  }
  const funnelLanded = totalSessions
  const funnelPricingOpen = countWith('Pricing Modal Open')
  const funnelPlanClick = countWith('Plan Click')
  const funnelSuccessView = countWith('Success Page View')
  const funnelJoined = (() => {
    let c = 0
    for (const names of sessionEventNames.values()) {
      if (names.has('Success Join Discord') || names.has('Success Join Telegram')) c++
    }
    return c
  })()

  const funnel = [
    { step: 'Landed', count: funnelLanded },
    { step: 'Opened Pricing', count: funnelPricingOpen },
    { step: 'Clicked Plan', count: funnelPlanClick },
    { step: 'Payment Done', count: funnelSuccessView },
    { step: 'Joined', count: funnelJoined },
  ]

  // -- Device breakdown --
  const devices: Record<string, number> = {}
  const pageViewEvents = events.filter((e) => e.event_name === 'Page View')
  for (const e of pageViewEvents) {
    const d = String((e.event_data as Record<string, unknown>)?.device || 'unknown')
    devices[d] = (devices[d] || 0) + 1
  }

  // -- Referrer breakdown --
  const referrers: Record<string, number> = {}
  for (const e of pageViewEvents) {
    const r = String((e.event_data as Record<string, unknown>)?.referrer || 'unknown')
    referrers[r] = (referrers[r] || 0) + 1
  }

  // -- New vs returning --
  let newVisitors = 0
  let returningVisitors = 0
  for (const e of pageViewEvents) {
    if ((e.event_data as Record<string, unknown>)?.returning === true) returningVisitors++
    else newVisitors++
  }

  // -- Stripe abandonment (clicked plan but no success page in same session) --
  let stripeAbandoned = 0
  for (const names of sessionEventNames.values()) {
    if (names.has('Plan Click') && !names.has('Success Page View')) stripeAbandoned++
  }

  // Recent sessions (last 20 unique _sids with their events)
  const recentSids: string[] = []
  const seen = new Set<string>()
  for (const e of events) {
    const sid = (e.event_data as Record<string, unknown>)?._sid
    if (typeof sid === 'string' && !seen.has(sid)) {
      seen.add(sid)
      recentSids.push(sid)
      if (recentSids.length >= 20) break
    }
  }
  const recentSessions = recentSids.map((sid) => {
    const sessionEvents = events.filter(
      (e) => (e.event_data as Record<string, unknown>)?._sid === sid
    )
    const first = sessionEvents[sessionEvents.length - 1]
    const exit = sessionEvents.find((e) => e.event_name === 'Page Exit')
    const pv = sessionEvents.find((e) => e.event_name === 'Page View')
    return {
      sid,
      started: first?.created_at || '',
      seconds:
        Number((exit?.event_data as Record<string, unknown>)?.seconds_on_page) || null,
      maxScroll:
        Number((exit?.event_data as Record<string, unknown>)?.max_scroll_depth) || null,
      device: String((pv?.event_data as Record<string, unknown>)?.device || ''),
      referrer: String((pv?.event_data as Record<string, unknown>)?.referrer || ''),
      events: sessionEvents.map((e) => ({
        name: e.event_name,
        data: e.event_data,
        time: e.created_at,
      })),
      eventCount: sessionEvents.length,
    }
  })

  return NextResponse.json({
    summary: {
      totalEvents: events.length,
      uniqueSessions: sessions.size,
      avgTimeOnSite,
      avgPricingDuration,
      conversionRate,
      pageViews,
      pricingOpens,
      hesitations,
      mouseIdles,
      planClicks,
      scrollDepths,
      stripeAbandoned,
      newVisitors,
      returningVisitors,
    },
    funnel,
    devices,
    referrers,
    countByName,
    timeSeries,
    recentSessions,
  })
}
