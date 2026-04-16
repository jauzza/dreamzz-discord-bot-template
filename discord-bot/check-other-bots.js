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
  
  const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
  if (!guild) {
    console.error('❌ Guild not found');
    process.exit(1);
  }
  
  console.log(`🏠 Connected to guild: ${guild.name}`);
  
  // Get all bots in the server
  const bots = guild.members.cache.filter(member => member.user.bot);
  
  console.log('\n🤖 All Bots in Your Server:');
  console.log('============================');
  
  bots.forEach(bot => {
    const isYourBot = bot.user.id === client.user.id;
    const status = isYourBot ? '🎯 YOUR BOT' : '🤖 Other Bot';
    console.log(`${status}: ${bot.user.username} (${bot.user.id})`);
  });
  
  console.log('\n💡 Tips to reduce command clutter:');
  console.log('1. Your bot commands should now appear first');
  console.log('2. Ask users to type "/verify" directly');
  console.log('3. Consider removing bots you don\'t need');
  console.log('4. Guild commands (your bot) appear before global commands');
  
  client.destroy();
});

client.login(process.env.DISCORD_BOT_TOKEN);

