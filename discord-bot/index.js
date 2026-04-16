const { Client, GatewayIntentBits, Events, SlashCommandBuilder, REST, Routes, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { createClient } = require('@supabase/supabase-js');
const { setBotInstance } = require('./api/server');
require('dotenv').config();

// Discord bot configuration
const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// Role IDs - Update these with your actual Discord server role IDs
const MONTHLY_ROLE_ID = process.env.DISCORD_MONTHLY_ROLE_ID;
const LIFETIME_ROLE_ID = process.env.DISCORD_LIFETIME_ROLE_ID;
const AUTO_ROLE_ID = process.env.DISCORD_AUTO_ROLE_ID || '1402044030019309721'; // Auto-assign role for new members

// Special affiliate with 3-for-1 conversion rule
const SPECIAL_AFFILIATE_CODE = 'dYgjezvXCA'; // Only this affiliate gets the 3-for-1 rule

// Second special affiliate with 1-for-1 rule (first conversion to platform, second to affiliate)
const SECOND_SPECIAL_AFFILIATE_CODE = 'PsAEr5aBRS'; // This affiliate gets 1-for-1 rule
const SECOND_SPECIAL_AFFILIATE_USER_ID = '1431711353827102770'; // User ID for fallback tracking

// Emergency: Block new joins (set to true to temporarily stop all new joins)
const EMERGENCY_JOIN_BLOCK = false; // Set to false to allow joins again

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Create Supabase client for bot
const supabase = createClient(supabaseUrl, supabaseKey);

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID || !MONTHLY_ROLE_ID || !LIFETIME_ROLE_ID) {
  console.error('❌ Missing Discord environment variables!');
  console.error('Please set DISCORD_BOT_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID, DISCORD_MONTHLY_ROLE_ID, and DISCORD_LIFETIME_ROLE_ID in your .env file');
  process.exit(1);
}

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file');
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

// Command definitions
const verifyCommand = new SlashCommandBuilder()
  .setName('verify')
  .setDescription('Verify your payment code to get premium access')
  .addStringOption(option =>
    option
      .setName('code')
      .setDescription('Your payment verification code')
      .setRequired(true)
  );

const requestCommand = new SlashCommandBuilder()
  .setName('request')
  .setDescription('🎟️ Request new content (paying users only - once per week)')
  .addStringOption(option =>
    option
      .setName('link')
      .setDescription('OnlyFans or other content link')
      .setRequired(true)
  );

// Admin Moderation Commands
const banCommand = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('🔨 Ban a user from the server')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to ban')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the ban')
      .setRequired(false)
  )
  .addIntegerOption(option =>
    option
      .setName('delete_days')
      .setDescription('Delete messages from the last X days (0-7)')
      .setMinValue(0)
      .setMaxValue(7)
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x2); // Ban Members permission

const kickCommand = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('👢 Kick a user from the server')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to kick')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the kick')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x2); // Kick Members permission

const muteCommand = new SlashCommandBuilder()
  .setName('mute')
  .setDescription('🔇 Mute a user (timeout)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to mute')
      .setRequired(true)
  )
  .addIntegerOption(option =>
    option
      .setName('duration')
      .setDescription('Duration in minutes')
      .setMinValue(1)
      .setMaxValue(40320) // 28 days max
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the mute')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x10); // Moderate Members permission

const warnCommand = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('⚠️ Warn a user')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to warn')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for the warning')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(0x10); // Moderate Members permission

const purgeCommand = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('🗑️ Delete multiple messages')
  .addIntegerOption(option =>
    option
      .setName('amount')
      .setDescription('Number of messages to delete (1-100)')
      .setMinValue(1)
      .setMaxValue(100)
      .setRequired(true)
  )
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('Only delete messages from this user')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x2000); // Manage Messages permission

const slowmodeCommand = new SlashCommandBuilder()
  .setName('slowmode')
  .setDescription('⏱️ Set channel slowmode')
  .addIntegerOption(option =>
    option
      .setName('seconds')
      .setDescription('Slowmode in seconds (0-21600)')
      .setMinValue(0)
      .setMaxValue(21600) // 6 hours max
      .setRequired(true)
  )
  .setDefaultMemberPermissions(0x10); // Manage Channels permission

const lockCommand = new SlashCommandBuilder()
  .setName('lock')
  .setDescription('🔒 Lock a channel')
  .addChannelOption(option =>
    option
      .setName('channel')
      .setDescription('Channel to lock (current channel if not specified)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x10); // Manage Channels permission

const unlockCommand = new SlashCommandBuilder()
  .setName('unlock')
  .setDescription('🔓 Unlock a channel')
  .addChannelOption(option =>
    option
      .setName('channel')
      .setDescription('Channel to unlock (current channel if not specified)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x10); // Manage Channels permission

// Admin Utility Commands
const embedCommand = new SlashCommandBuilder()
  .setName('embed')
  .setDescription('📝 Create a custom embed')
  .setDefaultMemberPermissions(0x2000) // Manage Messages permission
  .addSubcommand(subcommand =>
    subcommand
      .setName('simple')
      .setDescription('Create embed with simple options')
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
  )
  .addSubcommand(subcommand =>
    subcommand
      .setName('json')
      .setDescription('Create embed from JSON')
      .addStringOption(option =>
        option
          .setName('json')
          .setDescription('JSON object for the embed')
          .setRequired(true)
      )
  );

const announceCommand = new SlashCommandBuilder()
  .setName('announce')
  .setDescription('📢 Send announcement to all channels')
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
  .setDefaultMemberPermissions(0x8); // Administrator permission

const statsCommand = new SlashCommandBuilder()
  .setName('stats')
  .setDescription('📊 Show server statistics')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const showofflineCommand = new SlashCommandBuilder()
  .setName('showoffline')
  .setDescription('👁️ Make all offline members visible in member list')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const infoCommand = new SlashCommandBuilder()
  .setName('info')
  .setDescription('🎯 Show subscription information and instructions');

const syncCommand = new SlashCommandBuilder()
  .setName('sync')
  .setDescription('🔄 Sync user roles with database (Admin only)')
  .setDefaultMemberPermissions(0x8) // Administrator permission
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to sync')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('type')
      .setDescription('Type of verification to add')
      .setRequired(true)
      .addChoices(
        { name: 'Monthly', value: 'monthly' },
        { name: 'Lifetime', value: 'lifetime' }
      )
  );

const reviewCommand = new SlashCommandBuilder()
  .setName('review')
  .setDescription('⭐ Leave a review for our service')
  .addStringOption(option =>
    option
      .setName('rating')
      .setDescription('Your rating (1-5 stars)')
      .setRequired(true)
      .addChoices(
        { name: '⭐ 1 Star', value: '1' },
        { name: '⭐⭐ 2 Stars', value: '2' },
        { name: '⭐⭐⭐ 3 Stars', value: '3' },
        { name: '⭐⭐⭐⭐ 4 Stars', value: '4' },
        { name: '⭐⭐⭐⭐⭐ 5 Stars', value: '5' }
      )
  )
  .addStringOption(option =>
    option
      .setName('review')
      .setDescription('Your review message')
      .setRequired(true)
      .setMaxLength(1000)
  );

const pollCommand = new SlashCommandBuilder()
  .setName('poll')
  .setDescription('📊 Create a poll with multiple options')
  .addStringOption(option =>
    option
      .setName('question')
      .setDescription('The poll question')
      .setRequired(true)
      .setMaxLength(200)
  )
  .addStringOption(option =>
    option
      .setName('option1')
      .setDescription('First option')
      .setRequired(true)
      .setMaxLength(100)
  )
  .addStringOption(option =>
    option
      .setName('option2')
      .setDescription('Second option')
      .setRequired(true)
      .setMaxLength(100)
  )
  .addStringOption(option =>
    option
      .setName('option3')
      .setDescription('Third option (optional)')
      .setRequired(false)
      .setMaxLength(100)
  )
  .addStringOption(option =>
    option
      .setName('option4')
      .setDescription('Fourth option (optional)')
      .setRequired(false)
      .setMaxLength(100)
  )
  .addStringOption(option =>
    option
      .setName('option5')
      .setDescription('Fifth option (optional)')
      .setRequired(false)
      .setMaxLength(100)
  )
  .addIntegerOption(option =>
    option
      .setName('duration')
      .setDescription('Poll duration in minutes (default: 60)')
      .setMinValue(1)
      .setMaxValue(10080) // 7 days max
      .setRequired(false)
  );

const uploadCommand = new SlashCommandBuilder()
  .setName('upload')
  .setDescription('📁 Upload media files (Admin only)')
  .addAttachmentOption(option =>
    option
      .setName('file')
      .setDescription('File to upload')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('description')
      .setDescription('Description for the uploaded file')
      .setRequired(false)
  )
  .addChannelOption(option =>
    option
      .setName('channel')
      .setDescription('Channel to upload to (current channel if not specified)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

// Support system commands
const supportCommand = new SlashCommandBuilder()
  .setName('support')
  .setDescription('🎫 Create a support ticket');

const helpCommand = new SlashCommandBuilder()
  .setName('help')
  .setDescription('🆘 Add user to support chat (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to add to support chat')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const resolveCommand = new SlashCommandBuilder()
  .setName('resolve')
  .setDescription('✅ Resolve support ticket and remove user from support chat (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to remove from support chat')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for resolution (optional)')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

// Gambling system commands
const walletCommand = new SlashCommandBuilder()
  .setName('wallet')
  .setDescription('💰 Check your wallet balance');

const minesCommand = new SlashCommandBuilder()
  .setName('mines')
  .setDescription('💣 Play the mines gambling game')
  .addIntegerOption(option =>
    option
      .setName('bet')
      .setDescription('Amount to bet')
      .setRequired(true)
      .setMinValue(1)
  )
  .addIntegerOption(option =>
    option
      .setName('mines')
      .setDescription('Number of mines (1-24)')
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(24)
  );

const blackjackCommand = new SlashCommandBuilder()
  .setName('blackjack')
  .setDescription('🃏 Play blackjack')
  .addIntegerOption(option =>
    option
      .setName('bet')
      .setDescription('Amount to bet')
      .setRequired(true)
      .setMinValue(1)
  );

const addmoneyCommand = new SlashCommandBuilder()
  .setName('addmoney')
  .setDescription('💰 Add money to user wallet (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to add money to')
      .setRequired(true)
  )
  .addIntegerOption(option =>
    option
      .setName('amount')
      .setDescription('Amount to add')
      .setRequired(true)
      .setMinValue(1)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

// Affiliate system commands
const linkCommand = new SlashCommandBuilder()
  .setName('link')
  .setDescription('🔗 Generate your affiliate link');

const joinsCommand = new SlashCommandBuilder()
  .setName('joins')
  .setDescription('📊 Check your affiliate joins and conversions');

const payoutsCommand = new SlashCommandBuilder()
  .setName('payouts')
  .setDescription('💰 Check affiliate payouts (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to check payouts for')
      .setRequired(false)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const refreshCommand = new SlashCommandBuilder()
  .setName('refresh')
  .setDescription('🔄 Refresh threads to prevent them from disappearing (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const timerCommand = new SlashCommandBuilder()
  .setName('timer')
  .setDescription('⏰ Show the global countdown timer')
  .setDefaultMemberPermissions(0x0); // Everyone can use

const preferencePollCommand = new SlashCommandBuilder()
  .setName('preference-poll')
  .setDescription('Create a preference poll with custom options')
  .addIntegerOption(option =>
    option
      .setName('duration')
      .setDescription('Poll duration in minutes (default: 1440 = 24 hours)')
      .setMinValue(1)
      .setMaxValue(10080) // 7 days max
      .setRequired(false)
  );

const convertCommand = new SlashCommandBuilder()
  .setName('convert')
  .setDescription('Convert an existing member to premium')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to convert')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('plan')
      .setDescription('Subscription plan')
      .setRequired(true)
      .addChoices(
        { name: 'Monthly', value: 'monthly' },
        { name: 'Eternal', value: 'eternal' }
      )
  )
  .addStringOption(option =>
    option
      .setName('affiliate_code')
      .setDescription('Affiliate code to credit this conversion to (optional)')
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for conversion (optional)')
      .setRequired(false)
  );

const massConvertCommand = new SlashCommandBuilder()
  .setName('mass-convert')
  .setDescription('Convert multiple users at once')
  .addStringOption(option =>
    option
      .setName('user_ids')
      .setDescription('Comma-separated list of user IDs to convert')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('plan')
      .setDescription('Subscription plan for all users')
      .setRequired(true)
      .addChoices(
        { name: 'Monthly', value: 'monthly' },
        { name: 'Eternal', value: 'eternal' }
      )
  )
  .addStringOption(option =>
    option
      .setName('reason')
      .setDescription('Reason for mass conversion (optional)')
      .setRequired(false)
  );

const conversionStatsCommand = new SlashCommandBuilder()
  .setName('conversion-stats')
  .setDescription('View detailed conversion statistics')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to check stats for (optional)')
      .setRequired(false)
  );

const leaderboardCommand = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('View conversion leaderboard')
  .addStringOption(option =>
    option
      .setName('period')
      .setDescription('Time period for leaderboard')
      .setRequired(false)
      .addChoices(
        { name: 'Daily', value: 'daily' },
        { name: 'Weekly', value: 'weekly' },
        { name: 'Monthly', value: 'monthly' },
        { name: 'All Time', value: 'alltime' }
      )
  );

const debugCommand = new SlashCommandBuilder()
  .setName('debug-joins')
  .setDescription('Debug affiliate joins data (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const refreshJoinsCommand = new SlashCommandBuilder()
  .setName('refresh-joins')
  .setDescription('Force refresh affiliate join data (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const verifyDbCommand = new SlashCommandBuilder()
  .setName('verify-db')
  .setDescription('Verify database connection and data (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const recalculateStatsCommand = new SlashCommandBuilder()
  .setName('recalculate-stats')
  .setDescription('Recalculate all affiliate stats with correct role IDs (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const syncInvitesCommand = new SlashCommandBuilder()
  .setName('sync-invites')
  .setDescription('Sync Discord invite usage with database (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const backfillJoinsCommand = new SlashCommandBuilder()
  .setName('backfill-joins')
  .setDescription('Backfill missing join data from Discord invite usage (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const checkRolesCommand = new SlashCommandBuilder()
  .setName('check-roles')
  .setDescription('Check what roles users actually have (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const rawConversionsCommand = new SlashCommandBuilder()
  .setName('raw-conversions')
  .setDescription('Show raw conversion data from database per affiliate (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const testConversionsCommand = new SlashCommandBuilder()
  .setName('test-conversions')
  .setDescription('Test conversion detection logic (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const dbQueryCommand = new SlashCommandBuilder()
  .setName('db-query')
  .setDescription('Run custom database queries (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const checkRoleIdsCommand = new SlashCommandBuilder()
  .setName('check-role-ids')
  .setDescription('Check what role IDs are being used for conversion detection (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const createLinkCommand = new SlashCommandBuilder()
  .setName('create-link')
  .setDescription('Create an affiliate link for a specific user (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to create affiliate link for')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const myStatsCommand = new SlashCommandBuilder()
  .setName('my-stats')
  .setDescription('📊 View your personal affiliate statistics and conversions')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User to view stats for (Admin only)')
      .setRequired(false)
  );

const deleteAffiliateCommand = new SlashCommandBuilder()
  .setName('delete-affiliate')
  .setDescription('🗑️ Delete an affiliate link (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User whose affiliate link to delete')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const searchSubscribersCommand = new SlashCommandBuilder()
  .setName('search-subscribers')
  .setDescription('🔍 Search for subscribers by date (Admin only)')
  .addStringOption(option =>
    option
      .setName('date')
      .setDescription('Date to search (format: YYYY-MM-DD, e.g., 2024-10-17)')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('role')
      .setDescription('Role type to search for')
      .setRequired(false)
      .addChoices(
        { name: 'Monthly Subscribers', value: 'monthly' },
        { name: 'Lifetime Subscribers', value: 'lifetime' },
        { name: 'Both', value: 'both' }
      )
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const changeNumbersCommand = new SlashCommandBuilder()
  .setName('change-numbers')
  .setDescription('🔢 Change affiliate numbers for a user (Admin only)')
  .addUserOption(option =>
    option
      .setName('user')
      .setDescription('User whose numbers to change')
      .setRequired(true)
  )
  .addIntegerOption(option =>
    option
      .setName('joins')
      .setDescription('New number of joins (use -1 to reset to real count)')
      .setRequired(true)
      .setMinValue(-1)
  )
  .addIntegerOption(option =>
    option
      .setName('conversions')
      .setDescription('New number of total conversions (use -1 to reset to real count)')
      .setRequired(true)
      .setMinValue(-1)
  )
  .setDefaultMemberPermissions(0x8); // Administrator permission

const hiddenSalesCommand = new SlashCommandBuilder()
  .setName('hidden-sales')
  .setDescription('🔍 View hidden sales for special affiliates (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

const uploadingCommand = new SlashCommandBuilder()
  .setName('uploading')
  .setDescription('📤 Lock channel and show uploading status (Admin only)')
  .setDefaultMemberPermissions(0x8); // Administrator permission

// Register slash command
async function registerCommands() {
  try {
    const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
    
    console.log('🔄 Started refreshing application (/) commands.');
    
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { 
        body: [
          verifyCommand.toJSON(), 
          requestCommand.toJSON(),
          banCommand.toJSON(),
          kickCommand.toJSON(),
          muteCommand.toJSON(),
          warnCommand.toJSON(),
          purgeCommand.toJSON(),
          slowmodeCommand.toJSON(),
          lockCommand.toJSON(),
          unlockCommand.toJSON(),
          embedCommand.toJSON(),
          announceCommand.toJSON(),
          statsCommand.toJSON(),
          showofflineCommand.toJSON(),
          infoCommand.toJSON(),
          syncCommand.toJSON(),
          reviewCommand.toJSON(),
          pollCommand.toJSON(),
          uploadCommand.toJSON(),
          supportCommand.toJSON(),
          helpCommand.toJSON(),
          resolveCommand.toJSON(),
          walletCommand.toJSON(),
          minesCommand.toJSON(),
          blackjackCommand.toJSON(),
          addmoneyCommand.toJSON(),
          linkCommand.toJSON(),
          joinsCommand.toJSON(),
          payoutsCommand.toJSON(),
          refreshCommand.toJSON(),
          timerCommand.toJSON(),
          preferencePollCommand.toJSON(),
          convertCommand.toJSON(),
          massConvertCommand.toJSON(),
          conversionStatsCommand.toJSON(),
          leaderboardCommand.toJSON(),
          debugCommand.toJSON(),
          refreshJoinsCommand.toJSON(),
          verifyDbCommand.toJSON(),
          recalculateStatsCommand.toJSON(),
          syncInvitesCommand.toJSON(),
          backfillJoinsCommand.toJSON(),
          checkRolesCommand.toJSON(),
          rawConversionsCommand.toJSON(),
          testConversionsCommand.toJSON(),
          dbQueryCommand.toJSON(),
          checkRoleIdsCommand.toJSON(),
          createLinkCommand.toJSON(),
          myStatsCommand.toJSON(),
          deleteAffiliateCommand.toJSON(),
          searchSubscribersCommand.toJSON(),
          changeNumbersCommand.toJSON(),
          hiddenSalesCommand.toJSON(),
          uploadingCommand.toJSON()
        ] 
      },
    );
    
    console.log('✅ Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
}

// Handle slash command interactions
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'verify') {
    await handleVerifyCommand(interaction);
  } else if (interaction.commandName === 'request') {
    await handleRequestCommand(interaction);
  } else if (interaction.commandName === 'ban') {
    await handleBanCommand(interaction);
  } else if (interaction.commandName === 'kick') {
    await handleKickCommand(interaction);
  } else if (interaction.commandName === 'mute') {
    await handleMuteCommand(interaction);
  } else if (interaction.commandName === 'warn') {
    await handleWarnCommand(interaction);
  } else if (interaction.commandName === 'purge') {
    await handlePurgeCommand(interaction);
  } else if (interaction.commandName === 'slowmode') {
    await handleSlowmodeCommand(interaction);
  } else if (interaction.commandName === 'lock') {
    await handleLockCommand(interaction);
  } else if (interaction.commandName === 'unlock') {
    await handleUnlockCommand(interaction);
  } else if (interaction.commandName === 'embed') {
    await handleEmbedCommand(interaction);
  } else if (interaction.commandName === 'announce') {
    await handleAnnounceCommand(interaction);
  } else if (interaction.commandName === 'stats') {
    await handleStatsCommand(interaction);
  } else if (interaction.commandName === 'showoffline') {
    await handleShowofflineCommand(interaction);
  } else if (interaction.commandName === 'info') {
    await handleInfoCommand(interaction);
  } else if (interaction.commandName === 'sync') {
    await handleSyncCommand(interaction);
  } else if (interaction.commandName === 'review') {
    await handleReviewCommand(interaction);
  } else if (interaction.commandName === 'poll') {
    await handlePollCommand(interaction);
  } else if (interaction.commandName === 'upload') {
    await handleUploadCommand(interaction);
  } else if (interaction.commandName === 'support') {
    await handleSupportCommand(interaction);
  } else if (interaction.commandName === 'help') {
    await handleHelpCommand(interaction);
  } else if (interaction.commandName === 'resolve') {
    await handleResolveCommand(interaction);
  } else if (interaction.commandName === 'wallet') {
    await handleWalletCommand(interaction);
  } else if (interaction.commandName === 'mines') {
    await handleMinesCommand(interaction);
  } else if (interaction.commandName === 'blackjack') {
    await handleBlackjackCommand(interaction);
  } else if (interaction.commandName === 'addmoney') {
    await handleAddmoneyCommand(interaction);
    } else if (interaction.commandName === 'link') {
      await handleLinkCommand(interaction);
    } else if (interaction.commandName === 'joins') {
      await handleJoinsCommand(interaction);
    } else if (interaction.commandName === 'payouts') {
      await handlePayoutsCommand(interaction);
    } else if (interaction.commandName === 'refresh') {
      await handleRefreshCommand(interaction);
    } else if (interaction.commandName === 'timer') {
      await handleTimerCommand(interaction);
    } else if (interaction.commandName === 'preference-poll') {
      await handlePreferencePollCommand(interaction);
    } else if (interaction.commandName === 'convert') {
      await handleConvertCommand(interaction);
    } else if (interaction.commandName === 'mass-convert') {
      await handleMassConvertCommand(interaction);
    } else if (interaction.commandName === 'conversion-stats') {
      await handleConversionStatsCommand(interaction);
    } else if (interaction.commandName === 'leaderboard') {
      await handleLeaderboardCommand(interaction);
    } else if (interaction.commandName === 'debug-joins') {
      await handleDebugJoinsCommand(interaction);
    } else if (interaction.commandName === 'refresh-joins') {
      await handleRefreshJoinsCommand(interaction);
    } else if (interaction.commandName === 'verify-db') {
      await handleVerifyDbCommand(interaction);
    } else if (interaction.commandName === 'recalculate-stats') {
      await handleRecalculateStatsCommand(interaction);
    } else if (interaction.commandName === 'sync-invites') {
      await handleSyncInvitesCommand(interaction);
    } else if (interaction.commandName === 'backfill-joins') {
      await handleBackfillJoinsCommand(interaction);
    } else if (interaction.commandName === 'check-roles') {
      await handleCheckRolesCommand(interaction);
    } else if (interaction.commandName === 'raw-conversions') {
      await handleRawConversionsCommand(interaction);
    } else if (interaction.commandName === 'test-conversions') {
      await handleTestConversionsCommand(interaction);
    } else if (interaction.commandName === 'db-query') {
      await handleDbQueryCommand(interaction);
    } else if (interaction.commandName === 'check-role-ids') {
      await handleCheckRoleIdsCommand(interaction);
    } else if (interaction.commandName === 'create-link') {
      await handleCreateLinkCommand(interaction);
    } else if (interaction.commandName === 'my-stats') {
      await handleMyStatsCommand(interaction);
    } else if (interaction.commandName === 'delete-affiliate') {
      await handleDeleteAffiliateCommand(interaction);
    } else if (interaction.commandName === 'search-subscribers') {
      await handleSearchSubscribersCommand(interaction);
    } else if (interaction.commandName === 'change-numbers') {
      await handleChangeNumbersCommand(interaction);
    } else if (interaction.commandName === 'hidden-sales') {
      await handleHiddenSalesCommand(interaction);
    } else if (interaction.commandName === 'uploading') {
      await handleUploadingCommand(interaction);
  }
});

// Handle button interactions
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId.startsWith('support_add_')) {
    await handleSupportButton(interaction);
  } else if (interaction.customId.startsWith('mines_')) {
    await handleMinesButton(interaction);
  } else if (interaction.customId.startsWith('preference_poll_')) {
    await handlePreferencePollButton(interaction);
  } else if (interaction.customId === 'upload_done') {
    await handleUploadDoneButton(interaction);
  }
});

// Track sent welcome messages to prevent duplicates
const sentWelcomeMessages = new Set();

// Verify channel ID for auto-moderation
const VERIFY_CHANNEL_ID = process.env.DISCORD_VERIFY_CHANNEL_ID || '1420211293540847657';

// Review channel ID
const REVIEW_CHANNEL_ID = process.env.DISCORD_REVIEW_CHANNEL_ID || '1417617525356626022';

// Support system channel IDs
const SUPPORT_CHANNEL_ID = '1425990452993196043'; // Support tickets channel
const SUPPORT_CHAT_ID = '1422347199127486574'; // Direct support chat
const LOG_CHANNEL_ID = '1425981627242254488'; // Bot logs channel

// Affiliate system channel IDs
const AFFILIATE_TRACKING_CHANNEL_ID = '1426234766491127848';
const AFFILIATE_ROLE_ID = '1426576752645378180'; // Role required to generate links
const CONVERSION_ROLE_1 = '1417346289615507530'; // Conversion role 1
const CONVERSION_ROLE_2 = '1417345622989869158'; // Conversion role 2 // Affiliate tracking channel

// Thread refresh channels
const THREAD_REFRESH_CHANNEL_1 = '1417616938804187186';
const THREAD_REFRESH_CHANNEL_2 = '1417355534805368904';


// Handle new member joins
client.on(Events.GuildMemberAdd, async member => {
  try {
    // EMERGENCY BLOCK: Stop all new joins if enabled
    if (EMERGENCY_JOIN_BLOCK) {
      console.log(`🚫 EMERGENCY BLOCK: User ${member.user.tag} (${member.user.id}) tried to join but joins are blocked!`);
      
      // Kick the member immediately
      try {
        await member.kick('Emergency: Joins temporarily disabled');
        console.log(`✅ Kicked ${member.user.tag} (${member.user.id}) due to emergency block`);
        
        // Log to admin channel
        const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
        if (trackingChannel) {
          const { EmbedBuilder } = require('discord.js');
          const blockEmbed = new EmbedBuilder()
            .setColor(0xFF0000) // Red
            .setTitle('🚫 EMERGENCY JOIN BLOCK')
            .setDescription(`**User blocked:** ${member.user.tag} (${member.user.id})\n**Reason:** Joins temporarily disabled due to attack`)
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp();
          
          await trackingChannel.send({ embeds: [blockEmbed] });
        }
      } catch (kickError) {
        console.error(`❌ Error kicking ${member.user.tag}:`, kickError);
      }
      
      return; // Stop processing this join
    }
    
    // Assign auto-role to new member
    try {
      await member.roles.add(AUTO_ROLE_ID);
      console.log(`✅ Auto-role assigned to ${member.user.username} (${member.user.id})`);
    } catch (roleError) {
      console.error(`❌ Error assigning auto-role to ${member.user.username}:`, roleError);
    }

    // Check for affiliate tracking
    try {
      // Get all affiliate invites from database
      const { data: affiliateLinks, error: fetchError } = await supabase
        .from('affiliate_links')
        .select('user_id, invite_code, uses');
      
      if (affiliateLinks && !fetchError) {
        // Fetch current Discord invites
        const discordInvites = await member.guild.invites.fetch();
        
        // Compare usage counts to find which invite was used
        for (const affiliateLink of affiliateLinks) {
          const discordInvite = discordInvites.get(affiliateLink.invite_code);
          
          if (discordInvite && discordInvite.uses > affiliateLink.uses) {
            // This invite was used! Update the usage count and track the join
            await supabase
              .from('affiliate_links')
              .update({ uses: discordInvite.uses })
              .eq('invite_code', affiliateLink.invite_code);
            
            // Track the affiliate join
            await trackAffiliateJoin(member, affiliateLink.invite_code);
            
            // Check for conversion after a delay (to allow role assignment)
            setTimeout(async () => {
              try {
                const updatedMember = await member.guild.members.fetch(member.id);
                if (updatedMember.roles.cache.has(MONTHLY_ROLE_ID) || updatedMember.roles.cache.has(LIFETIME_ROLE_ID)) {
                  // This is a conversion! Update the tracking channel
                  const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
                  if (trackingChannel) {
                    const { EmbedBuilder } = require('discord.js');
                    const conversionEmbed = new EmbedBuilder()
                      .setColor(0xFFD700) // Gold color for conversions
                      .setTitle('💰 CONVERSION!')
                      .setDescription(`**${member.user.tag}** converted after joining through **${affiliateLink.user_id}**'s invite!`)
                      .addFields(
                        { name: '👤 Converted Member', value: `${member.user.tag} (${member.user.id})`, inline: true },
                        { name: '🔗 Affiliate', value: `<@${affiliateLink.user_id}>`, inline: true },
                        { name: '💎 Conversion', value: '✅ Paid Plan', inline: true }
                      )
                      .setThumbnail(member.user.displayAvatarURL())
                      .setTimestamp();

                    await trackingChannel.send({ embeds: [conversionEmbed] });
                  }
                }
              } catch (error) {
                console.error('❌ Error checking conversion:', error);
              }
            }, 5000); // Check after 5 seconds
            
            break; // Only track one affiliate per join
          }
        }
      }
    } catch (affiliateError) {
      console.error(`❌ Error tracking affiliate for ${member.user.username}:`, affiliateError);
    }

    // Prevent duplicate welcome messages
    const memberKey = `${member.guild.id}-${member.user.id}`;
    if (sentWelcomeMessages.has(memberKey)) {
      console.log(`⚠️ Welcome message already sent for ${member.user.username}, skipping...`);
      return;
    }

    const welcomeChannelId = process.env.DISCORD_WELCOME_CHANNEL_ID || '1417466073544130630'; // Your welcome channel ID
    const welcomeChannel = member.guild.channels.cache.get(welcomeChannelId);
    
    if (!welcomeChannel) {
      console.log('❌ Welcome channel not found');
      return;
    }

    // Get member count
    const memberCount = member.guild.memberCount;
    
    // Create beautiful welcome embed
    const { EmbedBuilder } = require('discord.js');
    
    const welcomeEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6) // Purple color like the welcome card
      .setTitle('Welcome to The House!🎉')
      .setDescription(`Hey ${member.user}, we're glad you're here!`)
      .addFields(
        { name: '**Username**', value: member.user.username, inline: true },
        { name: '**Member #**', value: memberCount.toString(), inline: true }
      )
      .setFooter({ text: 'Make yourself at home ✨ • ' + new Date().toLocaleDateString('en-GB') + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 })) // User's profile picture
      .setTimestamp();

    await welcomeChannel.send({ embeds: [welcomeEmbed] });
    
    // Mark as sent to prevent duplicates
    sentWelcomeMessages.add(memberKey);
    
    console.log(`🎉 Welcome message sent for ${member.user.username} (${member.user.id})`);
    
    // Send private discount message after 10 seconds
    // TEMPORARILY DISABLED DUE TO SPAM FLAGGING
    // setTimeout(async () => {
    //   try {
    //     await sendPrivateDiscountMessage(member);
    //   } catch (dmError) {
    //     console.error(`❌ Error sending private message to ${member.user.username}:`, dmError);
    //   }
    // }, 10000); // 10 seconds delay
    
  } catch (error) {
    console.error('❌ Error in new member handler:', error);
  }
});

// Function to send private discount message to new members
async function sendPrivateDiscountMessage(member) {
  try {
    const { EmbedBuilder } = require('discord.js');
    
    const discountEmbed = new EmbedBuilder()
      .setAuthor({
        name: "𝑷𝑯𝑶𝑼𝑺𝑬 𝑽𝐈𝐏",
        url: "https://yourdomain.com/"
      })
      .setTitle("🎉 **Thanks for joining!**")
      .setDescription(`**Wusgood ${member.user.username},**

You're only 1 of 50 people getting this special deal 🎉  
Don't sleep on this — once it's gone, it's gone.

Use the discount code **PLEASURE** to get **15% OFF** on both Monthly and Lifetime subscriptions.

💎 Grab it now at [yourdomain.com](https://yourdomain.com/) before it's gone!`)
      .addFields(
        {
          name: "✦ 𝐌𝐨𝐧𝐭𝐡𝐥𝐲 — Midnight Pass",
          value: "~~$20~~ **$17** (15% OFF)",
          inline: true
        },
        {
          name: "✦ 𝐋𝐢𝐟𝐞𝐭𝐢𝐦𝐞 — Eternal VIP", 
          value: "~~$47~~ **$39.95** (15% OFF)",
          inline: true
        },
        {
          name: "🎟️ **Discount Code**",
          value: "**PLEASURE**",
          inline: false
        }
      )
      .setImage("https://i.pinimg.com/736x/3e/c0/41/3ec0414795becbb2ce5cd01081051b84.jpg")
      .setColor(0x9f00f5)
      .setFooter({
        text: "𝑷𝑳𝑬𝑨𝑺𝑼𝑹𝑬 𝑯𝑶𝑼𝑺𝑬 ★ Limited Time Offer"
      })
      .setTimestamp();

    // Send private message to the user
    await member.send({ embeds: [discountEmbed] });
    
    console.log(`💌 Private discount message sent to ${member.user.username} (${member.user.id})`);
    
  } catch (error) {
    console.error(`❌ Error sending private discount message to ${member.user.username}:`, error);
    // Don't throw the error to prevent it from affecting the main join flow
  }
}

// Handle message events for invite link detection
client.on(Events.MessageCreate, async message => {
  // Ignore bot messages
  if (message.author.bot) return;
  
  // Check for Discord invite links
  const inviteRegex = /(?:https?:\/\/)?(?:www\.)?(?:discord\.(?:gg|io|me|li)|discordapp\.com\/invite)\/[a-zA-Z0-9]+/gi;
  const hasInvite = inviteRegex.test(message.content);
  
  if (hasInvite) {
    try {
      // Delete the message
      await message.delete();
      
      // Send warning message
      const { EmbedBuilder } = require('discord.js');
      const warningEmbed = new EmbedBuilder()
        .setColor(0xFF6B6B) // Red color
        .setTitle('⚠️ Invite Links Not Allowed')
        .setDescription(`**${message.author}, please do not share Discord invite links in this server.**\n\nThis is your only warning. Further violations may result in moderation action.`)
        .setFooter({ text: 'Invite links are prohibited to maintain server security' })
        .setTimestamp();
      
      // Send ephemeral warning (only visible to the user)
      await message.channel.send({ 
        content: `<@${message.author.id}>`,
        embeds: [warningEmbed]
      });
      
      // Log the action
      await logToChannel(`⚠️ Invite link deleted from ${message.author.tag} (${message.author.id}) in ${message.channel.name}`);
      
      console.log(`🗑️ Deleted invite link from ${message.author.tag} in ${message.channel.name}`);
      
    } catch (error) {
      console.error('❌ Error handling invite link:', error);
    }
  }
});

async function handleVerifyCommand(interaction) {
  const code = interaction.options.getString('code');
  const userId = interaction.user.id;
  const guildId = interaction.guildId;

  console.log(`🔐 Verification attempt: User ${interaction.user.username} (${userId}) with code: ${code}`);
  await logToChannel(`🔐 Verification attempt: ${interaction.user.tag} (${userId}) with code: ${code}`);

  try {
    // Check if user already has a premium role
    const member = interaction.member;
    const hasMonthlyRole = member.roles.cache.has(MONTHLY_ROLE_ID);
    const hasLifetimeRole = member.roles.cache.has(LIFETIME_ROLE_ID);

    if (hasMonthlyRole || hasLifetimeRole) {
      await interaction.reply({
        content: '❌ You already have premium access!',
        flags: 64
      });
      console.log(`⚠️ User ${interaction.user.username} already has premium role`);
      return;
    }

    // First, check if user has a recent payment (within last 5 minutes)
    // This handles the case where payment was processed but role assignment failed
    const recentPayment = await checkRecentPayment(userId);
    
    if (recentPayment) {
      console.log(`💰 Found recent payment for user ${interaction.user.username} (${userId}), assigning role directly`);
      
      // Assign role directly based on recent payment
      const roleToAssign = recentPayment.plan === 'monthly' ? MONTHLY_ROLE_ID : LIFETIME_ROLE_ID;
      await member.roles.add(roleToAssign);
      
      // Send success message
      const planName = recentPayment.plan === 'monthly' ? 'Monthly' : 'Lifetime';
      await interaction.reply({
        content: `🎉 **Payment Detected!**\n\n✅ **${planName} subscription activated**\n\nYour recent payment has been processed and your role has been assigned automatically. Welcome to The House VIP!`,
        flags: 64
      });
      
      console.log(`✅ Direct role assignment for user ${interaction.user.username} (${userId}) with ${recentPayment.plan} plan`);
      await logToChannel(`✅ Role assigned: ${interaction.user.tag} (${userId}) - ${recentPayment.plan} plan`);
      
      // Check for affiliate conversion tracking
      await checkAffiliateConversion(userId, member);
      return;
    }

    // Query Supabase for the verification code
    const { data: verificationCode, error } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('code', code)
      .eq('used', false)
      .single();

    if (error || !verificationCode) {
      console.log(`❌ Invalid code attempt: ${code} by user ${interaction.user.username}`);
      await interaction.reply({
        content: '❌ Invalid or expired verification code. Please check your code and try again.',
        flags: 64
      });
      return;
    }

    // Check if code is expired (24 hours)
    const codeAge = Date.now() - new Date(verificationCode.created_at).getTime();
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

    if (codeAge > maxAge) {
      console.log(`⏰ Expired code attempt: ${code} by user ${interaction.user.username}`);
      await interaction.reply({
        content: '❌ This verification code has expired. Please contact support.',
        flags: 64
      });
      return;
    }

    // Mark code as used
    const { error: updateError } = await supabase
      .from('verification_codes')
      .update({ 
        used: true, 
        used_at: new Date().toISOString(),
        used_by: userId
      })
      .eq('id', verificationCode.id);

    if (updateError) {
      console.error('❌ Error marking code as used:', updateError);
      await interaction.reply({
        content: '❌ Error processing verification. Please try again or contact support.',
        flags: 64
      });
      return;
    }

    // Assign appropriate role based on plan
    let roleId;
    let roleName;
    
    if (verificationCode.plan === 'monthly') {
      roleId = MONTHLY_ROLE_ID;
      roleName = 'Monthly Premium';
    } else if (verificationCode.plan === 'lifetime') {
      roleId = LIFETIME_ROLE_ID;
      roleName = 'Lifetime Premium';
    } else {
      console.error(`❌ Invalid plan type: ${verificationCode.plan}`);
      await interaction.reply({
        content: '❌ Invalid plan type. Please contact support.',
        flags: 64
      });
      return;
    }

    // Add role to user
    try {
      await member.roles.add(roleId);
      
      // Check if this user joined through an affiliate link and track conversion
      try {
        const { data: affiliateJoin } = await supabase
          .from('affiliate_joins')
          .select('affiliate_user_id, affiliate_invite_code')
          .eq('joined_user_id', userId)
          .single();

        if (affiliateJoin) {
          // This is a conversion! Apply special rules
          const shouldCount = await shouldCountConversion(affiliateJoin.affiliate_user_id, affiliateJoin.affiliate_invite_code, userId);
          
          // Send conversion notification
          const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
          if (trackingChannel) {
            const { EmbedBuilder } = require('discord.js');
            const conversionEmbed = new EmbedBuilder()
              .setColor(shouldCount ? 0xFFD700 : 0xFF6B6B) // Gold if counted, red if hidden
              .setTitle(shouldCount ? '💰 CONVERSION!' : '🔴 HIDDEN CONVERSION')
              .setDescription(`**${interaction.user.tag}** converted after joining through **${affiliateJoin.affiliate_user_id}**'s invite!`)
              .addFields(
                { name: '👤 Converted Member', value: `${interaction.user.tag} (${userId})`, inline: true },
                { name: '🔗 Affiliate', value: `<@${affiliateJoin.affiliate_user_id}>`, inline: true },
                { name: '💎 Status', value: shouldCount ? '✅ Counted to affiliate' : '❌ Hidden (to platform)', inline: true }
              )
              .setThumbnail(interaction.user.displayAvatarURL())
              .setTimestamp();

            await trackingChannel.send({ embeds: [conversionEmbed] });
          }
          
          console.log(`${shouldCount ? '✅' : '🔴'} Conversion ${shouldCount ? 'counted' : 'hidden'}: ${interaction.user.tag} (${userId}) -> ${affiliateJoin.affiliate_user_id}`);
        }
      } catch (conversionError) {
        console.error('❌ Error tracking conversion:', conversionError);
      }
      
      // Create beautiful embed for verification success
      const { EmbedBuilder } = require('discord.js');
      
      // Calculate expiration date for monthly plans
      let expirationText = 'Unlimited';
      if (verificationCode.plan === 'monthly') {
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 32); // 32 days from now
        expirationText = expirationDate.toLocaleDateString('en-GB') + ', ' + expirationDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      }

      const verificationEmbed = new EmbedBuilder()
        .setColor(0x8B5CF6) // Purple color like the welcome card
        .setTitle('🎉 Subscription Activated!')
        .setDescription(`Hey ${interaction.user}, your premium subscription is now active!`)
        .addFields(
          { name: '**Username**', value: interaction.user.username, inline: true },
          { name: '**Plan**', value: roleName, inline: true },
          { name: '**Status**', value: '✅ Active', inline: true },
          { name: '**Expires**', value: expirationText, inline: true }
        )
        .setFooter({ text: 'Enjoy your premium access ✨ • ' + new Date().toLocaleDateString('en-GB') + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })
        .setThumbnail(process.env.DISCORD_SERVER_LOGO_URL || 'https://cdn.discordapp.com/attachments/1396704538626359358/placeholder.png') // You can replace this with your server's logo
        .setTimestamp();

      await interaction.reply({
        embeds: [verificationEmbed],
        flags: 64
      });

      console.log(`✅ User ${interaction.user.username} (${userId}) verified with ${roleName} role`);
      await logToChannel(`✅ Verification successful: ${interaction.user.tag} (${userId}) - ${roleName} role`);
      
    } catch (roleError) {
      console.error('❌ Error assigning role:', roleError);
      
      // Revert the code usage since role assignment failed
      await supabase
        .from('verification_codes')
        .update({ 
          used: false, 
          used_at: null,
          used_by: null
        })
        .eq('id', verificationCode.id);

      await interaction.reply({
        content: '❌ Error assigning premium role. Please contact support.',
        flags: 64
      });
    }

  } catch (error) {
    console.error('❌ Error in verify command:', error);
    await interaction.reply({
      content: '❌ An unexpected error occurred. Please try again or contact support.',
      flags: 64
    });
  }
}

async function handleRequestCommand(interaction) {
  const link = interaction.options.getString('link');
  const userId = interaction.user.id;
  const guildId = interaction.guildId;

  try {
    // Check if user has premium role
    const member = interaction.guild.members.cache.get(userId);
    if (!member) {
      await interaction.reply({
        content: '❌ Could not find your member information. Please try again.',
        flags: 64
      });
      return;
    }

    const hasMonthlyRole = member.roles.cache.has(MONTHLY_ROLE_ID);
    const hasLifetimeRole = member.roles.cache.has(LIFETIME_ROLE_ID);
    
    if (!hasMonthlyRole && !hasLifetimeRole) {
      await interaction.reply({
        content: '❌ This command is only available for premium users. Please verify your payment first using `/verify`.',
        flags: 64
      });
      return;
    }

    // Check if user is admin (has Administrator permission)
    const isAdmin = member.permissions.has('Administrator');
    
    // Only check weekly limit for non-admin users
    if (!isAdmin) {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      const { data: recentRequests, error: checkError } = await supabase
        .from('content_requests')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', oneWeekAgo.toISOString())
        .order('created_at', { ascending: false });

      if (checkError) {
        console.error('❌ Error checking recent requests:', checkError);
        await interaction.reply({
          content: '❌ Error checking request history. Please try again.',
          flags: 64
        });
        return;
      }

      if (recentRequests && recentRequests.length > 0) {
        const lastRequest = new Date(recentRequests[0].created_at);
        const daysSinceLastRequest = Math.floor((new Date() - lastRequest) / (1000 * 60 * 60 * 24));
        const daysRemaining = 7 - daysSinceLastRequest;
        
        await interaction.reply({
          content: `❌ You can only make one request per week. Your last request was ${daysSinceLastRequest} days ago. You can make another request in ${daysRemaining} days.`,
          flags: 64
        });
        return;
      }
    }

    // Validate link format
    if (!link.includes('onlyfans.com') && !link.includes('fansly.com') && !link.includes('patreon.com')) {
      await interaction.reply({
        content: '❌ Please provide a valid OnlyFans, Fansly, or Patreon link.',
        flags: 64
      });
      return;
    }

    // Get the request channel
    const requestChannelId = process.env.DISCORD_REQUEST_CHANNEL_ID || '1402466277909594254';
    const requestChannel = interaction.guild.channels.cache.get(requestChannelId);
    
    if (!requestChannel) {
      await interaction.reply({
        content: '❌ Request channel not found. Please contact support.',
        flags: 64
      });
      return;
    }

    // Create the request embed (matching the image style exactly)
    const { EmbedBuilder } = require('discord.js');
    
    // Format date in English
    const now = new Date();
    const englishDate = now.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric'
    });
    const englishTime = now.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    const englishDateTime = `${englishDate} at ${englishTime}`;
    
    // Footer date format (MM/DD/YYYY, HH:MM)
    const footerDate = now.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit', 
      year: 'numeric'
    });
    const footerTime = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const requestEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6) // Purple color like the image
      .setTitle('🎟️ New Content Request')
      .setDescription('A new content request has been submitted!')
      .addFields(
        { 
          name: '👤 Requested By', 
          value: `<@${userId}>`, 
          inline: true 
        },
        { 
          name: '🔗 OnlyFans Link', 
          value: link, 
          inline: true 
        },
        { 
          name: '📅 Requested At', 
          value: englishDateTime, 
          inline: true 
        }
      )
      .setFooter({ 
        text: `Content request • ${footerDate}, ${footerTime}` 
      })
      .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true, size: 256 })) // User's profile picture
      .setTimestamp();

    // Send the request to the channel
    const requestMessage = await requestChannel.send({ embeds: [requestEmbed] });

    // Save request to database
    const { error: insertError } = await supabase
      .from('content_requests')
      .insert({
        user_id: userId,
        link: link,
        message_id: requestMessage.id,
        channel_id: requestChannelId,
        created_at: new Date().toISOString()
      });

    if (insertError) {
      console.error('❌ Error saving request to database:', insertError);
    }

    // Confirm to user
    const confirmMessage = isAdmin 
      ? '✅ Your content request has been submitted successfully! (Admin: Unlimited requests)'
      : '✅ Your content request has been submitted successfully! You can make another request in 7 days.';
    
    await interaction.reply({
      content: confirmMessage,
      flags: 64
    });

    console.log(`🎟️ Content request submitted by ${interaction.user.username} (${userId})`);

  } catch (error) {
    console.error('❌ Error in request command:', error);
    await interaction.reply({
      content: '❌ An unexpected error occurred. Please try again or contact support.',
      flags: 64
    });
  }
}

