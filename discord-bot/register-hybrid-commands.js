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
    console.log('🔄 Registering HYBRID commands (both global and guild)...');

    const clientId = '1411515395415740530';
    const guildId = '1396704538106531870';
    
    // Register as global commands
    console.log('🌍 Registering global commands...');
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands },
    );
    console.log('✅ Global commands registered');
    
    // Also register as guild commands for immediate availability
    console.log('🏠 Registering guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: commands },
    );
    console.log('✅ Guild commands registered');

    console.log('\n🎉 HYBRID registration complete!');
    console.log('🌍 Global commands: Available everywhere (may take up to 1 hour)');
    console.log('🏠 Guild commands: Available immediately in your server');
    console.log('💡 Users should refresh Discord (Ctrl+R or Cmd+R) to see commands');
    
  } catch (error) {
    console.error('❌ Error registering hybrid commands:', error);
  }
})();

