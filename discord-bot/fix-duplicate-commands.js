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
];

(async () => {
  try {
    console.log('🧹 Fixing duplicate commands...');
    
    // Remove all global commands first
    console.log('🗑️ Removing global commands...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: [] },
    );
    console.log('✅ Global commands removed!');
    
    // Register only guild commands (no duplicates)
    console.log('📋 Registering guild commands only...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    console.log('✅ Guild commands registered!');
    
    console.log('\n🎉 DUPLICATE COMMANDS FIXED!');
    console.log('=============================');
    console.log('✅ Removed all global commands');
    console.log('✅ Registered only guild commands');
    console.log('✅ No more duplicates!');
    console.log('\n📋 Available commands:');
    console.log('   - /verify (payment verification)');
    console.log('   - /request (content requests)');
    console.log('\n💡 Ask users to refresh Discord (Ctrl+R or Cmd+R)');
    
  } catch (error) {
    console.error('❌ Error fixing duplicate commands:', error);
  }
})();

