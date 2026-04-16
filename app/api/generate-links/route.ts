import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createTelegramInviteLink } from '@/lib/telegram'
import { verificationStorage } from '@/lib/verification-storage'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

// You'll need to set these to your actual Discord server and Telegram chat IDs
const DISCORD_SERVER_ID = process.env.DISCORD_SERVER_ID || '1416230526812946484'
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '-1002884888254'

export async function POST(request: NextRequest) {
  try {
    const { sessionId, plan } = await request.json()
    
    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID required' }, { status: 400 })
    }

    // Skip Stripe verification for test sessions
    if (!sessionId.startsWith('cs_test_')) {
      // Verify the payment was successful or it's a trial
      const session = await stripe.checkout.sessions.retrieve(sessionId)
      
      // For trial, payment_status will be 'no_payment_required'
      // For paid plans, payment_status should be 'paid'
      if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
        return NextResponse.json({ error: 'Payment not completed' }, { status: 400 })
      }
    }

    const links: { discord?: string; telegram?: string } = {}

    try {
      // Get existing verification code from storage
      const verificationCode = await verificationStorage.getCodeBySession(sessionId)
      
      if (verificationCode) {
        links.discord = verificationCode.code
        console.log(`🔑 Found existing Discord verification code: ${verificationCode.code}`)
      } else {
        // Generate new Discord verification code
        console.log(`🔐 Generating new Discord verification code for session ${sessionId}...`)
        const discordCode = await verificationStorage.createCode(sessionId, (plan === 'ultra-lifetime' ? 'lifetime' : plan) || 'monthly' as 'weekly' | 'monthly' | 'lifetime')
        links.discord = discordCode
        console.log(`🔑 Discord verification code generated: ${discordCode}`)
      }

      // Generate Telegram invite link
      if (TELEGRAM_CHAT_ID && TELEGRAM_CHAT_ID !== 'YOUR_TELEGRAM_CHAT_ID') {
        try {
          links.telegram = await createTelegramInviteLink(TELEGRAM_CHAT_ID, sessionId)
        } catch (telegramError) {
          console.error('Telegram API error:', telegramError)
          // Fallback to demo link if Telegram fails
          links.telegram = `https://t.me/+DEMO${Math.random().toString(36).substring(7)}`
        }
      }

      // If no chat IDs are configured, return placeholder links for testing
      if (!links.discord && !links.telegram) {
        return NextResponse.json({
          discord: `DEMO-${Math.random().toString(36).substring(7)}`,
          telegram: `https://t.me/+DEMO${Math.random().toString(36).substring(7)}`,
          note: 'Demo links - configure your Discord and Telegram IDs in the API'
        })
      }

      return NextResponse.json(links)
    } catch (error) {
      console.error('Error generating invite links:', error)
      return NextResponse.json(
        { error: 'Failed to generate invite links' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Error in generate-links API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}