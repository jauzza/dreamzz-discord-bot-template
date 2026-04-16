const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: true });

const chatId = '@pleasurehousee';
const membersFile = 'collected-members.json';

// Load existing members
let collectedMembers = new Set();
if (fs.existsSync(membersFile)) {
  const data = JSON.parse(fs.readFileSync(membersFile, 'utf8'));
  collectedMembers = new Set(data);
  console.log(`📁 Loaded ${collectedMembers.size} existing members`);
}

// Store admin user IDs (you can add more)
const adminIds = new Set([
  // Add your admin user IDs here
  // Example: 123456789, 987654321
]);

// Function to check if user is admin
function isAdmin(userId) {
  return adminIds.has(userId);
}

// Function to check if message is a welcome message
function isWelcomeMessage(text) {
  if (!text) return false;
  
  const welcomePatterns = [
    /welcome/i,
    /joined the group/i,
    /added to the group/i,
    /new member/i,
    /hello everyone/i,
    /hi everyone/i,
    /hey everyone/i,
    /greetings/i,
    /nice to meet/i,
    /glad to be here/i,
    /thanks for adding/i,
    /excited to be/i,
    /happy to join/i
  ];
  
  return welcomePatterns.some(pattern => pattern.test(text));
}

// Listen for messages to collect usernames and clean up welcome messages
bot.on('message', async (msg) => {
  if (msg.chat.username === 'pleasurehousee' && msg.from) {
    const user = msg.from;
    
    // Collect usernames
    if (user.username && !user.is_bot) {
      const username = `@${user.username}`;
      if (!collectedMembers.has(username)) {
        collectedMembers.add(username);
        console.log(`➕ New member collected: ${username} (Total: ${collectedMembers.size})`);
        
        // Save to file
        fs.writeFileSync(membersFile, JSON.stringify(Array.from(collectedMembers)));
      }
    }
    
    // Clean up welcome messages (but preserve admin messages)
    if (msg.text && !isAdmin(user.id)) {
      if (isWelcomeMessage(msg.text)) {
        try {
          await bot.deleteMessage(msg.chat.id, msg.message_id);
          console.log(`🗑️ Deleted welcome message from ${user.username || user.first_name}`);
        } catch (error) {
          console.error('❌ Error deleting welcome message:', error.message);
        }
      }
    }
  }
});

// Listen for new members joining
bot.on('new_chat_members', async (msg) => {
  if (msg.chat.username === 'pleasurehousee') {
    // Delete the join message immediately
    try {
      await bot.deleteMessage(msg.chat.id, msg.message_id);
      console.log(`🗑️ Deleted join message for new member(s)`);
    } catch (error) {
      console.error('❌ Error deleting join message:', error.message);
    }
    
    // Still collect the usernames
    msg.new_chat_members.forEach(member => {
      if (member.username && !member.is_bot) {
        const username = `@${member.username}`;
        if (!collectedMembers.has(username)) {
          collectedMembers.add(username);
          console.log(`➕ New member joined: ${username} (Total: ${collectedMembers.size})`);
          
          // Save to file
          fs.writeFileSync(membersFile, JSON.stringify(Array.from(collectedMembers)));
        }
      }
    });
  }
});

// Command to clean up recent messages
bot.onText(/\/cleanup/, async (msg) => {
  if (msg.chat.username === 'pleasurehousee') {
    try {
      // Get recent messages (last 50)
      const updates = await bot.getUpdates();
      const recentMessages = updates
        .filter(update => update.message && update.message.chat.username === 'pleasurehousee')
        .slice(-50);
      
      let deletedCount = 0;
      
      for (const update of recentMessages) {
        const message = update.message;
        if (message.text && !isAdmin(message.from.id)) {
          if (isWelcomeMessage(message.text)) {
            try {
              await bot.deleteMessage(message.chat.id, message.message_id);
              deletedCount++;
              console.log(`🗑️ Deleted welcome message from ${message.from.username || message.from.first_name}`);
              await new Promise(resolve => setTimeout(resolve, 100)); // Rate limit
            } catch (error) {
              console.error('❌ Error deleting message:', error.message);
            }
          }
        }
      }
      
      bot.sendMessage(msg.chat.id, `🧹 Cleanup completed! Deleted ${deletedCount} welcome messages.`);
      
    } catch (error) {
      console.error('❌ Error during cleanup:', error.message);
      bot.sendMessage(msg.chat.id, '❌ Error during cleanup. Check console for details.');
    }
  }
});

// Command to mention all collected members
bot.onText(/\/mentionall/, async (msg) => {
  if (msg.chat.username === 'pleasurehousee') {
    const mentions = Array.from(collectedMembers);
    
    if (mentions.length === 0) {
      bot.sendMessage(msg.chat.id, '❌ No members collected yet. Send some messages first!');
      return;
    }
    
    console.log(`📢 Mentioning ${mentions.length} collected members...`);
    
    // Split into batches of 10
    const batchSize = 10;
    const mentionBatches = [];
    for (let i = 0; i < mentions.length; i += batchSize) {
      mentionBatches.push(mentions.slice(i, i + batchSize));
    }
    
    const messageIdsToDelete = [];
    
    // Send mention batches
    for (let i = 0; i < mentionBatches.length; i++) {
      const batch = mentionBatches[i];
      const mentionText = batch.join(' ');
      
      try {
        const message = await bot.sendMessage(msg.chat.id, mentionText);
        messageIdsToDelete.push(message.message_id);
        console.log(`✅ Sent batch ${i + 1}/${mentionBatches.length}`);
        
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
        await bot.deleteMessage(msg.chat.id, messageId);
        console.log(`✅ Deleted message ${messageId}`);
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`❌ Error deleting message ${messageId}:`, error.message);
      }
    }
    
    console.log('🎉 Mention process completed!');
  }
});

// Command to show collected members count
bot.onText(/\/members/, (msg) => {
  if (msg.chat.username === 'pleasurehousee') {
    bot.sendMessage(msg.chat.id, `📊 Collected ${collectedMembers.size} members so far`);
  }
});

// Command to add admin
bot.onText(/\/addadmin (.+)/, (msg, match) => {
  if (msg.chat.username === 'pleasurehousee') {
    const userId = parseInt(match[1]);
    if (!isNaN(userId)) {
      adminIds.add(userId);
      bot.sendMessage(msg.chat.id, `✅ Added user ${userId} as admin`);
      console.log(`👑 Added admin: ${userId}`);
    } else {
      bot.sendMessage(msg.chat.id, '❌ Invalid user ID format');
    }
  }
});

console.log('🤖 Enhanced Telegram bot is running...');
console.log('📝 Commands:');
console.log('  /mentionall - Mention all collected members');
console.log('  /members - Show member count');
console.log('  /cleanup - Clean up recent welcome messages');
console.log('  /addadmin <user_id> - Add admin (preserves their messages)');
console.log('💡 The bot will:');
console.log('  - Auto-delete join messages');
console.log('  - Auto-delete welcome messages (except from admins)');
console.log('  - Collect member usernames');
console.log('⏰ Let it run to clean up the group!');

















