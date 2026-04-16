const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: false });

async function mentionAllMembersReal() {
  try {
    console.log('🤖 Starting REAL mention all members process...');
    
    const chatId = '@pleasurehousee';
    
    // Get chat info
    const chat = await bot.getChat(chatId);
    console.log(`📊 Chat: ${chat.title} (${chat.type})`);
    
    // Get member count
    const memberCount = await bot.getChatMemberCount(chatId);
    console.log(`👥 Total members: ${memberCount}`);
    
    // Get administrators to exclude them
    const administrators = await bot.getChatAdministrators(chatId);
    const adminUserIds = administrators.map(admin => admin.user.id);
    console.log(`👑 Found ${administrators.length} administrators to exclude`);
    
    // The REAL way to get members: Use getChatMember for each member ID
    // But we need to know the member IDs first...
    
    console.log('⚠️ Telegram API limitation: Cannot get all member IDs directly');
    console.log('💡 Real solutions:');
    console.log('1. Use a polling bot to collect member IDs over time');
    console.log('2. Manually collect member IDs from group info');
    console.log('3. Use a different approach...');
    
    // Let's try to get some members by trying common ID ranges
    // This is not ideal but might work for some members
    console.log('🔄 Trying to collect member IDs...');
    
    const foundMembers = new Set();
    
    // Try to get some members by checking recent message senders
    try {
      // Get recent updates to find active users
      const updates = await bot.getUpdates({ limit: 100, timeout: 10 });
      
      for (const update of updates) {
        if (update.message && update.message.chat && update.message.chat.username === 'pleasurehousee') {
          const user = update.message.from;
          if (user && user.username && !adminUserIds.includes(user.id)) {
            foundMembers.add(`@${user.username}`);
          }
        }
      }
      
      console.log(`👥 Found ${foundMembers.size} members from recent activity`);
      
      if (foundMembers.size > 0) {
        const mentions = Array.from(foundMembers);
        
        // Send in batches of 10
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
        
      } else {
        console.log('❌ No members found from recent activity');
        console.log('💡 You might need to:');
        console.log('1. Have members send messages first');
        console.log('2. Use a different bot approach');
        console.log('3. Manually collect member usernames');
      }
      
    } catch (error) {
      console.error('❌ Error collecting members:', error.message);
    }
    
  } catch (error) {
    console.error('❌ Error in mention process:', error.message);
  }
}

// Run the function
mentionAllMembersReal();





