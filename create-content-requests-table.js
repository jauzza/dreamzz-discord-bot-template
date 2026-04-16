const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createContentRequestsTable() {
  try {
    console.log('🔧 Creating content_requests table...');
    
    // Create the table using SQL
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS content_requests (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          link TEXT NOT NULL,
          message_id TEXT NOT NULL,
          channel_id TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'))
        );
        
        CREATE INDEX IF NOT EXISTS idx_content_requests_user_id ON content_requests(user_id);
        CREATE INDEX IF NOT EXISTS idx_content_requests_created_at ON content_requests(created_at);
        CREATE INDEX IF NOT EXISTS idx_content_requests_status ON content_requests(status);
        
        ALTER TABLE content_requests ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY IF NOT EXISTS "Service role can manage content requests" ON content_requests
          FOR ALL USING (auth.role() = 'service_role');
        
        CREATE POLICY IF NOT EXISTS "Users can read their own requests" ON content_requests
          FOR SELECT USING (auth.uid()::text = user_id);
      `
    });

    if (error) {
      console.error('❌ Error creating table:', error);
      return;
    }

    console.log('✅ content_requests table created successfully!');
    
    // Test the table by inserting a test record
    const { data: testData, error: testError } = await supabase
      .from('content_requests')
      .insert({
        user_id: 'test_user',
        link: 'https://test.com',
        message_id: 'test_message',
        channel_id: 'test_channel'
      })
      .select();

    if (testError) {
      console.error('❌ Error testing table:', testError);
    } else {
      console.log('✅ Table test successful!');
      
      // Clean up test record
      await supabase
        .from('content_requests')
        .delete()
        .eq('id', testData[0].id);
      
      console.log('✅ Test record cleaned up!');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

createContentRequestsTable();

