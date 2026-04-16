const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('ready', async () => {
  console.log(`🤖 Bot logged in as ${client.user.tag}`);
  
  const guild = client.guilds.cache.first();
  if (!guild) {
    console.log('❌ No guild found');
    process.exit(1);
  }
  
  console.log(`🏠 Connected to guild: ${guild.name}`);
  
  // Get bot member
  const botMember = guild.members.cache.get(client.user.id);
  if (!botMember) {
    console.log('❌ Bot member not found');
    process.exit(1);
  }
  
  console.log('\n🔍 Bot Permissions:');
  console.log('==================');
  
  // Check key permissions
  const permissions = [
    'Administrator',
    'ManageRoles', 
    'ManageGuild',
    'SendMessages',
    'UseSlashCommands'
  ];
  
  permissions.forEach(permission => {
    const hasPermission = botMember.permissions.has(permission);
    console.log(`${hasPermission ? '✅' : '❌'} ${permission}: ${hasPermission}`);
  });
  
  console.log('\n🎭 Bot Roles:');
  console.log('=============');
  botMember.roles.cache.forEach(role => {
    console.log(`- ${role.name} (${role.id}) - Position: ${role.position}`);
  });
  
  console.log('\n🎯 Target Roles:');
  console.log('================');
  
  // Check if target roles exist
  const MONTHLY_ROLE_ID = '1405263647663456416';
  const LIFETIME_ROLE_ID = '1405262797121650778';
  
  const monthlyRole = guild.roles.cache.get(MONTHLY_ROLE_ID);
  const lifetimeRole = guild.roles.cache.get(LIFETIME_ROLE_ID);
  
  if (monthlyRole) {
    console.log(`✅ Monthly Role: ${monthlyRole.name} (Position: ${monthlyRole.position})`);
  } else {
    console.log(`❌ Monthly Role not found: ${MONTHLY_ROLE_ID}`);
  }
  
  if (lifetimeRole) {
    console.log(`✅ Lifetime Role: ${lifetimeRole.name} (Position: ${lifetimeRole.position})`);
  } else {
    console.log(`❌ Lifetime Role not found: ${LIFETIME_ROLE_ID}`);
  }
  
  // Check if bot can manage these roles
  console.log('\n🔐 Role Management Check:');
  console.log('=========================');
  
  if (monthlyRole) {
    const canManageMonthly = botMember.permissions.has('ManageRoles') && 
                           botMember.roles.highest.position > monthlyRole.position;
    console.log(`${canManageMonthly ? '✅' : '❌'} Can manage Monthly role: ${canManageMonthly}`);
  }
  
  if (lifetimeRole) {
    const canManageLifetime = botMember.permissions.has('ManageRoles') && 
                            botMember.roles.highest.position > lifetimeRole.position;
    console.log(`${canManageLifetime ? '✅' : '❌'} Can manage Lifetime role: ${canManageLifetime}`);
  }
  
  process.exit(0);
});

client.login(process.env.DISCORD_BOT_TOKEN);

