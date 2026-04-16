import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

const FALLBACK_HOURS = 48

export async function GET() {
  const fallbackEndTime = Date.now() + FALLBACK_HOURS * 60 * 60 * 1000

  try {
    if (!supabaseUrl || !supabaseKey) {
      console.log('[get-timer] No supabase credentials')
      return NextResponse.json({ endTime: fallbackEndTime })
    }

    const { data, error } = await supabase
      .from('timer_settings')
      .select('end_time')
      .single()

    console.log('[get-timer] Supabase response:', { data, error: error?.message, code: error?.code })

    if (error && error.code !== 'PGRST116') {
      console.error('[get-timer] DB error:', error)
      return NextResponse.json({ endTime: fallbackEndTime })
    }

    if (!data) {
      const endTime = fallbackEndTime
      const { error: insertError } = await supabase
        .from('timer_settings')
        .insert({ end_time: endTime })

      if (insertError) {
        console.error('[get-timer] Insert error:', insertError)
      }
      return NextResponse.json({ endTime })
    }

    console.log('[get-timer] Returning DB value:', data.end_time)
    return NextResponse.json({ endTime: data.end_time })
  } catch (error) {
    console.error('[get-timer] Catch error:', error)
    return NextResponse.json({ endTime: fallbackEndTime })
  }
}