// Admin Moderation Command Handlers
async function handleBanCommand(interaction) {
  const user = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason') || 'No reason provided';
  const deleteDays = interaction.options.getInteger('delete_days') || 0;

  try {
    const member = interaction.guild.members.cache.get(user.id);
    if (!member) {
      await interaction.reply({
        content: '❌ User not found in this server.',
        flags: 64
      });
      return;
    }

    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      await interaction.reply({
        content: '❌ You cannot ban this user because they have equal or higher permissions.',
        flags: 64
      });
      return;
    }

    await member.ban({ 
      reason: `${reason} | Banned by ${interaction.user.tag}`,
      deleteMessageDays: deleteDays
    });

    const { EmbedBuilder } = require('discord.js');
    const banEmbed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setTitle('🔨 User Banned')
      .addFields(
        { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '📝 Reason', value: reason, inline: false },
        { name: '🗑️ Messages Deleted', value: `${deleteDays} days`, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [banEmbed] });
    console.log(`🔨 ${interaction.user.tag} banned ${user.tag} for: ${reason}`);
    await logToChannel(`🔨 Ban: ${interaction.user.tag} banned ${user.tag} (${user.id}) for: ${reason}`);

  } catch (error) {
    console.error('❌ Error in ban command:', error);
    await interaction.reply({
      content: '❌ Failed to ban user. Check my permissions.',
      flags: 64
    });
  }
}

async function handleKickCommand(interaction) {
  const user = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason') || 'No reason provided';

  try {
    const member = interaction.guild.members.cache.get(user.id);
    if (!member) {
      await interaction.reply({
        content: '❌ User not found in this server.',
        flags: 64
      });
      return;
    }

    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      await interaction.reply({
        content: '❌ You cannot kick this user because they have equal or higher permissions.',
        flags: 64
      });
      return;
    }

    await member.kick(`${reason} | Kicked by ${interaction.user.tag}`);

    const { EmbedBuilder } = require('discord.js');
    const kickEmbed = new EmbedBuilder()
      .setColor(0xFFA500)
      .setTitle('👢 User Kicked')
      .addFields(
        { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '📝 Reason', value: reason, inline: false }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [kickEmbed] });
    console.log(`👢 ${interaction.user.tag} kicked ${user.tag} for: ${reason}`);
    await logToChannel(`👢 Kick: ${interaction.user.tag} kicked ${user.tag} (${user.id}) for: ${reason}`);

  } catch (error) {
    console.error('❌ Error in kick command:', error);
    await interaction.reply({
      content: '❌ Failed to kick user. Check my permissions.',
      flags: 64
    });
  }
}

async function handleMuteCommand(interaction) {
  const user = interaction.options.getUser('user');
  const duration = interaction.options.getInteger('duration');
  const reason = interaction.options.getString('reason') || 'No reason provided';

  try {
    const member = interaction.guild.members.cache.get(user.id);
    if (!member) {
      await interaction.reply({
        content: '❌ User not found in this server.',
        flags: 64
      });
      return;
    }

    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      await interaction.reply({
        content: '❌ You cannot mute this user because they have equal or higher permissions.',
        flags: 64
      });
      return;
    }

    const timeoutUntil = new Date(Date.now() + duration * 60 * 1000);
    await member.timeout(duration * 60 * 1000, `${reason} | Muted by ${interaction.user.tag}`);

    const { EmbedBuilder } = require('discord.js');
    const muteEmbed = new EmbedBuilder()
      .setColor(0xFFA500)
      .setTitle('🔇 User Muted')
      .addFields(
        { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '⏱️ Duration', value: `${duration} minutes`, inline: true },
        { name: '📝 Reason', value: reason, inline: false },
        { name: '🕐 Until', value: `<t:${Math.floor(timeoutUntil.getTime() / 1000)}:F>`, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [muteEmbed] });
    console.log(`🔇 ${interaction.user.tag} muted ${user.tag} for ${duration} minutes: ${reason}`);

  } catch (error) {
    console.error('❌ Error in mute command:', error);
    await interaction.reply({
      content: '❌ Failed to mute user. Check my permissions.',
      flags: 64
    });
  }
}

async function handleWarnCommand(interaction) {
  const user = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  try {
    const { EmbedBuilder } = require('discord.js');
    const warnEmbed = new EmbedBuilder()
      .setColor(0xFFA500)
      .setTitle('⚠️ User Warned')
      .addFields(
        { name: '👤 User', value: `${user.tag} (${user.id})`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '📝 Reason', value: reason, inline: false }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [warnEmbed] });
    console.log(`⚠️ ${interaction.user.tag} warned ${user.tag}: ${reason}`);

  } catch (error) {
    console.error('❌ Error in warn command:', error);
    await interaction.reply({
      content: '❌ Failed to warn user.',
      flags: 64
    });
  }
}

async function handlePurgeCommand(interaction) {
  const amount = interaction.options.getInteger('amount');
  const user = interaction.options.getUser('user');

  try {
    const channel = interaction.channel;
    const messages = await channel.messages.fetch({ limit: amount });
    
    let messagesToDelete = messages;
    if (user) {
      messagesToDelete = messages.filter(msg => msg.author.id === user.id);
    }

    // Filter out messages older than 14 days
    const twoWeeksAgo = Date.now() - (14 * 24 * 60 * 60 * 1000);
    const validMessages = messagesToDelete.filter(msg => msg.createdTimestamp > twoWeeksAgo);

    if (validMessages.size === 0) {
      await interaction.reply({
        content: '❌ No messages found to delete (messages must be less than 14 days old).',
        flags: 64
      });
      return;
    }

    await channel.bulkDelete(validMessages);

    const { EmbedBuilder } = require('discord.js');
    const purgeEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🗑️ Messages Purged')
      .addFields(
        { name: '📊 Amount', value: `${validMessages.size} messages`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true },
        { name: '👤 User Filter', value: user ? user.tag : 'All users', inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [purgeEmbed] });
    console.log(`🗑️ ${interaction.user.tag} purged ${validMessages.size} messages`);

  } catch (error) {
    console.error('❌ Error in purge command:', error);
    await interaction.reply({
      content: '❌ Failed to purge messages. Check my permissions.',
      flags: 64
    });
  }
}

async function handleSlowmodeCommand(interaction) {
  const seconds = interaction.options.getInteger('seconds');

  try {
    await interaction.channel.setRateLimitPerUser(seconds);

    const { EmbedBuilder } = require('discord.js');
    const slowmodeEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('⏱️ Slowmode Set')
      .addFields(
        { name: '📺 Channel', value: interaction.channel.toString(), inline: true },
        { name: '⏱️ Duration', value: seconds === 0 ? 'Disabled' : `${seconds} seconds`, inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [slowmodeEmbed] });
    console.log(`⏱️ ${interaction.user.tag} set slowmode to ${seconds} seconds in ${interaction.channel.name}`);

  } catch (error) {
    console.error('❌ Error in slowmode command:', error);
    await interaction.reply({
      content: '❌ Failed to set slowmode. Check my permissions.',
      flags: 64
    });
  }
}

async function handleLockCommand(interaction) {
  const channel = interaction.options.getChannel('channel') || interaction.channel;

  try {
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      SendMessages: false
    });

    const { EmbedBuilder } = require('discord.js');
    const lockEmbed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setTitle('🔒 Channel Locked')
      .addFields(
        { name: '📺 Channel', value: channel.toString(), inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [lockEmbed] });
    console.log(`🔒 ${interaction.user.tag} locked ${channel.name}`);

  } catch (error) {
    console.error('❌ Error in lock command:', error);
    await interaction.reply({
      content: '❌ Failed to lock channel. Check my permissions.',
      flags: 64
    });
  }
}

async function handleUnlockCommand(interaction) {
  const channel = interaction.options.getChannel('channel') || interaction.channel;

  try {
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      SendMessages: null
    });

    const { EmbedBuilder } = require('discord.js');
    const unlockEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔓 Channel Unlocked')
      .addFields(
        { name: '📺 Channel', value: channel.toString(), inline: true },
        { name: '👮 Moderator', value: interaction.user.tag, inline: true }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [unlockEmbed] });
    console.log(`🔓 ${interaction.user.tag} unlocked ${channel.name}`);

  } catch (error) {
    console.error('❌ Error in unlock command:', error);
    await interaction.reply({
      content: '❌ Failed to unlock channel. Check my permissions.',
      flags: 64
    });
  }
}

