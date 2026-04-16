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
    console.log('🔄 Force refreshing guild commands...');

    const guildId = '1396704538106531870';
    const clientId = '1411515395415740530';
    
    // First, delete all existing commands
    console.log('🗑️ Deleting existing commands...');
    await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: [] },
    );
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Then re-register the commands
    console.log('➕ Re-registering commands...');
    await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: commands },
    );

    console.log('✅ Commands force-refreshed successfully!');
    console.log('🎯 Users should now see the /verify command');
    console.log('💡 If not, ask users to refresh Discord (Ctrl+R or Cmd+R)');
    
  } catch (error) {
    console.error('❌ Error force-refreshing commands:', error);
  }
})();

