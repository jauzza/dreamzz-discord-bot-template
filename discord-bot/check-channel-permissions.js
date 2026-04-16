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
  
  // Check permissions in different channels
  console.log('\n🔍 Channel Permissions Check:');
  console.log('=============================');
  
  guild.channels.cache.forEach(channel => {
    if (channel.type === 0) { // Text channels only
      const botMember = guild.members.cache.get(client.user.id);
      const permissions = channel.permissionsFor(botMember);
      
      const canUseSlash = permissions.has('UseSlashCommands');
      const canSendMessages = permissions.has('SendMessages');
      const canViewChannel = permissions.has('ViewChannel');
      
      console.log(`📺 ${channel.name}:`);
      console.log(`   View Channel: ${canViewChannel ? '✅' : '❌'}`);
      console.log(`   Send Messages: ${canSendMessages ? '✅' : '❌'}`);
      console.log(`   Use Slash Commands: ${canUseSlash ? '✅' : '❌'}`);
      console.log('');
    }
  });
  
  process.exit(0);
});

client.login(process.env.DISCORD_BOT_TOKEN);

