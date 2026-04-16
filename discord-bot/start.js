// Entry point for Cybrancee deployment
// This file starts both the Discord bot and API server

const { Client, GatewayIntentBits, Events, SlashCommandBuilder, REST, Routes } = require('discord.js');
const { createClient } = require('@supabase/supabase-js');
const { app, setBotInstance } = require('./api/server');
require('dotenv').config();

// Discord bot configuration
const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// Role IDs
const MONTHLY_ROLE_ID = process.env.DISCORD_MONTHLY_ROLE_ID;
const LIFETIME_ROLE_ID = process.env.DISCORD_LIFETIME_ROLE_ID;
const AUTO_ROLE_ID = '1402044030019309721';

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID || !MONTHLY_ROLE_ID || !LIFETIME_ROLE_ID) {
  console.error('❌ Missing Discord environment variables!');
  process.exit(1);
}

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
  ],
});

// Import all command definitions and handlers from index.js
// (This is a simplified version - in production, you'd import the full bot logic)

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

const infoCommand = new SlashCommandBuilder()
  .setName('info')
  .setDescription('🎯 Show subscription information and instructions')
  .setDefaultMemberPermissions(0x8);

// Register slash commands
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
          infoCommand.toJSON()
        ] 
      },
    );
    
    console.log('✅ Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
}

// Track sent welcome messages to prevent duplicates
const sentWelcomeMessages = new Set();

// Handle new member joins
client.on(Events.GuildMemberAdd, async member => {
  try {
    // Assign auto-role to new member
    try {
      await member.roles.add(AUTO_ROLE_ID);
      console.log(`✅ Auto-role assigned to ${member.user.username} (${member.user.id})`);
    } catch (roleError) {
      console.error(`❌ Error assigning auto-role to ${member.user.username}:`, roleError);
    }

    // Prevent duplicate welcome messages
    const memberKey = `${member.guild.id}-${member.user.id}`;
    if (sentWelcomeMessages.has(memberKey)) {
      console.log(`⚠️ Welcome message already sent for ${member.user.username}, skipping...`);
      return;
    }

    const welcomeChannelId = '1396704538626359358';
    const welcomeChannel = member.guild.channels.cache.get(welcomeChannelId);
    
    if (!welcomeChannel) {
      console.log('❌ Welcome channel not found');
      return;
    }

    const memberCount = member.guild.memberCount;
    
    const { EmbedBuilder } = require('discord.js');
    
    const welcomeEmbed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('Welcome to dreamz☆!🎉')
      .setDescription(`Hey ${member.user}, we're glad you're here!`)
      .addFields(
        { name: '**Username**', value: member.user.username, inline: true },
        { name: '**Member #**', value: memberCount.toString(), inline: true }
      )
      .setFooter({ text: 'Make yourself at home ✨ • ' + new Date().toLocaleDateString('en-GB') + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
      .setTimestamp();

    await welcomeChannel.send({ embeds: [welcomeEmbed] });
    
    sentWelcomeMessages.add(memberKey);
    
    console.log(`🎉 Welcome message sent for ${member.user.username} (${member.user.id})`);
    
  } catch (error) {
    console.error('❌ Error in new member handler:', error);
  }
});

// Handle slash command interactions
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'verify') {
    await handleVerifyCommand(interaction);
  } else if (interaction.commandName === 'request') {
    await handleRequestCommand(interaction);
  } else if (interaction.commandName === 'info') {
    await handleInfoCommand(interaction);
  }
});

