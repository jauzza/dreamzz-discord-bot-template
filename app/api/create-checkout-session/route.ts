import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

export async function POST(request: NextRequest) {
  try {
    console.log('Creating checkout session...')
    console.log('Stripe key exists:', !!process.env.STRIPE_SECRET_KEY)
    console.log('App URL:', process.env.NEXT_PUBLIC_APP_URL)
    
    const { plan, discordUserId, success_url } = await request.json()
    console.log('Request data:', { plan, discordUserId, success_url })
    
    let baseConfig: any = {
      success_url: success_url || `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}`,
      metadata: {
        plan: plan,
        discord_user_id: discordUserId || '',
      },
      automatic_tax: {
        enabled: true,
      },
      // Enable Apple Pay and Google Pay
      payment_method_configuration: process.env.STRIPE_PAYMENT_METHOD_CONFIG || undefined,
    }
    
    if (plan === 'monthly') {
      // Get the monthly product prices
      const prices = await stripe.prices.list({ product: 'prod_T4zyJed0T4K4TY', active: true })
      
      console.log('Monthly product prices:', prices.data)
      
      if (prices.data.length === 0) {
        console.error('No active prices found for monthly product prod_T4zyJed0T4K4TY')
        throw new Error('No active prices found for monthly product')
      }
      
      const sessionConfig = {
        ...baseConfig,
        // Subscription-compatible payment methods
        payment_method_types: [
          'card',
          'paypal'
        ],
        mode: 'subscription',
        line_items: [
          {
            price: prices.data[0].id,
            quantity: 1,
          },
                ],
        // automatic_tax: { enabled: true }, // Disabled until VAT registration
      }
      
      const session = await stripe.checkout.sessions.create(sessionConfig)
      return NextResponse.json({ sessionId: session.id })
      
    } else if (plan === 'lifetime') {
      // Get the lifetime product prices
      const prices = await stripe.prices.list({ product: 'prod_T4zzuwwK9QJA6Q', active: true })
      
      console.log('Lifetime product prices:', prices.data)
      
      if (prices.data.length === 0) {
        console.error('No active prices found for lifetime product prod_T4zzuwwK9QJA6Q')
        throw new Error('No active prices found for lifetime product')
      }
      
      const sessionConfig = {
        ...baseConfig,
        // One-time payment methods
        payment_method_types: [
          'card',
          'paypal'
        ],
        mode: 'payment',
        line_items: [
          {
            price: prices.data[0].id,
            quantity: 1,
          },
                ],
        // automatic_tax: { enabled: true }, // Disabled until VAT registration
      }
      
      const session = await stripe.checkout.sessions.create(sessionConfig)
      return NextResponse.json({ sessionId: session.id })
      
    } else {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }
  } catch (error: any) {
    console.error('Error creating checkout session:', error)
    console.error('Error message:', error.message)
    console.error('Error type:', error.type)
    console.error('Error stack:', error.stack)
    
    return NextResponse.json(
      { 
        error: 'Error creating checkout session', 
        details: error.message || 'Unknown error',
        type: error.type || 'unknown',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}