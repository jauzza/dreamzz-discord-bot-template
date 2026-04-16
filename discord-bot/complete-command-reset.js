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
    console.log('🧹 COMPLETE COMMAND RESET...');
    console.log('============================');
    
    // Step 1: Clear ALL global commands
    console.log('🗑️ Step 1: Clearing ALL global commands...');
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: [] },
    );
    console.log('✅ All global commands cleared!');
    
    // Step 2: Clear ALL guild commands
    console.log('🗑️ Step 2: Clearing ALL guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: [] },
    );
    console.log('✅ All guild commands cleared!');
    
    // Step 3: Wait a moment for Discord to process
    console.log('⏳ Step 3: Waiting for Discord to process...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Step 4: Register ONLY guild commands
    console.log('📋 Step 4: Registering ONLY guild commands...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands },
    );
    console.log('✅ Guild commands registered!');
    
    // Step 5: Verify no global commands exist
    console.log('🔍 Step 5: Verifying no global commands exist...');
    const globalCommands = await rest.get(Routes.applicationCommands(CLIENT_ID));
    console.log(`📊 Global commands: ${globalCommands.length} (should be 0)`);
    
    // Step 6: Verify guild commands exist
    console.log('🔍 Step 6: Verifying guild commands exist...');
    const guildCommands = await rest.get(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID));
    console.log(`📊 Guild commands: ${guildCommands.length} (should be 2)`);
    
    console.log('\n🎉 COMMAND RESET COMPLETE!');
    console.log('===========================');
    console.log('✅ All global commands removed');
    console.log('✅ All guild commands cleared and re-registered');
    console.log('✅ No more duplicates!');
    console.log('\n📋 Available commands:');
    guildCommands.forEach((cmd, index) => {
      console.log(`   ${index + 1}. /${cmd.name} - ${cmd.description}`);
    });
    console.log('\n💡 Ask users to refresh Discord (Ctrl+R or Cmd+R)');
    console.log('⏰ Commands should be visible immediately (guild commands)');
    
  } catch (error) {
    console.error('❌ Error during command reset:', error);
  }
})();

