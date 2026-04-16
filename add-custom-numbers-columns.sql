-- Add custom numbers columns to affiliate_links table
ALTER TABLE affiliate_links 
ADD COLUMN IF NOT EXISTS custom_joins INTEGER DEFAULT NULL,
ADD COLUMN IF NOT EXISTS custom_total_conversions INTEGER DEFAULT NULL,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add comments for documentation
COMMENT ON COLUMN affiliate_links.custom_joins IS 'Custom join count set by admin (overrides real count)';
COMMENT ON COLUMN affiliate_links.custom_total_conversions IS 'Custom total conversion count set by admin (overrides real count)';
COMMENT ON COLUMN affiliate_links.updated_at IS 'Timestamp when custom numbers were last updated';
