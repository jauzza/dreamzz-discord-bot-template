const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: false });

// MANUAL LIST: Add usernames here (without @)
const MEMBER_USERNAMES = [
  // Add usernames here like:
  // 'username1',
  // 'username2',
  // 'username3',
  // etc...
];

async function mentionManualList() {
  try {
    console.log('🤖 Starting manual mention process...');
    
    const chatId = '@pleasurehousee';
    
    if (MEMBER_USERNAMES.length === 0) {
      console.log('❌ No usernames in MEMBER_USERNAMES array');
      console.log('💡 Add usernames to the array in the script');
      return;
    }
    
    console.log(`👥 Found ${MEMBER_USERNAMES.length} usernames to mention`);
    
    // Create mentions with @
    const mentions = MEMBER_USERNAMES.map(username => `@${username}`);
    
    // Split into batches of 10
    const batchSize = 10;
    const mentionBatches = [];
    for (let i = 0; i < mentions.length; i += batchSize) {
      mentionBatches.push(mentions.slice(i, i + batchSize));
    }
    
    console.log(`📝 Will send ${mentionBatches.length} batches`);
    
    const messageIdsToDelete = [];
    
    // Send mention batches
    for (let i = 0; i < mentionBatches.length; i++) {
      const batch = mentionBatches[i];
      const mentionText = batch.join(' ');
      
      try {
        const message = await bot.sendMessage(chatId, mentionText);
        messageIdsToDelete.push(message.message_id);
        console.log(`✅ Sent batch ${i + 1}/${mentionBatches.length} with ${batch.length} mentions`);
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error sending batch ${i + 1}:`, error.message);
      }
    }
    
    // Wait and delete
    console.log('⏰ Waiting 3 seconds before deleting...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    for (const messageId of messageIdsToDelete) {
      try {
        await bot.deleteMessage(chatId, messageId);
        console.log(`✅ Deleted message ${messageId}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`❌ Error deleting message ${messageId}:`, error.message);
      }
    }
    
    console.log('🎉 Process completed!');
    
  } catch (error) {
    console.error('❌ Error in mention process:', error.message);
  }
}

// Run the function
mentionManualList();