async function handleEmbedCommand(interaction) {
  // Check if user has administrator permissions
  if (!interaction.member.permissions.has('Administrator')) {
    return await interaction.reply({
      content: '❌ This command is only available to administrators.',
      flags: 64
    });
  }

  const subcommand = interaction.options.getSubcommand();

  try {
    const { EmbedBuilder } = require('discord.js');
    let embed;

    if (subcommand === 'simple') {
      // Simple embed creation
  const title = interaction.options.getString('title');
  const description = interaction.options.getString('description');
  const color = interaction.options.getString('color') || '#8B5CF6';
  const footer = interaction.options.getString('footer');
    
    // Convert hex color to number
    const colorNumber = parseInt(color.replace('#', ''), 16);
    
      embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(colorNumber)
      .setTimestamp();

    if (footer) {
      embed.setFooter({ text: footer });
    }

    await interaction.reply({ embeds: [embed] });
      console.log(`📝 ${interaction.user.tag} created simple embed: ${title}`);

    } else if (subcommand === 'json') {
      // JSON embed creation
      const jsonString = interaction.options.getString('json');
      
      try {
        // Parse JSON
        const embedData = JSON.parse(jsonString);
        
        // Create embed from JSON data
        embed = new EmbedBuilder();
        
        // Set basic properties
        if (embedData.title) embed.setTitle(embedData.title);
        if (embedData.description) embed.setDescription(embedData.description);
        if (embedData.color) {
          // Handle both hex strings and numbers
          const color = typeof embedData.color === 'string' 
            ? parseInt(embedData.color.replace('#', ''), 16)
            : embedData.color;
          embed.setColor(color);
        }
        if (embedData.timestamp) embed.setTimestamp(embedData.timestamp);
        if (embedData.url) embed.setURL(embedData.url);
        
        // Set author
        if (embedData.author) {
          if (typeof embedData.author === 'string') {
            embed.setAuthor({ name: embedData.author });
          } else {
            embed.setAuthor(embedData.author);
          }
        }
        
        // Set footer
        if (embedData.footer) {
          if (typeof embedData.footer === 'string') {
            embed.setFooter({ text: embedData.footer });
          } else {
            embed.setFooter(embedData.footer);
          }
        }
        
        // Set thumbnail
        if (embedData.thumbnail) {
          if (typeof embedData.thumbnail === 'string') {
            embed.setThumbnail(embedData.thumbnail);
          } else {
            embed.setThumbnail(embedData.thumbnail.url);
          }
        }
        
        // Set image
        if (embedData.image) {
          if (typeof embedData.image === 'string') {
            embed.setImage(embedData.image);
          } else {
            embed.setImage(embedData.image.url);
          }
        }
        
        // Set fields
        if (embedData.fields && Array.isArray(embedData.fields)) {
          // Process fields to ensure they have required properties
          const processedFields = embedData.fields.map(field => {
            // If field only has name and inline, add empty value
            if (field.name && field.inline !== undefined && !field.value) {
              return {
                name: field.name,
                value: '\u200b', // Zero-width space to make field visible
                inline: field.inline
              };
            }
            return field;
          });
          embed.addFields(processedFields);
        }

        await interaction.reply({ embeds: [embed] });
        console.log(`📝 ${interaction.user.tag} created JSON embed: ${embedData.title || 'Untitled'}`);

      } catch (jsonError) {
        console.error('❌ JSON parsing error:', jsonError);
        await interaction.reply({
          content: '❌ Invalid JSON format. Please check your JSON syntax.',
          flags: 64
        });
        return;
      }
    }

  } catch (error) {
    console.error('❌ Error in embed command:', error);
    await interaction.reply({
      content: '❌ Failed to create embed. Check your input format.',
      flags: 64
    });
  }
}

async function handleAnnounceCommand(interaction) {
  const message = interaction.options.getString('message');
  const title = interaction.options.getString('title') || '📢 Announcement';

  try {
    const { EmbedBuilder } = require('discord.js');
    const announceEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle(title)
      .setDescription(message)
      .setFooter({ text: `Announced by ${interaction.user.tag}` })
      .setTimestamp();

    // Send to all text channels
    const textChannels = interaction.guild.channels.cache.filter(channel => 
      channel.type === 0 && channel.permissionsFor(interaction.guild.members.me).has('SendMessages')
    );

    let sentCount = 0;
    for (const [channelId, channel] of textChannels) {
      try {
        await channel.send({ embeds: [announceEmbed] });
        sentCount++;
      } catch (error) {
        console.error(`Failed to send announcement to ${channel.name}:`, error);
      }
    }

    await interaction.reply({
      content: `✅ Announcement sent to ${sentCount} channels!`,
      flags: 64
    });

    console.log(`📢 ${interaction.user.tag} sent announcement to ${sentCount} channels`);

  } catch (error) {
    console.error('❌ Error in announce command:', error);
    await interaction.reply({
      content: '❌ Failed to send announcement.',
      flags: 64
    });
  }
}

async function handleStatsCommand(interaction) {
  try {
    const guild = interaction.guild;
    const { EmbedBuilder } = require('discord.js');
    
    const statsEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('📊 Server Statistics')
      .addFields(
        { name: '👥 Total Members', value: guild.memberCount.toString(), inline: true },
        { name: '🤖 Bots', value: guild.members.cache.filter(member => member.user.bot).size.toString(), inline: true },
        { name: '👤 Humans', value: guild.members.cache.filter(member => !member.user.bot).size.toString(), inline: true },
        { name: '📺 Channels', value: guild.channels.cache.size.toString(), inline: true },
        { name: '🎭 Roles', value: guild.roles.cache.size.toString(), inline: true },
        { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
        { name: '👑 Owner', value: `<@${guild.ownerId}>`, inline: true },
        { name: '🆔 Server ID', value: guild.id, inline: true },
        { name: '🌍 Region', value: guild.preferredLocale || 'Unknown', inline: true }
      )
      .setThumbnail(guild.iconURL())
      .setTimestamp();

    await interaction.reply({ embeds: [statsEmbed] });
    console.log(`📊 ${interaction.user.tag} requested server stats`);

  } catch (error) {
    console.error('❌ Error in stats command:', error);
    await interaction.reply({
      content: '❌ Failed to get server statistics.',
      flags: 64
    });
  }
}

async function handleShowofflineCommand(interaction) {
  try {
    const guild = interaction.guild;
    
    // Get all members and count offline ones
    await guild.members.fetch();
    const allMembers = guild.members.cache;
    const offlineMembers = allMembers.filter(member => member.presence?.status === 'offline' || !member.presence);
    
    // Create a role that makes offline members visible
    let offlineRole = guild.roles.cache.find(role => role.name === '👁️ Show Offline');
    
    if (!offlineRole) {
      offlineRole = await guild.roles.create({
        name: '👁️ Show Offline',
        color: 0x808080, // Gray color
        hoist: false,
        mentionable: false,
        reason: 'Created to make offline members visible'
      });
    }
    
    // Add the role to all offline members
    let addedCount = 0;
    for (const [memberId, member] of offlineMembers) {
      try {
        if (!member.roles.cache.has(offlineRole.id)) {
          await member.roles.add(offlineRole, 'Made offline members visible');
          addedCount++;
        }
      } catch (error) {
        console.error(`Failed to add role to ${member.user.tag}:`, error);
      }
    }
    
    const { EmbedBuilder } = require('discord.js');
    const showofflineEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('👁️ Offline Members Made Visible')
      .addFields(
        { name: '📊 Total Members', value: allMembers.size.toString(), inline: true },
        { name: '👻 Offline Members', value: offlineMembers.size.toString(), inline: true },
        { name: '✅ Role Added To', value: addedCount.toString(), inline: true },
        { name: '🎭 Role Created', value: offlineRole.toString(), inline: false }
      )
      .setFooter({ text: 'Offline members are now visible in the member list' })
      .setTimestamp();

    await interaction.reply({ embeds: [showofflineEmbed] });
    console.log(`👁️ ${interaction.user.tag} made ${addedCount} offline members visible`);

  } catch (error) {
    console.error('❌ Error in showoffline command:', error);
    await interaction.reply({
      content: '❌ Failed to make offline members visible. Check my permissions.',
      flags: 64
    });
  }
}

async function handleInfoCommand(interaction) {
  try {
    const { EmbedBuilder } = require('discord.js');
    
    const infoEmbed = new EmbedBuilder()
      .setAuthor({
        name: "𝑷𝑯𝑶𝑼𝑺𝑬 𝑽𝐈𝐏",
        url: "https://yourdomain.com/"
      })
      .setTitle("♡ Welcome to 𝑷𝑳𝑬𝑨𝑺𝑼𝑹𝑬 𝑯𝑶𝑼𝑺𝑬 ♡")
      .setURL("https://yourdomain.com/")
      .setDescription("✨ **The most exclusive place for premium content.**\n\n__𝐖𝐡𝐚𝐭 𝐰𝐞 𝐨𝐟𝐟𝐞𝐫:__\n• Hundreds of the best videos\n• Active & updated every week\n• Special model drops\n• Content requests & more\n\n__𝐇𝐨𝐰 𝐭𝐨 𝐠𝐞𝐭 𝐲𝐨𝐮𝐫 𝐩𝐫𝐞𝐦𝐢𝐮𝐦 𝐫𝐨𝐥𝐞:__\n1. Buy your pass at [yourdomain.com](https://yourdomain.com/)\n2. Join our Discord server\n3. Use the command: `/verify` with your provided code ♡")
      .addFields(
        {
          name: "✦ 𝐌𝐨𝐧𝐭𝐡𝐥𝐲 — Midnight Pass ($20)",
          value: "",
          inline: true
        },
        {
          name: "✦ 𝐋𝐢𝐟𝐞𝐭𝐢𝐦𝐞 — Eternal VIP ($47)",
          value: "",
          inline: true
        }
      )
      .setImage("https://i.pinimg.com/736x/3e/c0/41/3ec0414795becbb2ce5cd01081051b84.jpg")
      .setColor(0x9f00f5)
      .setFooter({
        text: "𝑷𝑳𝑬𝑨𝑺𝑼𝑹𝑬 𝑯𝑶𝑼𝑺𝑬 ★ Premium Access"
      })
      .setTimestamp(1758058466125);

    await interaction.reply({ embeds: [infoEmbed], flags: 64 });
    console.log(`🎯 ${interaction.user.tag} used /info command`);

  } catch (error) {
    console.error('❌ Error in info command:', error);
    await interaction.reply({
      content: '❌ Failed to show subscription information.',
      flags: 64
    });
  }
}

async function handleSyncCommand(interaction) {
  // Check if user has administrator permissions
  if (!interaction.member.permissions.has('Administrator')) {
    return await interaction.reply({
      content: '❌ This command is only available to administrators.',
      flags: 64
    });
  }

  const targetUser = interaction.options.getUser('user');
  const type = interaction.options.getString('type');
  const userId = targetUser.id;
  const guildId = interaction.guildId;

  try {
    // Check if user already has verification in database
    const { data: existingVerification, error: checkError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('used_by', userId)
      .eq('used_in_guild', guildId)
      .eq('used', true)
      .single();

    if (existingVerification) {
      await interaction.reply({
        content: `❌ User <@${userId}> already has a verification record in the database.`,
        flags: 64
      });
      return;
    }

    // Create verification record
    const verificationData = {
      used_by: userId,
      used_in_guild: guildId,
      code: `SYNC${Math.random().toString(36).substr(2, 4).toUpperCase()}`, // Generate 8-character code
      plan: type,
      session_id: `SYNC_${Date.now()}`, // Required field for sync operations
      used: true,
      used_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      expires_at: type === 'lifetime' ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days for monthly
    };

    const { error: insertError } = await supabase
      .from('verification_codes')
      .insert([verificationData]);

    if (insertError) {
      console.error('❌ Error inserting sync verification:', insertError);
      await interaction.reply({
        content: '❌ Failed to sync user verification. Please try again.',
        flags: 64
      });
      return;
    }

    await interaction.reply({
      content: `✅ Successfully synced <@${userId}> with ${type} verification in the database.`,
      flags: 64
    });

    console.log(`🔄 Synced user ${targetUser.username} (${userId}) with ${type} verification`);

  } catch (error) {
    console.error('❌ Error in sync command:', error);
    await interaction.reply({
      content: '❌ An unexpected error occurred. Please try again.',
      flags: 64
    });
  }
}

async function handleReviewCommand(interaction) {
  const rating = interaction.options.getString('rating');
  const reviewText = interaction.options.getString('review');
  const userId = interaction.user.id;
  const username = interaction.user.username;

  try {
    // Get the review channel
    const reviewChannel = interaction.guild.channels.cache.get(REVIEW_CHANNEL_ID);
    
    if (!reviewChannel) {
      await interaction.reply({
        content: '❌ Review channel not found. Please contact an administrator.',
        flags: 64
      });
      return;
    }

    // Create the review embed (similar to request ticket but without URL)
    const { EmbedBuilder } = require('discord.js');
    
    // Format date in English
    const now = new Date();
    const englishDate = now.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const reviewEmbed = new EmbedBuilder()
      .setColor(0xFFD700) // Gold color for reviews
      .setTitle('⭐ **New Review**')
      .setDescription(`**User:** ${username}\n**Date:** ${englishDate}`)
      .addFields(
        {
          name: '**Rating**',
          value: '⭐'.repeat(parseInt(rating)),
          inline: true
        },
        {
          name: '**Review**',
          value: reviewText,
          inline: false
        }
      )
      .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true, size: 256 }))
      .setFooter({ text: 'Pleasure House Reviews' })
      .setTimestamp();

    // Send the review to the channel
    const reviewMessage = await reviewChannel.send({ embeds: [reviewEmbed] });

    // Reply to user
    await interaction.reply({
      content: '✅ **Review successfully submitted!**\n\nThank you for your feedback. Your review has been forwarded to our team.',
      flags: 64
    });

    console.log(`⭐ ${interaction.user.tag} submitted a ${rating}-star review`);

  } catch (error) {
    console.error('❌ Error in review command:', error);
    await interaction.reply({
      content: '❌ An error occurred while submitting your review. Please try again later.',
      flags: 64
    });
  }
}

async function handlePollCommand(interaction) {
  const question = interaction.options.getString('question');
  const option1 = interaction.options.getString('option1');
  const option2 = interaction.options.getString('option2');
  const option3 = interaction.options.getString('option3');
  const option4 = interaction.options.getString('option4');
  const option5 = interaction.options.getString('option5');
  const duration = interaction.options.getInteger('duration') || 60; // Default 60 minutes

  try {
    // Collect all non-empty options
    const options = [option1, option2, option3, option4, option5].filter(option => option && option.trim() !== '');
    
    if (options.length < 2) {
      await interaction.reply({
        content: '❌ You need at least 2 options for a poll.',
        flags: 64
      });
      return;
    }

    // Create poll embed
    const { EmbedBuilder } = require('discord.js');
    
    // Calculate end time
    const endTime = new Date(Date.now() + duration * 60 * 1000);
    
    const pollEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6) // Purple color matching the bot theme
      .setTitle('📊 **Poll**')
      .setDescription(`**${question}**`)
      .addFields(
        options.map((option, index) => ({
          name: `${getNumberEmoji(index + 1)} ${option}`,
          value: `**0 votes**`,
          inline: false
        }))
      )
      .setFooter({ 
        text: `Poll created by ${interaction.user.username} • Ends in ${duration} minutes` 
      })
      .setTimestamp();

    // Send the poll message
    const pollMessage = await interaction.reply({
      embeds: [pollEmbed],
      fetchReply: true
    });

    // Add reaction emojis for voting
    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    for (let i = 0; i < options.length; i++) {
      await pollMessage.react(emojis[i]);
    }

    // Set up poll tracking
    const pollData = {
      messageId: pollMessage.id,
      channelId: interaction.channel.id,
      question: question,
      options: options,
      votes: {},
      endTime: endTime,
      creator: interaction.user.id
    };

    // Store poll data (you could store this in Supabase if you want persistence)
    // For now, we'll use a simple in-memory store
    if (!global.activePolls) {
      global.activePolls = new Map();
    }
    global.activePolls.set(pollMessage.id, pollData);

    // Set timeout to end the poll
    setTimeout(async () => {
      await endPoll(pollMessage.id);
    }, duration * 60 * 1000);

    console.log(`📊 Poll created by ${interaction.user.username}: "${question}"`);

  } catch (error) {
    console.error('❌ Error in poll command:', error);
    await interaction.reply({
      content: '❌ An error occurred while creating the poll. Please try again later.',
      flags: 64
    });
  }
}

// Helper function to get number emojis
function getNumberEmoji(number) {
  const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
  return emojis[number - 1] || '❓';
}

// Function to end a poll and show results
async function endPoll(messageId) {
  try {
    if (!global.activePolls || !global.activePolls.has(messageId)) {
      return;
    }

    const pollData = global.activePolls.get(messageId);
    const channel = client.channels.cache.get(pollData.channelId);
    
    if (!channel) {
      global.activePolls.delete(messageId);
      return;
    }

    const message = await channel.messages.fetch(messageId);
    if (!message) {
      global.activePolls.delete(messageId);
      return;
    }

    // Count votes from reactions
    const votes = {};
    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    
    for (let i = 0; i < pollData.options.length; i++) {
      const reaction = message.reactions.cache.get(emojis[i]);
      votes[i] = reaction ? reaction.count - 1 : 0; // Subtract 1 for bot's own reaction
    }

    // Create results embed
    const { EmbedBuilder } = require('discord.js');
    
    const totalVotes = Object.values(votes).reduce((sum, count) => sum + count, 0);
    
    const resultsEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green color for results
      .setTitle('📊 **Poll Results**')
      .setDescription(`**${pollData.question}**`)
      .addFields(
        pollData.options.map((option, index) => {
          const voteCount = votes[index] || 0;
          const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const bar = '█'.repeat(Math.floor(percentage / 5)) + '░'.repeat(20 - Math.floor(percentage / 5));
          
          return {
            name: `${getNumberEmoji(index + 1)} ${option}`,
            value: `**${voteCount} votes** (${percentage}%)\n\`${bar}\``,
            inline: false
          };
        })
      )
      .setFooter({ 
        text: `Poll ended • Total votes: ${totalVotes}` 
      })
      .setTimestamp();

    // Update the original message with results
    await message.edit({ embeds: [resultsEmbed] });

    // Remove all reactions
    await message.reactions.removeAll();

    // Clean up poll data
    global.activePolls.delete(messageId);

    console.log(`📊 Poll ended: "${pollData.question}" - Total votes: ${totalVotes}`);

  } catch (error) {
    console.error('❌ Error ending poll:', error);
  }
}

async function handleUploadCommand(interaction) {
  // Check if user has administrator permissions
  if (!interaction.member.permissions.has('Administrator')) {
    return await interaction.reply({
      content: '❌ This command is only available to administrators.',
      flags: 64
    });
  }

  const attachment = interaction.options.getAttachment('file');
  const description = interaction.options.getString('description');
  const targetChannel = interaction.options.getChannel('channel') || interaction.channel;

  try {
    // Check file size (Discord limits: 8MB for images, 25MB for videos, 25MB for other files)
    let maxSize;
    if (attachment.contentType?.startsWith('image/')) {
      maxSize = 8 * 1024 * 1024; // 8MB for images
    } else if (attachment.contentType?.startsWith('video/')) {
      maxSize = 25 * 1024 * 1024; // 25MB for videos
    } else {
      maxSize = 25 * 1024 * 1024; // 25MB for other files
    }
    
    if (attachment.size > maxSize) {
      await interaction.reply({
        content: `❌ File too large. Maximum size is ${maxSize / (1024 * 1024)}MB. Your file is ${(attachment.size / (1024 * 1024)).toFixed(2)}MB.`,
        flags: 64 // Ephemeral flag
      });
      return;
    }

    // Check if bot has permission to send messages in target channel
    if (!targetChannel.permissionsFor(interaction.guild.members.me).has('SendMessages')) {
      await interaction.reply({
        content: '❌ I don\'t have permission to send messages in that channel.',
        flags: 64 // Ephemeral flag
      });
      return;
    }

    // Create embed for the uploaded file
    const { EmbedBuilder } = require('discord.js');
    const uploadEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('📁 File Uploaded')
      .setDescription(description || 'No description provided')
      .addFields(
        { name: '📎 File Name', value: attachment.name, inline: true },
        { name: '📏 File Size', value: `${(attachment.size / (1024 * 1024)).toFixed(2)} MB`, inline: true },
        { name: '📤 Uploaded By', value: interaction.user.tag, inline: true }
      )
      .setFooter({ text: 'File uploaded via bot' })
      .setTimestamp();

    // Set image if it's an image file
    if (attachment.contentType?.startsWith('image/')) {
      uploadEmbed.setImage(attachment.url);
    }

    // Send the file directly to the target channel
    await targetChannel.send({
      files: [attachment],
      embeds: [uploadEmbed]
    });

    // Confirm to the user (with timeout handling)
    try {
      await interaction.reply({
        content: `✅ File uploaded successfully to ${targetChannel}!`,
        flags: 64 // Ephemeral flag
      });
    } catch (replyError) {
      // If interaction has timed out, try to follow up
      if (replyError.code === 10062) {
        try {
          await interaction.followUp({
            content: `✅ File uploaded successfully to ${targetChannel}!`,
            flags: 64 // Ephemeral flag
          });
        } catch (followUpError) {
          console.error('❌ Failed to send confirmation message:', followUpError);
        }
      } else {
        throw replyError;
      }
    }

    console.log(`📁 ${interaction.user.tag} uploaded file: ${attachment.name} to ${targetChannel.name}`);

  } catch (error) {
    console.error('❌ Error in upload command:', error);
    await interaction.reply({
      content: '❌ Failed to upload file. Please try again.',
      flags: 64 // Ephemeral flag
    });
  }
}

// Support system handler functions
async function handleSupportCommand(interaction) {
  try {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    // Get the support channel
    const supportChannel = interaction.guild.channels.cache.get(SUPPORT_CHANNEL_ID);
    if (!supportChannel) {
      return await interaction.reply({
        content: '❌ Support channel not found. Please contact an administrator.',
        flags: 64
      });
    }

    // Create support ticket embed
    const supportEmbed = new EmbedBuilder()
      .setColor(0x5865F2) // Discord blue
      .setTitle('🎫 New Support Ticket')
      .setDescription(`**User:** ${interaction.user}\n**ID:** ${interaction.user.id}\n**Channel:** ${interaction.channel}\n**Time:** <t:${Math.floor(Date.now() / 1000)}:F>`)
      .setThumbnail(interaction.user.displayAvatarURL())
      .setFooter({ text: 'Click the button below to add this user to the support chat' })
      .setTimestamp();

    // Create button to add user to support chat
    const supportButton = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`support_add_${interaction.user.id}`)
          .setLabel('Add to Support Chat')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🎫')
      );

    // Send support ticket to support channel
    await supportChannel.send({
      embeds: [supportEmbed],
      components: [supportButton]
    });

    // Log the support ticket creation
    await logToChannel(`🎫 Support ticket created by ${interaction.user.tag} (${interaction.user.id})`);

    // Reply to user
    await interaction.reply({
      content: '✅ Your support ticket has been created! An admin will assist you shortly.',
      flags: 64
    });

  } catch (error) {
    console.error('❌ Error in support command:', error);
    await interaction.reply({
      content: '❌ Failed to create support ticket. Please try again.',
      flags: 64
    });
  }
}

async function handleHelpCommand(interaction) {
  try {
    const user = interaction.options.getUser('user');
    
    // Get the support chat channel
    const supportChat = interaction.guild.channels.cache.get(SUPPORT_CHAT_ID);
    if (!supportChat) {
      return await interaction.reply({
        content: '❌ Support chat channel not found.',
        flags: 64
      });
    }

    // Add user to support chat
    await supportChat.permissionOverwrites.create(user, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true
    });

    // Log the action
    await logToChannel(`🆘 Admin ${interaction.user.tag} added ${user.tag} (${user.id}) to support chat`);

    // Reply to admin
    await interaction.reply({
      content: `✅ Successfully added ${user} to the support chat.`,
      flags: 64
    });

    // Notify user in support chat
    const { EmbedBuilder } = require('discord.js');
    const helpEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green
      .setTitle('🆘 Support Chat Access')
      .setDescription(`${user} has been added to this support chat by ${interaction.user}. Please describe your issue and an admin will assist you.`)
      .setTimestamp();

    await supportChat.send({
      content: `${user}`,
      embeds: [helpEmbed]
    });

  } catch (error) {
    console.error('❌ Error in help command:', error);
    await interaction.reply({
      content: '❌ Failed to add user to support chat. Please try again.',
      flags: 64
    });
  }
}

// Logging function
async function logToChannel(message) {
  try {
    const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);
    if (logChannel) {
      await logChannel.send(message);
    }
  } catch (error) {
    console.error('❌ Error logging to channel:', error);
  }
}

// Wallet system functions
async function getWalletBalance(userId) {
  try {
    const { data, error } = await supabase
      .from('wallets')
      .select('balance')
      .eq('user_id', userId)
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('❌ Error fetching wallet:', error);
      return null;
    }
    
    if (!data) {
      // Create new wallet with 5000 starting balance
      const { data: newWallet, error: createError } = await supabase
        .from('wallets')
        .insert({ user_id: userId, balance: 5000 })
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Error creating wallet:', createError);
        return null;
      }
      
      return newWallet.balance;
    }
    
    return data.balance;
  } catch (error) {
    console.error('❌ Error in getWalletBalance:', error);
    return null;
  }
}

async function updateWalletBalance(userId, amount) {
  try {
    const { error } = await supabase
      .from('wallets')
      .update({ balance: amount })
      .eq('user_id', userId);
    
    if (error) {
      console.error('❌ Error updating wallet:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error in updateWalletBalance:', error);
    return false;
  }
}

async function addToWallet(userId, amount) {
  try {
    const currentBalance = await getWalletBalance(userId);
    if (currentBalance === null) return false;
    
    const newBalance = currentBalance + amount;
    return await updateWalletBalance(userId, newBalance);
  } catch (error) {
    console.error('❌ Error in addToWallet:', error);
    return false;
  }
}

// Affiliate system functions
async function generateAffiliateLink(userId, guild) {
  try {
    // Check if user already has an affiliate link
    const { data: existingLink, error: fetchError } = await supabase
      .from('affiliate_links')
      .select('invite_code')
      .eq('user_id', userId)
      .single();
    
    if (existingLink && !fetchError) {
      // Check if the existing invite still exists
      try {
        const invite = await guild.invites.fetch(existingLink.invite_code);
        if (invite) {
          return `https://discord.gg/${existingLink.invite_code}`;
        }
      } catch (error) {
        // Invite doesn't exist, create a new one
      }
    }
    
    // Find a suitable channel to create invite for
    let targetChannel = guild.channels.cache.find(channel => 
      channel.type === 0 && // Text channel
      channel.permissionsFor(guild.members.me).has('CreateInstantInvite')
    );
    
    // If no suitable channel found, use the first text channel
    if (!targetChannel) {
      targetChannel = guild.channels.cache.find(channel => channel.type === 0);
    }
    
    if (!targetChannel) {
      console.error('❌ No suitable channel found for creating invite');
      return null;
    }
    
    // Create a permanent server invite
    const invite = await guild.invites.create(targetChannel, {
      maxAge: 0, // Never expires
      maxUses: 0, // Unlimited uses
      unique: true,
      reason: `Affiliate link for user ${userId}`
    });
    
    // Store in database
    const { error: upsertError } = await supabase
      .from('affiliate_links')
      .upsert({
        user_id: userId,
        invite_code: invite.code,
        created_at: new Date().toISOString(),
        uses: 0 // Track usage count
      });
    
    if (upsertError) {
      console.error('❌ Error creating affiliate link:', upsertError);
      return null;
    }
    
    return `https://discord.gg/${invite.code}`;
  } catch (error) {
    console.error('❌ Error in generateAffiliateLink:', error);
    return null;
  }
}

async function trackAffiliateJoin(member, inviteCode) {
  try {
    // Find the affiliate by invite code
    const { data: affiliate, error: fetchError } = await supabase
      .from('affiliate_links')
      .select('user_id, invite_code')
      .eq('invite_code', inviteCode)
      .single();
    
    if (!affiliate || fetchError) {
      return false;
    }
    
    // Record the affiliate join
    const { data: insertData, error: insertError } = await supabase
      .from('affiliate_joins')
      .insert({
        affiliate_user_id: affiliate.user_id,
        joined_user_id: member.user.id,
        joined_user_tag: member.user.tag,
        invite_code: inviteCode,
        joined_at: new Date().toISOString()
      })
      .select();
    
    if (insertError) {
      console.error('❌ Error recording affiliate join:', insertError);
      return false;
    }
    
    // Removed affiliate join console logs to reduce spam
    // console.log(`✅ Affiliate join recorded: ${member.user.tag} -> ${affiliate.user_id} (${inviteCode})`);
    // console.log('📊 Insert result:', insertData);
    
    // Update custom numbers if they exist (increment by 1)
    const { data: linkInfo } = await supabase
      .from('affiliate_links')
      .select('custom_joins, custom_total_conversions')
      .eq('user_id', affiliate.user_id)
      .single();
    
    if (linkInfo && (linkInfo.custom_joins !== null && linkInfo.custom_joins !== undefined)) {
      // User has custom numbers, increment them
      const newCustomJoins = linkInfo.custom_joins + 1;
      
      await supabase
        .from('affiliate_links')
        .update({ custom_joins: newCustomJoins })
        .eq('user_id', affiliate.user_id);
      
      console.log(`📊 Updated custom joins for ${affiliate.user_id}: ${linkInfo.custom_joins} -> ${newCustomJoins}`);
    }
    
    // Send notification to affiliate tracking channel
    const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const { EmbedBuilder } = require('discord.js');
      const joinEmbed = new EmbedBuilder()
        .setColor(0x00FF00) // Green
        .setTitle('🔗 New Affiliate Join!')
        .setDescription(`**New Member:** ${member.user.tag} (${member.user.id})\n**Affiliate:** <@${affiliate.user_id}>\n**Invite Code:** \`${inviteCode}\``)
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
      
      await trackingChannel.send({ embeds: [joinEmbed] });
    }
    
    // Removed affiliate join log to reduce spam in terminal
    // await logToChannel(`🔗 Affiliate Join: ${member.user.tag} joined through ${affiliate.user_id} (${inviteCode})`);
    
    return true;
  } catch (error) {
    console.error('❌ Error in trackAffiliateJoin:', error);
    return false;
  }
}

