const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: false });

async function mentionAllMembersExceptAdmins() {
  try {
    console.log('🤖 Starting mention all members (except admins) process...');
    
    const chatId = '@pleasurehousee';
    
    // Get chat info first
    const chat = await bot.getChat(chatId);
    console.log(`📊 Chat: ${chat.title} (${chat.type})`);
    
    // Get member count
    const memberCount = await bot.getChatMemberCount(chatId);
    console.log(`👥 Total members: ${memberCount}`);
    
    // Get administrators to exclude them
    const administrators = await bot.getChatAdministrators(chatId);
    const adminUserIds = administrators.map(admin => admin.user.id);
    console.log(`👑 Found ${administrators.length} administrators to exclude`);
    
    // Note: Telegram API doesn't provide a direct way to get all members
    // We'll need to use a different approach - polling for recent messages
    // to collect user IDs, or use a webhook approach
    
    console.log('⚠️ Telegram API limitation: Cannot directly get all members');
    console.log('💡 Alternative approaches:');
    console.log('1. Use @everyone or @all (if available)');
    console.log('2. Collect user IDs from recent messages');
    console.log('3. Use a polling bot to track members');
    
    // Try to send @everyone if the bot has permission
    try {
      console.log('🔍 Trying to send @everyone...');
      const message = await bot.sendMessage(chatId, '@everyone');
      console.log('✅ @everyone sent successfully!');
      
      // Wait 3 seconds then delete
      await new Promise(resolve => setTimeout(resolve, 3000));
      await bot.deleteMessage(chatId, message.message_id);
      console.log('✅ @everyone message deleted');
      
    } catch (error) {
      console.log('❌ @everyone failed:', error.message);
      
      // Fallback: Try to get members from recent messages
      console.log('🔄 Trying alternative approach...');
      await mentionFromRecentMessages(chatId, adminUserIds);
    }
    
  } catch (error) {
    console.error('❌ Error in mention process:', error.message);
  }
}

async function mentionFromRecentMessages(chatId, adminUserIds) {
  try {
    console.log('📨 Collecting user IDs from recent messages...');
    
    // Get recent messages to collect user IDs
    // Note: This is limited and may not get all members
    const updates = await bot.getUpdates({ limit: 100 });
    
    const userMentions = new Set();
    
    // Process updates to find unique users
    for (const update of updates) {
      if (update.message && update.message.chat.id.toString() === chatId.replace('@', '')) {
        const user = update.message.from;
        if (user && user.username && !adminUserIds.includes(user.id)) {
          userMentions.add(`@${user.username}`);
        }
      }
    }
    
    const mentions = Array.from(userMentions);
    console.log(`👥 Found ${mentions.length} users from recent messages`);
    
    if (mentions.length === 0) {
      console.log('❌ No users found from recent messages');
      return;
    }
    
    // Send mentions in batches of 10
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
    console.error('❌ Error in mention from recent messages:', error.message);
  }
}

// Run the function
mentionAllMembersExceptAdmins();





