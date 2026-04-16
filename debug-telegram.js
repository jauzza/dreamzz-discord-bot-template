const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const chatId = '-1002925992082';

console.log('🔍 Debugging Telegram API...');
console.log('🤖 Bot Token:', token.substring(0, 10) + '...');
console.log('📱 Chat ID:', chatId);

const bot = new TelegramBot(token, { polling: false });

async function debugTelegram() {
  try {
    console.log('\n1️⃣ Testing bot.getMe()...');
    const botInfo = await bot.getMe();
    console.log('✅ Bot info:', botInfo.username, botInfo.first_name);
    
    console.log('\n2️⃣ Testing bot.getChat()...');
    const chat = await bot.getChat(chatId);
    console.log('✅ Chat info:', chat.title, chat.type);
    
    console.log('\n3️⃣ Testing bot.getChatAdministrators()...');
    const admins = await bot.getChatAdministrators(chatId);
    console.log('✅ Admins count:', admins.length);
    const botAdmin = admins.find(admin => admin.user.id === botInfo.id);
    console.log('✅ Bot is admin:', !!botAdmin);
    if (botAdmin) {
      console.log('✅ Bot permissions:', botAdmin.status, botAdmin.can_invite_users);
    }
    
    console.log('\n4️⃣ Testing bot.createChatInviteLink()...');
    const inviteLink = await bot.createChatInviteLink(chatId, {
      name: 'Debug-Test-12345678',
      expire_date: Math.floor(Date.now() / 1000) + (24 * 60 * 60),
      member_limit: 1,
      creates_join_request: false,
    });
    console.log('✅ Invite link created:', inviteLink.invite_link);
    
    console.log('\n5️⃣ Testing bot.sendMessage()...');
    await bot.sendMessage(chatId, '🤖 Debug test message from bot');
    console.log('✅ Message sent successfully');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('❌ Error code:', error.code);
    console.error('❌ Error response:', error.response?.statusCode);
    console.error('❌ Full error:', error);
  }
}

debugTelegram();