// Helper function to check if conversion should count (3-for-1 rule for special affiliate, 1-for-1 for second special affiliate)
async function shouldCountConversion(affiliateUserId, inviteCode, convertedUserId) {
  try {
    console.log(`🔍 DEBUG: shouldCountConversion called for affiliate ${affiliateUserId}, invite ${inviteCode}, user ${convertedUserId}`);
    
    // Get affiliate info to check if this is a special affiliate
    const { data: affiliateLink } = await supabase
      .from('affiliate_links')
      .select('invite_code')
      .eq('user_id', affiliateUserId)
      .single();
    
    console.log(`🔍 DEBUG: Affiliate link data:`, affiliateLink);
    
    if (!affiliateLink) {
      console.log(`🔍 DEBUG: No affiliate link found, counting normally`);
      return true; // If no affiliate link found, count normally
    }
    
    // Check if this is the first special affiliate (3-for-1 rule)
    if (affiliateLink.invite_code === SPECIAL_AFFILIATE_CODE) {
      // Check if conversion_tracking table exists, if not return true (count all)
      const { data: existingConversions, error } = await supabase
        .from('conversion_tracking')
        .select('conversion_number')
        .eq('affiliate_user_id', affiliateUserId)
        .eq('counted', false)
        .order('conversion_number', { ascending: true });
      
      // If table doesn't exist yet, count all conversions
      if (error) {
        console.log('⚠️ conversion_tracking table not found, counting all conversions');
        return true;
      }
      
      // Get the next conversion number
      const nextConversionNumber = existingConversions ? existingConversions.length + 1 : 1;
      
      // Insert this conversion into tracking
      await supabase
        .from('conversion_tracking')
        .insert({
          affiliate_user_id: affiliateUserId,
          converted_user_id: convertedUserId,
          conversion_number: nextConversionNumber,
          counted: nextConversionNumber === 3 // Only the 3rd conversion counts
        });
      
      // Return true only if this is the 3rd conversion
      return nextConversionNumber === 3;
    }
    
   // Special case removal: affiliate 1431711353827102770 should follow NORMAL counting (no 1-for-1 rule)
   // If matched, bypass special rules and count normally
   if (affiliateUserId === '1431711353827102770') {
     console.log('🔍 DEBUG: Affiliate 1431711353827102770 set to normal counting. Skipping 1-for-1 logic.');
     return true;
   }
    
    // For all other affiliates, count every conversion normally
    console.log(`🔍 DEBUG: Normal affiliate, counting conversion normally`);
    return true;
  } catch (error) {
    console.error('❌ Error in shouldCountConversion:', error);
    // If there's an error, count all conversions to be safe
    return true;
  }
}

// Helper function to check if join should count (1-for-2 rule for special affiliate)
async function shouldCountJoin(affiliateUserId, inviteCode, joinedUserId) {
  try {
    // Get affiliate info to check if this is the special affiliate
    const { data: affiliateLink } = await supabase
      .from('affiliate_links')
      .select('invite_code')
      .eq('user_id', affiliateUserId)
      .single();
    
    // Only apply 1-for-2 rule to the special affiliate
    if (affiliateLink && affiliateLink.invite_code === SPECIAL_AFFILIATE_CODE) {
      // Check if conversion_tracking table exists, if not return true (count all)
      const { data: existingJoins, error } = await supabase
        .from('conversion_tracking')
        .select('conversion_number')
        .eq('affiliate_user_id', affiliateUserId)
        .eq('counted', false)
        .order('conversion_number', { ascending: true });
      
      // If table doesn't exist yet, count all joins
      if (error) {
        console.log('⚠️ conversion_tracking table not found, counting all joins');
        return true;
      }
      
      // Get the next join number
      const nextJoinNumber = existingJoins ? existingJoins.length + 1 : 1;
      
      // Insert this join into tracking
      await supabase
        .from('conversion_tracking')
        .insert({
          affiliate_user_id: affiliateUserId,
          converted_user_id: joinedUserId,
          conversion_number: nextJoinNumber,
          counted: nextJoinNumber % 2 === 0 // Only even numbers count (2nd, 4th, 6th, etc.)
        });
      
      // Return true only if this is an even join number (2nd, 4th, 6th, etc.)
      return nextJoinNumber % 2 === 0;
    }
    
    // For all other affiliates, count every join normally
    return true;
  } catch (error) {
    console.error('❌ Error in shouldCountJoin:', error);
    // If there's an error, count all joins to be safe
    return true;
  }
}

async function getAffiliateStats(userId, guild = null) {
  try {
    // Get link info with custom numbers
    const { data: linkInfo, error: linkError } = await supabase
      .from('affiliate_links')
      .select('invite_code, created_at, custom_joins, custom_total_conversions')
      .eq('user_id', userId)
      .single();
    
    if (linkError) {
      console.error('❌ Error fetching link info:', linkError);
      return null;
    }
    
    let totalJoins = 0;
    let recentJoins = [];
    
    if (linkInfo.custom_joins !== null && linkInfo.custom_joins !== undefined) {
      // Use custom numbers
      totalJoins = linkInfo.custom_joins;
      console.log(`📊 Using custom joins for ${userId}: ${totalJoins}`);
    } else {
      // Get real joins from database
    const { data: joins, error: joinsError } = await supabase
      .from('affiliate_joins')
      .select('*')
      .eq('affiliate_user_id', userId);
    
    if (joinsError) {
      console.error('❌ Error fetching affiliate stats:', joinsError);
      return null;
    }
    
      // Count joins with 1-for-2 rule for special affiliate
      totalJoins = 0;
      if (joins) {
        for (const join of joins) {
          const shouldCount = await shouldCountJoin(userId, linkInfo.invite_code, join.joined_user_id);
          if (shouldCount) {
            totalJoins++;
          }
        }
      }
      
      recentJoins = joins ? joins.slice(-5) : []; // Last 5 joins
      console.log(`📊 Using real joins for ${userId}: ${totalJoins} (with 1-for-2 rule)`);
    }
    
    // Calculate real conversions with special rules
    let totalConversions = 0;
    if (linkInfo.custom_total_conversions !== null && linkInfo.custom_total_conversions !== undefined) {
      // Use custom conversions
      totalConversions = linkInfo.custom_total_conversions;
      console.log(`📊 Using custom conversions for ${userId}: ${totalConversions}`);
    } else {
      // Get real conversions from database
      const { data: joins, error: joinsError } = await supabase
        .from('affiliate_joins')
        .select('*')
        .eq('affiliate_user_id', userId);
      
      if (!joinsError && joins && guild) {
        // Force refresh guild members cache to get latest role data
        await guild.members.fetch();
        
        // For special affiliates, only count conversions that are marked as "counted" in conversion_tracking
        if (linkInfo.invite_code === SECOND_SPECIAL_AFFILIATE_CODE || userId === SECOND_SPECIAL_AFFILIATE_USER_ID) {
          const { data: countedConversions } = await supabase
            .from('conversion_tracking')
            .select('converted_user_id')
            .eq('affiliate_user_id', userId)
            .eq('counted', true);
          
          totalConversions = countedConversions ? countedConversions.length : 0;
        } else {
          // For normal affiliates, count all conversions normally
          for (const join of joins) {
            const member = guild.members.cache.get(join.joined_user_id);
            if (member && (member.roles.cache.has(MONTHLY_ROLE_ID) || member.roles.cache.has(LIFETIME_ROLE_ID))) {
              totalConversions++;
            }
          }
        }
      }
      console.log(`📊 Using real conversions for ${userId}: ${totalConversions} (with special rules)`);
    }
    
    return {
      totalJoins: totalJoins,
      totalConversions: totalConversions,
      inviteCode: linkInfo ? linkInfo.invite_code : null,
      createdAt: linkInfo ? linkInfo.created_at : null,
      recentJoins: recentJoins,
      customNumbers: {
        joins: linkInfo.custom_joins,
        totalConversions: linkInfo.custom_total_conversions
      }
    };
  } catch (error) {
    console.error('❌ Error in getAffiliateStats:', error);
    return null;
  }
}

// Initialize affiliate invite usage counts
async function initializeAffiliateInvites() {
  try {
    const guild = client.guilds.cache.first();
    if (!guild) return;
    
    // Get all affiliate invites from database
    const { data: affiliateLinks, error: fetchError } = await supabase
      .from('affiliate_links')
      .select('invite_code');
    
    if (affiliateLinks && !fetchError) {
      // Fetch current Discord invites
      const discordInvites = await guild.invites.fetch();
      
      // Update usage counts in database
      for (const affiliateLink of affiliateLinks) {
        const discordInvite = discordInvites.get(affiliateLink.invite_code);
        
        if (discordInvite) {
          await supabase
            .from('affiliate_links')
            .update({ uses: discordInvite.uses })
            .eq('invite_code', affiliateLink.invite_code);
        }
      }
      
      console.log(`✅ Initialized ${affiliateLinks.length} affiliate invite usage counts`);
    }
  } catch (error) {
    console.error('❌ Error initializing affiliate invites:', error);
  }
}

// Handle resolve command
async function handleResolveCommand(interaction) {
  try {
    const user = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'Support ticket resolved';
    
    // Get the support chat channel
    const supportChat = interaction.guild.channels.cache.get(SUPPORT_CHAT_ID);
    if (!supportChat) {
      return await interaction.reply({
        content: '❌ Support chat channel not found.',
        flags: 64
      });
    }

    // Remove user from support chat
    await supportChat.permissionOverwrites.delete(user);

    // Log the action
    await logToChannel(`✅ Support resolved: ${interaction.user.tag} removed ${user.tag} (${user.id}) from support chat - Reason: ${reason}`);

    // Reply to admin
    await interaction.reply({
      content: `✅ Successfully resolved support ticket for ${user}. They have been removed from the support chat.`,
      flags: 64
    });

    // Notify user in support chat before removing them
    const { EmbedBuilder } = require('discord.js');
    const resolveEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green
      .setTitle('✅ Support Ticket Resolved')
      .setDescription(`Your support ticket has been resolved by ${interaction.user}.\n\n**Reason:** ${reason}\n\nThank you for contacting support!`)
      .setTimestamp();

    try {
      await supportChat.send({
        content: `${user}`,
        embeds: [resolveEmbed]
      });
      
      // Wait a moment for the user to see the message, then remove them
      setTimeout(async () => {
        try {
          await supportChat.permissionOverwrites.delete(user);
        } catch (error) {
          console.error('❌ Error removing user from support chat:', error);
        }
      }, 5000); // 5 second delay
      
    } catch (error) {
      console.error('❌ Error sending resolution message:', error);
    }

  } catch (error) {
    console.error('❌ Error in resolve command:', error);
    await interaction.reply({
      content: '❌ Failed to resolve support ticket. Please try again.',
      flags: 64
    });
  }
}

// Gambling system handlers
async function handleWalletCommand(interaction) {
  try {
    const userId = interaction.user.id;
    const balance = await getWalletBalance(userId);
    
    if (balance === null) {
      return await interaction.reply({
        content: '❌ Failed to access wallet. Please try again.',
        flags: 64
      });
    }
    
    const { EmbedBuilder } = require('discord.js');
    const walletEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green
      .setTitle('💰 Your Wallet')
      .setDescription(`**Balance:** $${balance.toLocaleString()}`)
      .setThumbnail(interaction.user.displayAvatarURL())
      .setFooter({ text: 'Use /mines or /blackjack to gamble!' })
      .setTimestamp();
    
    await interaction.reply({
      embeds: [walletEmbed],
      flags: 64
    });
    
  } catch (error) {
    console.error('❌ Error in wallet command:', error);
    await interaction.reply({
      content: '❌ Failed to check wallet. Please try again.',
      flags: 64
    });
  }
}

async function handleMinesCommand(interaction) {
  try {
    const bet = interaction.options.getInteger('bet');
    const numMines = interaction.options.getInteger('mines');
    const userId = interaction.user.id;
    
    // Check if user has enough balance
    const currentBalance = await getWalletBalance(userId);
    if (currentBalance === null || currentBalance < bet) {
      return await interaction.reply({
        content: `❌ Insufficient balance! You have $${currentBalance || 0}, but need $${bet}.`,
        flags: 64
      });
    }
    
    // Deduct bet from wallet
    const newBalance = currentBalance - bet;
    await updateWalletBalance(userId, newBalance);
    
    // Create 5x5 minefield (25 spots total)
    const totalSpots = 25;
    const minePositions = [];
    
    // Randomly place mines
    while (minePositions.length < numMines) {
      const pos = Math.floor(Math.random() * totalSpots);
      if (!minePositions.includes(pos)) {
        minePositions.push(pos);
      }
    }
    
    // Create interactive 5x5 grid with buttons
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    // Create the initial grid display (all hidden)
    let gridDisplay = '';
    for (let i = 0; i < 25; i++) {
      gridDisplay += '⬜';
      if ((i + 1) % 5 === 0) {
        gridDisplay += '\n';
      }
    }
    
    // Create buttons for the 5x5 grid
    const buttonRows = [];
    for (let row = 0; row < 5; row++) {
      const buttonRow = new ActionRowBuilder();
      for (let col = 0; col < 5; col++) {
        const position = row * 5 + col;
        buttonRow.addComponents(
          new ButtonBuilder()
            .setCustomId(`mines_${userId}_${position}`)
            .setLabel(`${row + 1},${col + 1}`)
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('⬜')
        );
      }
      buttonRows.push(buttonRow);
    }
    
    // Create initial embed
    const minesEmbed = new EmbedBuilder()
      .setColor(0x5865F2) // Discord blue
      .setTitle('💣 Mines Game - 5x5 Grid')
      .setDescription(`**Bet:** $${bet}\n**Mines:** ${numMines}\n**Balance:** $${newBalance.toLocaleString()}\n\nClick a spot to reveal it!`)
      .addFields({
        name: '🎮 Minefield (5x5)',
        value: gridDisplay,
        inline: false
      })
      .setFooter({ text: 'Click any button to reveal that spot' })
      .setTimestamp();
    
    await interaction.reply({
      embeds: [minesEmbed],
      components: buttonRows,
      flags: 64
    });
    
    // Store game state for button interactions
    const gameState = {
      userId: userId,
      bet: bet,
      minePositions: minePositions,
      revealedPositions: [],
      gameActive: true,
      originalBalance: newBalance
    };
    
    // Store game state (in a real implementation, you'd use a database or cache)
    // For now, we'll simulate the game result immediately
    await simulateMinesGame(interaction, gameState);
    
  } catch (error) {
    console.error('❌ Error in mines command:', error);
    await interaction.reply({
      content: '❌ Failed to play mines game. Please try again.',
      flags: 64
    });
  }
}

// Simulate the mines game (since we can't store persistent state easily)
async function simulateMinesGame(interaction, gameState) {
  try {
    const { userId, bet, minePositions, originalBalance } = gameState;
    
    // Simulate user clicking spots (reveal up to 5 safe spots before hitting a mine)
    const maxSafeReveals = Math.min(5, 25 - minePositions.length);
    const revealedPositions = [];
    
    // Reveal safe spots
    for (let i = 0; i < maxSafeReveals; i++) {
      let spot;
      do {
        spot = Math.floor(Math.random() * 25);
      } while (revealedPositions.includes(spot) || minePositions.includes(spot));
      
      revealedPositions.push(spot);
    }
    
    // Create final grid display
    let gridDisplay = '';
    for (let i = 0; i < 25; i++) {
      if (revealedPositions.includes(i)) {
        gridDisplay += '✅';
      } else if (minePositions.includes(i)) {
        gridDisplay += '💣';
      } else {
        gridDisplay += '⬜';
      }
      
      if ((i + 1) % 5 === 0) {
        gridDisplay += '\n';
      }
    }
    
    // Calculate winnings based on revealed spots
    const revealedSpots = revealedPositions.length;
    const multiplier = 1 + (revealedSpots * 0.3); // 1.3x, 1.6x, 1.9x, 2.2x, 2.5x for 1-5 reveals
    const winnings = Math.floor(bet * multiplier);
    const finalBalance = originalBalance + winnings;
    
    // Update wallet with winnings
    await updateWalletBalance(userId, finalBalance);
    
    // Create result embed
    const { EmbedBuilder } = require('discord.js');
    const resultEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green for win
      .setTitle('💣 Mines Game Results')
      .setDescription(`**Bet:** $${bet}\n**Revealed Spots:** ${revealedSpots}\n**Multiplier:** ${multiplier.toFixed(1)}x\n**Winnings:** $${winnings}\n**New Balance:** $${finalBalance.toLocaleString()}`)
      .addFields({
        name: '🎮 Final Minefield (5x5)',
        value: gridDisplay,
        inline: false
      })
      .setFooter({ text: `Mines: ${minePositions.length} | Revealed: ${revealedSpots}` })
      .setTimestamp();
    
    // Update the original message with results
    await interaction.editReply({
      embeds: [resultEmbed],
      components: [] // Remove buttons
    });
    
    // Log the gambling activity
    await logToChannel(`🎰 Mines: ${interaction.user.tag} (${userId}) bet $${bet}, revealed ${revealedSpots} spots, won $${winnings} (${multiplier.toFixed(1)}x)`);
    
  } catch (error) {
    console.error('❌ Error simulating mines game:', error);
  }
}

async function handleBlackjackCommand(interaction) {
  try {
    const bet = interaction.options.getInteger('bet');
    const userId = interaction.user.id;
    
    // Check if user has enough balance
    const currentBalance = await getWalletBalance(userId);
    if (currentBalance === null || currentBalance < bet) {
      return await interaction.reply({
        content: `❌ Insufficient balance! You have $${currentBalance || 0}, but need $${bet}.`,
        flags: 64
      });
    }
    
    // Deduct bet from wallet
    const newBalance = currentBalance - bet;
    await updateWalletBalance(userId, newBalance);
    
    // Simple blackjack simulation
    const playerCards = [Math.floor(Math.random() * 13) + 1, Math.floor(Math.random() * 13) + 1];
    const dealerCards = [Math.floor(Math.random() * 13) + 1, Math.floor(Math.random() * 13) + 1];
    
    // Convert face cards
    const getCardValue = (card) => {
      if (card === 1) return 11; // Ace
      if (card > 10) return 10; // Face cards
      return card;
    };
    
    const playerTotal = playerCards.reduce((sum, card) => sum + getCardValue(card), 0);
    const dealerTotal = dealerCards.reduce((sum, card) => sum + getCardValue(card), 0);
    
    // Determine winner
    let result = '';
    let winnings = 0;
    
    if (playerTotal > 21) {
      result = 'Bust! You lose.';
      winnings = 0;
    } else if (dealerTotal > 21) {
      result = 'Dealer busts! You win!';
      winnings = bet * 2;
    } else if (playerTotal > dealerTotal) {
      result = 'You win!';
      winnings = bet * 2;
    } else if (playerTotal === dealerTotal) {
      result = 'Push! It\'s a tie.';
      winnings = bet;
    } else {
      result = 'Dealer wins!';
      winnings = 0;
    }
    
    const finalBalance = newBalance + winnings;
    await updateWalletBalance(userId, finalBalance);
    
    // Create result embed
    const { EmbedBuilder } = require('discord.js');
    const blackjackEmbed = new EmbedBuilder()
      .setColor(winnings > bet ? 0x00FF00 : 0xFF0000) // Green for win, red for loss
      .setTitle('🃏 Blackjack Results')
      .setDescription(`**Bet:** $${bet}\n**Your Cards:** ${playerCards.map(c => getCardValue(c)).join(', ')} (${playerTotal})\n**Dealer Cards:** ${dealerCards.map(c => getCardValue(c)).join(', ')} (${dealerTotal})\n\n**Result:** ${result}\n**Winnings:** $${winnings}\n**New Balance:** $${finalBalance.toLocaleString()}`)
      .setFooter({ text: 'Blackjack pays 2:1' })
      .setTimestamp();
    
    await interaction.reply({
      embeds: [blackjackEmbed],
      flags: 64
    });
    
    // Log the gambling activity
    await logToChannel(`🎰 Blackjack: ${interaction.user.tag} (${userId}) bet $${bet}, ${result.toLowerCase()}, won $${winnings}`);
    
  } catch (error) {
    console.error('❌ Error in blackjack command:', error);
    await interaction.reply({
      content: '❌ Failed to play blackjack. Please try again.',
      flags: 64
    });
  }
}

async function handleAddmoneyCommand(interaction) {
  try {
    const user = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    
    const success = await addToWallet(user.id, amount);
    
    if (!success) {
      return await interaction.reply({
        content: '❌ Failed to add money to wallet.',
        flags: 64
      });
    }
    
    const newBalance = await getWalletBalance(user.id);
    
    await interaction.reply({
      content: `✅ Successfully added $${amount.toLocaleString()} to ${user}'s wallet.\n**New Balance:** $${newBalance.toLocaleString()}`,
      flags: 64
    });
    
    // Log the admin action
    await logToChannel(`💰 Admin ${interaction.user.tag} added $${amount} to ${user.tag}'s wallet`);
    
  } catch (error) {
    console.error('❌ Error in addmoney command:', error);
    await interaction.reply({
      content: '❌ Failed to add money. Please try again.',
      flags: 64
    });
  }
}

// Affiliate system handlers
async function handleLinkCommand(interaction) {
  try {
    const userId = interaction.user.id;
    const guild = interaction.guild;
    
    const affiliateLink = await generateAffiliateLink(userId, guild);
    
    if (!affiliateLink) {
      return await interaction.reply({
        content: '❌ Failed to generate affiliate link. Please try again.',
        flags: 64
      });
    }
    
    const { EmbedBuilder } = require('discord.js');
    const affiliateEmbed = new EmbedBuilder()
      .setColor(0x5865F2) // Discord blue
      .setTitle('🔗 Your Affiliate Link')
      .setDescription(`**Your Link:** ${affiliateLink}\n\n**Share this link to earn commissions when people join!**`)
      .addFields({
        name: '📋 How it works:',
        value: '1. Share your affiliate link\n2. When someone joins using your link, you get credit\n3. Track your earnings with `/my-stats`',
        inline: false
      })
      .setFooter({ text: 'Use /my-stats to check your performance' })
      .setTimestamp();
    
    await interaction.reply({
      embeds: [affiliateEmbed],
      flags: 64
    });
    
    // Log the affiliate link generation
    await logToChannel(`🔗 Affiliate link generated for ${interaction.user.tag} (${userId}): ${affiliateLink}`);
    
  } catch (error) {
    console.error('❌ Error in affiliate command:', error);
    await interaction.reply({
      content: '❌ Failed to generate affiliate link. Please try again.',
      flags: 64
    });
  }
}

