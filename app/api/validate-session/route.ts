import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('session_id')
    
    if (!sessionId) {
      return NextResponse.json({ valid: false, error: 'Session ID required' }, { status: 400 })
    }

    // Retrieve the session from Stripe (expand payment_intent for Payment Links / latest state)
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    })
    
    // Accept if session is complete OR payment is paid (covers redirect race and Payment Links)
    const paymentIntent = session.payment_intent as Stripe.PaymentIntent | null
    const paid = session.payment_status === 'paid' 
      || session.status === 'complete' 
      || (paymentIntent && paymentIntent.status === 'succeeded')
    
    if (!paid) {
      return NextResponse.json({ 
        valid: false, 
        error: 'Payment not completed'
      }, { status: 400 })
    }

    // Check if session is recent (within 24 hours) so paid customers aren't denied
    const sessionCreated = session.created * 1000
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000)
    
    if (sessionCreated < twentyFourHoursAgo) {
      return NextResponse.json({ valid: false, error: 'Session expired' })
    }

    return NextResponse.json({ 
      valid: true, 
      session: {
        id: session.id,
        payment_status: session.payment_status,
        amount_total: session.amount_total,
        currency: session.currency,
        metadata: session.metadata
      }
    })
  } catch (error: unknown) {
    console.error('Error validating session:', error)
    return NextResponse.json({ 
      valid: false, 
      error: 'Invalid session'
    }, { status: 400 })
  }
}

