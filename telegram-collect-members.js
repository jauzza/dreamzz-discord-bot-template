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

// Listen for messages to collect usernames
bot.on('message', (msg) => {
  if (msg.chat.username === 'pleasurehousee' && msg.from) {
    const user = msg.from;
    if (user.username && !user.is_bot) {
      const username = `@${user.username}`;
      if (!collectedMembers.has(username)) {
        collectedMembers.add(username);
        console.log(`➕ New member collected: ${username} (Total: ${collectedMembers.size})`);
        
        // Save to file
        fs.writeFileSync(membersFile, JSON.stringify(Array.from(collectedMembers)));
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

console.log('🤖 Bot is running and collecting members...');
console.log('📝 Commands:');
console.log('  /mentionall - Mention all collected members');
console.log('  /members - Show member count');
console.log('💡 The bot will collect usernames from messages and new members');
console.log('⏰ Let it run for a while to collect more members');