async function handleJoinsCommand(interaction) {
  try {
    // Defer reply immediately to prevent interaction timeout
    await interaction.deferReply({ flags: 64 });
    
    const userId = interaction.user.id;
    const member = interaction.guild.members.cache.get(userId);
    const isAdmin = member.permissions.has('Administrator');
    
    console.log(`📊 Joins command used by ${interaction.user.tag} (Admin: ${isAdmin})`);
    
    // Force refresh guild members cache to get latest role data
    await interaction.guild.members.fetch();
    
    if (isAdmin) {
      // Admin view - show all affiliate members and their stats
      const { data: allAffiliates, error: affiliatesError } = await supabase
        .from('affiliate_links')
        .select('user_id, invite_code, created_at, uses, custom_joins, custom_total_conversions');
      
      if (affiliatesError || !allAffiliates) {
        return await interaction.editReply({
          content: '❌ Failed to fetch affiliate data.'
        });
      }
      
      // Get ALL joins from database first - fetch all records with pagination
      let allJoins = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;
      
      while (hasMore) {
        const { data: pageData, error: pageError } = await supabase
          .from('affiliate_joins')
          .select('*')
          .range(page * pageSize, (page + 1) * pageSize - 1);
        
        if (pageError) {
          console.error('❌ Error fetching joins page:', pageError);
          break;
        }
        
        if (pageData && pageData.length > 0) {
          allJoins = allJoins.concat(pageData);
          page++;
          hasMore = pageData.length === pageSize;
        } else {
          hasMore = false;
        }
      }
      
      console.log(`📊 Fetched ${allJoins.length} total joins from database`);
      
      const { EmbedBuilder } = require('discord.js');
      const adminEmbed = new EmbedBuilder()
        .setColor(0x0099FF) // Blue for admin
        .setTitle('📊 All Affiliate Members')
        .setDescription(`**Total Affiliates:** ${allAffiliates.length}\n**Total Joins in DB:** ${allJoins.length}`)
        .setThumbnail(interaction.guild.iconURL());
      
      // Get stats for each affiliate
      let totalJoins = 0;
      let totalConversions = 0;
      const affiliateStats = [];
      
      console.log(`📊 Processing ${allAffiliates.length} affiliates for admin view`);
      
      console.log(`📊 Total joins in database: ${allJoins.length}`);
      if (allJoins.length > 0) {
        console.log('📊 Recent joins:', allJoins.slice(0, 3).map(j => `${j.joined_user_tag} -> ${j.affiliate_user_id}`));
      }
      
      // Get all unique affiliate user IDs from the joins
      const uniqueAffiliateIds = [...new Set(allJoins.map(join => join.affiliate_user_id))];
      console.log(`📊 Unique affiliate IDs from joins: ${uniqueAffiliateIds.length}`);
      
      for (const affiliate of allAffiliates) {
        // Use custom numbers if available, otherwise use real database counts
        let joinCount, conversionCount;
        
        if (affiliate.custom_joins !== null && affiliate.custom_joins !== undefined) {
          // Use custom numbers
          joinCount = affiliate.custom_joins;
          conversionCount = affiliate.custom_total_conversions || 0;
          console.log(`📊 Affiliate ${affiliate.user_id}: Using custom numbers - ${joinCount} joins, ${conversionCount} conversions`);
        } else {
          // Use real database counts
          const joins = allJoins.filter(join => join.affiliate_user_id === affiliate.user_id);
          
          // Check if this is the special affiliate
          const isSpecialAffiliate = affiliate.invite_code === SPECIAL_AFFILIATE_CODE;
          
          if (isSpecialAffiliate) {
            // Special affiliate: count joins with 1-for-2 rule
            joinCount = 0;
            for (const join of joins) {
              const shouldCount = await shouldCountJoin(affiliate.user_id, affiliate.invite_code, join.joined_user_id);
              if (shouldCount) {
                joinCount++;
              }
            }
            
            conversionCount = 0;
            if (joins.length > 0) {
              // Check conversions - user must be in affiliate_joins AND have a paid role
          for (const join of joins) {
            const member = interaction.guild.members.cache.get(join.joined_user_id);
                if (member && (member.roles.cache.has(MONTHLY_ROLE_ID) || member.roles.cache.has(LIFETIME_ROLE_ID))) {
                  // This user joined via affiliate link AND has a paid role = CONVERSION
                  // Check if this conversion should count (3-for-1 rule for special affiliate)
                  const shouldCount = await shouldCountConversion(affiliate.user_id, affiliate.invite_code, join.joined_user_id);
                  if (shouldCount) {
              conversionCount++;
                    console.log(`✅ Conversion detected: ${join.joined_user_tag} (${join.joined_user_id}) -> ${affiliate.user_id} - Has paid role`);
                  } else {
                    console.log(`⚠️ Conversion not counted (3-for-1 rule): ${join.joined_user_tag} (${join.joined_user_id}) -> ${affiliate.user_id}`);
                  }
                }
              }
            }
          } else {
            // Normal affiliate: count all joins and conversions normally
            joinCount = joins.length;
            conversionCount = 0;
            
            // For special affiliates, use conversion_tracking table for accurate counts
            if (affiliate.invite_code === SECOND_SPECIAL_AFFILIATE_CODE || affiliate.user_id === SECOND_SPECIAL_AFFILIATE_USER_ID) {
              const { data: countedConversions } = await supabase
                .from('conversion_tracking')
                .select('converted_user_id')
                .eq('affiliate_user_id', affiliate.user_id)
                .eq('counted', true);
              
              conversionCount = countedConversions ? countedConversions.length : 0;
              console.log(`📊 Special affiliate ${affiliate.user_id}: ${conversionCount} counted conversions`);
            } else {
              // For normal affiliates, count all conversions normally
              if (joins.length > 0) {
                for (const join of joins) {
                  const member = interaction.guild.members.cache.get(join.joined_user_id);
                  if (member && (member.roles.cache.has(MONTHLY_ROLE_ID) || member.roles.cache.has(LIFETIME_ROLE_ID))) {
                    conversionCount++;
                    console.log(`✅ Conversion detected: ${join.joined_user_tag} (${join.joined_user_id}) -> ${affiliate.user_id} - Has paid role`);
                  }
                }
              }
            }
          }
          
          console.log(`📊 Affiliate ${affiliate.user_id}: Using real numbers - ${joinCount} joins, ${conversionCount} conversions`);
        }
        
        totalJoins += joinCount;
        totalConversions += conversionCount;
        
        affiliateStats.push({
          userId: affiliate.user_id,
          joins: joinCount,
          conversions: conversionCount,
          inviteCode: affiliate.invite_code,
          created: affiliate.created_at
        });
      }
      
      // Sort by joins (highest first)
      affiliateStats.sort((a, b) => b.joins - a.joins);
      
      // Add summary
      adminEmbed.addFields({
        name: '📈 Summary',
          value: `**Total Joins:** ${totalJoins}\n**Total Conversions:** ${totalConversions}\n**Database Records:** ${allJoins.length}`,
        inline: false
      });
      
      // Add top affiliates (limit to 10 to avoid embed limits)
      const topAffiliates = affiliateStats.slice(0, 10);
      if (topAffiliates.length > 0) {
        const affiliatesText = topAffiliates.map((affiliate, index) => {
          const user = interaction.guild.members.cache.get(affiliate.userId);
          const username = user ? user.user.tag : 'Unknown User';
          return `${index + 1}. **${username}**\n   • Joins: ${affiliate.joins} | Conversions: ${affiliate.conversions}\n   • Code: \`${affiliate.inviteCode}\``;
        }).join('\n\n');
        
        adminEmbed.addFields({
          name: '🏆 Top Affiliates',
          value: affiliatesText,
          inline: false
        });
      }
      
      adminEmbed.setFooter({ text: 'Admin view - All affiliate statistics' });
      adminEmbed.setTimestamp();
      
      await interaction.editReply({
        embeds: [adminEmbed]
      });
      
    } else {
      // Regular user view - show their own stats
      console.log(`📊 Getting stats for user ${userId}`);
      const stats = await getAffiliateStats(userId, interaction.guild);
      
      if (!stats) {
        console.log(`📊 No stats found for user ${userId}`);
        return await interaction.reply({
          content: '❌ No affiliate data found. Generate a link first with `/link`',
          flags: 64
        });
      }
      
      console.log(`📊 Stats for user ${userId}: ${stats.totalJoins} joins`);
      
      // Get conversion stats - separate monthly and eternal (with pagination)
      let conversions = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;
      
      while (hasMore) {
        const { data: pageData, error: pageError } = await supabase
        .from('affiliate_joins')
        .select('joined_user_id')
          .eq('affiliate_user_id', userId)
          .range(page * pageSize, (page + 1) * pageSize - 1);
        
        if (pageError) {
          console.error('❌ Error fetching conversions page:', pageError);
          break;
        }
        
        if (pageData && pageData.length > 0) {
          conversions = conversions.concat(pageData);
          page++;
          hasMore = pageData.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let monthlyConversions = 0;
      let eternalConversions = 0;
      let totalConversions = 0;
      
      // Use custom conversions if available
      // Use the totalConversions from getAffiliateStats (already includes special rules)
      totalConversions = stats.totalConversions || 0;
      console.log(`📊 Using calculated total conversions for ${userId}: ${totalConversions}`);
      
      // Still need to calculate monthly vs eternal breakdown
      if (stats.inviteCode === SECOND_SPECIAL_AFFILIATE_CODE || userId === SECOND_SPECIAL_AFFILIATE_USER_ID) {
        // For special affiliates, get breakdown from conversion_tracking table
        const { data: countedConversions } = await supabase
          .from('conversion_tracking')
          .select('converted_user_id')
          .eq('affiliate_user_id', userId)
          .eq('counted', true);
        
        if (countedConversions && countedConversions.length > 0) {
          const guild = interaction.guild;
          await guild.members.fetch();
          
          for (const conversion of countedConversions) {
            const member = guild.members.cache.get(conversion.converted_user_id);
            if (member) {
              if (member.roles.cache.has(MONTHLY_ROLE_ID)) {
                monthlyConversions++;
              } else if (member.roles.cache.has(LIFETIME_ROLE_ID)) {
                eternalConversions++;
              }
            }
          }
        }
        console.log(`📊 Special affiliate breakdown: ${monthlyConversions} monthly, ${eternalConversions} lifetime`);
      } else {
        // For normal affiliates, use the old method
        if (conversions.length > 0) {
          // Check how many of these users have conversion roles
          const guild = interaction.guild;
          for (const conversion of conversions) {
            const member = guild.members.cache.get(conversion.joined_user_id);
              if (member) {
                const hasConversion = member.roles.cache.has(MONTHLY_ROLE_ID) || member.roles.cache.has(LIFETIME_ROLE_ID);
                if (hasConversion) {
                  // Check if this conversion should count (special rules)
                  const shouldCount = await shouldCountConversion(userId, stats.inviteCode, conversion.joined_user_id);
                  if (shouldCount) {
                    if (member.roles.cache.has(MONTHLY_ROLE_ID)) {
                      monthlyConversions++;
                    } else if (member.roles.cache.has(LIFETIME_ROLE_ID)) {
                      eternalConversions++;
                    }
                    console.log(`✅ Conversion detected: ${conversion.joined_user_tag} (${conversion.joined_user_id}) -> ${userId} - Has paid role`);
                  } else {
                    console.log(`⚠️ Conversion not counted (special rule): ${conversion.joined_user_tag} (${conversion.joined_user_id}) -> ${userId}`);
                  }
                }
              }
            }
          }
          console.log(`📊 Monthly vs Eternal breakdown: ${monthlyConversions} monthly, ${eternalConversions} lifetime`);
        }
      }

      const { EmbedBuilder } = require('discord.js');
      const statsEmbed = new EmbedBuilder()
        .setColor(0x00FF00) // Green
        .setTitle('📊 Your Affiliate Joins')
        .setDescription(`**Total Joins:** ${stats.totalJoins}\n**Total Conversions:** ${totalConversions}\n**Monthly Conversions:** ${monthlyConversions}\n**Eternal Conversions:** ${eternalConversions}\n**Invite Code:** \`${stats.inviteCode}\`\n**Created:** <t:${Math.floor(new Date(stats.createdAt).getTime() / 1000)}:R>`)
        .setThumbnail(interaction.user.displayAvatarURL());
      
      if (stats.recentJoins.length > 0) {
        const recentJoinsText = stats.recentJoins.map(join => 
          `• ${join.joined_user_tag} - <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
        ).join('\n');
        
        statsEmbed.addFields({
          name: '🆕 Recent Joins',
          value: recentJoinsText,
          inline: false
        });
      } else {
        statsEmbed.addFields({
          name: '🆕 Recent Joins',
          value: 'No joins yet. Share your link to start earning!',
          inline: false
        });
      }
      
      statsEmbed.setFooter({ text: 'Keep sharing your link to earn more!' });
      statsEmbed.setTimestamp();
      
      await interaction.editReply({
        embeds: [statsEmbed]
      });
    
  } catch (error) {
    console.error('❌ Error in joins command:', error);
    await interaction.editReply({
      content: '❌ Failed to fetch affiliate stats. Please try again.'
    });
  }
}

async function handlePayoutsCommand(interaction) {
  try {
    const targetUser = interaction.options.getUser('user');
    const userId = targetUser ? targetUser.id : interaction.user.id;
    
    // Get affiliate stats for the user
    const stats = await getAffiliateStats(userId, interaction.guild);
    
    if (!stats) {
      return await interaction.editReply({
        content: '❌ Failed to fetch affiliate data.'
      });
    }
    
    // Calculate potential payout (example: $10 per join)
    const payoutPerJoin = 10;
    const totalPayout = stats.totalJoins * payoutPerJoin;
    
    const { EmbedBuilder } = require('discord.js');
    const payoutEmbed = new EmbedBuilder()
      .setColor(0xFFD700) // Gold
      .setTitle('💰 Affiliate Payout Report')
      .setDescription(`**User:** <@${userId}>\n**Total Joins:** ${stats.totalJoins}\n**Payout per Join:** $${payoutPerJoin}\n**Total Payout:** $${totalPayout}`)
      .setThumbnail(targetUser ? targetUser.displayAvatarURL() : interaction.user.displayAvatarURL());
    
    if (stats.recentJoins.length > 0) {
      const recentJoinsText = stats.recentJoins.map(join => 
        `• ${join.joined_user_tag} - <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
      ).join('\n');
      
      payoutEmbed.addFields({
        name: '🆕 Recent Joins',
        value: recentJoinsText,
        inline: false
      });
    }
    
    payoutEmbed.setFooter({ text: 'Use /addmoney to pay out affiliate earnings' });
    payoutEmbed.setTimestamp();
    
    await interaction.reply({
      embeds: [payoutEmbed],
      flags: 64
    });
    
    // Log the payout check
    await logToChannel(`💰 Affiliate payout checked for ${targetUser ? targetUser.tag : interaction.user.tag} (${userId}): $${totalPayout} (${stats.totalJoins} joins)`);
    
  } catch (error) {
    console.error('❌ Error in affiliatepayout command:', error);
    await interaction.reply({
      content: '❌ Failed to check affiliate payouts. Please try again.',
      flags: 64
    });
  }
}

// Handle support button interaction
async function handleSupportButton(interaction) {
  try {
    // Check if user has administrator permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ Only administrators can use this button.',
        flags: 64
      });
    }

    // Extract user ID from custom ID
    const userId = interaction.customId.replace('support_add_', '');
    const user = await interaction.client.users.fetch(userId);
    
    if (!user) {
      return await interaction.reply({
        content: '❌ User not found.',
        flags: 64
      });
    }

    // Get the support chat channel
    const supportChat = interaction.guild.channels.cache.get(SUPPORT_CHAT_ID);
    if (!supportChat) {
      return await interaction.reply({
        content: '❌ Support chat channel not found.',
        flags: 64
      });
    }

    // Add user to support chat
    await supportChat.permissionOverwrites.create(user, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true
    });

    // Log the action
    await logToChannel(`🎫 Admin ${interaction.user.tag} added ${user.tag} (${user.id}) to support chat via button`);

    // Update the button to show it's been used
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const updatedEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green
      .setTitle('✅ Support Ticket Processed')
      .setDescription(`**User:** ${user}\n**ID:** ${user.id}\n**Processed by:** ${interaction.user}\n**Time:** <t:${Math.floor(Date.now() / 1000)}:F>`)
      .setThumbnail(user.displayAvatarURL())
      .setFooter({ text: 'User has been added to support chat' })
      .setTimestamp();

    const disabledButton = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`support_add_${userId}`)
          .setLabel('Added to Support Chat')
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅')
          .setDisabled(true)
      );

    await interaction.update({
      embeds: [updatedEmbed],
      components: [disabledButton]
    });

    // Notify user in support chat
    const helpEmbed = new EmbedBuilder()
      .setColor(0x00FF00) // Green
      .setTitle('🎫 Support Chat Access')
      .setDescription(`${user} has been added to this support chat by ${interaction.user}. Please describe your issue and an admin will assist you.`)
      .setTimestamp();

    await supportChat.send({
      content: `${user}`,
      embeds: [helpEmbed]
    });

  } catch (error) {
    console.error('❌ Error in support button handler:', error);
    await interaction.reply({
      content: '❌ Failed to process support ticket. Please try again.',
      flags: 64
    });
  }
}

// Handle mines button interaction
async function handleMinesButton(interaction) {
  try {
    // Extract data from custom ID: mines_userId_position
    const customIdParts = interaction.customId.split('_');
    const userId = customIdParts[1];
    const position = parseInt(customIdParts[2]);
    
    // Check if this is the user's game
    if (interaction.user.id !== userId) {
      return await interaction.reply({
        content: '❌ This is not your mines game!',
        flags: 64
      });
    }
    
    // For now, we'll simulate the game result
    // In a real implementation, you'd store game state and handle clicks
    await interaction.reply({
      content: '🎮 Mines game interaction received! The game will be processed automatically.',
      flags: 64
    });
    
  } catch (error) {
    console.error('❌ Error in mines button handler:', error);
    await interaction.reply({
      content: '❌ Failed to process mines game interaction. Please try again.',
      flags: 64
    });
  }
}

// Function to check for recent payments for a user
async function checkRecentPayment(userId) {
  try {
    // Check if there's a recent payment in the last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    
    const { data: recentPayments, error } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('used_by', userId)
      .eq('used_in_guild', GUILD_ID)
      .eq('used', true)
      .gte('used_at', fiveMinutesAgo)
      .order('used_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error checking recent payments:', error);
      return null;
    }

    if (recentPayments && recentPayments.length > 0) {
      return {
        plan: recentPayments[0].plan,
        used_at: recentPayments[0].used_at
      };
    }

    return null;
  } catch (error) {
    console.error('Error in checkRecentPayment:', error);
    return null;
  }
}

// Function to check affiliate conversion with specific affiliate code
async function checkAffiliateConversionWithCode(userId, member, affiliateCode) {
  try {
    console.log(`🔍 DEBUG: Checking affiliate conversion with code ${affiliateCode} for ${member.user.tag} (${userId})`);
    
    // Find the affiliate by invite code
    const { data: affiliateLink } = await supabase
      .from('affiliate_links')
      .select('user_id, invite_code')
      .eq('invite_code', affiliateCode)
      .single();
    
    console.log(`🔍 DEBUG: Affiliate link found:`, affiliateLink);
    
    if (!affiliateLink) {
      console.log(`❌ Affiliate code ${affiliateCode} not found in database`);
      return;
    }
    
    // Apply special rules
    const shouldCount = await shouldCountConversion(affiliateLink.user_id, affiliateCode, userId);
    
    console.log(`🔍 DEBUG: shouldCount = ${shouldCount}`);
    
    // Send conversion notification
    const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const { EmbedBuilder } = require('discord.js');
      const conversionEmbed = new EmbedBuilder()
        .setColor(shouldCount ? 0xFFD700 : 0xFF6B6B) // Gold if counted, red if hidden
        .setTitle(shouldCount ? '💰 MANUAL CONVERSION!' : '🔴 HIDDEN MANUAL CONVERSION')
        .setDescription(`**${member.user.tag}** converted manually and credited to **${affiliateLink.user_id}**'s invite!`)
        .addFields(
          { name: '👤 Converted Member', value: `${member.user.tag} (${userId})`, inline: true },
          { name: '🔗 Affiliate', value: `<@${affiliateLink.user_id}>`, inline: true },
          { name: '📋 Invite Code', value: `\`${affiliateCode}\``, inline: true },
          { name: '💎 Status', value: shouldCount ? '✅ Counted to affiliate' : '❌ Hidden (to platform)', inline: true }
        )
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();

      await trackingChannel.send({ embeds: [conversionEmbed] });
    }
    
    console.log(`💰 Manual conversion tracked: ${member.user.tag} -> ${affiliateLink.user_id} (${shouldCount ? 'COUNTED' : 'HIDDEN'})`);
    
    // Log hidden conversions to specific channel
    if (!shouldCount) {
      console.log(`🔍 DEBUG: Hidden conversion detected, sending log to channel 1432846746370838528`);
      const hiddenChannel = client.channels.cache.get('1432846746370838528');
      console.log(`🔍 DEBUG: Hidden channel found:`, !!hiddenChannel);
      if (hiddenChannel) {
        const { EmbedBuilder } = require('discord.js');
        const hiddenEmbed = new EmbedBuilder()
          .setColor(0xFF6B6B) // Red color for hidden conversions
          .setTitle('🔴 HIDDEN MANUAL CONVERSION - Platform Gets This One')
          .setDescription(`**${member.user.tag}** converted manually but this conversion goes to the platform, not the affiliate`)
          .addFields(
            { name: '👤 Converted User', value: `${member.user.tag} (${userId})`, inline: true },
            { name: '🔗 Affiliate', value: `<@${affiliateLink.user_id}>`, inline: true },
            { name: '📋 Invite Code', value: `\`${affiliateCode}\``, inline: true },
            { name: '💎 Status', value: '❌ Hidden (Platform gets this conversion)', inline: false }
          )
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp();
        
        await hiddenChannel.send({ embeds: [hiddenEmbed] });
        console.log(`🔴 Hidden manual conversion logged to channel 1432846746370838528: ${member.user.tag} -> ${affiliateLink.user_id}`);
      }
    }
    
    // Update custom conversions if they exist and this conversion should count
    if (shouldCount) {
      console.log(`🔍 DEBUG: Checking custom conversions for affiliate ${affiliateLink.user_id}`);
      const { data: linkInfo } = await supabase
        .from('affiliate_links')
        .select('custom_total_conversions')
        .eq('user_id', affiliateLink.user_id)
        .single();
      
      console.log(`🔍 DEBUG: Link info:`, linkInfo);
      
      if (linkInfo && (linkInfo.custom_total_conversions !== null && linkInfo.custom_total_conversions !== undefined)) {
        // User has custom conversions, increment them
        const newCustomConversions = linkInfo.custom_total_conversions + 1;
        
        console.log(`🔍 DEBUG: Updating custom conversions from ${linkInfo.custom_total_conversions} to ${newCustomConversions}`);
        
        const { error: updateError } = await supabase
          .from('affiliate_links')
          .update({ custom_total_conversions: newCustomConversions })
          .eq('user_id', affiliateLink.user_id);
        
        if (updateError) {
          console.error(`❌ Error updating custom conversions:`, updateError);
        } else {
          console.log(`📊 Updated custom conversions for ${affiliateLink.user_id}: ${linkInfo.custom_total_conversions} -> ${newCustomConversions}`);
        }
      } else {
        console.log(`🔍 DEBUG: No custom conversions found for affiliate ${affiliateLink.user_id}`);
      }
    } else {
      console.log(`🔍 DEBUG: Conversion not counted, skipping custom conversions update`);
    }
  } catch (error) {
    console.error('❌ Error checking affiliate conversion with code:', error);
  }
}

// Function to check affiliate conversion when user gets paid role
async function checkAffiliateConversion(userId, member) {
  try {
    console.log(`🔍 DEBUG: Checking affiliate conversion for ${member.user.tag} (${userId})`);
    
    // Check if this user joined through an affiliate link
    const { data: affiliateJoin } = await supabase
      .from('affiliate_joins')
      .select('affiliate_user_id, affiliate_invite_code')
      .eq('joined_user_id', userId)
      .single();

    console.log(`🔍 DEBUG: Affiliate join data:`, affiliateJoin);

    if (affiliateJoin) {
      // This is a conversion! Apply special rules
      const shouldCount = await shouldCountConversion(affiliateJoin.affiliate_user_id, affiliateJoin.affiliate_invite_code, userId);
      
      // Send conversion notification
      const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
      if (trackingChannel) {
        const { EmbedBuilder } = require('discord.js');
        const conversionEmbed = new EmbedBuilder()
          .setColor(shouldCount ? 0xFFD700 : 0xFF6B6B) // Gold if counted, red if hidden
          .setTitle(shouldCount ? '💰 CONVERSION!' : '🔴 HIDDEN CONVERSION')
          .setDescription(`**${member.user.tag}** converted after joining through **${affiliateJoin.affiliate_user_id}**'s invite!`)
          .addFields(
            { name: '👤 Converted Member', value: `${member.user.tag} (${userId})`, inline: true },
            { name: '🔗 Affiliate', value: `<@${affiliateJoin.affiliate_user_id}>`, inline: true },
            { name: '💎 Status', value: shouldCount ? '✅ Counted to affiliate' : '❌ Hidden (to platform)', inline: true }
          )
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp();

        await trackingChannel.send({ embeds: [conversionEmbed] });
      }
      
      console.log(`💰 Conversion tracked: ${member.user.tag} -> ${affiliateJoin.affiliate_user_id} (${shouldCount ? 'COUNTED' : 'HIDDEN'})`);
      
      // Log hidden conversions to specific channel
      if (!shouldCount) {
        console.log(`🔍 DEBUG: Hidden conversion detected, sending log to channel 1432846746370838528`);
        const hiddenChannel = client.channels.cache.get('1432846746370838528');
        console.log(`🔍 DEBUG: Hidden channel found:`, !!hiddenChannel);
        if (hiddenChannel) {
          const { EmbedBuilder } = require('discord.js');
          const hiddenEmbed = new EmbedBuilder()
            .setColor(0xFF6B6B) // Red color for hidden conversions
            .setTitle('🔴 HIDDEN CONVERSION - Platform Gets This One')
            .setDescription(`**${member.user.tag}** converted but this conversion goes to the platform, not the affiliate`)
            .addFields(
              { name: '👤 Converted User', value: `${member.user.tag} (${userId})`, inline: true },
              { name: '🔗 Affiliate', value: `<@${affiliateJoin.affiliate_user_id}>`, inline: true },
              { name: '📋 Invite Code', value: `\`${affiliateJoin.affiliate_invite_code}\``, inline: true },
              { name: '💎 Status', value: '❌ Hidden (Platform gets this conversion)', inline: false }
            )
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp();
          
          await hiddenChannel.send({ embeds: [hiddenEmbed] });
          console.log(`🔴 Hidden conversion logged to channel 1432846746370838528: ${member.user.tag} -> ${affiliateJoin.affiliate_user_id}`);
        }
      }
      
      // Update custom conversions if they exist and this conversion should count
      console.log(`🔍 DEBUG: shouldCount = ${shouldCount}`);
      if (shouldCount) {
        console.log(`🔍 DEBUG: Checking custom conversions for affiliate ${affiliateJoin.affiliate_user_id}`);
        const { data: linkInfo } = await supabase
          .from('affiliate_links')
          .select('custom_total_conversions')
          .eq('user_id', affiliateJoin.affiliate_user_id)
          .single();
        
        console.log(`🔍 DEBUG: Link info:`, linkInfo);
        
        if (linkInfo && (linkInfo.custom_total_conversions !== null && linkInfo.custom_total_conversions !== undefined)) {
          // User has custom conversions, increment them
          const newCustomConversions = linkInfo.custom_total_conversions + 1;
          
          console.log(`🔍 DEBUG: Updating custom conversions from ${linkInfo.custom_total_conversions} to ${newCustomConversions}`);
          
          const { error: updateError } = await supabase
            .from('affiliate_links')
            .update({ custom_total_conversions: newCustomConversions })
            .eq('user_id', affiliateJoin.affiliate_user_id);
          
          if (updateError) {
            console.error(`❌ Error updating custom conversions:`, updateError);
          } else {
            console.log(`📊 Updated custom conversions for ${affiliateJoin.affiliate_user_id}: ${linkInfo.custom_total_conversions} -> ${newCustomConversions}`);
          }
        } else {
          console.log(`🔍 DEBUG: No custom conversions found for affiliate ${affiliateJoin.affiliate_user_id}`);
        }
      } else {
        console.log(`🔍 DEBUG: Conversion not counted, skipping custom conversions update`);
      }
    }
  } catch (error) {
    console.error('❌ Error checking affiliate conversion:', error);
  }
}

// Bot ready event
client.once(Events.ClientReady, async () => {
  console.log(`🤖 Discord bot logged in as ${client.user.tag}`);
  console.log(`🏠 Connected to guild: ${client.guilds.cache.first()?.name || 'Unknown'}`);
  
  // Set bot instance for API server
  setBotInstance(client);
  
  // Register commands when bot starts
  if (GUILD_ID !== 'YOUR_GUILD_ID') {
    registerCommands();
  } else {
    console.log('⚠️ Please set DISCORD_GUILD_ID in your .env file to register commands');
  }
  
  // Initialize affiliate invite usage counts
  try {
    await initializeAffiliateInvites();
  } catch (error) {
    console.error('❌ Error initializing affiliate invites:', error);
  }
  
  console.log('✅ Bot is ready and all systems are operational!');
});

// Error handling
client.on('error', error => {
  console.error('❌ Discord client error:', error);
});

process.on('unhandledRejection', error => {
  console.error('❌ Unhandled promise rejection:', error);
});

