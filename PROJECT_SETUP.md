# Dreamzz Project Setup Guide

This guide will help you set up the complete Dreamzz project with Discord bot integration and Supabase verification system.

## 🚀 Quick Start

1. **Clone the project**
2. **Set up Supabase** (see `SUPABASE_SETUP.md`)
3. **Configure Discord bot**
4. **Set environment variables**
5. **Test the system**

## 📁 Project Structure

```
v0newslettertemplate/
├── app/                          # Next.js app directory
│   ├── api/                     # API endpoints
│   │   ├── cleanup-expired/     # Cleanup expired codes
│   │   ├── create-checkout-session/ # Stripe checkout
│   │   ├── generate-links/      # Generate invite links
│   │   ├── get-links/           # Get stored links
│   │   ├── telegram-webhook/    # Telegram bot webhook
│   │   ├── webhook/             # Stripe webhook
│   │   └── setup-telegram-webhook/ # Setup Telegram
│   ├── success/                 # Success page after payment
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Homepage
├── components/                   # React components
├── discord-bot/                 # Discord bot (separate)
│   ├── index.js                 # Main bot file
│   ├── deploy-commands.js       # Command deployment
│   ├── package.json             # Bot dependencies
│   └── README.md                # Bot setup guide
├── lib/                         # Utility libraries
│   ├── supabase.ts              # Supabase client
│   ├── verification-storage.ts  # Verification code storage
│   ├── stripe.ts                # Stripe configuration
│   └── telegram.ts              # Telegram integration
└── README.md                    # Main project README
```

## 🔧 Prerequisites

- Node.js 18+ and npm/bun
- Discord Developer Account
- Supabase Account
- Stripe Account
- Telegram Bot Token

## 📋 Step-by-Step Setup

### 1. Install Dependencies

```bash
# Install main project dependencies
npm install

# Install Discord bot dependencies
cd discord-bot
npm install
cd ..
```

### 2. Environment Variables

Create `.env.local` in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

# Telegram
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Discord (optional - for main app)
DISCORD_BOT_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=1411515395415740530
```

### 3. Discord Bot Setup

#### A. Create Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Name it "Dreamzz Bot"
4. Go to "Bot" section
5. Click "Add Bot"
6. Copy the bot token

#### B. Configure Bot Permissions

1. Go to "OAuth2" → "URL Generator"
2. Select scopes: `bot`, `applications.commands`
3. Select bot permissions:
   - Manage Roles
   - Send Messages
   - Use Slash Commands
4. Copy the generated URL and invite the bot to your server

#### C. Get Server and Role IDs

1. Enable Developer Mode in Discord (User Settings → Advanced)
2. Right-click your server → "Copy Server ID"
3. Right-click the monthly role → "Copy Role ID"
4. Right-click the lifetime role → "Copy Role ID"

#### D. Update Bot Configuration

Edit `discord-bot/index.js`:

```javascript
const GUILD_ID = 'YOUR_SERVER_ID_HERE';
const MONTHLY_ROLE_ID = 'YOUR_MONTHLY_ROLE_ID';
const LIFETIME_ROLE_ID = 'YOUR_LIFETIME_ROLE_ID';
```

#### E. Set Bot Environment Variables

Create `.env` in `discord-bot/`:

```env
DISCORD_GUILD_ID=your_server_id
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 4. Supabase Setup

Follow the detailed guide in `SUPABASE_SETUP.md`:

1. Create Supabase project
2. Create `verification_codes` table
3. Set up RLS policies
4. Test database connection

### 5. Test the System

#### A. Start the Main App

```bash
npm run dev
```

#### B. Test API Endpoints

```bash
# Test cleanup endpoint
curl http://localhost:3000/api/cleanup-expired

# Test verification storage
curl -X POST http://localhost:3000/api/generate-links \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-123","plan":"monthly"}'
```

#### C. Start Discord Bot

```bash
cd discord-bot
npm start
```

#### D. Deploy Discord Commands

```bash
cd discord-bot
npm run deploy
```

### 6. Payment Flow Testing

1. **Make a test payment** using Stripe test mode
2. **Check webhook** receives payment event
3. **Verify code generation** in Supabase
4. **Test Discord verification** with `/verify` command

## 🔍 Testing Checklist

- [ ] Supabase connection works
- [ ] Verification codes are generated
- [ ] Discord bot responds to commands
- [ ] Role assignment works
- [ ] Code expiration works
- [ ] Cleanup API works
- [ ] Payment webhook processes correctly
- [ ] Success page shows verification codes

## 🚨 Common Issues & Solutions

### Discord Bot Issues

**Bot not responding to commands:**
- Check if commands are deployed: `npm run deploy`
- Verify bot has proper permissions
- Check bot is online in your server

**Role assignment fails:**
- Ensure bot has "Manage Roles" permission
- Check role hierarchy (bot role must be above target roles)
- Verify role IDs are correct

### Supabase Issues

**Connection refused:**
- Check environment variables
- Verify Supabase URL is correct
- Ensure project is not paused

**Permission denied:**
- Check RLS policies
- Verify service role key has proper access
- Check table exists and has correct schema

### Payment Issues

**Webhook not working:**
- Verify webhook endpoint is accessible
- Check Stripe webhook secret
- Ensure webhook is registered in Stripe dashboard

## 🚀 Production Deployment

### 1. Environment Variables

Update all URLs and keys for production:
- Supabase production project
- Stripe live keys
- Production Discord server
- Production Telegram group

### 2. Discord Bot Deployment

When deploying to Cybrancee or similar:

1. **Update environment variables**
2. **Set production Discord server ID**
3. **Update role IDs for production server**
4. **Deploy using your preferred method**

### 3. Monitoring

Set up monitoring for:
- Database performance
- Bot uptime
- Payment processing
- Error rates

## 📚 Additional Resources

- [Discord.js Documentation](https://discord.js.org/)
- [Supabase Documentation](https://supabase.com/docs)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [Next.js API Routes](https://nextjs.org/docs/api-routes/introduction)

## 🆘 Support

If you encounter issues:

1. Check the logs in each component
2. Verify all environment variables are set
3. Test each component individually
4. Check the troubleshooting sections in each guide
5. Ensure all prerequisites are met

## 🔄 Updates & Maintenance

### Regular Tasks

- Monitor Discord bot logs
- Check Supabase database performance
- Clean up expired verification codes
- Monitor payment webhook health
- Update dependencies regularly

### Security Updates

- Rotate API keys periodically
- Monitor for security vulnerabilities
- Keep Discord.js and other packages updated
- Review access permissions regularly
