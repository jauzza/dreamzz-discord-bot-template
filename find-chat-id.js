const TelegramBot = require('node-telegram-bot-api');

require('dotenv').config();
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Set TELEGRAM_BOT_TOKEN in .env');
  process.exit(1);
}
const bot = new TelegramBot(token, { polling: true });

// Listen for messages to find chat IDs
bot.on('message', (msg) => {
  console.log('📨 Message received:');
  console.log('Chat ID:', msg.chat.id);
  console.log('Chat Title:', msg.chat.title);
  console.log('Chat Type:', msg.chat.type);
  console.log('Chat Username:', msg.chat.username);
  console.log('---');
});

// Listen for updates to find group info
bot.on('channel_post', (post) => {
  console.log('📢 Channel post received:');
  console.log('Chat ID:', post.chat.id);
  console.log('Chat Title:', post.chat.title);
  console.log('Chat Type:', post.chat.type);
  console.log('Chat Username:', post.chat.username);
  console.log('---');
});

console.log('🔍 Bot is listening for messages to find chat IDs...');
console.log('Send a message in the @pleasurehousee group to get the chat ID');
console.log('Press Ctrl+C to stop');