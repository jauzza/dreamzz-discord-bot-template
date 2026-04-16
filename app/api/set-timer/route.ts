import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

export async function POST(request: NextRequest) {
  try {
    const { endTime } = await request.json()

    if (!endTime) {
      return NextResponse.json({ error: 'endTime is required' }, { status: 400 })
    }

    // Update or insert the timer
    const { error } = await supabase
      .from('timer_settings')
      .upsert({ end_time: endTime })

    if (error) {
      console.error('Error setting timer:', error)
      return NextResponse.json({ error: 'Failed to set timer' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in set-timer API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}