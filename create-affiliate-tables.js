const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createAffiliateTables() {
  try {
    console.log('🔧 Creating affiliate and gambling tables...');
    
    // Create affiliate_links table
    const { error: affiliateLinksError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS affiliate_links (
          user_id TEXT PRIMARY KEY,
          invite_code TEXT UNIQUE NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          uses INTEGER DEFAULT 0
        );
      `
    });

    if (affiliateLinksError) {
      console.error('❌ Error creating affiliate_links table:', affiliateLinksError);
    } else {
      console.log('✅ affiliate_links table created successfully!');
    }

    // Create affiliate_joins table
    const { error: affiliateJoinsError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS affiliate_joins (
          id SERIAL PRIMARY KEY,
          affiliate_user_id TEXT NOT NULL,
          joined_user_id TEXT NOT NULL,
          joined_user_tag TEXT NOT NULL,
          invite_code TEXT NOT NULL,
          joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });

    if (affiliateJoinsError) {
      console.error('❌ Error creating affiliate_joins table:', affiliateJoinsError);
    } else {
      console.log('✅ affiliate_joins table created successfully!');
    }

    // Create wallets table
    const { error: walletsError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS wallets (
          user_id TEXT PRIMARY KEY,
          balance INTEGER DEFAULT 5000,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });

    if (walletsError) {
      console.error('❌ Error creating wallets table:', walletsError);
    } else {
      console.log('✅ wallets table created successfully!');
    }

    // Create indexes
    const { error: indexesError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE INDEX IF NOT EXISTS idx_affiliate_links_invite_code ON affiliate_links(invite_code);
        CREATE INDEX IF NOT EXISTS idx_affiliate_joins_affiliate_user_id ON affiliate_joins(affiliate_user_id);
        CREATE INDEX IF NOT EXISTS idx_affiliate_joins_joined_user_id ON affiliate_joins(joined_user_id);
        CREATE INDEX IF NOT EXISTS idx_affiliate_joins_invite_code ON affiliate_joins(invite_code);
        CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON wallets(user_id);
      `
    });

    if (indexesError) {
      console.error('❌ Error creating indexes:', indexesError);
    } else {
      console.log('✅ Indexes created successfully!');
    }

    // Enable RLS
    const { error: rlsError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE affiliate_links ENABLE ROW LEVEL SECURITY;
        ALTER TABLE affiliate_joins ENABLE ROW LEVEL SECURITY;
        ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
      `
    });

    if (rlsError) {
      console.error('❌ Error enabling RLS:', rlsError);
    } else {
      console.log('✅ Row Level Security enabled!');
    }

    // Create policies
    const { error: policiesError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY IF NOT EXISTS "Service role can manage affiliate_links" ON affiliate_links
          FOR ALL USING (auth.role() = 'service_role');
        
        CREATE POLICY IF NOT EXISTS "Service role can manage affiliate_joins" ON affiliate_joins
          FOR ALL USING (auth.role() = 'service_role');
        
        CREATE POLICY IF NOT EXISTS "Service role can manage wallets" ON wallets
          FOR ALL USING (auth.role() = 'service_role');
        
        CREATE POLICY IF NOT EXISTS "Users can read their own affiliate_links" ON affiliate_links
          FOR SELECT USING (auth.uid()::text = user_id);
        
        CREATE POLICY IF NOT EXISTS "Users can read their own affiliate_joins" ON affiliate_joins
          FOR SELECT USING (auth.uid()::text = affiliate_user_id OR auth.uid()::text = joined_user_id);
        
        CREATE POLICY IF NOT EXISTS "Users can read their own wallets" ON wallets
          FOR SELECT USING (auth.uid()::text = user_id);
      `
    });

    if (policiesError) {
      console.error('❌ Error creating policies:', policiesError);
    } else {
      console.log('✅ Policies created successfully!');
    }

    console.log('🎉 All affiliate and gambling tables created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating tables:', error);
  }
}

createAffiliateTables();













