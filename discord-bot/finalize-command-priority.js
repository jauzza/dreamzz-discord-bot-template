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

(async () => {
  try {
    console.log('🎯 Finalizing command priority...');
    
    // Create a very distinctive command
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
    ];
    
    // Remove all global commands first (to avoid duplicates)
    console.log('🗑️ Clearing global commands...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: [] },
    );
    
    // Register only as guild commands (these appear first and are server-specific)
    console.log('📋 Registering exclusive guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    
    console.log('\n🎯 COMMAND PRIORITY FINALIZED!');
    console.log('==============================');
    console.log('✅ Removed global commands (no duplicates)');
    console.log('✅ Registered only guild commands (highest priority)');
    console.log('✅ Made description more distinctive');
    console.log('✅ Your /verify command should now be the FIRST command users see');
    console.log('\n💡 Tell users to:');
    console.log('1. Type "/verify" directly (don\'t browse all commands)');
    console.log('2. Refresh Discord if they still see old commands');
    console.log('3. Your command should appear at the very top of the list');
    
  } catch (error) {
    console.error('❌ Error finalizing command priority:', error);
  }
})();

