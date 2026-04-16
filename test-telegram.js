const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const chatId = '-1002884888254';
const bot = new TelegramBot(token, { polling: false });

async function testTelegram() {
  try {
    console.log('🤖 Testing Telegram bot...');
    
    // Test if bot can access the chat
    const chat = await bot.getChat(chatId);
    console.log('✅ Chat found:', chat.title);
    
    // Test creating invite link
    const inviteLink = await bot.createChatInviteLink(chatId, {
      name: 'Test-Payment-12345678',
      expire_date: Math.floor(Date.now() / 1000) + (24 * 60 * 60),
      member_limit: 1,
      creates_join_request: false,
    });
    
    console.log('✅ Invite link created:', inviteLink.invite_link);
    
    // Test sending message
    await bot.sendMessage(chatId, '🤖 Test message from webhook bot');
    console.log('✅ Message sent to chat');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testTelegram();
