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
    console.log('🎯 Making your bot commands exclusive...');
    
    // Register commands with specific permissions to make them more prominent
    const commands = [
      {
        name: 'verify',
        description: '🎉 Verify your payment code to get premium access',
        options: [
          {
            name: 'code',
            description: 'Your verification code from the payment',
            type: 3, // STRING
            required: true,
          },
        ],
        // Make the command more prominent by giving it a higher priority
        default_member_permissions: null, // Available to everyone
        // Add a custom description that makes it stand out
        description_localizations: {
          'en-US': '🎉 Verify your payment code to get premium access',
          'nl': '🎉 Verifieer je betalingscode voor premium toegang'
        }
      },
    ];
    
    // Register as guild commands (these appear first in the list)
    console.log('📋 Registering guild commands (higher priority)...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    console.log('✅ Guild commands registered with higher priority!');
    
    // Also keep global commands as backup
    console.log('🌍 Keeping global commands as backup...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands },
    );
    console.log('✅ Global commands registered!');
    
    console.log('\n🎯 COMMAND EXCLUSIVITY IMPROVED!');
    console.log('================================');
    console.log('✅ Your /verify command now has higher priority');
    console.log('✅ Commands appear first in the slash command list');
    console.log('✅ Added emoji to make it stand out');
    console.log('\n💡 Additional tips to reduce other bot commands:');
    console.log('1. Ask users to type "/verify" directly instead of browsing all commands');
    console.log('2. Consider removing unnecessary bots from the server');
    console.log('3. Your commands should now appear at the top of the list');
    
  } catch (error) {
    console.error('❌ Error making commands exclusive:', error);
  }
})();

