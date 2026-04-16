-- Reset custom numbers for a specific affiliate
-- This will make the bot use REAL numbers from the database instead of custom numbers

-- Replace 'USER_ID_HERE' with the actual Discord user ID (e.g., pleasurehauss's ID)
-- To reset for pleasurehauss:
UPDATE affiliate_links 
SET 
  custom_joins = NULL,
  custom_total_conversions = NULL,
  updated_at = NOW()
WHERE user_id = 'USER_ID_HERE'; -- Replace with actual user ID

-- To reset for ALL affiliates (use with caution):
-- UPDATE affiliate_links 
-- SET 
--   custom_joins = NULL,
--   custom_total_conversions = NULL,
--   updated_at = NOW();

-- Verify the reset
SELECT 
  user_id,
  invite_code,
  custom_joins,
  custom_total_conversions,
  updated_at
FROM affiliate_links 
WHERE user_id = 'USER_ID_HERE'; -- Replace with actual user ID
