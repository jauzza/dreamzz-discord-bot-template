const TelegramBot = require('node-telegram-bot-api');

// Bot configuration
require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const chatId = '-1002884888254'; // @pleasurehousee group
const bot = new TelegramBot(token, { polling: false });

// Store message IDs to delete later
const messageIdsToDelete = [];

async function mentionAllUsers() {
  try {
    console.log('🤖 Starting mention all users process...');
    
    // Get all chat members
    const chatMembers = await bot.getChatAdministrators(chatId);
    console.log(`📊 Found ${chatMembers.length} administrators`);
    
    // Get all chat members (this might be limited by Telegram API)
    let allMembers = [];
    try {
      // Try to get member count first
      const memberCount = await bot.getChatMemberCount(chatId);
      console.log(`📊 Total members in chat: ${memberCount}`);
      
      // Note: Telegram API doesn't provide a direct way to get all members
      // We'll work with administrators and try to get more members
      allMembers = chatMembers;
      
    } catch (error) {
      console.log('⚠️ Could not get all members, using administrators only');
      allMembers = chatMembers;
    }
    
    // Filter out bots and get user mentions
    const userMentions = allMembers
      .filter(member => !member.user.is_bot)
      .map(member => `@${member.user.username || member.user.first_name}`)
      .filter(mention => mention !== '@undefined');
    
    console.log(`👥 Found ${userMentions.length} users to mention`);
    
    if (userMentions.length === 0) {
      console.log('❌ No users found to mention');
      return;
    }
    
    // Split mentions into chunks of 5 (Telegram limit)
    const chunkSize = 5;
    const mentionChunks = [];
    for (let i = 0; i < userMentions.length; i += chunkSize) {
      mentionChunks.push(userMentions.slice(i, i + chunkSize));
    }
    
    console.log(`📝 Will send ${mentionChunks.length} messages with mentions`);
    
    // Send mention messages
    for (let i = 0; i < mentionChunks.length; i++) {
      const chunk = mentionChunks[i];
      const mentionText = chunk.join(' ');
      
      try {
        const message = await bot.sendMessage(chatId, `📢 Mention ${i + 1}/${mentionChunks.length}:\n${mentionText}`);
        messageIdsToDelete.push(message.message_id);
        console.log(`✅ Sent mention message ${i + 1}/${mentionChunks.length}`);
        
        // Small delay between messages to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error sending mention message ${i + 1}:`, error.message);
      }
    }
    
    console.log(`📝 Sent ${messageIdsToDelete.length} mention messages`);
    console.log('⏰ Waiting 5 seconds before deleting messages...');
    
    // Wait 5 seconds
    await new Promise(resolve => setTimeout(resolve, 5000));
    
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
    
  } catch (error) {
    console.error('❌ Error in mention all users process:', error.message);
  }
}

// Run the function
mentionAllUsers();


