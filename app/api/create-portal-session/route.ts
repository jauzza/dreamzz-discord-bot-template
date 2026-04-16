import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const customerId = typeof body?.customerId === 'string' ? body.customerId.trim() : ''

    if (!email && !customerId) {
      return NextResponse.json(
        { error: 'Email or customerId is required' },
        { status: 400 }
      )
    }

    let customer: Stripe.Customer | null = null

    if (customerId) {
      const found = await stripe.customers.retrieve(customerId)
      if (!('deleted' in found) || !found.deleted) {
        customer = found as Stripe.Customer
      }
    } else {
      const results = await stripe.customers.list({
        email,
        limit: 1,
      })
      customer = results.data[0] || null
    }

    if (!customer) {
      return NextResponse.json(
        { error: 'No Stripe customer found for this email' },
        { status: 404 }
      )
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://yourdomain.com'
    const session = await stripe.billingPortal.sessions.create({
      customer: customer.id,
      return_url: `${baseUrl}/`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating portal session:', error)
    return NextResponse.json(
      { error: 'Failed to create portal session' },
      { status: 500 }
    )
  }
}
