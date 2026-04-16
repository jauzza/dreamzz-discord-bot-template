# 🚀 Cybrancee Deployment Guide

## 📋 **Overview**
This guide explains how to deploy your Discord bot to Cybrancee and connect it to your dashboard.

## 🏗️ **Architecture**

```
┌─────────────────┐    HTTP/WebSocket    ┌─────────────────┐
│   Your Website  │ ←──────────────────→ │  Cybrancee Bot  │
│   (Dashboard)   │                      │   (API Server)  │
└─────────────────┘                      └─────────────────┘
         │                                        │
         │                                        │
         ▼                                        ▼
┌─────────────────┐                      ┌─────────────────┐
│    Supabase     │ ←──────────────────→ │   Discord API   │
│   (Database)    │                      │   (Bot Actions) │
└─────────────────┘                      └─────────────────┘
```

## 🔧 **Step 1: Prepare Bot for Cybrancee**

### 1.1 Update Bot Entry Point
Create a new entry point that starts both the Discord bot and API server:

```javascript
// discord-bot/start.js
const { Client, GatewayIntentBits, Events, SlashCommandBuilder, REST, Routes } = require('discord.js');
const { createClient } = require('@supabase/supabase-js');
const { app, setBotInstance } = require('./api/server');
require('dotenv').config();

// ... (all your existing bot code) ...

// Start both bot and API server
const PORT = process.env.PORT || 3001;

// Start API server
app.listen(PORT, () => {
  console.log(`🚀 Bot API server running on port ${PORT}`);
});

// Start Discord bot
client.login(DISCORD_TOKEN).catch(error => {
  console.error('❌ Failed to login to Discord:', error);
  process.exit(1);
});
```

### 1.2 Update package.json
```json
{
  "name": "dreamzz-discord-bot",
  "version": "1.0.0",
  "main": "start.js",
  "scripts": {
    "start": "node start.js",
    "dev": "nodemon start.js"
  },
  "dependencies": {
    "discord.js": "^14.22.1",
    "@supabase/supabase-js": "^2.39.0",
    "dotenv": "^17.2.1",
    "express": "^4.18.2",
    "cors": "^2.8.5"
  }
}
```

## 🌐 **Step 2: Deploy to Cybrancee**

### 2.1 Upload Bot Files
1. Upload your entire `discord-bot` folder to Cybrancee
2. Make sure all files are included:
   - `start.js` (main entry point)
   - `index.js` (bot logic)
   - `api/server.js` (API server)
   - `package.json`
   - `.env` (with your credentials)

### 2.2 Set Environment Variables
In Cybrancee dashboard, set these environment variables:
```
DISCORD_BOT_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_client_id
DISCORD_GUILD_ID=your_guild_id
DISCORD_MONTHLY_ROLE_ID=your_monthly_role_id
DISCORD_LIFETIME_ROLE_ID=your_lifetime_role_id
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PORT=3001
```

### 2.3 Start the Bot
Run: `npm start`

## 🔗 **Step 3: Connect Dashboard to Bot**

### 3.1 Get Cybrancee URL
After deployment, Cybrancee will give you a URL like:
`https://your-bot-name.cybrancee.com`

### 3.2 Update Dashboard Environment
Add to your website's `.env.local`:
```
NEXT_PUBLIC_BOT_API_URL=https://your-bot-name.cybrancee.com
```

### 3.3 Test Connection
Visit your dashboard and try:
- Sending an embed
- Using moderation tools
- Viewing server stats

## 📡 **API Endpoints**

Your bot exposes these endpoints:

### Health Check
```
GET /health
```

### Send Embed
```
POST /api/send-embed
{
  "channelId": "channel_id",
  "embed": { ... }
}
```

### Send Announcement
```
POST /api/announce
{
  "title": "Title",
  "message": "Message",
  "channelId": "channel_id",
  "includeImage": false,
  "imageUrl": "url"
}
```

### Moderation Actions
```
POST /api/moderate
{
  "action": "ban|kick|mute|purge|slowmode|lock|unlock",
  "userId": "user_id",
  "reason": "reason",
  "duration": 60,
  "channelId": "channel_id",
  "amount": 10
}
```

### Get Server Stats
```
GET /api/stats
```

### Get Channels
```
GET /api/channels
```

## 🔒 **Security Considerations**

### 3.1 API Authentication
Add API key authentication to your bot:

```javascript
// In api/server.js
const API_KEY = process.env.API_KEY;

app.use('/api', (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});
```

### 3.2 CORS Configuration
Update CORS settings for production:

```javascript
app.use(cors({
  origin: ['https://your-website.com', 'https://your-website.vercel.app'],
  credentials: true
}));
```

## 🚨 **Troubleshooting**

### Bot Not Starting
1. Check environment variables
2. Verify Discord token is valid
3. Check Cybrancee logs

### Dashboard Can't Connect
1. Verify `NEXT_PUBLIC_BOT_API_URL` is correct
2. Check if bot is running on Cybrancee
3. Test API endpoints directly

### Commands Not Working
1. Check bot permissions in Discord
2. Verify guild ID is correct
3. Re-register commands

## 📊 **Monitoring**

### Health Check
Monitor bot status:
```bash
curl https://your-bot-name.cybrancee.com/health
```

### Logs
Check Cybrancee logs for errors and activity.

## 🎯 **Production Checklist**

- [ ] Bot deployed to Cybrancee
- [ ] Environment variables set
- [ ] API endpoints working
- [ ] Dashboard connected
- [ ] Security measures in place
- [ ] Monitoring set up
- [ ] Error handling tested

## 🔄 **Updates**

To update your bot:
1. Upload new files to Cybrancee
2. Restart the bot
3. Test all functionality

Your dashboard will automatically use the new bot version!


