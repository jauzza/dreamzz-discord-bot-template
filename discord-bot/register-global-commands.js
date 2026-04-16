const { REST, Routes } = require('discord.js');
require('dotenv').config();

const commands = [
  {
    name: 'verify',
    description: 'Verify your payment code to get premium access',
    options: [
      {
        name: 'code',
        description: 'Your payment verification code',
        type: 3, // STRING
        required: true,
      },
    ],
  },
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);

(async () => {
  try {
    console.log('🔄 Registering GLOBAL application (/) commands...');
    console.log('⏰ This may take up to 1 hour to propagate globally');

    const clientId = '1411515395415740530';
    
    // Register as global commands
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands },
    );

    console.log('✅ Successfully registered GLOBAL application (/) commands.');
    console.log('🌍 Commands will be available in ALL Discord servers where the bot is present');
    console.log('⏰ Global commands can take up to 1 hour to appear everywhere');
    console.log('💡 Users should refresh Discord (Ctrl+R or Cmd+R) to see commands');
    
  } catch (error) {
    console.error('❌ Error registering global commands:', error);
    console.error('Full error:', error);
  }
})();

