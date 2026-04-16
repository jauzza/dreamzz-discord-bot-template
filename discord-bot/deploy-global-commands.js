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
    console.log('🔄 Started refreshing global application (/) commands.');

    await rest.put(
      Routes.applicationCommands(process.env.DISCORD_CLIENT_ID || '1411515395415740530'),
      { body: commands },
    );

    console.log('✅ Successfully reloaded global application (/) commands.');
  } catch (error) {
    console.error('❌ Error registering global commands:', error);
  }
})();

