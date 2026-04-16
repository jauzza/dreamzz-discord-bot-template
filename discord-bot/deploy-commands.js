const { REST, Routes } = require('discord.js');
require('dotenv').config();

const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
if (!DISCORD_TOKEN) {
  console.error('❌ Set DISCORD_BOT_TOKEN in your .env file');
  process.exit(1);
}
const CLIENT_ID = '1411515395415740530';
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!GUILD_ID) {
  console.error('❌ Please set DISCORD_GUILD_ID in your .env file');
  process.exit(1);
}

const commands = [
  {
    name: 'verify',
    description: 'Verify your payment code to get premium access',
    options: [
      {
        name: 'code',
        description: 'Your payment verification code',
        type: 3, // STRING type
        required: true
      }
    ]
  }
];

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);

(async () => {
  try {
    console.log('🔄 Started refreshing application (/) commands.');

    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );

    console.log('✅ Successfully reloaded application (/) commands.');
  } catch (error) {
    console.error('❌ Error deploying commands:', error);
  }
})();
