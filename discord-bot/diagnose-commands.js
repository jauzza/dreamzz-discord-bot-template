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

async function diagnoseCommands() {
  try {
    console.log('🔍 DIAGNOSING COMMAND DUPLICATES...');
    console.log('=====================================');
    
    // Check global commands
    console.log('\n🌍 Checking GLOBAL commands...');
    const globalCommands = await rest.get(Routes.applicationCommands(CLIENT_ID));
    console.log(`📊 Global commands found: ${globalCommands.length}`);
    globalCommands.forEach((cmd, index) => {
      console.log(`   ${index + 1}. /${cmd.name} - ${cmd.description}`);
    });
    
    // Check guild commands
    console.log('\n🏠 Checking GUILD commands...');
    const guildCommands = await rest.get(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID));
    console.log(`📊 Guild commands found: ${guildCommands.length}`);
    guildCommands.forEach((cmd, index) => {
      console.log(`   ${index + 1}. /${cmd.name} - ${cmd.description}`);
    });
    
    // Check for duplicates
    console.log('\n🔍 Checking for duplicates...');
    const allCommandNames = [...globalCommands.map(c => c.name), ...guildCommands.map(c => c.name)];
    const uniqueNames = [...new Set(allCommandNames)];
    
    if (allCommandNames.length !== uniqueNames.length) {
      console.log('❌ DUPLICATES FOUND!');
      const duplicates = allCommandNames.filter((name, index) => allCommandNames.indexOf(name) !== index);
      console.log(`   Duplicate commands: ${[...new Set(duplicates)].join(', ')}`);
    } else {
      console.log('✅ No duplicates found in command names');
    }
    
    // Total commands
    console.log(`\n📊 TOTAL COMMANDS: ${allCommandNames.length}`);
    console.log(`📊 UNIQUE COMMANDS: ${uniqueNames.length}`);
    
    // Possible reasons for duplicates
    console.log('\n🤔 POSSIBLE REASONS FOR DUPLICATES:');
    console.log('=====================================');
    console.log('1. Commands registered both globally AND as guild commands');
    console.log('2. Multiple bot instances running');
    console.log('3. Commands not properly cleared before re-registering');
    console.log('4. Discord API caching issues');
    console.log('5. Bot has multiple applications/identities');
    
    // Recommendations
    console.log('\n💡 RECOMMENDATIONS:');
    console.log('===================');
    if (globalCommands.length > 0 && guildCommands.length > 0) {
      console.log('❌ You have both global AND guild commands - this causes duplicates!');
      console.log('🔧 SOLUTION: Choose ONE method (recommend guild commands only)');
    }
    
    if (allCommandNames.length > uniqueNames.length) {
      console.log('❌ Duplicate command names detected');
      console.log('🔧 SOLUTION: Clear all commands and re-register');
    }
    
  } catch (error) {
    console.error('❌ Error diagnosing commands:', error);
  }
}

diagnoseCommands();

