const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Store bot instance globally (will be set when bot starts)
let botInstance = null;

// Set bot instance
const setBotInstance = (bot) => {
  botInstance = bot;
};

// API Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'online', 
    bot: botInstance ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Status endpoint for dashboard
app.get('/api/status', (req, res) => {
  res.json({ 
    status: 'online', 
    bot: botInstance ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Send embed to Discord
app.post('/api/send-embed', async (req, res) => {
  try {
    const { channelId, embed } = req.body;
    
    if (!botInstance) {
      return res.status(503).json({ error: 'Bot not connected' });
    }

    const channel = botInstance.channels.cache.get(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    await channel.send({ embeds: [embed] });
    
    res.json({ success: true, message: 'Embed sent successfully' });
  } catch (error) {
    console.error('Error sending embed:', error);
    res.status(500).json({ error: 'Failed to send embed' });
  }
});

// Send announcement
app.post('/api/announce', async (req, res) => {
  try {
    const { title, message, channelId, includeImage, imageUrl } = req.body;
    
    if (!botInstance) {
      return res.status(503).json({ error: 'Bot not connected' });
    }

    const channel = botInstance.channels.cache.get(channelId);
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const { EmbedBuilder } = require('discord.js');
    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(message)
      .setColor(0x8B5CF6)
      .setTimestamp();

    if (includeImage && imageUrl) {
      embed.setImage(imageUrl);
    }

    await channel.send({ embeds: [embed] });
    
    res.json({ success: true, message: 'Announcement sent successfully' });
  } catch (error) {
    console.error('Error sending announcement:', error);
    res.status(500).json({ error: 'Failed to send announcement' });
  }
});

// Moderation actions
app.post('/api/moderate', async (req, res) => {
  try {
    const { action, userId, reason, duration, channelId, amount } = req.body;
    
    if (!botInstance) {
      return res.status(503).json({ error: 'Bot not connected' });
    }

    const guild = botInstance.guilds.cache.first();
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    let result;
    
    switch (action) {
      case 'ban':
        const banMember = await guild.members.fetch(userId);
        await banMember.ban({ reason });
        result = `User ${banMember.user.tag} has been banned`;
        break;
        
      case 'kick':
        const kickMember = await guild.members.fetch(userId);
        await kickMember.kick(reason);
        result = `User ${kickMember.user.tag} has been kicked`;
        break;
        
      case 'mute':
        const muteMember = await guild.members.fetch(userId);
        await muteMember.timeout(duration * 60 * 1000, reason);
        result = `User ${muteMember.user.tag} has been muted for ${duration} minutes`;
        break;
        
      case 'purge':
        const channel = guild.channels.cache.get(channelId);
        const messages = await channel.messages.fetch({ limit: amount });
        await channel.bulkDelete(messages);
        result = `Deleted ${messages.size} messages from ${channel.name}`;
        break;
        
      case 'slowmode':
        const slowChannel = guild.channels.cache.get(channelId);
        await slowChannel.setRateLimitPerUser(duration);
        result = `Set slowmode to ${duration} seconds in ${slowChannel.name}`;
        break;
        
      case 'lock':
        const lockChannel = guild.channels.cache.get(channelId);
        await lockChannel.permissionOverwrites.edit(guild.roles.everyone, {
          SendMessages: false
        });
        result = `Locked ${lockChannel.name}`;
        break;
        
      case 'unlock':
        const unlockChannel = guild.channels.cache.get(channelId);
        await unlockChannel.permissionOverwrites.edit(guild.roles.everyone, {
          SendMessages: null
        });
        result = `Unlocked ${unlockChannel.name}`;
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({ success: true, message: result });
  } catch (error) {
    console.error('Error performing moderation action:', error);
    res.status(500).json({ error: 'Failed to perform moderation action' });
  }
});

// Get server stats
app.get('/api/stats', async (req, res) => {
  try {
    if (!botInstance) {
      return res.status(503).json({ error: 'Bot not connected' });
    }

    const guild = botInstance.guilds.cache.first();
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const stats = {
      totalMembers: guild.memberCount,
      bots: guild.members.cache.filter(member => member.user.bot).size,
      humans: guild.members.cache.filter(member => !member.user.bot).size,
      channels: guild.channels.cache.size,
      roles: guild.roles.cache.size,
      createdAt: guild.createdAt.toISOString(),
      owner: guild.ownerId,
      region: guild.preferredLocale || 'Unknown',
      onlineMembers: guild.members.cache.filter(member => member.presence?.status === 'online').size,
      idleMembers: guild.members.cache.filter(member => member.presence?.status === 'idle').size,
      dndMembers: guild.members.cache.filter(member => member.presence?.status === 'dnd').size,
      offlineMembers: guild.members.cache.filter(member => !member.presence || member.presence.status === 'offline').size
    };

    res.json({ success: true, stats });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Failed to get server stats' });
  }
});

// Get channels
app.get('/api/channels', async (req, res) => {
  try {
    if (!botInstance) {
      return res.status(503).json({ error: 'Bot not connected' });
    }

    const guild = botInstance.guilds.cache.first();
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    const channels = guild.channels.cache
      .filter(channel => channel.type === 0) // Text channels only
      .map(channel => ({
        id: channel.id,
        name: channel.name,
        type: channel.type
      }));

    res.json({ success: true, channels });
  } catch (error) {
    console.error('Error getting channels:', error);
    res.status(500).json({ error: 'Failed to get channels' });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Bot API server running on port ${PORT}`);
});

module.exports = { app, setBotInstance };


