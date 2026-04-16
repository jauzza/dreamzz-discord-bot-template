const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('ready', async () => {
  console.log(`🤖 Bot logged in as ${client.user.tag}`);
  
  const guild = client.guilds.cache.first();
  if (!guild) {
    console.log('❌ No guild found');
    process.exit(1);
  }
  
  console.log(`🏠 Connected to guild: ${guild.name} (${guild.id})`);
  
  // Check if bot has necessary permissions
  const botMember = guild.members.cache.get(client.user.id);
  if (!botMember) {
    console.log('❌ Bot member not found');
    process.exit(1);
  }
  
  console.log('\n🔍 Bot Permissions:');
  console.log('==================');
  
  const permissions = [
    'UseSlashCommands',
    'SendMessages',
    'EmbedLinks',
    'ReadMessageHistory'
  ];
  
  permissions.forEach(permission => {
    const hasPermission = botMember.permissions.has(permission);
    console.log(`${hasPermission ? '✅' : '❌'} ${permission}: ${hasPermission}`);
  });
  
  // Try to fetch application commands
  try {
    const commands = await guild.commands.fetch();
    console.log(`\n📋 Guild Commands Found: ${commands.size}`);
    commands.forEach(command => {
      console.log(`- /${command.name}: ${command.description}`);
    });
  } catch (error) {
    console.log('❌ Error fetching commands:', error.message);
  }
  
  process.exit(0);
});

client.login(process.env.DISCORD_BOT_TOKEN);

