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
    console.log('🔄 Started refreshing guild application (/) commands.');

    // Use the specific guild ID for your server
    const guildId = '1396704538106531870'; // Your Discord server ID
    
    await rest.put(
      Routes.applicationGuildCommands('1411515395415740530', guildId),
      { body: commands },
    );

    console.log('✅ Successfully reloaded guild application (/) commands.');
    console.log(`🎯 Commands registered for guild: ${guildId}`);
  } catch (error) {
    console.error('❌ Error registering guild commands:', error);
  }
})();