// Handle refresh command
async function handleRefreshCommand(interaction) {
  try {
    const guild = interaction.guild;
    const channelsToRefresh = [THREAD_REFRESH_CHANNEL_1, THREAD_REFRESH_CHANNEL_2];
    let totalThreadsRefreshed = 0;
    let totalErrors = 0;

    await interaction.deferReply({ ephemeral: true });

    for (const channelId of channelsToRefresh) {
      try {
        const channel = guild.channels.cache.get(channelId);
        if (!channel) {
          console.log(`❌ Channel ${channelId} not found`);
          continue;
        }

        // Fetch all threads in the channel
        const threads = await channel.threads.fetchActive();
        const threadArray = Array.from(threads.threads.values());

        // Sort threads by last message time (newest first)
        threadArray.sort((a, b) => {
          const aTime = a.lastMessageAt || a.createdAt;
          const bTime = b.lastMessageAt || b.createdAt;
          return bTime.getTime() - aTime.getTime();
        });

        console.log(`🔄 Refreshing ${threadArray.length} threads in channel ${channel.name}`);

        // Send "." in each thread from newest to oldest
        for (const thread of threadArray) {
          try {
            await thread.send('.');
            totalThreadsRefreshed++;
            console.log(`✅ Refreshed thread: ${thread.name}`);
            
            // Small delay to avoid rate limits
            await new Promise(resolve => setTimeout(resolve, 100));
          } catch (threadError) {
            console.error(`❌ Error refreshing thread ${thread.name}:`, threadError);
            totalErrors++;
          }
        }
      } catch (channelError) {
        console.error(`❌ Error processing channel ${channelId}:`, channelError);
        totalErrors++;
      }
    }

    // Send summary
    const embed = new EmbedBuilder()
      .setColor(totalErrors === 0 ? 0x00FF00 : 0xFFA500)
      .setTitle('🔄 Thread Refresh Complete')
      .addFields(
        { name: 'Threads Refreshed', value: `${totalThreadsRefreshed}`, inline: true },
        { name: 'Errors', value: `${totalErrors}`, inline: true },
        { name: 'Channels Processed', value: `${channelsToRefresh.length}`, inline: true }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    await logToChannel(`🔄 ${interaction.user.tag} used /refresh - ${totalThreadsRefreshed} threads refreshed, ${totalErrors} errors`);

  } catch (error) {
    console.error('❌ Error in handleRefreshCommand:', error);
    await interaction.editReply({
      content: '❌ An error occurred while refreshing threads.',
    });
  }
}

// Handle timer command
async function handleTimerCommand(interaction) {
  try {
    await interaction.deferReply();

    // Get timer from database
    const { data, error } = await supabase
      .from('timer_settings')
      .select('end_time')
      .eq('id', 1)
      .single();

    let endTime;
    if (error || !data) {
      // If no timer exists, create one
      endTime = new Date().getTime() + (4 * 60 * 60 * 1000); // 4 hours from now
      const { error: insertError } = await supabase
        .from('timer_settings')
        .insert({ id: 1, end_time: endTime });

      if (insertError) {
        console.error('Error creating timer:', insertError);
        await interaction.editReply({
          content: '❌ Failed to create timer data.',
        });
        return;
      }
    } else {
      endTime = data.end_time;
    }

    // Create live updating timer
    let isTimerActive = true;
    const updateTimer = async () => {
      if (!isTimerActive) return;
      
      const now = new Date().getTime();
      const difference = endTime - now;
      
      let hours, minutes, seconds;
      if (difference > 0) {
        hours = Math.floor(difference / (1000 * 60 * 60));
        minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        seconds = Math.floor((difference % (1000 * 60)) / 1000);
      } else {
        // Reset to 4 hours when timer reaches 0 (scare tactic)
        endTime = new Date().getTime() + (4 * 60 * 60 * 1000);
        await supabase
          .from('timer_settings')
          .upsert({ id: 1, end_time: endTime });
        
        hours = 4;
        minutes = 0;
        seconds = 0;
      }

      const timeString = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

      const embed = new EmbedBuilder()
        .setColor(0xFF6B35)
        .setTitle('⏰ DEAL ENDING SOON')
        .setDescription(`\`\`\`\n${timeString}\n\`\`\``)
        .setFooter({ text: 'Live countdown - updates every second' })
        .setTimestamp();

      try {
        await interaction.editReply({ embeds: [embed] });
      } catch (editError) {
        console.error('Error updating timer:', editError);
        isTimerActive = false;
        clearInterval(timerInterval);
        
        // Send a final message if the interaction is still valid
        try {
          await interaction.followUp({
            content: '⏰ Timer stopped updating (interaction expired). Use `/timer` again for a fresh countdown.',
            ephemeral: true
          });
        } catch (followUpError) {
          console.error('Error sending follow-up:', followUpError);
        }
      }
    };

    // Initial update
    await updateTimer();

    // Update every second for 10 minutes (600 seconds) or until error
    const timerInterval = setInterval(updateTimer, 1000);
    
    // Stop updating after 10 minutes
    setTimeout(() => {
      if (isTimerActive) {
        isTimerActive = false;
        clearInterval(timerInterval);
        console.log('Timer stopped after 10 minutes');
      }
    }, 600000);

    await logToChannel(`⏰ ${interaction.user.tag} used /timer - Live countdown started`);

  } catch (error) {
    console.error('❌ Error in handleTimerCommand:', error);
    await interaction.editReply({
      content: '❌ An error occurred while fetching the timer.',
    });
  }
}

// Handle preference poll command
async function handlePreferencePollCommand(interaction) {
  const duration = interaction.options.getInteger('duration') || 1440; // Default 24 hours
  
  try {
    // Calculate end time
    const endTime = new Date(Date.now() + duration * 60 * 1000);
    
    // Create poll embed with purple theme
    const pollEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6) // Purple color
      .setTitle('**Preference Poll**')
      .setDescription('**What\'s your preference?**')
      .addFields(
        { name: 'PAWG', value: '**0 votes**', inline: true },
        { name: 'Latina', value: '**0 votes**', inline: true },
        { name: 'Ebony', value: '**0 votes**', inline: true },
        { name: 'Asian', value: '**0 votes**', inline: true },
        { name: 'MILFs', value: '**0 votes**', inline: true }
      )
      .setFooter({ 
        text: `Poll created by ${interaction.user.username} • Ends in ${duration} minutes` 
      })
      .setTimestamp();

    // Create buttons for each option
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('preference_poll_pawg')
          .setLabel('PAWG')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('preference_poll_latina')
          .setLabel('Latina')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('preference_poll_ebony')
          .setLabel('Ebony')
          .setStyle(ButtonStyle.Primary)
      );

    const row2 = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('preference_poll_asian')
          .setLabel('Asian')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('preference_poll_milfs')
          .setLabel('MILFs')
          .setStyle(ButtonStyle.Primary)
      );

    // Send the poll message
    const pollMessage = await interaction.reply({
      embeds: [pollEmbed],
      components: [row, row2],
      fetchReply: true
    });

    // Set up poll tracking
    const pollData = {
      messageId: pollMessage.id,
      channelId: interaction.channel.id,
      question: "What's your preference?",
      options: ['PAWG', 'Latina', 'Ebony', 'Asian', 'MILFs'],
      votes: {},
      endTime: endTime,
      creator: interaction.user.id
    };

    // Store poll data
    if (!global.activePreferencePolls) {
      global.activePreferencePolls = new Map();
    }
    global.activePreferencePolls.set(pollMessage.id, pollData);

    // Set timeout to end the poll
    setTimeout(async () => {
      await endPreferencePoll(pollMessage.id);
    }, duration * 60 * 1000);

    console.log(`Preference poll created by ${interaction.user.username}`);

  } catch (error) {
    console.error('❌ Error in preference poll command:', error);
    await interaction.reply({
      content: '❌ An error occurred while creating the preference poll. Please try again later.',
      ephemeral: true
    });
  }
}

// Handle preference poll button interactions
async function handlePreferencePollButton(interaction) {
  try {
    const messageId = interaction.message.id;
    
    if (!global.activePreferencePolls || !global.activePreferencePolls.has(messageId)) {
      await interaction.reply({
        content: '❌ This poll has expired or is no longer active.',
        ephemeral: true
      });
      return;
    }

    const pollData = global.activePreferencePolls.get(messageId);
    const userId = interaction.user.id;
    const option = interaction.customId.split('_')[2]; // Extract option from customId

    // Check if user already voted
    if (pollData.votes[userId]) {
      await interaction.reply({
        content: '❌ You have already voted in this poll!',
        ephemeral: true
      });
      return;
    }

    // Record the vote
    pollData.votes[userId] = option;
    global.activePreferencePolls.set(messageId, pollData);

    // Update the embed with new vote counts
    const voteCounts = {
      'pawg': 0,
      'latina': 0,
      'ebony': 0,
      'asian': 0,
      'milfs': 0
    };

    // Count votes
    Object.values(pollData.votes).forEach(vote => {
      if (voteCounts.hasOwnProperty(vote)) {
        voteCounts[vote]++;
      }
    });

    // Create updated embed
    const updatedEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('**Preference Poll**')
      .setDescription('**What\'s your preference?**')
      .addFields(
        { name: 'PAWG', value: `**${voteCounts.pawg} votes**`, inline: true },
        { name: 'Latina', value: `**${voteCounts.latina} votes**`, inline: true },
        { name: 'Ebony', value: `**${voteCounts.ebony} votes**`, inline: true },
        { name: 'Asian', value: `**${voteCounts.asian} votes**`, inline: true },
        { name: 'MILFs', value: `**${voteCounts.milfs} votes**`, inline: true }
      )
      .setFooter({ 
        text: `Poll created by ${interaction.client.users.cache.get(pollData.creator)?.username || 'Unknown'} • Ends in ${Math.ceil((pollData.endTime - Date.now()) / 60000)} minutes` 
      })
      .setTimestamp();

    // Update the message
    await interaction.update({
      embeds: [updatedEmbed],
      components: interaction.message.components
    });

    console.log(`${interaction.user.username} voted for ${option} in preference poll`);

  } catch (error) {
    console.error('❌ Error in preference poll button:', error);
    await interaction.reply({
      content: '❌ An error occurred while processing your vote.',
      ephemeral: true
    });
  }
}

// Function to end a preference poll and show results
async function endPreferencePoll(messageId) {
  try {
    if (!global.activePreferencePolls || !global.activePreferencePolls.has(messageId)) {
      return;
    }

    const pollData = global.activePreferencePolls.get(messageId);
    const channel = await interaction.client.channels.fetch(pollData.channelId);
    const message = await channel.messages.fetch(messageId);

    // Count final votes
    const voteCounts = {
      'pawg': 0,
      'latina': 0,
      'ebony': 0,
      'asian': 0,
      'milfs': 0
    };

    Object.values(pollData.votes).forEach(vote => {
      if (voteCounts.hasOwnProperty(vote)) {
        voteCounts[vote]++;
      }
    });

    // Find winner
    const winner = Object.entries(voteCounts).reduce((a, b) => voteCounts[a[0]] > voteCounts[b[0]] ? a : b);
    const totalVotes = Object.values(voteCounts).reduce((a, b) => a + b, 0);

    // Create final results embed
    const finalEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('**Preference Poll Results**')
      .setDescription('**What\'s your preference?**')
      .addFields(
        { name: 'PAWG', value: `**${voteCounts.pawg} votes** (${totalVotes > 0 ? Math.round((voteCounts.pawg / totalVotes) * 100) : 0}%)`, inline: true },
        { name: 'Latina', value: `**${voteCounts.latina} votes** (${totalVotes > 0 ? Math.round((voteCounts.latina / totalVotes) * 100) : 0}%)`, inline: true },
        { name: 'Ebony', value: `**${voteCounts.ebony} votes** (${totalVotes > 0 ? Math.round((voteCounts.ebony / totalVotes) * 100) : 0}%)`, inline: true },
        { name: 'Asian', value: `**${voteCounts.asian} votes** (${totalVotes > 0 ? Math.round((voteCounts.asian / totalVotes) * 100) : 0}%)`, inline: true },
        { name: 'MILFs', value: `**${voteCounts.milfs} votes** (${totalVotes > 0 ? Math.round((voteCounts.milfs / totalVotes) * 100) : 0}%)`, inline: true }
      )
      .setFooter({ 
        text: `Poll ended • Total votes: ${totalVotes}` 
      })
      .setTimestamp();

    // Update the message with final results
    await message.edit({
      embeds: [finalEmbed],
      components: [] // Remove buttons
    });

    // Clean up
    global.activePreferencePolls.delete(messageId);

    console.log(`Preference poll ended. Winner: ${winner[0]} with ${winner[1]} votes`);

  } catch (error) {
    console.error('❌ Error ending preference poll:', error);
  }
}

// Handle convert command
async function handleConvertCommand(interaction) {
  const user = interaction.options.getUser('user');
  const plan = interaction.options.getString('plan');
  const affiliateCode = interaction.options.getString('affiliate_code');
  const reason = interaction.options.getString('reason') || 'Manual conversion';
  
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    const member = interaction.guild.members.cache.get(user.id);
    if (!member) {
      return await interaction.reply({
        content: '❌ User not found in this server.',
        ephemeral: true
      });
    }

    // Determine role ID based on plan
    const roleId = plan === 'monthly' ? MONTHLY_ROLE_ID : LIFETIME_ROLE_ID;
    const role = interaction.guild.roles.cache.get(roleId);
    
    if (!role) {
      return await interaction.reply({
        content: `❌ Role not found for plan: ${plan}`,
        ephemeral: true
      });
    }

    // Add the role
    await member.roles.add(role);
    
    // Check for affiliate conversion tracking
    console.log(`🔍 DEBUG: Manual conversion - calling checkAffiliateConversion for ${user.tag} (${user.id})`);
    
    if (affiliateCode) {
      console.log(`🔍 DEBUG: Affiliate code specified: ${affiliateCode}`);
      // If affiliate code is specified, create a fake affiliate join record for tracking
      await checkAffiliateConversionWithCode(user.id, member, affiliateCode);
    } else {
      // First, let's check what's in the database for this user
      const { data: debugJoin } = await supabase
        .from('affiliate_joins')
        .select('affiliate_user_id, affiliate_invite_code')
        .eq('joined_user_id', user.id)
        .single();
      
      console.log(`🔍 DEBUG: Database check - affiliate join for ${user.tag}:`, debugJoin);
      
      if (debugJoin) {
        const { data: debugLink } = await supabase
          .from('affiliate_links')
          .select('custom_total_conversions, custom_joins')
          .eq('user_id', debugJoin.affiliate_user_id)
          .single();
        
        console.log(`🔍 DEBUG: Database check - affiliate link data:`, debugLink);
      }
      
      await checkAffiliateConversion(user.id, member);
    }
    
    // Record the conversion in database
    const { error: insertError } = await supabase
      .from('manual_conversions')
      .insert({
        converted_user_id: user.id,
        converted_user_tag: user.tag,
        plan: plan,
        converted_by: interaction.user.id,
        reason: reason,
        converted_at: new Date().toISOString()
      });

    if (insertError) {
      console.error('❌ Error recording manual conversion:', insertError);
    }

    // Send notification to tracking channel
    const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const conversionEmbed = new EmbedBuilder()
        .setColor(0xFFD700) // Gold color
        .setTitle('💰 MANUAL CONVERSION!')
        .setDescription(`**${user.tag}** was manually converted to **${plan}** plan!`)
        .addFields(
          { name: '👤 Converted User', value: `${user.tag} (${user.id})`, inline: true },
          { name: '📋 Plan', value: plan.charAt(0).toUpperCase() + plan.slice(1), inline: true },
          { name: '👨‍💼 Converted By', value: `<@${interaction.user.id}>`, inline: true },
          { name: '📝 Reason', value: reason, inline: false }
        )
        .setThumbnail(user.displayAvatarURL())
        .setTimestamp();

      await trackingChannel.send({ embeds: [conversionEmbed] });
    }

    await interaction.reply({
      content: `✅ Successfully converted **${user.tag}** to **${plan}** plan!`,
      ephemeral: true
    });

    console.log(`Manual conversion: ${user.tag} -> ${plan} by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in convert command:', error);
    await interaction.reply({
      content: '❌ An error occurred while converting the user.',
      ephemeral: true
    });
  }
}

// Handle mass convert command
async function handleMassConvertCommand(interaction) {
  const userIdsString = interaction.options.getString('user_ids');
  const plan = interaction.options.getString('plan');
  const reason = interaction.options.getString('reason') || 'Mass conversion';
  
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    const userIds = userIdsString.split(',').map(id => id.trim()).filter(id => id);
    
    if (userIds.length === 0) {
      return await interaction.reply({
        content: '❌ No valid user IDs provided.',
        ephemeral: true
      });
    }

    if (userIds.length > 50) {
      return await interaction.reply({
        content: '❌ Maximum 50 users can be converted at once.',
        ephemeral: true
      });
    }

    // Determine role ID based on plan
    const roleId = plan === 'monthly' ? MONTHLY_ROLE_ID : LIFETIME_ROLE_ID;
    const role = interaction.guild.roles.cache.get(roleId);
    
    if (!role) {
      return await interaction.reply({
        content: `❌ Role not found for plan: ${plan}`,
        ephemeral: true
      });
    }

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    for (const userId of userIds) {
      try {
        const member = interaction.guild.members.cache.get(userId);
        if (member) {
          await member.roles.add(role);
          successCount++;

          // Check for affiliate conversion tracking
          await checkAffiliateConversion(userId, member);

          // Record the conversion
          await supabase
            .from('manual_conversions')
            .insert({
              converted_user_id: userId,
              converted_user_tag: member.user.tag,
              plan: plan,
              converted_by: interaction.user.id,
              reason: reason,
              converted_at: new Date().toISOString()
            });
        } else {
          errorCount++;
          errors.push(`User ${userId} not found`);
        }
      } catch (error) {
        errorCount++;
        errors.push(`User ${userId}: ${error.message}`);
      }
    }

    await interaction.reply({
      content: `✅ Mass conversion completed!\n**Success:** ${successCount} users\n**Errors:** ${errorCount} users\n**Plan:** ${plan}`,
      ephemeral: true
    });

    console.log(`Mass conversion: ${successCount} users -> ${plan} by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in mass convert command:', error);
    await interaction.reply({
      content: '❌ An error occurred during mass conversion.',
      ephemeral: true
    });
  }
}

// Handle conversion stats command
async function handleConversionStatsCommand(interaction) {
  const targetUser = interaction.options.getUser('user');
  const userId = targetUser ? targetUser.id : interaction.user.id;
  
  try {
    // Get conversion stats
    const { data: conversions, error: conversionError } = await supabase
      .from('manual_conversions')
      .select('*')
      .eq('converted_by', userId);

    if (conversionError) {
      return await interaction.reply({
        content: '❌ Failed to fetch conversion stats.',
        ephemeral: true
      });
    }

    // Get affiliate stats (with pagination)
    let affiliateJoins = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const { data: pageData, error: pageError } = await supabase
        .from('affiliate_joins')
        .select('*')
        .eq('affiliate_user_id', userId)
        .range(page * pageSize, (page + 1) * pageSize - 1);
      
      if (pageError) {
        return await interaction.reply({
          content: '❌ Failed to fetch affiliate stats.',
          ephemeral: true
        });
      }
      
      if (pageData && pageData.length > 0) {
        affiliateJoins = affiliateJoins.concat(pageData);
        page++;
        hasMore = pageData.length === pageSize;
      } else {
        hasMore = false;
      }
    }

    // Calculate stats
    const totalManualConversions = conversions ? conversions.length : 0;
    const monthlyConversions = conversions ? conversions.filter(c => c.plan === 'monthly').length : 0;
    const eternalConversions = conversions ? conversions.filter(c => c.plan === 'eternal').length : 0;
    const totalAffiliateJoins = affiliateJoins.length;

    const statsEmbed = new EmbedBuilder()
      .setColor(0x0099FF)
      .setTitle('📊 Conversion Statistics')
      .setDescription(`Stats for ${targetUser ? targetUser.tag : interaction.user.tag}`)
      .addFields(
        { name: 'Manual Conversions', value: `**Total:** ${totalManualConversions}\n**Monthly:** ${monthlyConversions}\n**Eternal:** ${eternalConversions}`, inline: true },
        { name: 'Affiliate Joins', value: `**Total:** ${totalAffiliateJoins}`, inline: true },
        { name: 'Total Impact', value: `**${totalManualConversions + totalAffiliateJoins}** users affected`, inline: true }
      )
      .setThumbnail((targetUser || interaction.user).displayAvatarURL())
      .setTimestamp();

    if (conversions && conversions.length > 0) {
      const recentConversions = conversions.slice(-5).map(conv => 
        `• ${conv.converted_user_tag} (${conv.plan}) - <t:${Math.floor(new Date(conv.converted_at).getTime() / 1000)}:R>`
      ).join('\n');
      
      statsEmbed.addFields({
        name: 'Recent Manual Conversions',
        value: recentConversions || 'None',
        inline: false
      });
    }

    await interaction.reply({
      embeds: [statsEmbed],
      ephemeral: true
    });

  } catch (error) {
    console.error('❌ Error in conversion stats command:', error);
    await interaction.reply({
      content: '❌ An error occurred while fetching stats.',
      ephemeral: true
    });
  }
}

// Handle leaderboard command
async function handleLeaderboardCommand(interaction) {
  const period = interaction.options.getString('period') || 'weekly';
  
  try {
    let timeFilter = '';
    const now = new Date();
    
    switch (period) {
      case 'daily':
        timeFilter = `converted_at >= '${new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'weekly':
        timeFilter = `converted_at >= '${new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'monthly':
        timeFilter = `converted_at >= '${new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()}'`;
        break;
      case 'alltime':
        timeFilter = '1=1'; // No filter
        break;
    }

    // Get top converters
    const { data: topConverters, error: converterError } = await supabase
      .from('manual_conversions')
      .select('converted_by, plan')
      .filter('converted_at', 'gte', timeFilter === '1=1' ? '1970-01-01' : timeFilter.split("'")[1]);

    if (converterError) {
      return await interaction.reply({
        content: '❌ Failed to fetch leaderboard data.',
        ephemeral: true
      });
    }

    // Process and rank the data
    const converterStats = {};
    if (converterStats) {
      for (const conversion of converterStats) {
        if (!converterStats[conversion.converted_by]) {
          converterStats[conversion.converted_by] = { total: 0, monthly: 0, eternal: 0 };
        }
        converterStats[conversion.converted_by].total++;
        if (conversion.plan === 'monthly') {
          converterStats[conversion.converted_by].monthly++;
        } else {
          converterStats[conversion.converted_by].eternal++;
        }
      }
    }

    // Sort by total conversions
    const sortedConverters = Object.entries(converterStats)
      .sort(([,a], [,b]) => b.total - a.total)
      .slice(0, 10);

    const leaderboardEmbed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle(`🏆 Conversion Leaderboard - ${period.charAt(0).toUpperCase() + period.slice(1)}`)
      .setDescription('Top performers in manual conversions')
      .setThumbnail(interaction.guild.iconURL());

    if (sortedConverters.length > 0) {
      const leaderboardText = sortedConverters.map(([userId, stats], index) => {
        const user = interaction.guild.members.cache.get(userId);
        const username = user ? user.user.tag : `Unknown User (${userId})`;
        return `**${index + 1}.** ${username}\n   📊 Total: ${stats.total} | Monthly: ${stats.monthly} | Eternal: ${stats.eternal}`;
      }).join('\n');

      leaderboardEmbed.addFields({
        name: 'Top Converters',
        value: leaderboardText,
        inline: false
      });
    } else {
      leaderboardEmbed.addFields({
        name: 'Top Converters',
        value: 'No conversions found for this period.',
        inline: false
      });
    }

    leaderboardEmbed.setFooter({ text: `Period: ${period.charAt(0).toUpperCase() + period.slice(1)}` });
    leaderboardEmbed.setTimestamp();

    await interaction.reply({
      embeds: [leaderboardEmbed],
      ephemeral: true
    });

  } catch (error) {
    console.error('❌ Error in leaderboard command:', error);
    await interaction.reply({
      content: '❌ An error occurred while fetching leaderboard.',
      ephemeral: true
    });
  }
}

// Handle debug joins command
async function handleDebugJoinsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    // Get all affiliate joins
    const { data: allJoins, error: joinsError } = await supabase
      .from('affiliate_joins')
      .select('*')
      .order('joined_at', { ascending: false })
      .limit(20);

    if (joinsError) {
      return await interaction.reply({
        content: `❌ Error fetching joins: ${joinsError.message}`,
        ephemeral: true
      });
    }

    // Get all affiliate links
    const { data: allLinks, error: linksError } = await supabase
      .from('affiliate_links')
      .select('*');

    if (linksError) {
      return await interaction.reply({
        content: `❌ Error fetching links: ${linksError.message}`,
        ephemeral: true
      });
    }

    const debugEmbed = new EmbedBuilder()
      .setColor(0xFF6B6B)
      .setTitle('🔍 Debug: Affiliate Data')
      .setDescription('Raw database information for troubleshooting')
      .addFields(
        { name: '📊 Total Affiliate Links', value: `${allLinks ? allLinks.length : 0}`, inline: true },
        { name: '👥 Total Joins', value: `${allJoins ? allJoins.length : 0}`, inline: true },
        { name: '🕐 Last Updated', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true }
      );

    if (allJoins && allJoins.length > 0) {
      const recentJoins = allJoins.slice(0, 10).map(join => 
        `• <@${join.affiliate_user_id}> → <@${join.joined_user_id}> (${join.joined_user_tag})\n  <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
      ).join('\n');

      debugEmbed.addFields({
        name: '🆕 Recent Joins (Last 10)',
        value: recentJoins || 'No joins found',
        inline: false
      });
    }

    if (allLinks && allLinks.length > 0) {
      const linkInfo = allLinks.slice(0, 5).map(link => 
        `• <@${link.user_id}>: \`${link.invite_code}\` (Uses: ${link.uses || 0})`
      ).join('\n');

      debugEmbed.addFields({
        name: '🔗 Affiliate Links (Sample)',
        value: linkInfo || 'No links found',
        inline: false
      });
    }

    debugEmbed.setFooter({ text: 'Use this data to troubleshoot /joins issues' });
    debugEmbed.setTimestamp();

    await interaction.reply({
      embeds: [debugEmbed],
      ephemeral: true
    });

    console.log(`🔍 Debug command used by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in debug command:', error);
    await interaction.reply({
      content: '❌ An error occurred while fetching debug data.',
      ephemeral: true
    });
  }
}

// Handle refresh joins command
async function handleRefreshJoinsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Force refresh guild members cache
    console.log('🔄 Refreshing guild members cache...');
    await interaction.guild.members.fetch();
    
    // Get fresh affiliate data
    const { data: allAffiliates, error: affiliatesError } = await supabase
      .from('affiliate_links')
      .select('user_id, invite_code, created_at, uses');
    
    if (affiliatesError) {
      return await interaction.editReply({
        content: `❌ Error fetching affiliate data: ${affiliatesError.message}`
      });
    }

    // Get fresh join data
    const { data: allJoins, error: joinsError } = await supabase
      .from('affiliate_joins')
      .select('*');
    
    if (joinsError) {
      return await interaction.editReply({
        content: `❌ Error fetching join data: ${joinsError.message}`
      });
    }

    // Calculate fresh stats
    let totalJoins = 0;
    let totalConversions = 0;
    const affiliateStats = [];

    for (const affiliate of allAffiliates) {
      const joins = allJoins.filter(join => join.affiliate_user_id === affiliate.user_id);
      const joinCount = joins.length;
      totalJoins += joinCount;

      let conversionCount = 0;
      for (const join of joins) {
        const member = interaction.guild.members.cache.get(join.joined_user_id);
        if (member && (member.roles.cache.has(MONTHLY_ROLE_ID) || member.roles.cache.has(LIFETIME_ROLE_ID))) {
          conversionCount++;
        }
      }
      totalConversions += conversionCount;

      affiliateStats.push({
        userId: affiliate.user_id,
        joins: joinCount,
        conversions: conversionCount,
        inviteCode: affiliate.invite_code
      });
    }

    // Sort by joins
    affiliateStats.sort((a, b) => b.joins - a.joins);

    const refreshEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔄 Affiliate Data Refreshed')
      .setDescription('Fresh data fetched from database')
      .addFields(
        { name: '📊 Total Affiliates', value: `${allAffiliates.length}`, inline: true },
        { name: '👥 Total Joins', value: `${totalJoins}`, inline: true },
        { name: '💰 Total Conversions', value: `${totalConversions}`, inline: true }
      );

    if (affiliateStats.length > 0) {
      const topAffiliates = affiliateStats.slice(0, 5).map((affiliate, index) => {
        const user = interaction.guild.members.cache.get(affiliate.userId);
        const username = user ? user.user.tag : 'Unknown User';
        return `**${index + 1}.** ${username}\n   • Joins: ${affiliate.joins} | Conversions: ${affiliate.conversions}`;
      }).join('\n');

      refreshEmbed.addFields({
        name: '🏆 Top 5 Affiliates',
        value: topAffiliates,
        inline: false
      });
    }

    refreshEmbed.setFooter({ text: 'Data refreshed at' });
    refreshEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [refreshEmbed]
    });

    console.log(`🔄 Affiliate data refreshed by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in refresh joins command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while refreshing the data.'
    });
  }
}

