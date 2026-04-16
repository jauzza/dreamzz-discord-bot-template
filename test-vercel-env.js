// Test script to check environment variables in Vercel
console.log('🔍 Testing Vercel Environment Variables...');
console.log('TELEGRAM_BOT_TOKEN exists:', !!process.env.TELEGRAM_BOT_TOKEN);
console.log('TELEGRAM_CHAT_ID exists:', !!process.env.TELEGRAM_CHAT_ID);

if (process.env.TELEGRAM_BOT_TOKEN) {
  console.log('TELEGRAM_BOT_TOKEN length:', process.env.TELEGRAM_BOT_TOKEN.length);
  console.log('TELEGRAM_BOT_TOKEN starts with:', process.env.TELEGRAM_BOT_TOKEN.substring(0, 10));
}

if (process.env.TELEGRAM_CHAT_ID) {
  console.log('TELEGRAM_CHAT_ID:', process.env.TELEGRAM_CHAT_ID);
}

// Test Telegram API with Vercel environment
if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
  const TelegramBot = require('node-telegram-bot-api');
  const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
  
  bot.getMe()
    .then(botInfo => {
      console.log('✅ Bot info from Vercel env:', botInfo.username);
      return bot.getChat(process.env.TELEGRAM_CHAT_ID);
    })
    .then(chat => {
      console.log('✅ Chat info from Vercel env:', chat.title);
      return bot.createChatInviteLink(process.env.TELEGRAM_CHAT_ID, {
        name: 'Vercel-Test-12345678',
        expire_date: Math.floor(Date.now() / 1000) + (24 * 60 * 60),
        member_limit: 1,
        creates_join_request: false,
      });
    })
    .then(inviteLink => {
      console.log('✅ Invite link created from Vercel env:', inviteLink.invite_link);
    })
    .catch(error => {
      console.error('❌ Error with Vercel env:', error.message);
    });
} else {
  console.log('❌ Missing environment variables');
}
