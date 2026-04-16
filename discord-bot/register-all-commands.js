const { REST, Routes } = require('discord.js');
require('dotenv').config();

const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;
const TOKEN = process.env.DISCORD_BOT_TOKEN;

if (!CLIENT_ID || !GUILD_ID || !TOKEN) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const rest = new REST().setToken(TOKEN);

const commands = [
  // User Commands
  {
    name: 'verify',
    description: '🎉 VERIFY PAYMENT - Get Premium Access',
    options: [
      {
        name: 'code',
        description: 'Enter your payment verification code',
        type: 3, // STRING
        required: true,
      },
    ],
    default_member_permissions: null,
  },
  {
    name: 'request',
    description: '🎟️ Request new content (paying users only - once per week)',
    options: [
      {
        name: 'link',
        description: 'OnlyFans or other content link',
        type: 3, // STRING
        required: true,
      },
    ],
    default_member_permissions: null,
  },
  // Admin Moderation Commands
  {
    name: 'ban',
    description: '🔨 Ban a user from the server',
    options: [
      {
        name: 'user',
        description: 'User to ban',
        type: 6, // USER
        required: true,
      },
      {
        name: 'reason',
        description: 'Reason for the ban',
        type: 3, // STRING
        required: false,
      },
      {
        name: 'delete_days',
        description: 'Delete messages from the last X days (0-7)',
        type: 4, // INTEGER
        min_value: 0,
        max_value: 7,
        required: false,
      },
    ],
    default_member_permissions: '2', // Ban Members permission
  },
  {
    name: 'kick',
    description: '👢 Kick a user from the server',
    options: [
      {
        name: 'user',
        description: 'User to kick',
        type: 6, // USER
        required: true,
      },
      {
        name: 'reason',
        description: 'Reason for the kick',
        type: 3, // STRING
        required: false,
      },
    ],
    default_member_permissions: '2', // Kick Members permission
  },
  {
    name: 'mute',
    description: '🔇 Mute a user (timeout)',
    options: [
      {
        name: 'user',
        description: 'User to mute',
        type: 6, // USER
        required: true,
      },
      {
        name: 'duration',
        description: 'Duration in minutes',
        type: 4, // INTEGER
        min_value: 1,
        max_value: 40320, // 28 days max
        required: true,
      },
      {
        name: 'reason',
        description: 'Reason for the mute',
        type: 3, // STRING
        required: false,
      },
    ],
    default_member_permissions: '16', // Moderate Members permission
  },
  {
    name: 'warn',
    description: '⚠️ Warn a user',
    options: [
      {
        name: 'user',
        description: 'User to warn',
        type: 6, // USER
        required: true,
      },
      {
        name: 'reason',
        description: 'Reason for the warning',
        type: 3, // STRING
        required: true,
      },
    ],
    default_member_permissions: '16', // Moderate Members permission
  },
  {
    name: 'purge',
    description: '🗑️ Delete multiple messages',
    options: [
      {
        name: 'amount',
        description: 'Number of messages to delete (1-100)',
        type: 4, // INTEGER
        min_value: 1,
        max_value: 100,
        required: true,
      },
      {
        name: 'user',
        description: 'Only delete messages from this user',
        type: 6, // USER
        required: false,
      },
    ],
    default_member_permissions: '8192', // Manage Messages permission
  },
  {
    name: 'slowmode',
    description: '⏱️ Set channel slowmode',
    options: [
      {
        name: 'seconds',
        description: 'Slowmode in seconds (0-21600)',
        type: 4, // INTEGER
        min_value: 0,
        max_value: 21600, // 6 hours max
        required: true,
      },
    ],
    default_member_permissions: '16', // Manage Channels permission
  },
  {
    name: 'lock',
    description: '🔒 Lock a channel',
    options: [
      {
        name: 'channel',
        description: 'Channel to lock (current channel if not specified)',
        type: 7, // CHANNEL
        required: false,
      },
    ],
    default_member_permissions: '16', // Manage Channels permission
  },
  {
    name: 'unlock',
    description: '🔓 Unlock a channel',
    options: [
      {
        name: 'channel',
        description: 'Channel to unlock (current channel if not specified)',
        type: 7, // CHANNEL
        required: false,
      },
    ],
    default_member_permissions: '16', // Manage Channels permission
  },
  // Admin Utility Commands
  {
    name: 'embed',
    description: '📝 Create a custom embed',
    options: [
      {
        name: 'title',
        description: 'Embed title',
        type: 3, // STRING
        required: true,
      },
      {
        name: 'description',
        description: 'Embed description',
        type: 3, // STRING
        required: true,
      },
      {
        name: 'color',
        description: 'Embed color (hex code like #FF0000)',
        type: 3, // STRING
        required: false,
      },
      {
        name: 'footer',
        description: 'Embed footer text',
        type: 3, // STRING
        required: false,
      },
    ],
    default_member_permissions: '32', // Manage Messages permission
  },
  {
    name: 'announce',
    description: '📢 Send announcement to all channels',
    options: [
      {
        name: 'message',
        description: 'Announcement message',
        type: 3, // STRING
        required: true,
      },
      {
        name: 'title',
        description: 'Announcement title',
        type: 3, // STRING
        required: false,
      },
    ],
    default_member_permissions: '8', // Administrator permission
  },
  {
    name: 'stats',
    description: '📊 Show server statistics',
    default_member_permissions: '8', // Administrator permission
  },
  {
    name: 'showoffline',
    description: '👁️ Make all offline members visible in member list',
    default_member_permissions: '8', // Administrator permission
  },
];

(async () => {
  try {
    console.log('🔄 Registering ALL commands...');
    
    // Clear all commands first
    console.log('🗑️ Clearing all existing commands...');
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: [] });
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: [] });
    
    // Register all commands as guild commands
    console.log('📋 Registering all commands as guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    
    console.log('✅ All commands registered successfully!');
    console.log('\n📋 Available commands:');
    console.log('👤 User Commands:');
    console.log('   - /verify (payment verification)');
    console.log('   - /request (content requests)');
    console.log('\n👑 Admin Commands:');
    console.log('   - /ban (ban users)');
    console.log('   - /kick (kick users)');
    console.log('   - /mute (mute users)');
    console.log('   - /warn (warn users)');
    console.log('   - /purge (delete messages)');
    console.log('   - /slowmode (set slowmode)');
    console.log('   - /lock (lock channels)');
    console.log('   - /unlock (unlock channels)');
    console.log('   - /embed (create embeds)');
    console.log('   - /announce (send announcements)');
    console.log('   - /stats (server statistics)');
    console.log('   - /showoffline (make offline members visible)');
    
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
})();
