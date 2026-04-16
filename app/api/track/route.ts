import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : null
    const data = body?.data && typeof body.data === 'object' ? body.data : {}

    if (!name || name.length > 255) {
      return NextResponse.json({ ok: false, error: 'Invalid event name' }, { status: 400 })
    }

    const ref = request.headers.get('referer') || ''
    let pathNormalized: string | null = null
    if (ref && ref.length <= 500) {
      try {
        pathNormalized = new URL(ref).pathname
      } catch {
        pathNormalized = ref.startsWith('/') ? ref : null
      }
    }

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ ok: true }) // no-op if no DB
    }

    const supabase = createClient(supabaseUrl, supabaseKey)
    const { error } = await supabase.from('analytics_events').insert({
      event_name: name,
      event_data: data,
      path: pathNormalized,
    })

    if (error) {
      console.error('[track] insert error:', error)
      return NextResponse.json({ ok: false }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[track] error:', e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
