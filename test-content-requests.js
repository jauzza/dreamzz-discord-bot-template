const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: 'discord-bot/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testContentRequestsTable() {
  try {
    console.log('🔍 Testing content_requests table...');
    
    // Try to select from the table to see if it exists
    const { data, error } = await supabase
      .from('content_requests')
      .select('*')
      .limit(1);

    if (error) {
      if (error.code === 'PGRST116') {
        console.log('❌ Table does not exist. You need to create it manually in Supabase dashboard.');
        console.log('\n📋 SQL to create the table:');
        console.log(`
CREATE TABLE content_requests (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  link TEXT NOT NULL,
  message_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX idx_content_requests_user_id ON content_requests(user_id);
CREATE INDEX idx_content_requests_created_at ON content_requests(created_at);
CREATE INDEX idx_content_requests_status ON content_requests(status);

ALTER TABLE content_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage content requests" ON content_requests
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can read their own requests" ON content_requests
  FOR SELECT USING (auth.uid()::text = user_id);
        `);
      } else {
        console.error('❌ Error accessing table:', error);
      }
      return;
    }

    console.log('✅ content_requests table exists and is accessible!');
    console.log('📊 Current records:', data.length);

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testContentRequestsTable();
