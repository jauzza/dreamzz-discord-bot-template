# 📋 Dreamzz Payment Processor - Download & Setup Checklist

## ✅ What's Already Done

- ✅ **Project Repository**: Cloned from GitHub
- ✅ **Dependencies**: Installed with `npm install --legacy-peer-deps`
- ✅ **Development Server**: Running on `http://localhost:3000`
- ✅ **Environment File**: `.env.local` created with all required variables
- ✅ **Setup Guide**: `SETUP_GUIDE.md` created with detailed instructions
- ✅ **Missing Dependencies**: `node-fetch`, `dotenv`, `discord.js` installed

## 🔑 Required API Keys & Accounts

### 💳 Stripe Account Setup
- [ ] **Create Stripe Account**: [stripe.com](https://stripe.com)
- [ ] **Get API Keys**: [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
  - [ ] Publishable Key (`pk_test_...`)
  - [ ] Secret Key (`sk_test_...`)
- [ ] **Create Webhook**: [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
  - [ ] Webhook URL: `https://your-domain.com/api/webhook`
  - [ ] Events: `checkout.session.completed`, `payment_intent.succeeded`
  - [ ] Webhook Secret (`whsec_...`)

### 🤖 Telegram Bot Setup
- [ ] **Create Bot**: Message `@BotFather` on Telegram
  - [ ] Send `/newbot`
  - [ ] Follow setup instructions
  - [ ] Copy Bot Token
- [ ] **Get Chat ID**: Add `@userinfobot` to your group
  - [ ] Send any message in group
  - [ ] Copy Chat ID (starts with `-100`)
- [ ] **Make Bot Admin**: In group settings
  - [ ] Add bot as administrator
  - [ ] Grant invite permissions

### 🎮 Discord Bot Setup
- [ ] **Create Application**: [Discord Developer Portal](https://discord.com/developers/applications)
  - [ ] Click "New Application"
  - [ ] Name it "Dreamzz Payment Processor"
- [ ] **Create Bot**: In your application
  - [ ] Go to "Bot" section
  - [ ] Click "Add Bot"
  - [ ] Copy Bot Token
- [ ] **Get Server Info**: Enable Developer Mode in Discord
  - [ ] Right-click server → Copy Server ID
  - [ ] Right-click roles → Copy Role IDs
- [ ] **Invite Bot**: Generate OAuth2 URL
  - [ ] Scopes: `bot`, `applications.commands`
  - [ ] Permissions: `Manage Roles`, `Send Messages`

## 🔧 Environment Configuration

Update `.env.local` with your actual values:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_actual_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Telegram Configuration
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here

# Discord Configuration
DISCORD_BOT_TOKEN=your_discord_bot_token_here
DISCORD_CLIENT_ID=your_discord_client_id_here
DISCORD_CLIENT_SECRET=your_discord_client_secret_here
DISCORD_SERVER_ID=your_server_id_here
DISCORD_MONTHLY_ROLE_ID=your_monthly_role_id_here
DISCORD_LIFETIME_ROLE_ID=your_lifetime_role_id_here

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
WEBSITE_API_URL=http://localhost:3000/api

# Security
CRON_SECRET=your_cron_secret_key_here
SESSION_SECRET=dreamz-secret-key-change-this-in-production
```

## 🧪 Testing Your Setup

### 1. Test Stripe Integration
```bash
# Visit the application
open http://localhost:3000

# Test with Stripe test cards:
# Success: 4242 4242 4242 4242
# Decline: 4000 0000 0000 0002
```

### 2. Test Telegram Integration
- [ ] Make a test payment
- [ ] Check if invite link is generated
- [ ] Try joining the Telegram group

### 3. Test Discord Integration
- [ ] Use verification code from payment
- [ ] Check if role is assigned correctly

### 4. Run Verification Tests
```bash
node test-verification.js
```

## 📡 API Endpoints to Test

### Payment Processing
- `POST /api/create-checkout-session` - Create checkout session
- `POST /api/webhook` - Handle Stripe webhooks
- `GET /api/verify-session` - Verify payment status

### Link Generation
- `POST /api/generate-links` - Generate invite links
- `GET /api/get-links` - Retrieve links (one-time)
- `POST /api/test-generate` - Manual generation

### Discord Integration
- `POST /api/discord/verify-code` - Verify codes
- `POST /api/discord/assign-role` - Assign roles
- `POST /api/discord/init-bot` - Initialize bot

### Telegram Integration
- `POST /api/telegram-webhook` - Handle updates
- `POST /api/setup-telegram-webhook` - Setup webhook

### Debug & Management
- `GET /api/members` - View statistics
- `GET /api/debug-storage` - Debug storage
- `POST /api/cleanup-expired` - Cleanup members

## 🌐 Deployment Checklist

### Vercel Deployment
- [ ] Install Vercel CLI: `npm install -g vercel`
- [ ] Deploy: `vercel`
- [ ] Set environment variables in Vercel dashboard
- [ ] Configure webhooks with production URLs
- [ ] Set up cron job for cleanup

### Production Security
- [ ] Use production Stripe keys
- [ ] Enable HTTPS
- [ ] Set strong secrets
- [ ] Configure rate limiting
- [ ] Monitor webhook logs

## 🆘 Troubleshooting

### Common Issues
1. **Environment Variables Not Loading**
   - Restart development server
   - Check variable names match exactly
   - Verify `.env.local` is in project root

2. **Stripe Webhook Fails**
   - Check webhook URL is correct
   - Verify webhook secret matches
   - Check Stripe dashboard for errors

3. **Telegram Bot Issues**
   - Verify bot token is correct
   - Ensure bot is admin in group
   - Check bot permissions

4. **Discord Role Assignment Fails**
   - Verify bot has "Manage Roles" permission
   - Check role hierarchy
   - Ensure user is in server

### Debug Tools
- **Test Verification**: `node test-verification.js`
- **Debug Storage**: Visit `/api/debug-storage`
- **Bot Permissions**: Visit `/api/test-bot-permissions`

## 📚 Documentation

- **Main README**: [README.md](README.md)
- **Setup Guide**: [SETUP_GUIDE.md](SETUP_GUIDE.md)
- **API Documentation**: Check individual route files in `app/api/`

## 🎯 Next Steps

1. **Fill in API Keys**: Update `.env.local` with your actual keys
2. **Test Integration**: Run through the testing checklist
3. **Customize**: Modify branding, pricing, and messaging
4. **Deploy**: Deploy to Vercel or your preferred platform
5. **Monitor**: Set up monitoring and alerts

---

**🚀 You're all set! The Dreamzz Payment Processor is ready for configuration and deployment.**
