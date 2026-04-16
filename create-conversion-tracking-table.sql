-- =============================================
-- Conversion Tracking Table for 3-for-1 Rule
-- =============================================
-- This table tracks conversions for the special affiliate
-- Only the 3rd conversion counts (1st and 2nd go to the platform)

CREATE TABLE IF NOT EXISTS conversion_tracking (
  id BIGSERIAL PRIMARY KEY,
  affiliate_user_id TEXT NOT NULL,
  converted_user_id TEXT NOT NULL,
  converted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  conversion_number INTEGER NOT NULL, -- 1, 2, or 3 (only 3 counts)
  counted BOOLEAN DEFAULT FALSE, -- Whether this conversion was counted for the affiliate
  UNIQUE(affiliate_user_id, converted_user_id)
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_conversion_tracking_affiliate ON conversion_tracking(affiliate_user_id);
CREATE INDEX IF NOT EXISTS idx_conversion_tracking_user ON conversion_tracking(converted_user_id);
CREATE INDEX IF NOT EXISTS idx_conversion_tracking_counted ON conversion_tracking(counted);

-- Enable Row Level Security
ALTER TABLE conversion_tracking ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists, then create new one
DROP POLICY IF EXISTS "Service role can manage conversion_tracking" ON conversion_tracking;

CREATE POLICY "Service role can manage conversion_tracking"
  ON conversion_tracking
  FOR ALL
  USING (true);

-- =============================================
-- How to use:
-- 1. Run this SQL in your Supabase SQL Editor
-- 2. The bot will automatically track conversions
-- 3. Only the 3rd conversion will count for the special affiliate (dYgjezvXCA)
-- =============================================
