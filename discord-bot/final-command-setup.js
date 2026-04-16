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
    description: 'Verify your payment code to get premium access',
    options: [
      {
        name: 'code',
        description: 'Your verification code from the payment',
        type: 3, // STRING
        required: true,
      },
    ],
  },
];

(async () => {
  try {
    console.log('🔄 Final command setup - registering both guild and global commands...');
    
    // 1. Register guild commands (immediate availability)
    console.log('📋 Registering guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    console.log('✅ Guild commands registered successfully!');
    
    // 2. Register global commands (broader availability)
    console.log('🌍 Registering global commands...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands },
    );
    console.log('✅ Global commands registered successfully!');
    
    console.log('\n🎉 COMMAND SETUP COMPLETE!');
    console.log('================================');
    console.log('✅ Guild commands: Available immediately');
    console.log('✅ Global commands: May take up to 1 hour to propagate');
    console.log('\n💡 TROUBLESHOOTING:');
    console.log('1. Ask users to refresh Discord (Ctrl+R or Cmd+R)');
    console.log('2. Make sure users have "Use Slash Commands" permission');
    console.log('3. Commands should appear when typing "/" in any channel');
    console.log('4. If still not visible, wait up to 1 hour for global propagation');
    
  } catch (error) {
    console.error('❌ Error during command setup:', error);
  }
})();