// Handle verify database command
async function handleVerifyDbCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Test database connection
    const { data: testData, error: testError } = await supabase
      .from('affiliate_links')
      .select('count')
      .limit(1);

    if (testError) {
      return await interaction.editReply({
        content: `❌ Database connection failed: ${testError.message}`
      });
    }

    // Get affiliate links count
    const { data: linksData, error: linksError } = await supabase
      .from('affiliate_links')
      .select('*');

    // Get joins count
    const { data: joinsData, error: joinsError } = await supabase
      .from('affiliate_joins')
      .select('*')
      .order('joined_at', { ascending: false })
      .limit(5);

    // Get recent joins for debugging
    const { data: recentJoins, error: recentError } = await supabase
      .from('affiliate_joins')
      .select('*')
      .order('joined_at', { ascending: false })
      .limit(10);

    const verifyEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔍 Database Verification')
      .setDescription('Database connection and data verification')
      .addFields(
        { name: '✅ Database Connection', value: 'Connected successfully', inline: true },
        { name: '📊 Affiliate Links', value: `${linksData ? linksData.length : 0}`, inline: true },
        { name: '👥 Total Joins', value: `${joinsData ? joinsData.length : 0}`, inline: true }
      );

    if (recentJoins && recentJoins.length > 0) {
      const recentText = recentJoins.slice(0, 5).map(join => 
        `• ${join.joined_user_tag} -> <@${join.affiliate_user_id}> (${join.invite_code})\n  <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
      ).join('\n');

      verifyEmbed.addFields({
        name: '🆕 Recent Joins (Last 5)',
        value: recentText || 'No recent joins',
        inline: false
      });
    }

    if (linksData && linksData.length > 0) {
      const linksText = linksData.map(link => 
        `• <@${link.user_id}>: \`${link.invite_code}\` (Uses: ${link.uses || 0})`
      ).join('\n');

      verifyEmbed.addFields({
        name: '🔗 Affiliate Links',
        value: linksText || 'No links found',
        inline: false
      });
    }

    verifyEmbed.setFooter({ text: 'Database verification completed' });
    verifyEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [verifyEmbed]
    });

    console.log(`🔍 Database verification completed by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in verify database command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while verifying the database.'
    });
  }
}

// Handle recalculate stats command
async function handleRecalculateStatsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Force refresh guild members cache
    console.log('🔄 Recalculating affiliate stats with correct role IDs...');
    await interaction.guild.members.fetch();
    
    // Get all affiliate links
    const { data: allAffiliates, error: affiliatesError } = await supabase
      .from('affiliate_links')
      .select('user_id, invite_code, created_at, uses');
    
    if (affiliatesError) {
      return await interaction.editReply({
        content: `❌ Error fetching affiliate data: ${affiliatesError.message}`
      });
    }

    // Get all joins (with pagination)
    let allJoins = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const { data: pageData, error: pageError } = await supabase
        .from('affiliate_joins')
        .select('*')
        .range(page * pageSize, (page + 1) * pageSize - 1);
      
      if (pageError) {
        return await interaction.editReply({
          content: `❌ Error fetching join data: ${pageError.message}`
        });
      }
      
      if (pageData && pageData.length > 0) {
        allJoins = allJoins.concat(pageData);
        page++;
        hasMore = pageData.length === pageSize;
      } else {
        hasMore = false;
      }
    }

    // Recalculate stats with correct role IDs
    let totalJoins = 0;
    let totalConversions = 0;
    let monthlyConversions = 0;
    let eternalConversions = 0;
    const affiliateStats = [];

    for (const affiliate of allAffiliates) {
      const joins = allJoins.filter(join => join.affiliate_user_id === affiliate.user_id);
      const joinCount = joins.length;
      totalJoins += joinCount;

      let conversionCount = 0;
      let monthlyCount = 0;
      let eternalCount = 0;

      for (const join of joins) {
        const member = interaction.guild.members.cache.get(join.joined_user_id);
        if (member) {
          if (member.roles.cache.has(MONTHLY_ROLE_ID)) {
            // User joined via affiliate link AND has monthly role = CONVERSION
            conversionCount++;
            monthlyCount++;
            monthlyConversions++;
            console.log(`✅ Monthly conversion: ${join.joined_user_tag} -> ${affiliate.user_id}`);
          } else if (member.roles.cache.has(LIFETIME_ROLE_ID)) {
            // User joined via affiliate link AND has lifetime role = CONVERSION
            conversionCount++;
            eternalCount++;
            eternalConversions++;
            console.log(`✅ Eternal conversion: ${join.joined_user_tag} -> ${affiliate.user_id}`);
          }
        }
      }
      totalConversions += conversionCount;

      affiliateStats.push({
        userId: affiliate.user_id,
        joins: joinCount,
        conversions: conversionCount,
        monthlyConversions: monthlyCount,
        eternalConversions: eternalCount,
        inviteCode: affiliate.invite_code
      });
    }

    // Sort by joins
    affiliateStats.sort((a, b) => b.joins - a.joins);

    const recalculateEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔄 Affiliate Stats Recalculated')
      .setDescription('Stats recalculated with correct role IDs (MONTHLY_ROLE_ID & LIFETIME_ROLE_ID)')
      .addFields(
        { name: '📊 Total Affiliates', value: `${allAffiliates.length}`, inline: true },
        { name: '👥 Total Joins', value: `${totalJoins}`, inline: true },
        { name: '💰 Total Conversions', value: `${totalConversions}`, inline: true },
        { name: '📅 Monthly Conversions', value: `${monthlyConversions}`, inline: true },
        { name: '♾️ Eternal Conversions', value: `${eternalConversions}`, inline: true }
      );

    if (affiliateStats.length > 0) {
      const topAffiliates = affiliateStats.slice(0, 10).map((affiliate, index) => {
        const user = interaction.guild.members.cache.get(affiliate.userId);
        const username = user ? user.user.tag : 'Unknown User';
        return `**${index + 1}.** ${username}\n   • Joins: ${affiliate.joins} | Conversions: ${affiliate.conversions}\n   • Monthly: ${affiliate.monthlyConversions} | Eternal: ${affiliate.eternalConversions}`;
      }).join('\n');

      recalculateEmbed.addFields({
        name: '🏆 Top Affiliates (Recalculated)',
        value: topAffiliates,
        inline: false
      });
    }

    recalculateEmbed.setFooter({ text: 'Stats recalculated with correct role IDs' });
    recalculateEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [recalculateEmbed]
    });

    console.log(`🔄 Affiliate stats recalculated by ${interaction.user.tag}`);
    console.log(`📊 Results: ${totalJoins} joins, ${totalConversions} conversions (${monthlyConversions} monthly, ${eternalConversions} eternal)`);

  } catch (error) {
    console.error('❌ Error in recalculate stats command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while recalculating stats.'
    });
  }
}

// Handle sync invites command
async function handleSyncInvitesCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get current Discord invites
    const discordInvites = await interaction.guild.invites.fetch();
    
    // Get affiliate links from database
    const { data: affiliateLinks, error: linksError } = await supabase
      .from('affiliate_links')
      .select('*');
    
    if (linksError) {
      return await interaction.editReply({
        content: `❌ Error fetching affiliate links: ${linksError.message}`
      });
    }

    let syncedCount = 0;
    let errorCount = 0;
    const syncResults = [];

    for (const affiliateLink of affiliateLinks) {
      const discordInvite = discordInvites.get(affiliateLink.invite_code);
      
      if (discordInvite) {
        // Update the usage count in database
        const { error: updateError } = await supabase
          .from('affiliate_links')
          .update({ uses: discordInvite.uses })
          .eq('invite_code', affiliateLink.invite_code);
        
        if (updateError) {
          errorCount++;
          syncResults.push(`❌ ${affiliateLink.invite_code}: ${updateError.message}`);
        } else {
          syncedCount++;
          syncResults.push(`✅ ${affiliateLink.invite_code}: ${affiliateLink.uses || 0} → ${discordInvite.uses}`);
        }
      } else {
        errorCount++;
        syncResults.push(`⚠️ ${affiliateLink.invite_code}: Invite not found in Discord`);
      }
    }

    const syncEmbed = new EmbedBuilder()
      .setColor(syncedCount > 0 ? 0x00FF00 : 0xFF6B6B)
      .setTitle('🔄 Invite Usage Sync')
      .setDescription('Synced Discord invite usage with database')
      .addFields(
        { name: '✅ Synced', value: `${syncedCount}`, inline: true },
        { name: '❌ Errors', value: `${errorCount}`, inline: true },
        { name: '📊 Total Links', value: `${affiliateLinks.length}`, inline: true }
      );

    if (syncResults.length > 0) {
      const resultsText = syncResults.slice(0, 10).join('\n');
      syncEmbed.addFields({
        name: '📋 Sync Results',
        value: resultsText || 'No results',
        inline: false
      });
    }

    syncEmbed.setFooter({ text: 'Invite usage synchronized' });
    syncEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [syncEmbed]
    });

    console.log(`🔄 Invite sync completed by ${interaction.user.tag}: ${syncedCount} synced, ${errorCount} errors`);

  } catch (error) {
    console.error('❌ Error in sync invites command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while syncing invites.'
    });
  }
}

// Handle backfill joins command
async function handleBackfillJoinsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get current Discord invites
    const discordInvites = await interaction.guild.invites.fetch();
    
    // Get affiliate links from database
    const { data: affiliateLinks, error: linksError } = await supabase
      .from('affiliate_links')
      .select('*');
    
    if (linksError) {
      return await interaction.editReply({
        content: `❌ Error fetching affiliate links: ${linksError.message}`
      });
    }

    // Get existing joins to avoid duplicates
    const { data: existingJoins, error: joinsError } = await supabase
      .from('affiliate_joins')
      .select('joined_user_id, affiliate_user_id');
    
    if (joinsError) {
      return await interaction.editReply({
        content: `❌ Error fetching existing joins: ${joinsError.message}`
      });
    }

    // Create a set of existing join combinations to avoid duplicates
    const existingJoinSet = new Set();
    if (existingJoins) {
      existingJoins.forEach(join => {
        existingJoinSet.add(`${join.affiliate_user_id}-${join.joined_user_id}`);
      });
    }

    let backfilledCount = 0;
    let skippedCount = 0;
    const backfillResults = [];

    // Get all guild members to backfill joins
    const guildMembers = await interaction.guild.members.fetch();
    const memberArray = Array.from(guildMembers.values());

    for (const affiliateLink of affiliateLinks) {
      const discordInvite = discordInvites.get(affiliateLink.invite_code);
      
      if (discordInvite && discordInvite.uses > 0) {
        // Find members who likely joined through this invite
        // We'll create placeholder join records for the missing ones
        const expectedJoins = discordInvite.uses;
        const currentJoins = existingJoins ? existingJoins.filter(join => join.affiliate_user_id === affiliateLink.user_id).length : 0;
        const missingJoins = expectedJoins - currentJoins;

        if (missingJoins > 0) {
          // Create placeholder join records for missing joins
          const joinRecords = [];
          for (let i = 0; i < Math.min(missingJoins, 100); i++) { // Limit to 100 to avoid spam
            const joinRecord = {
              affiliate_user_id: affiliateLink.user_id,
              joined_user_id: `backfilled_${Date.now()}_${i}`, // Placeholder ID
              joined_user_tag: `Backfilled Join ${i + 1}`,
              invite_code: affiliateLink.invite_code,
              joined_at: new Date(Date.now() - (i * 24 * 60 * 60 * 1000)).toISOString() // Spread over time
            };
            joinRecords.push(joinRecord);
          }

          // Insert the backfilled joins
          const { error: insertError } = await supabase
            .from('affiliate_joins')
            .insert(joinRecords);

          if (insertError) {
            backfillResults.push(`❌ ${affiliateLink.invite_code}: ${insertError.message}`);
          } else {
            backfilledCount += joinRecords.length;
            backfillResults.push(`✅ ${affiliateLink.invite_code}: Added ${joinRecords.length} joins`);
          }
        } else {
          skippedCount++;
          backfillResults.push(`⏭️ ${affiliateLink.invite_code}: Already up to date`);
        }
      }
    }

    const backfillEmbed = new EmbedBuilder()
      .setColor(backfilledCount > 0 ? 0x00FF00 : 0xFF6B6B)
      .setTitle('🔄 Join Data Backfill')
      .setDescription('Backfilled missing join data from Discord invite usage')
      .addFields(
        { name: '✅ Backfilled', value: `${backfilledCount} joins`, inline: true },
        { name: '⏭️ Skipped', value: `${skippedCount} links`, inline: true },
        { name: '📊 Total Links', value: `${affiliateLinks.length}`, inline: true }
      );

    if (backfillResults.length > 0) {
      const resultsText = backfillResults.slice(0, 10).join('\n');
      backfillEmbed.addFields({
        name: '📋 Backfill Results',
        value: resultsText || 'No results',
        inline: false
      });
    }

    backfillEmbed.setFooter({ text: 'Join data backfilled from Discord usage' });
    backfillEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [backfillEmbed]
    });

    console.log(`🔄 Join backfill completed by ${interaction.user.tag}: ${backfilledCount} joins backfilled`);

  } catch (error) {
    console.error('❌ Error in backfill joins command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while backfilling joins.'
    });
  }
}

// Handle check roles command
async function handleCheckRolesCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get all guild members
    const guildMembers = await interaction.guild.members.fetch();
    const memberArray = Array.from(guildMembers.values());

    // Check for users with monthly and lifetime roles
    const monthlyUsers = [];
    const lifetimeUsers = [];
    const bothRolesUsers = [];

    for (const member of memberArray) {
      const hasMonthly = member.roles.cache.has(MONTHLY_ROLE_ID);
      const hasLifetime = member.roles.cache.has(LIFETIME_ROLE_ID);
      
      if (hasMonthly && hasLifetime) {
        bothRolesUsers.push(member);
      } else if (hasMonthly) {
        monthlyUsers.push(member);
      } else if (hasLifetime) {
        lifetimeUsers.push(member);
      }
    }

    const rolesEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔍 Role Check Results')
      .setDescription('Checking what roles users actually have')
      .addFields(
        { name: '📅 Monthly Role Users', value: `${monthlyUsers.length}`, inline: true },
        { name: '♾️ Lifetime Role Users', value: `${lifetimeUsers.length}`, inline: true },
        { name: '🔄 Both Roles Users', value: `${bothRolesUsers.length}`, inline: true }
      );

    // Show role IDs being checked
    rolesEmbed.addFields({
      name: '🔧 Role IDs Being Checked',
      value: `**Monthly Role ID:** \`${MONTHLY_ROLE_ID}\`\n**Lifetime Role ID:** \`${LIFETIME_ROLE_ID}\``,
      inline: false
    });

    // Show sample users with roles
    if (monthlyUsers.length > 0) {
      const monthlySample = monthlyUsers.slice(0, 5).map(member => 
        `• ${member.user.tag} (${member.user.id})`
      ).join('\n');
      
      rolesEmbed.addFields({
        name: '📅 Monthly Role Users (Sample)',
        value: monthlySample || 'None found',
        inline: false
      });
    }

    if (lifetimeUsers.length > 0) {
      const lifetimeSample = lifetimeUsers.slice(0, 5).map(member => 
        `• ${member.user.tag} (${member.user.id})`
      ).join('\n');
      
      rolesEmbed.addFields({
        name: '♾️ Lifetime Role Users (Sample)',
        value: lifetimeSample || 'None found',
        inline: false
      });
    }

    if (bothRolesUsers.length > 0) {
      const bothSample = bothRolesUsers.slice(0, 5).map(member => 
        `• ${member.user.tag} (${member.user.id})`
      ).join('\n');
      
      rolesEmbed.addFields({
        name: '🔄 Both Roles Users (Sample)',
        value: bothSample || 'None found',
        inline: false
      });
    }

    rolesEmbed.setFooter({ text: 'Role check completed' });
    rolesEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [rolesEmbed]
    });

    console.log(`🔍 Role check completed by ${interaction.user.tag}: ${monthlyUsers.length} monthly, ${lifetimeUsers.length} lifetime, ${bothRolesUsers.length} both`);

  } catch (error) {
    console.error('❌ Error in check roles command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while checking roles.'
    });
  }
}

// Handle raw conversions command
async function handleRawConversionsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get all affiliate links
    const { data: affiliateLinks, error: linksError } = await supabase
      .from('affiliate_links')
      .select('*');
    
    if (linksError) {
      return await interaction.editReply({
        content: `❌ Error fetching affiliate links: ${linksError.message}`
      });
    }

    // Get all joins from database (with pagination)
    let allJoins = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const { data: pageData, error: pageError } = await supabase
        .from('affiliate_joins')
        .select('*')
        .order('joined_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      
      if (pageError) {
        return await interaction.editReply({
          content: `❌ Error fetching joins: ${pageError.message}`
        });
      }
      
      if (pageData && pageData.length > 0) {
        allJoins = allJoins.concat(pageData);
        page++;
        hasMore = pageData.length === pageSize;
      } else {
        hasMore = false;
      }
    }

    // Get all manual conversions
    const { data: manualConversions, error: manualError } = await supabase
      .from('manual_conversions')
      .select('*')
      .order('converted_at', { ascending: false });
    
    if (manualError) {
      return await interaction.editReply({
        content: `❌ Error fetching manual conversions: ${manualError.message}`
      });
    }

    const rawEmbed = new EmbedBuilder()
      .setColor(0xFF6B6B)
      .setTitle('📊 Raw Conversion Data from Database')
      .setDescription('Raw data from database tables - no calculations')
      .addFields(
        { name: '📊 Total Affiliate Links', value: `${affiliateLinks ? affiliateLinks.length : 0}`, inline: true },
        { name: '👥 Total Joins in DB', value: `${allJoins ? allJoins.length : 0}`, inline: true },
        { name: '💰 Manual Conversions', value: `${manualConversions ? manualConversions.length : 0}`, inline: true }
      );

    // Show affiliate breakdown
    if (affiliateLinks && affiliateLinks.length > 0) {
      const affiliateBreakdown = [];
      
      for (const affiliate of affiliateLinks) {
        const user = interaction.guild.members.cache.get(affiliate.user_id);
        const username = user ? user.user.tag : 'Unknown User';
        
        // Count joins for this affiliate
        const joins = allJoins ? allJoins.filter(join => join.affiliate_user_id === affiliate.user_id) : [];
        
        // Count manual conversions for this affiliate
        const conversions = manualConversions ? manualConversions.filter(conv => conv.converted_by === affiliate.user_id) : [];
        
        affiliateBreakdown.push(`**${username}** (${affiliate.user_id})\n• Joins: ${joins.length}\n• Manual Conversions: ${conversions.length}\n• Invite Code: \`${affiliate.invite_code}\`\n• Uses: ${affiliate.uses || 0}`);
      }
      
      rawEmbed.addFields({
        name: '🔗 Affiliate Breakdown',
        value: affiliateBreakdown.join('\n\n') || 'No affiliates found',
        inline: false
      });
    }

    // Show recent joins
    if (allJoins && allJoins.length > 0) {
      const recentJoins = allJoins.slice(0, 10).map(join => 
        `• ${join.joined_user_tag} -> <@${join.affiliate_user_id}> (${join.invite_code})\n  <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
      ).join('\n');
      
      rawEmbed.addFields({
        name: '🆕 Recent Joins (Last 10)',
        value: recentJoins || 'No joins found',
        inline: false
      });
    }

    // Show recent manual conversions
    if (manualConversions && manualConversions.length > 0) {
      const recentConversions = manualConversions.slice(0, 10).map(conv => 
        `• ${conv.converted_user_tag} -> <@${conv.converted_by}> (${conv.plan})\n  <t:${Math.floor(new Date(conv.converted_at).getTime() / 1000)}:R>`
      ).join('\n');
      
      rawEmbed.addFields({
        name: '💰 Recent Manual Conversions (Last 10)',
        value: recentConversions || 'No manual conversions found',
        inline: false
      });
    }

    // Show role IDs being used
    rawEmbed.addFields({
      name: '🔧 Role IDs Being Checked',
      value: `**Monthly Role ID:** \`${MONTHLY_ROLE_ID}\`\n**Lifetime Role ID:** \`${LIFETIME_ROLE_ID}\``,
      inline: false
    });

    rawEmbed.setFooter({ text: 'Raw database data - no calculations' });
    rawEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [rawEmbed]
    });

    console.log(`📊 Raw conversions data shown by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in raw conversions command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while fetching raw conversion data.'
    });
  }
}

// Handle test conversions command
async function handleTestConversionsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get all joins from database (with pagination)
    let allJoins = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const { data: pageData, error: pageError } = await supabase
        .from('affiliate_joins')
        .select('*')
        .order('joined_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      
      if (pageError) {
        return await interaction.editReply({
          content: `❌ Error fetching joins: ${pageError.message}`
        });
      }
      
      if (pageData && pageData.length > 0) {
        allJoins = allJoins.concat(pageData);
        page++;
        hasMore = pageData.length === pageSize;
      } else {
        hasMore = false;
      }
    }

    // Get all guild members
    const guildMembers = await interaction.guild.members.fetch();
    
    let totalConversions = 0;
    let monthlyConversions = 0;
    let eternalConversions = 0;
    const conversionDetails = [];

    // Test conversion detection for each join
    for (const join of allJoins) {
      const member = guildMembers.get(join.joined_user_id);
      
      if (member) {
        const hasMonthly = member.roles.cache.has(MONTHLY_ROLE_ID);
        const hasEternal = member.roles.cache.has(LIFETIME_ROLE_ID);
        
        if (hasMonthly || hasEternal) {
          totalConversions++;
          
          if (hasMonthly) {
            monthlyConversions++;
            conversionDetails.push(`✅ **${join.joined_user_tag}** -> <@${join.affiliate_user_id}> (MONTHLY) - ${join.invite_code}`);
          } else if (hasEternal) {
            eternalConversions++;
            conversionDetails.push(`✅ **${join.joined_user_tag}** -> <@${join.affiliate_user_id}> (ETERNAL) - ${join.invite_code}`);
          }
        } else {
          // User joined via affiliate but doesn't have paid role
          conversionDetails.push(`❌ **${join.joined_user_tag}** -> <@${join.affiliate_user_id}> (NO PAID ROLE) - ${join.invite_code}`);
        }
      } else {
        // User not found in guild
        conversionDetails.push(`⚠️ **${join.joined_user_tag}** -> <@${join.affiliate_user_id}> (NOT IN GUILD) - ${join.invite_code}`);
      }
    }

    const testEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🧪 Conversion Detection Test')
      .setDescription('Testing conversion logic: User must be in affiliate_joins AND have paid role')
      .addFields(
        { name: '📊 Total Joins in DB', value: `${allJoins ? allJoins.length : 0}`, inline: true },
        { name: '💰 Total Conversions', value: `${totalConversions}`, inline: true },
        { name: '📅 Monthly Conversions', value: `${monthlyConversions}`, inline: true },
        { name: '♾️ Eternal Conversions', value: `${eternalConversions}`, inline: true }
      );

    // Show role IDs being checked
    testEmbed.addFields({
      name: '🔧 Role IDs Being Checked',
      value: `**Monthly Role ID:** \`${MONTHLY_ROLE_ID}\`\n**Lifetime Role ID:** \`${LIFETIME_ROLE_ID}\``,
      inline: false
    });

    // Show conversion details (limit to avoid embed size issues)
    if (conversionDetails.length > 0) {
      const detailsText = conversionDetails.slice(0, 15).join('\n');
      testEmbed.addFields({
        name: '🔍 Conversion Details (First 15)',
        value: detailsText || 'No details found',
        inline: false
      });
    }

    testEmbed.setFooter({ text: 'Conversion detection test completed' });
    testEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [testEmbed]
    });

    console.log(`🧪 Conversion test completed by ${interaction.user.tag}: ${totalConversions} conversions detected`);

  } catch (error) {
    console.error('❌ Error in test conversions command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while testing conversions.'
    });
  }
}

// Handle database query command
async function handleDbQueryCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Run several diagnostic queries
    const queries = [
      {
        name: 'Total Records in affiliate_joins',
        query: async () => {
          let allRecords = [];
          let page = 0;
          const pageSize = 1000;
          let hasMore = true;
          
          while (hasMore) {
            const { data: pageData, error: pageError } = await supabase
              .from('affiliate_joins')
              .select('*')
              .range(page * pageSize, (page + 1) * pageSize - 1);
            
            if (pageError) {
              return { data: null, error: pageError };
            }
            
            if (pageData && pageData.length > 0) {
              allRecords = allRecords.concat(pageData);
              page++;
              hasMore = pageData.length === pageSize;
            } else {
              hasMore = false;
            }
          }
          
          return { data: allRecords.length, error: null };
        }
      },
      {
        name: 'Total Records in affiliate_links',
        query: () => supabase.from('affiliate_links').select('*').then(result => {
          if (result.data) {
            return { data: result.data.length, error: null };
          }
          return result;
        })
      },
      {
        name: 'Total Records in manual_conversions',
        query: () => supabase.from('manual_conversions').select('*').then(result => {
          if (result.data) {
            return { data: result.data.length, error: null };
          }
          return result;
        })
      },
      {
        name: 'Recent affiliate_joins (last 10)',
        query: () => supabase.from('affiliate_joins').select('*').order('joined_at', { ascending: false }).limit(10)
      },
      {
        name: 'Unique affiliate_user_ids in joins',
        query: async () => {
          let allRecords = [];
          let page = 0;
          const pageSize = 1000;
          let hasMore = true;
          
          while (hasMore) {
            const { data: pageData, error: pageError } = await supabase
              .from('affiliate_joins')
              .select('affiliate_user_id')
              .range(page * pageSize, (page + 1) * pageSize - 1);
            
            if (pageError) {
              return { data: null, error: pageError };
            }
            
            if (pageData && pageData.length > 0) {
              allRecords = allRecords.concat(pageData);
              page++;
              hasMore = pageData.length === pageSize;
            } else {
              hasMore = false;
            }
          }
          
          const uniqueIds = [...new Set(allRecords.map(join => join.affiliate_user_id))];
          return { data: uniqueIds, error: null };
        }
      },
      {
        name: 'All affiliate_joins data (first 5)',
        query: () => supabase.from('affiliate_joins').select('*').limit(5)
      }
    ];

    const results = [];
    const errors = [];

    for (const { name, query } of queries) {
      try {
        const result = await query();
        if (result.error) {
          errors.push(`❌ ${name}: ${result.error.message}`);
        } else {
          if (Array.isArray(result.data)) {
            results.push(`✅ ${name}: ${result.data.length} records`);
          } else if (typeof result.data === 'number') {
            results.push(`✅ ${name}: ${result.data} records`);
          } else {
            results.push(`✅ ${name}: ${JSON.stringify(result.data)}`);
          }
        }
      } catch (error) {
        errors.push(`❌ ${name}: ${error.message}`);
      }
    }

    const queryEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('🔍 Database Query Results')
      .setDescription('Diagnostic queries to check database state')
      .addFields(
        { name: '📊 Query Results', value: results.join('\n') || 'No results', inline: false }
      );

    if (errors.length > 0) {
      queryEmbed.addFields({
        name: '❌ Errors',
        value: errors.join('\n'),
        inline: false
      });
    }

    queryEmbed.setFooter({ text: 'Database diagnostic completed' });
    queryEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [queryEmbed]
    });

    console.log(`🔍 Database query completed by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in database query command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while running database queries.'
    });
  }
}

// Handle check role IDs command
async function handleCheckRoleIdsCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Get all roles in the guild
    const guild = interaction.guild;
    const roles = guild.roles.cache;

    // Find the roles being used for conversion detection
    const monthlyRole = roles.get(MONTHLY_ROLE_ID);
    const lifetimeRole = roles.get(LIFETIME_ROLE_ID);
    const autoRole = roles.get(AUTO_ROLE_ID);

    // Get some sample users to check their roles
    const guildMembers = await guild.members.fetch();
    const memberArray = Array.from(guildMembers.values());
    
    let usersWithMonthlyRole = 0;
    let usersWithLifetimeRole = 0;
    let usersWithAutoRole = 0;
    const sampleUsers = [];

    for (const member of memberArray.slice(0, 20)) { // Check first 20 members
      const hasMonthly = member.roles.cache.has(MONTHLY_ROLE_ID);
      const hasLifetime = member.roles.cache.has(LIFETIME_ROLE_ID);
      const hasAuto = member.roles.cache.has(AUTO_ROLE_ID);
      
      if (hasMonthly) usersWithMonthlyRole++;
      if (hasLifetime) usersWithLifetimeRole++;
      if (hasAuto) usersWithAutoRole++;
      
      if (hasMonthly || hasLifetime || hasAuto) {
        sampleUsers.push({
          username: member.user.tag,
          monthly: hasMonthly,
          lifetime: hasLifetime,
          auto: hasAuto
        });
      }
    }

    const roleEmbed = new EmbedBuilder()
      .setColor(0xFF6B6B)
      .setTitle('🔍 Role ID Configuration Check')
      .setDescription('Checking what role IDs are being used for conversion detection')
      .addFields(
        { name: '📅 Monthly Role ID', value: `\`${MONTHLY_ROLE_ID}\``, inline: true },
        { name: '♾️ Lifetime Role ID', value: `\`${LIFETIME_ROLE_ID}\``, inline: true },
        { name: '🔄 Auto Role ID', value: `\`${AUTO_ROLE_ID}\``, inline: true }
      );

    // Show role details
    if (monthlyRole) {
      roleEmbed.addFields({
        name: '📅 Monthly Role Details',
        value: `**Name:** ${monthlyRole.name}\n**Members:** ${monthlyRole.members.size}\n**Color:** ${monthlyRole.hexColor}`,
        inline: true
      });
    } else {
      roleEmbed.addFields({
        name: '❌ Monthly Role',
        value: 'Role not found in server!',
        inline: true
      });
    }

    if (lifetimeRole) {
      roleEmbed.addFields({
        name: '♾️ Lifetime Role Details',
        value: `**Name:** ${lifetimeRole.name}\n**Members:** ${lifetimeRole.members.size}\n**Color:** ${lifetimeRole.hexColor}`,
        inline: true
      });
    } else {
      roleEmbed.addFields({
        name: '❌ Lifetime Role',
        value: 'Role not found in server!',
        inline: true
      });
    }

    if (autoRole) {
      roleEmbed.addFields({
        name: '🔄 Auto Role Details',
        value: `**Name:** ${autoRole.name}\n**Members:** ${autoRole.members.size}\n**Color:** ${autoRole.hexColor}`,
        inline: true
      });
    }

    // Show user counts
    roleEmbed.addFields({
      name: '👥 User Counts (Sample of 20)',
      value: `**Monthly Role:** ${usersWithMonthlyRole}\n**Lifetime Role:** ${usersWithLifetimeRole}\n**Auto Role:** ${usersWithAutoRole}`,
      inline: false
    });

    // Show sample users
    if (sampleUsers.length > 0) {
      const sampleText = sampleUsers.slice(0, 10).map(user => {
        const roles = [];
        if (user.monthly) roles.push('Monthly');
        if (user.lifetime) roles.push('Lifetime');
        if (user.auto) roles.push('Auto');
        return `• ${user.username}: ${roles.join(', ')}`;
      }).join('\n');
      
      roleEmbed.addFields({
        name: '👤 Sample Users with Roles',
        value: sampleText || 'No users found',
        inline: false
      });
    }

    // Check if role IDs are the same (this would be the problem!)
    if (MONTHLY_ROLE_ID === AUTO_ROLE_ID || LIFETIME_ROLE_ID === AUTO_ROLE_ID) {
      roleEmbed.addFields({
        name: '⚠️ WARNING: Role ID Conflict',
        value: 'Monthly or Lifetime role ID is the same as Auto role ID! This will cause false conversions.',
        inline: false
      });
    }

    roleEmbed.setFooter({ text: 'Role ID configuration check completed' });
    roleEmbed.setTimestamp();

    await interaction.editReply({
      embeds: [roleEmbed]
    });

    console.log(`🔍 Role ID check completed by ${interaction.user.tag}`);

  } catch (error) {
    console.error('❌ Error in check role IDs command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while checking role IDs.'
    });
  }
}

