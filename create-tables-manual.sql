-- Run this SQL in your Supabase SQL Editor to create the missing tables

-- Create affiliate_links table for tracking affiliate invite links
CREATE TABLE IF NOT EXISTS affiliate_links (
  user_id TEXT PRIMARY KEY,
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  uses INTEGER DEFAULT 0
);

-- Create affiliate_joins table for tracking who joined through which affiliate
CREATE TABLE IF NOT EXISTS affiliate_joins (
  id SERIAL PRIMARY KEY,
  affiliate_user_id TEXT NOT NULL,
  joined_user_id TEXT NOT NULL,
  joined_user_tag TEXT NOT NULL,
  invite_code TEXT NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create wallets table for gambling system
CREATE TABLE IF NOT EXISTS wallets (
  user_id TEXT PRIMARY KEY,
  balance INTEGER DEFAULT 5000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_affiliate_links_invite_code ON affiliate_links(invite_code);
CREATE INDEX IF NOT EXISTS idx_affiliate_joins_affiliate_user_id ON affiliate_joins(affiliate_user_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_joins_joined_user_id ON affiliate_joins(joined_user_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_joins_invite_code ON affiliate_joins(invite_code);
CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON wallets(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE affiliate_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_joins ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

-- Create policies for service role access (bot access)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'affiliate_links' AND policyname = 'Service role can manage affiliate_links') THEN
    CREATE POLICY "Service role can manage affiliate_links" ON affiliate_links
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'affiliate_joins' AND policyname = 'Service role can manage affiliate_joins') THEN
    CREATE POLICY "Service role can manage affiliate_joins" ON affiliate_joins
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'wallets' AND policyname = 'Service role can manage wallets') THEN
    CREATE POLICY "Service role can manage wallets" ON wallets
      FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;

-- Create policies for users to read their own data
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'affiliate_links' AND policyname = 'Users can read their own affiliate_links') THEN
    CREATE POLICY "Users can read their own affiliate_links" ON affiliate_links
      FOR SELECT USING (auth.uid()::text = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'affiliate_joins' AND policyname = 'Users can read their own affiliate_joins') THEN
    CREATE POLICY "Users can read their own affiliate_joins" ON affiliate_joins
      FOR SELECT USING (auth.uid()::text = affiliate_user_id OR auth.uid()::text = joined_user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'wallets' AND policyname = 'Users can read their own wallets') THEN
    CREATE POLICY "Users can read their own wallets" ON wallets
      FOR SELECT USING (auth.uid()::text = user_id);
  END IF;
END $$;

-- Add comments for documentation
COMMENT ON TABLE affiliate_links IS 'Stores affiliate invite links and usage counts';
COMMENT ON TABLE affiliate_joins IS 'Tracks which users joined through which affiliate links';
COMMENT ON TABLE wallets IS 'User wallet balances for gambling system';

-- Test the tables by inserting some sample data (optional)
-- INSERT INTO wallets (user_id, balance) VALUES ('test_user_123', 5000) ON CONFLICT (user_id) DO NOTHING;
