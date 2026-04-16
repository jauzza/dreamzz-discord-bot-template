# 🚀 Dreamzz Payment Processor - Complete Setup Guide

## 📋 Prerequisites

Before setting up the Dreamzz Payment Processor, you'll need:

- ✅ Node.js 18+ installed
- ✅ Git installed
- ✅ A code editor (VS Code recommended)
- ✅ Stripe account
- ✅ Telegram account
- ✅ Discord account

## 🛠 Step-by-Step Setup

### 1. 📦 Dependencies Installation

The project dependencies are already installed. If you need to reinstall:

```bash
npm install --legacy-peer-deps
```

### 2. 🔑 Environment Configuration

The `.env.local` file has been created with all required variables. You need to fill in your actual API keys:

#### 💳 Stripe Setup

1. **Create a Stripe Account**
   - Go to [stripe.com](https://stripe.com) and sign up
   - Complete your account verification

2. **Get API Keys**
   - Go to [Stripe Dashboard > API Keys](https://dashboard.stripe.com/apikeys)
   - Copy your **Publishable Key** and **Secret Key**
   - Update `.env.local`:
     ```env
     STRIPE_SECRET_KEY=sk_test_your_actual_secret_key
     NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key
     ```

3. **Create Webhook**
   - Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
   - Click "Add endpoint"
   - URL: `https://your-domain.com/api/webhook` (for production)
   - Events to send: `checkout.session.completed`, `payment_intent.succeeded`
   - Copy the webhook secret and update `.env.local`:
     ```env
     STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
     ```

#### 🤖 Telegram Setup

1. **Create a Telegram Bot**
   - Open Telegram and search for `@BotFather`
   - Send `/newbot`
   - Follow instructions to create your bot
   - Copy the bot token and update `.env.local`:
     ```env
     TELEGRAM_BOT_TOKEN=your_bot_token_here
     ```

2. **Get Chat ID**
   - Add `@userinfobot` to your Telegram group
   - Send any message in the group
   - Copy the chat ID and update `.env.local`:
     ```env
     TELEGRAM_CHAT_ID=your_chat_id_here
     ```

3. **Make Bot Admin**
   - In your Telegram group, go to group settings
   - Add your bot as an administrator
   - Give it permission to invite users

#### 🎮 Discord Setup

1. **Create Discord Application**
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Click "New Application"
   - Name it "Dreamzz Payment Processor"

2. **Create Bot**
   - Go to "Bot" section
   - Click "Add Bot"
   - Copy the bot token and update `.env.local`:
     ```env
     DISCORD_BOT_TOKEN=your_bot_token_here
     ```

3. **Get Server and Role IDs**
   - Enable Developer Mode in Discord (User Settings > Advanced)
   - Right-click your server → Copy Server ID
   - Right-click roles → Copy Role IDs
   - Update `.env.local`:
     ```env
     DISCORD_SERVER_ID=your_server_id_here
     DISCORD_MONTHLY_ROLE_ID=your_monthly_role_id_here
     DISCORD_LIFETIME_ROLE_ID=your_lifetime_role_id_here
     ```

4. **Invite Bot to Server**
   - Go to OAuth2 > URL Generator
   - Select scopes: `bot`, `applications.commands`
   - Select permissions: `Manage Roles`, `Send Messages`
   - Use the generated URL to invite the bot

### 3. 🚀 Running the Application

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```

### 4. 🌐 Testing the Setup

1. **Test Stripe Integration**
   - Visit `http://localhost:3000`
   - Try the payment flow with test cards
   - Check webhook logs in Stripe dashboard

2. **Test Telegram Integration**
   - Make a test payment
   - Check if invite link is generated
   - Try joining the Telegram group

3. **Test Discord Integration**
   - Use the verification code from payment
   - Check if role is assigned correctly

## 📡 API Endpoints

### Payment Processing
- `POST /api/create-checkout-session` - Create Stripe checkout session
- `POST /api/webhook` - Handle Stripe webhook events
- `GET /api/verify-session` - Verify payment session status

### Link Generation
- `POST /api/generate-links` - Generate Telegram invite and Discord code
- `GET /api/get-links` - Retrieve generated links (one-time access)
- `POST /api/test-generate` - Manual link generation (debug)

### Discord Integration
- `POST /api/discord/verify-code` - Verify Discord verification code
- `POST /api/discord/assign-role` - Assign role to Discord user
- `POST /api/discord/init-bot` - Initialize Discord bot connection

### Telegram Integration
- `POST /api/telegram-webhook` - Handle Telegram bot updates
- `POST /api/setup-telegram-webhook` - Set up Telegram webhook

### Member Management
- `GET /api/members` - View member statistics
- `POST /api/cleanup-expired` - Remove expired monthly members
- `POST /api/cron` - Cron job endpoint for daily cleanup

## 🔧 Discord Bot Integration

For external Discord bots, add this command:

```javascript
client.on('interactionCreate', async interaction => {
  if (interaction.commandName === 'verify') {
    const code = interaction.options.getString('code');
    
    const response = await fetch('https://your-domain.com/api/discord/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        code, 
        discordUserId: interaction.user.id 
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      await interaction.guild.members.cache
        .get(interaction.user.id)
        .roles.add(result.roleId);
      
      await interaction.reply('✅ Role assigned successfully!');
    } else {
      await interaction.reply('❌ Invalid or expired code!');
    }
  }
});
```

## 🌐 Deployment

### Vercel Deployment

1. **Connect to Vercel**
   ```bash
   npm install -g vercel
   vercel
   ```

2. **Set Environment Variables**
   - Go to Vercel dashboard
   - Add all variables from `.env.local`

3. **Configure Webhooks**
   - Stripe webhook: `https://your-domain.com/api/webhook`
   - Telegram webhook: `https://your-domain.com/api/telegram-webhook`

4. **Set up Cron Job** (optional)
   - Use [cron-job.org](https://cron-job.org)
   - Daily trigger: `https://your-domain.com/api/cron?secret=your_cron_secret`

## 🔐 Security Checklist

- [ ] Never commit `.env.local` to version control
- [ ] Use strong, unique secrets for production
- [ ] Enable webhook signature verification
- [ ] Implement rate limiting for production
- [ ] Use HTTPS in production
- [ ] Regularly rotate API keys
- [ ] Monitor webhook logs for suspicious activity

## 🆘 Troubleshooting

### Common Issues

1. **Stripe Webhook Fails**
   - Check webhook URL is correct
   - Verify webhook secret matches
   - Check Stripe dashboard for error logs

2. **Telegram Bot Not Working**
   - Verify bot token is correct
   - Ensure bot is admin in the group
   - Check bot permissions

3. **Discord Role Assignment Fails**
   - Verify bot has "Manage Roles" permission
   - Check role hierarchy (bot role must be above target role)
   - Ensure user is in the server

4. **Environment Variables Not Loading**
   - Restart the development server
   - Check variable names match exactly
   - Verify `.env.local` is in project root

### Debug Tools

- **Test Verification**: `node test-verification.js`
- **Debug Storage**: Visit `/api/debug-storage`
- **Bot Permissions**: Visit `/api/test-bot-permissions`

## 📞 Support

For additional help:
- Check the [README.md](README.md) for detailed documentation
- Review API endpoint logs
- Check Stripe, Telegram, and Discord dashboards for errors

---

**Happy coding! 🚀**