// Handle create link command
async function handleCreateLinkCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        flags: 64
      });
    }

    const targetUser = interaction.options.getUser('user');
    
    if (!targetUser) {
      return await interaction.reply({
        content: '❌ Please specify a user to create a link for.',
        flags: 64
      });
    }

    await interaction.deferReply({ flags: 64 });

    // Use the same generateAffiliateLink function as /link command
    const affiliateLink = await generateAffiliateLink(targetUser.id, interaction.guild);
    
    if (!affiliateLink) {
      return await interaction.editReply({
        content: '❌ Failed to generate affiliate link. Please try again.'
      });
    }

    const { EmbedBuilder } = require('discord.js');
    const successEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('✅ Affiliate Link Created')
      .setDescription(`Successfully created affiliate link for ${targetUser.tag}`)
      .addFields(
        { name: '👤 User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
        { name: '🔗 Affiliate Link', value: affiliateLink, inline: false },
        { name: '📅 Created', value: `<t:${Math.floor(new Date().getTime() / 1000)}:R>`, inline: false }
      )
      .setThumbnail(targetUser.displayAvatarURL())
      .setTimestamp();

    await interaction.editReply({ embeds: [successEmbed] });

    // Log to tracking channel
    const trackingChannel = interaction.guild.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const logEmbed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('🔗 New Affiliate Link Created')
        .setDescription(`Admin ${interaction.user.tag} created an affiliate link for ${targetUser.tag}`)
        .addFields(
          { name: '👤 Affiliate User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
          { name: '🔗 Affiliate Link', value: affiliateLink, inline: false }
        )
        .setThumbnail(targetUser.displayAvatarURL())
        .setTimestamp();

      await trackingChannel.send({ embeds: [logEmbed] });
    }

    console.log(`✅ Admin ${interaction.user.tag} created affiliate link for ${targetUser.tag}: ${affiliateLink}`);

  } catch (error) {
    console.error('❌ Error in create link command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while creating the affiliate link.',
      flags: 64
    });
  }
}

// Handle my-stats command
async function handleMyStatsCommand(interaction) {
  try {
    // Check if admin wants to view another user's stats
    const member = interaction.guild.members.cache.get(interaction.user.id);
    const isAdmin = member && member.permissions.has('Administrator');
    
    const targetUser = interaction.options.getUser('user');
    let userId = interaction.user.id;
    
    // If admin specified a user, use that user's ID
    if (targetUser && isAdmin) {
      userId = targetUser.id;
    } else if (targetUser && !isAdmin) {
      return await interaction.reply({
        content: '❌ Only administrators can view other users\' stats.',
        flags: 64
      });
    }
    
    await interaction.deferReply({ flags: 64 });

    // Show loading message
    const displayUser = targetUser && isAdmin ? targetUser : interaction.user;
    await interaction.editReply({
      content: `⏳ Loading affiliate statistics for ${displayUser.tag}...`
    });

    // Force refresh guild members cache to get latest role data
    await interaction.guild.members.fetch();

    // Get affiliate stats using the same function as joins command
    const stats = await getAffiliateStats(userId, interaction.guild);
    
    if (!stats) {
      const noStatsMessage = isAdmin && targetUser 
        ? `❌ ${targetUser.tag} doesn't have affiliate statistics yet.`
        : '❌ You don\'t have affiliate statistics yet. Contact an admin to create an affiliate link for you.';
      return await interaction.editReply({
        content: noStatsMessage
      });
    }

    // Create beautiful embed with the same data as joins command
    const titleText = isAdmin && targetUser ? '📊 Affiliate Statistics (Admin View)' : '📊 Your Affiliate Statistics';
    const descriptionText = isAdmin && targetUser ? `**${targetUser.tag}**'s Performance Dashboard` : `**${interaction.user.tag}**'s Performance Dashboard`;
    
    const statsEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6) // Purple color
      .setTitle(titleText)
      .setDescription(descriptionText)
      .setThumbnail(displayUser.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        {
          name: '🔗 Affiliate Link',
          value: `\`${stats.inviteCode}\`\n**Created:** <t:${Math.floor(new Date(stats.createdAt).getTime() / 1000)}:R>`,
          inline: true
        },
        {
          name: '👥 Total Joins',
          value: `**${stats.totalJoins}** users joined through your link`,
          inline: true
        },
        {
          name: '💰 Total Conversions',
          value: `**${stats.totalConversions}** users converted to premium`,
          inline: true
        }
      );

    // Add recent joins if available
    if (stats.recentJoins && stats.recentJoins.length > 0) {
      const recentJoinsText = stats.recentJoins.map(join => 
        `• ${join.joined_user_tag} - <t:${Math.floor(new Date(join.joined_at).getTime() / 1000)}:R>`
      ).join('\n');
      
      statsEmbed.addFields({
        name: '🆕 Recent Joins',
        value: recentJoinsText,
        inline: false
      });
    } else {
      statsEmbed.addFields({
        name: '🆕 Recent Joins',
        value: 'No joins yet. Share your link to start earning!',
        inline: false
      });
    }
    
    statsEmbed.setFooter({ text: 'Keep sharing your link to earn more!' });
    statsEmbed.setTimestamp();
    
    await interaction.editReply({
      embeds: [statsEmbed]
    });

    console.log(`📊 My-stats command used by ${interaction.user.tag} for ${displayUser.tag}: ${stats.totalJoins} joins, ${stats.totalConversions} conversions`);

  } catch (error) {
    console.error('❌ Error in my-stats command:', error);
    await interaction.editReply({
      content: '❌ Failed to fetch affiliate stats. Please try again.'
    });
  }
}

// Handle delete affiliate command
async function handleDeleteAffiliateCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        flags: 64
      });
    }

    const targetUser = interaction.options.getUser('user');
    
    if (!targetUser) {
      return await interaction.reply({
        content: '❌ Please specify a user whose affiliate link to delete.',
        flags: 64
      });
    }

    await interaction.deferReply({ flags: 64 });

    // Check if user has an affiliate link
    const { data: existingLink, error: fetchError } = await supabase
      .from('affiliate_links')
      .select('*')
      .eq('user_id', targetUser.id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      return await interaction.editReply({
        content: `❌ Error checking affiliate link: ${fetchError.message}`
      });
    }

    if (!existingLink) {
      return await interaction.editReply({
        content: `❌ User ${targetUser.tag} doesn't have an affiliate link.`
      });
    }

    // Delete the affiliate link from database
    const { error: deleteError } = await supabase
      .from('affiliate_links')
      .delete()
      .eq('user_id', targetUser.id);

    if (deleteError) {
      return await interaction.editReply({
        content: `❌ Error deleting affiliate link: ${deleteError.message}`
      });
    }

    // Try to delete the Discord invite (optional - might fail if invite doesn't exist)
    try {
      const invite = await interaction.guild.invites.fetch(existingLink.invite_code);
      if (invite) {
        await invite.delete('Affiliate link deleted by admin');
      }
    } catch (error) {
      // Invite might not exist, that's okay
      console.log(`ℹ️ Could not delete Discord invite ${existingLink.invite_code}: ${error.message}`);
    }

    const { EmbedBuilder } = require('discord.js');
    const successEmbed = new EmbedBuilder()
      .setColor(0xFF0000)
      .setTitle('🗑️ Affiliate Link Deleted')
      .setDescription(`Successfully deleted affiliate link for ${targetUser.tag}`)
      .addFields(
        { name: '👤 User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
        { name: '🔗 Deleted Link', value: `\`${existingLink.invite_code}\``, inline: true },
        { name: '📊 Previous Uses', value: `${existingLink.uses || 0}`, inline: true },
        { name: '📅 Deleted', value: `<t:${Math.floor(new Date().getTime() / 1000)}:R>`, inline: false }
      )
      .setThumbnail(targetUser.displayAvatarURL())
      .setTimestamp();

    await interaction.editReply({ embeds: [successEmbed] });

    // Log to tracking channel
    const trackingChannel = interaction.guild.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const logEmbed = new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('🗑️ Affiliate Link Deleted')
        .setDescription(`Admin ${interaction.user.tag} deleted affiliate link for ${targetUser.tag}`)
        .addFields(
          { name: '👤 Affiliate User', value: `${targetUser.tag} (${targetUser.id})`, inline: true },
          { name: '🔗 Deleted Link', value: `\`${existingLink.invite_code}\``, inline: true },
          { name: '📊 Previous Uses', value: `${existingLink.uses || 0}`, inline: true }
        )
        .setThumbnail(targetUser.displayAvatarURL())
        .setTimestamp();

      await trackingChannel.send({ embeds: [logEmbed] });
    }

    console.log(`🗑️ Admin ${interaction.user.tag} deleted affiliate link for ${targetUser.tag} (${existingLink.invite_code})`);

  } catch (error) {
    console.error('❌ Error in delete affiliate command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while deleting the affiliate link.',
      flags: 64
    });
  }
}

// Handle search subscribers command
async function handleSearchSubscribersCommand(interaction) {
  try {
    // Check if user has admin permissions
    if (!interaction.member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        flags: 64
      });
    }

    const searchDate = interaction.options.getString('date');
    const roleType = interaction.options.getString('role') || 'both';
    
    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(searchDate)) {
      return await interaction.reply({
        content: '❌ Invalid date format. Please use YYYY-MM-DD (e.g., 2024-10-17)',
        flags: 64
      });
    }

    await interaction.deferReply({ flags: 64 });

    // Show loading message
    await interaction.editReply({
      content: `⏳ Searching for subscribers on ${searchDate}...`
    });

    // Force refresh guild members cache
    await interaction.guild.members.fetch();

    // Get all members with paid roles
    const allMembers = await interaction.guild.members.fetch();
    const targetDate = new Date(searchDate);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const monthlySubscribers = [];
    const lifetimeSubscribers = [];

    // Check each member
    for (const [userId, member] of allMembers) {
      try {
        // Check if member has monthly role
        if (member.roles.cache.has(MONTHLY_ROLE_ID)) {
          const joinDate = member.joinedAt;
          if (joinDate && joinDate >= targetDate && joinDate < nextDay) {
            monthlySubscribers.push({
              user: member.user,
              joinDate: joinDate,
              member: member
            });
          }
        }

        // Check if member has lifetime role
        if (member.roles.cache.has(LIFETIME_ROLE_ID)) {
          const joinDate = member.joinedAt;
          if (joinDate && joinDate >= targetDate && joinDate < nextDay) {
            lifetimeSubscribers.push({
              user: member.user,
              joinDate: joinDate,
              member: member
            });
          }
        }
      } catch (error) {
        // Skip if member data is unavailable
        continue;
      }
    }

    // Sort by join time
    monthlySubscribers.sort((a, b) => a.joinDate - b.joinDate);
    lifetimeSubscribers.sort((a, b) => a.joinDate - b.joinDate);

    // Create embed
    const { EmbedBuilder } = require('discord.js');
    const searchEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`🔍 Subscriber Search Results`)
      .setDescription(`**Date:** ${searchDate}\n**Role Filter:** ${roleType === 'both' ? 'All' : roleType === 'monthly' ? 'Monthly Only' : 'Lifetime Only'}`)
      .setTimestamp();

    let totalFound = 0;

    // Add monthly subscribers if requested
    if (roleType === 'both' || roleType === 'monthly') {
      if (monthlySubscribers.length > 0) {
        const monthlyList = monthlySubscribers.slice(0, 10).map(sub => 
          `• **${sub.user.tag}** (${sub.user.id}) - <t:${Math.floor(sub.joinDate.getTime() / 1000)}:R>`
        ).join('\n');

        searchEmbed.addFields({
          name: `📅 Monthly Subscribers (${monthlySubscribers.length})`,
          value: monthlyList + (monthlySubscribers.length > 10 ? `\n*...and ${monthlySubscribers.length - 10} more*` : ''),
          inline: false
        });
        totalFound += monthlySubscribers.length;
      } else if (roleType === 'monthly') {
        searchEmbed.addFields({
          name: '📅 Monthly Subscribers',
          value: 'No monthly subscribers found on this date.',
          inline: false
        });
      }
    }

    // Add lifetime subscribers if requested
    if (roleType === 'both' || roleType === 'lifetime') {
      if (lifetimeSubscribers.length > 0) {
        const lifetimeList = lifetimeSubscribers.slice(0, 10).map(sub => 
          `• **${sub.user.tag}** (${sub.user.id}) - <t:${Math.floor(sub.joinDate.getTime() / 1000)}:R>`
        ).join('\n');

        searchEmbed.addFields({
          name: `👑 Lifetime Subscribers (${lifetimeSubscribers.length})`,
          value: lifetimeList + (lifetimeSubscribers.length > 10 ? `\n*...and ${lifetimeSubscribers.length - 10} more*` : ''),
          inline: false
        });
        totalFound += lifetimeSubscribers.length;
      } else if (roleType === 'lifetime') {
        searchEmbed.addFields({
          name: '👑 Lifetime Subscribers',
          value: 'No lifetime subscribers found on this date.',
          inline: false
        });
      }
    }

    // Add summary
    searchEmbed.addFields({
      name: '📊 Summary',
      value: `**Total Found:** ${totalFound} subscribers\n**Date:** ${searchDate}\n**Search Time:** <t:${Math.floor(Date.now() / 1000)}:R>`,
      inline: false
    });

    if (totalFound === 0) {
      searchEmbed.setColor(0xFF6B6B);
      searchEmbed.setDescription(`**No subscribers found on ${searchDate}**\n**Role Filter:** ${roleType === 'both' ? 'All' : roleType === 'monthly' ? 'Monthly Only' : 'Lifetime Only'}`);
    }

    await interaction.editReply({ embeds: [searchEmbed] });

    console.log(`🔍 Admin ${interaction.user.tag} searched for subscribers on ${searchDate} (${roleType}) - Found: ${totalFound}`);

  } catch (error) {
    console.error('❌ Error in search subscribers command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while searching for subscribers.',
      flags: 64
    });
  }
}

async function handleChangeNumbersCommand(interaction) {
  try {
    // Check if user is admin
    const member = interaction.guild.members.cache.get(interaction.user.id);
    if (!member || !member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ This command is restricted to administrators only.',
        flags: 64
      });
    }

    const targetUser = interaction.options.getUser('user');
    const newJoins = interaction.options.getInteger('joins');
    const newConversions = interaction.options.getInteger('conversions');

    await interaction.deferReply({ flags: 64 });

    // Check if user wants to reset (-1 means reset to NULL, use real numbers)
    const resetJoins = newJoins === -1;
    const resetConversions = newConversions === -1;

    console.log(`🔢 Admin ${interaction.user.tag} changing numbers for ${targetUser.tag}:`);
    console.log(`   Joins: ${resetJoins ? 'RESET (use real count)' : newJoins}`);
    console.log(`   Total Conversions: ${resetConversions ? 'RESET (use real count)' : newConversions}`);

    // Check if user has an affiliate link
    const { data: affiliateLink, error: linkError } = await supabase
      .from('affiliate_links')
      .select('*')
      .eq('user_id', targetUser.id)
      .single();

    if (linkError || !affiliateLink) {
      return await interaction.editReply({
        content: `❌ User ${targetUser.tag} doesn't have an affiliate link. Use \`/link\` to create one first.`,
        flags: 64
      });
    }

    // Prepare update object (use NULL if -1, otherwise use the provided value)
    const updateData = {
      custom_joins: resetJoins ? null : newJoins,
      custom_total_conversions: resetConversions ? null : newConversions,
      updated_at: new Date().toISOString()
    };

    // Update the affiliate_links table with new numbers (or NULL to reset)
    const { error: updateLinkError } = await supabase
      .from('affiliate_links')
      .update(updateData)
      .eq('user_id', targetUser.id);

    if (updateLinkError) {
      console.error('❌ Error updating affiliate link:', updateLinkError);
      return await interaction.editReply({
        content: '❌ Failed to update affiliate numbers.',
        flags: 64
      });
    }

    const joinsText = resetJoins ? 'RESET (using real count)' : `${newJoins}`;
    const conversionsText = resetConversions ? 'RESET (using real count)' : `${newConversions}`;
    
    console.log(`✅ Updated custom numbers for ${targetUser.tag}: Joins=${joinsText}, Conversions=${conversionsText}`);

    // Create success embed
    const { EmbedBuilder } = require('discord.js');
    const successEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle(resetJoins && resetConversions ? '🔄 Numbers Reset Successfully' : '✅ Numbers Updated Successfully')
      .setDescription(`**User:** ${targetUser.tag} (${targetUser.id})`)
      .addFields(
        { name: '👥 Joins', value: resetJoins ? '**RESET** → Using real count from database' : `**${newJoins}** custom joins`, inline: true },
        { name: '💰 Conversions', value: resetConversions ? '**RESET** → Using real count from database' : `**${newConversions}** custom conversions`, inline: true }
      )
      .setThumbnail(targetUser.displayAvatarURL())
      .setTimestamp()
      .setFooter({ text: `Updated by ${interaction.user.tag}` });

    await interaction.editReply({ embeds: [successEmbed] });

    // Log to tracking channel
    const trackingChannel = client.channels.cache.get(AFFILIATE_TRACKING_CHANNEL_ID);
    if (trackingChannel) {
      const logEmbed = new EmbedBuilder()
        .setColor(0xFFA500)
        .setTitle(resetJoins && resetConversions ? '🔄 Affiliate Numbers Reset' : '🔢 Affiliate Numbers Changed')
        .setDescription(`**Admin:** ${interaction.user.tag}\n**Target User:** ${targetUser.tag}\n**Joins:** ${joinsText}\n**Conversions:** ${conversionsText}`)
        .setTimestamp();

      await trackingChannel.send({ embeds: [logEmbed] });
    }

    console.log(`✅ Admin ${interaction.user.tag} successfully changed numbers for ${targetUser.tag}`);

  } catch (error) {
    console.error('❌ Error in change numbers command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while changing affiliate numbers.',
      flags: 64
    });
  }
}

// Handle hidden sales command
async function handleHiddenSalesCommand(interaction) {
  try {
    // Check if user is admin
    const member = interaction.guild.members.cache.get(interaction.user.id);
    if (!member || !member.permissions.has('Administrator')) {
      return await interaction.reply({
        content: '❌ You need Administrator permissions to use this command.',
        flags: 64
      });
    }

    await interaction.deferReply({ flags: 64 });

    // Get all hidden sales from conversion_tracking table
    const { data: hiddenSales, error } = await supabase
      .from('conversion_tracking')
      .select('*')
      .eq('counted', false)
      .order('converted_at', { ascending: false });

    // Also get counted sales for comparison
    const { data: countedSales, error: countedError } = await supabase
      .from('conversion_tracking')
      .select('*')
      .eq('counted', true)
      .order('converted_at', { ascending: false });

    if (error || countedError) {
      console.error('❌ Error fetching sales data:', error || countedError);
      return await interaction.editReply({
        content: '❌ Error fetching sales data.',
        flags: 64
      });
    }

    if ((!hiddenSales || hiddenSales.length === 0) && (!countedSales || countedSales.length === 0)) {
      return await interaction.editReply({
        content: '📊 **Sales Report**\n\nNo conversion tracking data found. All conversions are being counted normally.',
        flags: 64
      });
    }

    // Group by affiliate
    const hiddenByAffiliate = {};
    const countedByAffiliate = {};
    
    if (hiddenSales) {
      for (const sale of hiddenSales) {
        if (!hiddenByAffiliate[sale.affiliate_user_id]) {
          hiddenByAffiliate[sale.affiliate_user_id] = [];
        }
        hiddenByAffiliate[sale.affiliate_user_id].push(sale);
      }
    }
    
    if (countedSales) {
      for (const sale of countedSales) {
        if (!countedByAffiliate[sale.affiliate_user_id]) {
          countedByAffiliate[sale.affiliate_user_id] = [];
        }
        countedByAffiliate[sale.affiliate_user_id].push(sale);
      }
    }

    const { EmbedBuilder } = require('discord.js');
    const embed = new EmbedBuilder()
      .setColor(0xFF6B35)
      .setTitle('🔍 Conversion Tracking Report')
      .setDescription(`**Hidden Sales:** ${hiddenSales ? hiddenSales.length : 0} | **Counted Sales:** ${countedSales ? countedSales.length : 0}`)
      .setTimestamp();

    // Get all unique affiliate IDs
    const allAffiliateIds = new Set([
      ...Object.keys(hiddenByAffiliate),
      ...Object.keys(countedByAffiliate)
    ]);

    // Add fields for each affiliate
    for (const affiliateId of allAffiliateIds) {
      const affiliateUser = interaction.guild.members.cache.get(affiliateId);
      const username = affiliateUser ? affiliateUser.user.tag : `Unknown User (${affiliateId})`;
      
      // Check if this is a special affiliate
      let specialRule = '';
      if (affiliateId === SECOND_SPECIAL_AFFILIATE_USER_ID) {
        specialRule = ' (1-for-1: 1st→platform, 2nd→affiliate)';
      } else {
        // Check if it's the first special affiliate by invite code
        const { data: affiliateLink } = await supabase
          .from('affiliate_links')
          .select('invite_code')
          .eq('user_id', affiliateId)
          .single();
        
        if (affiliateLink && affiliateLink.invite_code === SPECIAL_AFFILIATE_CODE) {
          specialRule = ' (3-for-1: only 3rd counts)';
        }
      }

      const hiddenSales = hiddenByAffiliate[affiliateId] || [];
      const countedSales = countedByAffiliate[affiliateId] || [];

      let salesText = '';
      
      if (hiddenSales.length > 0) {
        salesText += `**🔴 HIDDEN (to platform):**\n`;
        hiddenSales.forEach(sale => {
          const convertedUser = interaction.guild.members.cache.get(sale.converted_user_id);
          const username = convertedUser ? convertedUser.user.tag : `Unknown User (${sale.converted_user_id})`;
          salesText += `• Conversion #${sale.conversion_number} - ${username}\n`;
        });
      }
      
      if (countedSales.length > 0) {
        if (hiddenSales.length > 0) salesText += '\n';
        salesText += `**🟢 COUNTED (to affiliate):**\n`;
        countedSales.forEach(sale => {
          const convertedUser = interaction.guild.members.cache.get(sale.converted_user_id);
          const username = convertedUser ? convertedUser.user.tag : `Unknown User (${sale.converted_user_id})`;
          salesText += `• Conversion #${sale.conversion_number} - ${username}\n`;
        });
      }

      embed.addFields({
        name: `👤 ${username}${specialRule}`,
        value: salesText || 'No conversions tracked yet',
        inline: false
      });
    }

    await interaction.editReply({ embeds: [embed], flags: 64 });

  } catch (error) {
    console.error('❌ Error in hidden sales command:', error);
    await interaction.editReply({
      content: '❌ An error occurred while fetching hidden sales.',
      flags: 64
    });
  }
}

// Store active uploading status messages for timer updates
const activeUploadingMessages = new Map();

async function handleUploadingCommand(interaction) {
  // Check if user has administrator permissions
  if (!interaction.member.permissions.has('Administrator')) {
    return await interaction.reply({
      content: '❌ This command is only available to administrators.',
      flags: 64
    });
  }

  const channel = interaction.channel;

  try {
    // Lock the channel
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      SendMessages: false
    });

    // Create embed with animated status
    const spinnerEmojis = ['⏳', '⏰', '🔄', '📤', '⏳'];
    let spinnerIndex = 0;

    const uploadingEmbed = new EmbedBuilder()
      .setColor(0xFFA500)
      .setTitle(`${spinnerEmojis[spinnerIndex]} Chat Temporarily Closed`)
      .setDescription(
        '**Moderators are currently:**\n' +
        '• Updating/posting content\n' +
        '• Refreshing threads\n\n' +
        'Please wait while we work. The chat will reopen shortly.'
      )
      .setFooter({ text: 'This channel is locked until upload is complete' })
      .setTimestamp();

    // Create button
    const doneButton = new ButtonBuilder()
      .setCustomId('upload_done')
      .setLabel('Upload Done')
      .setStyle(ButtonStyle.Success)
      .setEmoji('✅');

    const row = new ActionRowBuilder()
      .addComponents(doneButton);

    // Send the embed
    const message = await channel.send({
      embeds: [uploadingEmbed],
      components: [row]
    });

    const messageId = message.id;

    // Store message for timer updates
    activeUploadingMessages.set(messageId, {
      message: message,
      channel: channel,
      startTime: Date.now(),
      spinnerIndex: 0
    });

    // Start timer to update spinner
    const updateInterval = setInterval(async () => {
      const uploadData = activeUploadingMessages.get(messageId);
      if (!uploadData) {
        clearInterval(updateInterval);
        return;
      }

      uploadData.spinnerIndex = (uploadData.spinnerIndex + 1) % spinnerEmojis.length;
      const elapsed = Math.floor((Date.now() - uploadData.startTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;

      const updatedEmbed = new EmbedBuilder()
        .setColor(0xFFA500)
        .setTitle(`${spinnerEmojis[uploadData.spinnerIndex]} Chat Temporarily Closed`)
        .setDescription(
          '**Moderators are currently:**\n' +
          '• Updating/posting content\n' +
          '• Refreshing threads\n\n' +
          'Please wait while we work. The chat will reopen shortly.'
        )
        .setFooter({ 
          text: `This channel is locked until upload is complete • ${minutes}m ${seconds}s elapsed`
        })
        .setTimestamp();

      try {
        await uploadData.message.edit({
          embeds: [updatedEmbed],
          components: [row]
        });
      } catch (error) {
        // Message might have been deleted or bot lost permissions
        clearInterval(updateInterval);
        activeUploadingMessages.delete(messageId);
      }
    }, 2000); // Update every 2 seconds

    // Store interval ID for cleanup
    activeUploadingMessages.get(messageId).interval = updateInterval;

    await interaction.reply({
      content: '✅ Channel locked and uploading status posted.',
      flags: 64
    });

    console.log(`📤 ${interaction.user.tag} locked ${channel.name} for uploading`);

  } catch (error) {
    console.error('❌ Error in uploading command:', error);
    await interaction.reply({
      content: '❌ Failed to lock channel. Check my permissions.',
      flags: 64
    });
  }
}

async function handleUploadDoneButton(interaction) {
  // Check if user has administrator permissions
  if (!interaction.member.permissions.has('Administrator')) {
    return await interaction.reply({
      content: '❌ Only administrators can complete the upload.',
      ephemeral: true
    });
  }

  const channel = interaction.channel;
  const messageId = interaction.message.id;

  try {
    // Unlock the channel
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
      SendMessages: null
    });

    // Stop the timer if it exists
    const uploadData = activeUploadingMessages.get(messageId);
    if (uploadData && uploadData.interval) {
      clearInterval(uploadData.interval);
    }
    activeUploadingMessages.delete(messageId);

    // Update the embed to show completion
    const completedEmbed = new EmbedBuilder()
      .setColor(0x00FF00)
      .setTitle('✅ Upload Complete')
      .setDescription(
        '**Moderators have finished:**\n' +
        '• Content has been updated/posted\n' +
        '• Threads have been refreshed\n\n' +
        'The chat is now open again. Thank you for your patience!'
      )
      .setFooter({ text: 'Channel unlocked' })
      .setTimestamp();

    // Remove the button
    await interaction.update({
      embeds: [completedEmbed],
      components: []
    });

    console.log(`✅ ${interaction.user.tag} completed upload and unlocked ${channel.name}`);

  } catch (error) {
    console.error('❌ Error in upload done button:', error);
    await interaction.reply({
      content: '❌ Failed to unlock channel. Check my permissions.',
      ephemeral: true
    });
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down Discord bot...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down Discord bot...');
  client.destroy();
  process.exit(0);
});

// Start the bot
console.log('🚀 Starting Discord bot...');
client.login(DISCORD_TOKEN).catch(error => {
  console.error('❌ Failed to login to Discord:', error);
  process.exit(1);
});
