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
    console.log('🔄 Registering both commands...');
    
    // Register as guild commands (these appear first in the list)
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    
    console.log('✅ Both commands registered successfully!');
    console.log('📋 Commands available:');
    console.log('   - /verify (for payment verification)');
    console.log('   - /request (for content requests - premium users only)');
    
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
})();

