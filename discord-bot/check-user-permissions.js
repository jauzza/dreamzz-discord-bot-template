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
  
  // Check @everyone role permissions
  const everyoneRole = guild.roles.cache.get(guild.id);
  console.log('\n🔍 @everyone Role Permissions:');
  console.log('================================');
  console.log(`✅ Use Slash Commands: ${everyoneRole.permissions.has('UseApplicationCommands')}`);
  console.log(`✅ Send Messages: ${everyoneRole.permissions.has('SendMessages')}`);
  console.log(`✅ View Channels: ${everyoneRole.permissions.has('ViewChannel')}`);
  
  // Check channel permissions for @everyone
  console.log('\n📺 Channel Permissions for @everyone:');
  console.log('=====================================');
  
  guild.channels.cache.forEach(channel => {
    if (channel.type === 0) { // Text channels only
      const permissions = channel.permissionsFor(everyoneRole);
      console.log(`📺 ${channel.name}:`);
      console.log(`   View Channel: ${permissions.has('ViewChannel') ? '✅' : '❌'}`);
      console.log(`   Send Messages: ${permissions.has('SendMessages') ? '✅' : '❌'}`);
      console.log(`   Use Slash Commands: ${permissions.has('UseApplicationCommands') ? '✅' : '❌'}`);
    }
  });
  
  console.log('\n💡 If "Use Slash Commands" is ❌ in any channel, that\'s why users can\'t see commands there!');
  console.log('🔧 Fix: Go to Server Settings > Roles > @everyone and enable "Use Slash Commands"');
  
  client.destroy();
});

client.login(process.env.DISCORD_BOT_TOKEN);
