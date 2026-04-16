#!/usr/bin/env node

/**
 * Simple Supabase connection test
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

console.log('🧪 Testing Supabase Connection...\n');

// Check environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('Environment Variables:');
console.log('SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseKey ? '✅ Set' : '❌ Missing');

if (!supabaseUrl || !supabaseKey) {
  console.log('\n❌ Missing required environment variables');
  console.log('Make sure .env.local exists and contains:');
  console.log('SUPABASE_URL=https://ynzxjfzfvcxpcmmcuddd.supabase.co');
  console.log('SUPABASE_SERVICE_ROLE_KEY=your_service_role_key');
  process.exit(1);
}

// Test connection
async function testConnection() {
  try {
    console.log('\n🔌 Testing Supabase connection...');
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Test connection by querying the verification_codes table
    const { data, error } = await supabase
      .from('verification_codes')
      .select('id')
      .limit(1);
    
    if (error) {
      if (error.code === 'PGRST116') {
        console.log('✅ Supabase connection successful (table exists, no data)');
        return true;
      } else {
        console.log('❌ Supabase connection failed:', error.message);
        return false;
      }
    } else {
      console.log('✅ Supabase connection successful');
      return true;
    }
  } catch (error) {
    console.log('❌ Supabase connection error:', error.message);
    return false;
  }
}

// Run test
testConnection().then(success => {
  if (success) {
    console.log('\n🎉 Supabase connection test passed!');
  } else {
    console.log('\n❌ Supabase connection test failed');
    process.exit(1);
  }
});
