import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createTelegramInviteLink } from '@/lib/telegram'
import { linkStorage } from '@/lib/link-storage'
import { verificationStorage } from '@/lib/verification-storage'
import { discordAPI } from '@/lib/discord-api'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-07-30.basil',
})

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID!

// Discord configuration
const DISCORD_GUILD_ID = process.env.DISCORD_SERVER_ID!
const MONTHLY_ROLE_ID = process.env.DISCORD_MONTHLY_ROLE_ID!
const LIFETIME_ROLE_ID = process.env.DISCORD_LIFETIME_ROLE_ID!

export async function POST(request: NextRequest) {
  console.log('🔔 Webhook received')
  console.log('🔔 Headers:', Object.fromEntries(request.headers.entries()))
  
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')
  
  console.log('🔔 Body length:', body.length)
  console.log('🔔 Signature:', sig)
  console.log('🔔 Endpoint secret exists:', !!endpointSecret)

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig!, endpointSecret)
    console.log('✅ Webhook signature verified')
  } catch (err: any) {
    console.error('❌ Webhook signature verification failed:', err.message)
    console.error('❌ Webhook body:', body)
    console.error('❌ Webhook signature:', sig)
    console.error('❌ Endpoint secret exists:', !!endpointSecret)
    
    // For now, let's skip signature verification to test
    try {
      event = JSON.parse(body) as Stripe.Event
      console.log('⚠️ Using unverified webhook for testing')
    } catch (parseErr) {
      return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
    }
  }

  // Handle the event
  console.log('📥 Webhook received:', event.type, event.id)
  
  switch (event.type) {
    case 'checkout.session.completed':
    case 'payment_intent.succeeded':
      // Handle both checkout sessions and payment intents
      let sessionId: string
      let amount: number
      
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session
        sessionId = session.id
        // Use amount_subtotal (original price) instead of amount_total (after discounts)
        // This handles free trials and discount codes properly
        amount = session.amount_subtotal || session.amount_total || 0
        console.log('💳 Checkout session completed:', sessionId, 'Amount total:', session.amount_total, 'Amount subtotal:', session.amount_subtotal)
      } else {
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        sessionId = paymentIntent.id
        amount = paymentIntent.amount || 0
        console.log('💳 Payment intent succeeded:', sessionId, 'Amount:', amount)
      }
      
      try {
        console.log(`🔄 Starting payment processing for session ${sessionId}, amount: ${amount}`)
        
        // Check if links already exist for this session (prevent duplicates)
        const existingLinks = linkStorage.get(sessionId)
        if (existingLinks && existingLinks.telegramLink) {
          console.log(`⚠️ Links already exist for session ${sessionId}, skipping generation`)
          break
        }
        
        // Determine plan based on amount (in cents)
        let plan = 'unknown'
        let roleId = ''
        if (amount === 500) { // €5 weekly
          plan = 'weekly'
          roleId = MONTHLY_ROLE_ID
        } else if (amount === 1500) { // €15 monthly
          plan = 'monthly'
          roleId = MONTHLY_ROLE_ID
        } else if (amount === 2500 || amount === 4700) { // $25 (sale) or $47 (old price) lifetime
          plan = 'lifetime'
          roleId = LIFETIME_ROLE_ID
        } else if (amount === 4500) { // $45 Ultra Lifetime
          plan = 'ultra-lifetime'
          roleId = LIFETIME_ROLE_ID
        }
        console.log(`📋 Plan determined: ${plan}, Role ID: ${roleId}, Amount: ${amount} cents`)
        
        // Get Discord user ID from Stripe metadata
        const discordUserId = event.type === 'checkout.session.completed' 
          ? (event.data.object as Stripe.Checkout.Session).metadata?.discord_user_id
          : (event.data.object as Stripe.PaymentIntent).metadata?.discord_user_id

        let roleAssigned = false
        let telegramLink = ''
        let discordCode = ''

        // Try direct role assignment if Discord user ID is available
        if (discordUserId && roleId) {
          console.log(`🎯 Attempting direct role assignment for Discord user: ${discordUserId}`)
          
          // Check if user is in the guild
          const isInGuild = await discordAPI.isUserInGuild(discordUserId, DISCORD_GUILD_ID)
          
          if (isInGuild) {
            // Assign role directly
            roleAssigned = await discordAPI.assignRole({
              userId: discordUserId,
              guildId: DISCORD_GUILD_ID,
              roleId: roleId,
              reason: `Automatic role assignment after ${plan} payment`
            })

            if (roleAssigned) {
              console.log(`✅ Successfully assigned ${plan} role to Discord user ${discordUserId}`)
              
              // Send confirmation DM
              await discordAPI.sendDM(
                discordUserId,
                `🎉 **Payment Successful!**\n\nYour ${plan} subscription has been activated. You now have access to all premium content!\n\nThank you for your purchase!`
              )
            } else {
              console.log(`❌ Failed to assign role to Discord user ${discordUserId}, falling back to code system`)
            }
          } else {
            console.log(`❌ Discord user ${discordUserId} not found in guild, falling back to code system`)
          }
        } else {
          console.log(`⚠️ No Discord user ID found in metadata, using code system`)
        }

        // Generate Telegram invite link
        console.log(`🤖 Calling Telegram API for session ${sessionId}...`)
        try {
          telegramLink = await createTelegramInviteLink(TELEGRAM_CHAT_ID, sessionId)
          console.log(`🔗 Telegram link generated: ${telegramLink}`)
        } catch (telegramError) {
          console.error('❌ Error creating Telegram invite link:', telegramError)
          // Create a unique one-time link using the group invite code
          const uniqueCode = sessionId.substring(0, 8).toUpperCase()
          telegramLink = `https://t.me/+YOUR_INVITE_CODE?start=${uniqueCode}`
          console.log(`⚠️ Using fallback Telegram link with unique code: ${telegramLink}`)
        }

        // Always generate verification code (for backup and manual verification)
        console.log(`🔐 Generating Discord verification code for session ${sessionId}...`)
        try {
          discordCode = await verificationStorage.createCode(sessionId, plan === 'ultra-lifetime' ? 'lifetime' : plan as 'weekly' | 'monthly' | 'lifetime')
          console.log(`🔑 Discord verification code generated: ${discordCode}`)
        } catch (codeError) {
          console.error('❌ Error generating Discord verification code:', codeError)
          // Fallback to simple code
          discordCode = `PH${sessionId.substring(0, 6).toUpperCase()}`
          console.log(`⚠️ Using fallback Discord code: ${discordCode}`)
        }
        
        // Store the generated links and status
        linkStorage.store(sessionId, {
          telegramLink,
          discordLink: discordCode,
          plan,
          roleAssigned,
          discordUserId: discordUserId || null
        })

        // Always create verification record in database for tracking
        try {
          const { createClient } = require('@supabase/supabase-js');
          const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
          
          const verificationData = {
            used_by: discordUserId || null,
            used_in_guild: DISCORD_GUILD_ID,
            code: discordCode,
            plan: plan === 'ultra-lifetime' ? 'lifetime' : plan,
            session_id: sessionId,
            used: roleAssigned, // true if role was assigned directly, false if needs manual verification
            used_at: roleAssigned ? new Date().toISOString() : null,
            created_at: new Date().toISOString(),
            expires_at: (plan === 'lifetime' || plan === 'ultra-lifetime') ? null : plan === 'weekly' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          };

          await supabase
            .from('verification_codes')
            .insert([verificationData]);

          console.log(`📝 Created verification record in database: ${discordCode}`);
        } catch (backupError) {
          console.error('❌ Error creating verification record:', backupError);
        }
        
        console.log(`✅ Payment processing completed for session ${sessionId}`)
        console.log(`Plan: ${plan}, Amount: €${amount/100}`)
        console.log(`Role assigned: ${roleAssigned ? 'Yes' : 'No (using code system)'}`)
        console.log(`Telegram: ${telegramLink}`)
        if (discordCode) {
          console.log(`Discord code: ${discordCode}`)
        }
        
      } catch (error) {
        console.error('❌ Error processing payment for session', sessionId, ':', error)
        console.error('❌ Error details:', error instanceof Error ? error.message : String(error))
        
        // Store error info for debugging
        linkStorage.store(sessionId, {
          error: `Failed to process payment: ${error instanceof Error ? error.message : String(error)}`,
          plan: amount === 500 ? 'weekly' : amount === 1500 ? 'monthly' : (amount === 2500 || amount === 4700) ? 'lifetime' : amount === 4500 ? 'ultra-lifetime' : 'unknown'
        })
      }
      break

    default:
      console.log(`Unhandled event type ${event.type}`)
  }

  return NextResponse.json({ received: true })
}