const { Client, GatewayIntentBits, Events, EmbedBuilder } = require('discord.js');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Discord bot configuration
const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// API Server
const PORT = process.env.PORT || 3001;

// Authentication
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
const JWT_SECRET = process.env.JWT_SECRET;

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error('❌ Missing Discord environment variables!');
  process.exit(1);
}

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
  ],
});

// Express app for dashboard API
const app = express();
app.use(cors());
app.use(express.json());

// Store messaging queue and stats
let messagingQueue = [];
let isMessaging = false;
let messagingStats = {
  total: 0,
  sent: 0,
  failed: 0,
  current: 0
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (username !== ADMIN_USERNAME) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isValidPassword = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get server info
app.get('/api/server-info', authenticateToken, async (req, res) => {
  try {
    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const members = await guild.members.fetch();
    const roles = guild.roles.cache.map(role => ({
      id: role.id,
      name: role.name,
      color: role.color,
      memberCount: role.members.size
    }));

    res.json({
      name: guild.name,
      id: guild.id,
      memberCount: guild.memberCount,
      roles: roles
    });
  } catch (error) {
    console.error('Server info error:', error);
    res.status(500).json({ error: 'Failed to fetch server info' });
  }
});

// Get messaging stats
app.get('/api/messaging/stats', authenticateToken, (req, res) => {
  res.json({
    isMessaging,
    queue: messagingQueue.length,
    stats: messagingStats
  });
});

// Start mass messaging
app.post('/api/messaging/start', authenticateToken, async (req, res) => {
  try {
    const { message, targetRoles, includeNoRole, delay } = req.body;

    if (isMessaging) {
      return res.status(400).json({ error: 'Messaging is already in progress' });
    }

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    // Get target members
    const members = await guild.members.fetch();
    const targetMembers = [];

    for (const [id, member] of members) {
      // Skip bots
      if (member.user.bot) continue;

      // Check if member has any of the target roles
      const hasTargetRole = targetRoles.some(roleId => member.roles.cache.has(roleId));
      
      // Check if member has no roles (excluding @everyone)
      const hasNoRoles = member.roles.cache.size === 1; // Only @everyone role

      if (includeNoRole && hasNoRoles) {
        targetMembers.push(member);
      } else if (targetRoles.length > 0 && hasTargetRole) {
        targetMembers.push(member);
      }
    }

    if (targetMembers.length === 0) {
      return res.status(400).json({ error: 'No members found matching criteria' });
    }

    // Reset stats
    messagingStats = {
      total: targetMembers.length,
      sent: 0,
      failed: 0,
      current: 0
    };

    // Start messaging
    isMessaging = true;
    messagingQueue = targetMembers;

    // Process messages with delay
    processMessages(message, delay || 2000);

    res.json({
      success: true,
      message: `Started messaging ${targetMembers.length} members`,
      stats: messagingStats
    });

  } catch (error) {
    console.error('Start messaging error:', error);
    res.status(500).json({ error: 'Failed to start messaging' });
  }
});

// Stop mass messaging
app.post('/api/messaging/stop', authenticateToken, (req, res) => {
  isMessaging = false;
  messagingQueue = [];
  res.json({ success: true, message: 'Messaging stopped' });
});

// Process messages with delay
async function processMessages(message, delay) {
  while (isMessaging && messagingQueue.length > 0) {
    const member = messagingQueue.shift();
    messagingStats.current = messagingStats.total - messagingQueue.length;

    try {
      await member.send(message);
      messagingStats.sent++;
      console.log(`✅ Message sent to ${member.user.username} (${messagingStats.sent}/${messagingStats.total})`);
    } catch (error) {
      messagingStats.failed++;
      console.error(`❌ Failed to send message to ${member.user.username}:`, error.message);
    }

    // Wait before next message
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  if (messagingQueue.length === 0) {
    isMessaging = false;
    console.log(`🎉 Mass messaging completed! Sent: ${messagingStats.sent}, Failed: ${messagingStats.failed}`);
  }
}

// Bot ready event
client.once(Events.ClientReady, () => {
  console.log(`🤖 Mass Messaging Bot logged in as ${client.user.tag}`);
  console.log(`🏠 Connected to guild: ${client.guilds.cache.first()?.name || 'Unknown'}`);
});

// Error handling
client.on('error', error => {
  console.error('❌ Discord client error:', error);
});

process.on('unhandledRejection', error => {
  console.error('❌ Unhandled promise rejection:', error);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down Mass Messaging Bot...');
  isMessaging = false;
  client.destroy();
  process.exit(0);
});

// Start API server
app.listen(PORT, () => {
  console.log(`🚀 Mass Messaging Bot API server running on port ${PORT}`);
  
  // Start Discord bot
  console.log('🚀 Starting Discord bot...');
  client.login(DISCORD_TOKEN).catch(error => {
    console.error('❌ Failed to login to Discord:', error);
    process.exit(1);
  });
});

