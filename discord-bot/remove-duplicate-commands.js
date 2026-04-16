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
    console.log('🧹 Removing duplicate commands...');
    
    // Remove all guild commands (keep only global)
    console.log('🗑️ Removing guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: [] }, // Empty array removes all guild commands
    );
    console.log('✅ Guild commands removed!');
    
    // Keep only global commands
    console.log('🌍 Keeping global commands only...');
    const commands = [
      {
        name: 'verify',
        description: 'Verify your payment code to get premium access',
        options: [
          {
            name: 'code',
            description: 'Your verification code from the payment',
            type: 3, // STRING
            required: true,
          },
        ],
        default_member_permissions: null, // Available to everyone
      },
    ];
    
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands },
    );
    console.log('✅ Global commands registered!');
    
    console.log('\n🎉 DUPLICATE COMMANDS FIXED!');
    console.log('=============================');
    console.log('✅ Removed guild commands');
    console.log('✅ Kept only global commands');
    console.log('✅ Users should now see only ONE /verify command');
    console.log('\n💡 Ask users to refresh Discord (Ctrl+R or Cmd+R)');
    
  } catch (error) {
    console.error('❌ Error removing duplicate commands:', error);
  }
})();

