const { Client, GatewayIntentBits, PermissionFlagsBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('ready', async () => {
  console.log(`🤖 Bot logged in as ${client.user.tag}`);
  
  const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
  if (!guild) {
    console.error('❌ Guild not found');
    process.exit(1);
  }
  
  console.log(`🏠 Connected to guild: ${guild.name}`);
  
  // List all available permissions
  console.log('\n🔍 All Available Permissions:');
  console.log('==============================');
  
  const allPermissions = Object.keys(PermissionFlagsBits);
  allPermissions.forEach(permission => {
    console.log(`- ${permission}`);
  });
  
  // Check @everyone role permissions
  const everyoneRole = guild.roles.cache.get(guild.id);
  console.log('\n🔍 @everyone Role Current Permissions:');
  console.log('=====================================');
  
  // Check specific permissions that might be related to slash commands
  const slashRelatedPermissions = [
    'UseApplicationCommands',
    'UseSlashCommands', 
    'UseVAD',
    'SendMessages',
    'ViewChannel'
  ];
  
  slashRelatedPermissions.forEach(permission => {
    try {
      const hasPermission = everyoneRole.permissions.has(permission);
      console.log(`${hasPermission ? '✅' : '❌'} ${permission}: ${hasPermission}`);
    } catch (error) {
      console.log(`❓ ${permission}: Error checking (${error.message})`);
    }
  });
  
  console.log('\n💡 Look for these permission names in Discord:');
  console.log('- "Use Application Commands"');
  console.log('- "Use Slash Commands"'); 
  console.log('- "Use Commands"');
  console.log('- "Application Commands"');
  
  client.destroy();
});

client.login(process.env.DISCORD_BOT_TOKEN);

