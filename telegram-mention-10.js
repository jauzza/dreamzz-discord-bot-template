const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: false });

async function mentionAllUsersInBatches() {
  try {
    console.log('🤖 Starting mention all users process...');
    
    const chatId = '@pleasurehousee';
    
    // Get chat administrators
    const administrators = await bot.getChatAdministrators(chatId);
    console.log(`📊 Found ${administrators.length} administrators`);
    
    // Get all user mentions (only those with usernames)
    const userMentions = administrators
      .filter(member => !member.user.is_bot && member.user.username)
      .map(member => `@${member.user.username}`);
    
    console.log(`👥 Found ${userMentions.length} users to mention`);
    
    if (userMentions.length === 0) {
      console.log('❌ No users with usernames found to mention');
      return;
    }
    
    // Split mentions into batches of 10 (maximum)
    const batchSize = 10;
    const mentionBatches = [];
    for (let i = 0; i < userMentions.length; i += batchSize) {
      mentionBatches.push(userMentions.slice(i, i + batchSize));
    }
    
    console.log(`📝 Will send ${mentionBatches.length} batches with max 10 mentions each`);
    
    const messageIdsToDelete = [];
    
    // Send mention batches (just @usernames, no extra text)
    for (let i = 0; i < mentionBatches.length; i++) {
      const batch = mentionBatches[i];
      const mentionText = batch.join(' '); // Just the @usernames separated by spaces
      
      try {
        const message = await bot.sendMessage(chatId, mentionText);
        messageIdsToDelete.push(message.message_id);
        console.log(`✅ Sent batch ${i + 1}/${mentionBatches.length} with ${batch.length} mentions`);
        
        // Small delay between batches
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error sending batch ${i + 1}:`, error.message);
      }
    }
    
    console.log(`📝 Sent ${messageIdsToDelete.length} mention batches`);
    console.log('⏰ Waiting 3 seconds before deleting messages...');
    
    // Wait 3 seconds (notifications are already sent!)
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Delete all mention messages
    console.log('🗑️ Starting to delete mention messages...');
    let deletedCount = 0;
    
    for (const messageId of messageIdsToDelete) {
      try {
        await bot.deleteMessage(chatId, messageId);
        deletedCount++;
        console.log(`✅ Deleted message ${messageId}`);
        
        // Small delay between deletions
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`❌ Error deleting message ${messageId}:`, error.message);
      }
    }
    
    console.log(`🎉 Process completed! Deleted ${deletedCount}/${messageIdsToDelete.length} messages`);
    console.log('📱 All users received notifications even though messages were deleted!');
    
  } catch (error) {
    console.error('❌ Error in mention process:', error.message);
  }
}

// Run the function
mentionAllUsersInBatches();





