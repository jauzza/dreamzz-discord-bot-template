const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.once('ready', () => {
  console.log('🤖 Bot logged in as:', client.user.tag);
  console.log('📋 Servers the bot is in:');
  console.log('================================');
  
  client.guilds.cache.forEach((guild, id) => {
    console.log(`🏠 Server: ${guild.name}`);
    console.log(`   ID: ${id}`);
    console.log(`   Members: ${guild.memberCount}`);
    console.log(`   Owner: ${guild.ownerId}`);
    console.log('   ---');
  });
  
  console.log(`\nTotal servers: ${client.guilds.cache.size}`);
  process.exit(0);
});

client.login(process.env.DISCORD_BOT_TOKEN);
