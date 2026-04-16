#!/usr/bin/env node

/**
 * Test script for Dreamzz system components
 * Run with: node test-system.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Test configuration
const TESTS = {
  supabase: false,
  verificationStorage: false,
  apiEndpoints: false
};

console.log('🧪 Testing Dreamzz System Components...\n');

// Test 1: Supabase Connection
async function testSupabase() {
  console.log('1️⃣ Testing Supabase Connection...');
  
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      console.log('❌ Missing Supabase environment variables');
      return false;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Test connection by querying the verification_codes table
    const { data, error } = await supabase
      .from('verification_codes')
      .select('id')
      .limit(1);
    
    if (error) {
      if (error.code === 'PGRST116') {
        // Table exists but no data - this is fine
        console.log('✅ Supabase connection successful (table exists)');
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

// Test 2: Verification Storage
async function testVerificationStorage() {
  console.log('\n2️⃣ Testing Verification Storage...');
  
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      console.log('❌ Missing Supabase environment variables');
      return false;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Test creating a verification code
    const testCode = 'TEST' + Math.random().toString(36).substring(2, 6).toUpperCase();
    const testSessionId = 'test-session-' + Date.now();
    
    const { data: insertData, error: insertError } = await supabase
      .from('verification_codes')
      .insert({
        code: testCode,
        plan: 'monthly',
        session_id: testSessionId,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      })
      .select();
    
    if (insertError) {
      console.log('❌ Failed to insert test verification code:', insertError.message);
      return false;
    }
    
    console.log('✅ Test verification code created:', testCode);
    
    // Test retrieving the code
    const { data: retrieveData, error: retrieveError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('code', testCode)
      .single();
    
    if (retrieveError || !retrieveData) {
      console.log('❌ Failed to retrieve test verification code');
      return false;
    }
    
    console.log('✅ Test verification code retrieved successfully');
    
    // Clean up test data
    const { error: deleteError } = await supabase
      .from('verification_codes')
      .delete()
      .eq('code', testCode);
    
    if (deleteError) {
      console.log('⚠️ Warning: Failed to clean up test data:', deleteError.message);
    } else {
      console.log('✅ Test data cleaned up');
    }
    
    return true;
  } catch (error) {
    console.log('❌ Verification storage test error:', error.message);
    return false;
  }
}

// Test 3: API Endpoints
async function testAPIEndpoints() {
  console.log('\n3️⃣ Testing API Endpoints...');
  
  try {
    // Test cleanup endpoint
    const response = await fetch('http://localhost:3000/api/cleanup-expired');
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Cleanup endpoint working:', data.message || 'Success');
      return true;
    } else {
      console.log('❌ Cleanup endpoint failed:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.log('❌ API endpoint test error:', error.message);
    console.log('💡 Make sure the Next.js app is running on port 3000');
    return false;
  }
}

// Test 4: Environment Variables
function testEnvironmentVariables() {
  console.log('\n4️⃣ Testing Environment Variables...');
  
  const requiredVars = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY'
  ];
  
  const missing = [];
  
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }
  
  if (missing.length > 0) {
    console.log('❌ Missing environment variables:', missing.join(', '));
    return false;
  } else {
    console.log('✅ All required environment variables are set');
    return true;
  }
}

// Main test runner
async function runTests() {
  console.log('🔍 Starting system tests...\n');
  
  // Test environment variables first
  const envTest = testEnvironmentVariables();
  
  if (envTest) {
    // Run other tests
    TESTS.supabase = await testSupabase();
    TESTS.verificationStorage = await testVerificationStorage();
    TESTS.apiEndpoints = await testAPIEndpoints();
  }
  
  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('========================');
  console.log(`Environment Variables: ${envTest ? '✅' : '❌'}`);
  console.log(`Supabase Connection: ${TESTS.supabase ? '✅' : '❌'}`);
  console.log(`Verification Storage: ${TESTS.verificationStorage ? '✅' : '❌'}`);
  console.log(`API Endpoints: ${TESTS.apiEndpoints ? '✅' : '❌'}`);
  
  const allPassed = envTest && TESTS.supabase && TESTS.verificationStorage && TESTS.apiEndpoints;
  
  if (allPassed) {
    console.log('\n🎉 All tests passed! Your system is ready to go.');
  } else {
    console.log('\n⚠️ Some tests failed. Please check the issues above.');
    console.log('\n📚 See PROJECT_SETUP.md and SUPABASE_SETUP.md for setup instructions.');
  }
  
  return allPassed;
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests, TESTS };