// Command handlers (simplified versions)
async function handleVerifyCommand(interaction) {
  const code = interaction.options.getString('code');
  const userId = interaction.user.id;

  console.log(`🔐 Verification attempt: User ${interaction.user.username} (${userId}) with code: ${code}`);

  try {
    const member = interaction.member;
    const hasMonthlyRole = member.roles.cache.has(MONTHLY_ROLE_ID);
    const hasLifetimeRole = member.roles.cache.has(LIFETIME_ROLE_ID);

    if (hasMonthlyRole || hasLifetimeRole) {
      await interaction.reply({
        content: '❌ You already have premium access!',
        ephemeral: true
      });
      return;
    }

    const { data: verificationCode, error } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('code', code)
      .eq('used', false)
      .single();

    if (error || !verificationCode) {
      await interaction.reply({
        content: '❌ Invalid or expired verification code. Please check your code and try again.',
        ephemeral: true
      });
      return;
    }

    const codeAge = Date.now() - new Date(verificationCode.created_at).getTime();
    const maxAge = 24 * 60 * 60 * 1000;

    if (codeAge > maxAge) {
      await interaction.reply({
        content: '❌ This verification code has expired. Please contact support.',
        ephemeral: true
      });
      return;
    }

    await supabase
      .from('verification_codes')
      .update({ 
        used: true, 
        used_at: new Date().toISOString(),
        used_by: userId
      })
      .eq('id', verificationCode.id);

    let roleId;
    let roleName;
    
    if (verificationCode.plan === 'monthly') {
      roleId = MONTHLY_ROLE_ID;
      roleName = 'Monthly Premium';
    } else if (verificationCode.plan === 'lifetime') {
      roleId = LIFETIME_ROLE_ID;
      roleName = 'Lifetime Premium';
    } else {
      await interaction.reply({
        content: '❌ Invalid plan type. Please contact support.',
        ephemeral: true
      });
      return;
    }

    try {
      await member.roles.add(roleId);
      
      const { EmbedBuilder } = require('discord.js');
      
      let expirationText = 'Unlimited';
      if (verificationCode.plan === 'monthly') {
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + 32);
        expirationText = expirationDate.toLocaleDateString('en-GB') + ', ' + expirationDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      }

      const verificationEmbed = new EmbedBuilder()
        .setColor(0x8B5CF6)
        .setTitle('🎉 Subscription Activated!')
        .setDescription(`Hey ${interaction.user}, your premium subscription is now active!`)
        .addFields(
          { name: '**Username**', value: interaction.user.username, inline: true },
          { name: '**Plan**', value: roleName, inline: true },
          { name: '**Status**', value: '✅ Active', inline: true },
          { name: '**Expires**', value: expirationText, inline: true }
        )
        .setFooter({ text: 'Enjoy your premium access ✨ • ' + new Date().toLocaleDateString('en-GB') + ', ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) })
        .setThumbnail('https://cdn.discordapp.com/attachments/1396704538626359358/placeholder.png')
        .setTimestamp();

      await interaction.reply({
        embeds: [verificationEmbed],
        ephemeral: true
      });

      console.log(`✅ User ${interaction.user.username} (${userId}) verified with ${roleName} role`);
      
    } catch (roleError) {
      console.error('❌ Error assigning role:', roleError);
      await interaction.reply({
        content: '❌ Error assigning premium role. Please contact support.',
        ephemeral: true
      });
    }

  } catch (error) {
    console.error('❌ Error in verify command:', error);
    await interaction.reply({
      content: '❌ An unexpected error occurred. Please try again or contact support.',
      ephemeral: true
    });
  }
}

async function handleRequestCommand(interaction) {
  // Simplified request handler
  await interaction.reply({
    content: '🎟️ Content request feature coming soon!',
    ephemeral: true
  });
}

async function handleInfoCommand(interaction) {
  const { EmbedBuilder } = require('discord.js');
  
  const infoEmbed = new EmbedBuilder()
    .setColor(0x8B5CF6)
    .setTitle('🎯 How to Subscribe to dreamzz')
    .setDescription('Welcome to the **hottest NSFW community online**! Here\'s how to get your premium access:')
    .addFields(
      {
        name: '🌐 **Step 1: Visit Our Website**',
        value: '[**Click here to subscribe**](https://dreamzz.lol/)\n• Choose between Monthly or Lifetime plans\n• Complete your payment securely',
        inline: false
      },
      {
        name: '🔑 **Step 2: Get Your Verification Code**',
        value: '• After payment, you\'ll receive a unique verification code\n• This code is valid for **24 hours only**\n• Keep it safe - you\'ll need it for the next step!',
        inline: false
      },
      {
        name: '✅ **Step 3: Verify in Discord**',
        value: '• Use `/verify [your-code]` in any channel\n• Your premium role will be assigned instantly\n• Access to exclusive channels unlocked!',
        inline: false
      },
      {
        name: '🎁 **What You Get:**',
        value: '• Access to **premium Discord channels**\n• Exclusive OnlyFans leaks and content\n• Weekly content requests via `/request`\n• Join **1,000+ premium members**',
        inline: false
      }
    )
    .setFooter({ text: 'Join the hottest NSFW community online • dreamzz.lol' })
    .setTimestamp();

  await interaction.reply({ embeds: [infoEmbed] });
  console.log(`🎯 ${interaction.user.tag} used /info command`);
}

// Bot ready event
client.once(Events.ClientReady, () => {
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
  console.log('\n🛑 Shutting down Discord bot...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down Discord bot...');
  client.destroy();
  process.exit(0);
});

// Start both bot and API server
const PORT = process.env.PORT || 3004;

// Start API server
app.listen(PORT, () => {
  console.log(`🚀 Bot API server running on port ${PORT}`);
  
  // Start Discord bot after API server is ready
  console.log('🚀 Starting Discord bot...');
  client.login(DISCORD_TOKEN).catch(error => {
    console.error('❌ Failed to login to Discord:', error);
    process.exit(1);
  });
});
