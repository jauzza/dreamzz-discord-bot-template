const { REST, Routes } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');
require('dotenv').config();

const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error('❌ Missing Discord environment variables!');
  process.exit(1);
}

// Define all commands
const commands = [
  // User Commands
  new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify your payment code to get premium access')
    .addStringOption(option =>
      option
        .setName('code')
        .setDescription('Your payment verification code')
        .setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('request')
    .setDescription('🎁 Request new content (paying users only - once per week)')
    .addStringOption(option =>
      option
        .setName('link')
        .setDescription('OnlyFans or other content link')
        .setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('info')
    .setDescription('🎯 Show subscription information and instructions')
    .toJSON(),

  // Admin Commands
  new SlashCommandBuilder()
    .setName('embed')
    .setDescription('📝 Create a custom embed')
    .setDefaultMemberPermissions(0x2000) // Manage Messages permission
    .addStringOption(option =>
      option
        .setName('title')
        .setDescription('Embed title')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('description')
        .setDescription('Embed description')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('color')
        .setDescription('Embed color (hex code like #FF0000)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName('footer')
        .setDescription('Embed footer text')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('announce')
    .setDescription('📢 Send announcement to all channels')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addStringOption(option =>
      option
        .setName('message')
        .setDescription('Announcement message')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('title')
        .setDescription('Announcement title')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('🔨 Ban a user from the server')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('User to ban')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for ban')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('kick')
    .setDescription('👢 Kick a user from the server')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('User to kick')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for kick')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('mute')
    .setDescription('🔇 Mute a user')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('User to mute')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('duration')
        .setDescription('Mute duration (e.g., 1h, 30m, 1d)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for mute')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('warn')
    .setDescription('⚠️ Warn a user')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('User to warn')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for warning')
        .setRequired(false)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('purge')
    .setDescription('🗑️ Delete messages from current channel')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addIntegerOption(option =>
      option
        .setName('amount')
        .setDescription('Number of messages to delete (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('⏱️ Set slowmode for current channel')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .addIntegerOption(option =>
      option
        .setName('seconds')
        .setDescription('Slowmode delay in seconds (0-21600)')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(21600)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('lock')
    .setDescription('🔒 Lock current channel')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .toJSON(),

  new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('🔓 Unlock current channel')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .toJSON(),

  new SlashCommandBuilder()
    .setName('stats')
    .setDescription('📊 Show server statistics')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .toJSON(),

  new SlashCommandBuilder()
    .setName('showoffline')
    .setDescription('👁️ Make all offline members visible in member list')
    .setDefaultMemberPermissions(0x8) // Administrator permission
    .toJSON()
];

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
  
  try {
    console.log('🔄 Started refreshing application (/) commands.');
    
    // Clear all existing commands first
    console.log('🗑️ Clearing existing commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: [] }
    );
    
    // Register new commands
    console.log('📝 Registering new commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );
    
    console.log(`✅ Successfully reloaded ${commands.length} application (/) commands.`);
    console.log('📋 Commands registered:');
    commands.forEach(cmd => {
      console.log(`  - /${cmd.name}: ${cmd.description}`);
    });
    
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
}

registerCommands();
