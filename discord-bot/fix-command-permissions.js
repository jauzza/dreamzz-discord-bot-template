const { REST, Routes, PermissionFlagsBits } = require('discord.js');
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
    description: 'Verify your payment code to get premium access',
    options: [
      {
        name: 'code',
        description: 'Your verification code from the payment',
        type: 3, // STRING
        required: true,
      },
    ],
    // Make sure the command is available to everyone
    default_member_permissions: null, // This allows everyone to use it
  },
];

(async () => {
  try {
    console.log('🔧 Fixing command permissions...');
    
    // Register guild commands with proper permissions
    console.log('📋 Registering guild commands with public access...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    console.log('✅ Guild commands registered with public access!');
    
    // Also register globally for maximum compatibility
    console.log('🌍 Registering global commands...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands },
    );
    console.log('✅ Global commands registered!');
    
    console.log('\n🎉 COMMAND PERMISSIONS FIXED!');
    console.log('================================');
    console.log('✅ Commands are now available to ALL users');
    console.log('✅ No special permissions required');
    console.log('\n💡 TROUBLESHOOTING:');
    console.log('1. Ask users to refresh Discord (Ctrl+R or Cmd+R)');
    console.log('2. Commands should appear when typing "/" in any channel');
    console.log('3. If still not visible, wait up to 1 hour for global propagation');
    console.log('4. Make sure users have "Use Slash Commands" permission in the channel');
    
  } catch (error) {
    console.error('❌ Error fixing command permissions:', error);
  }
})();

