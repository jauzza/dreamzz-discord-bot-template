-- Add missing columns to verification_codes table
ALTER TABLE verification_codes 
ADD COLUMN IF NOT EXISTS session_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS used_in_guild VARCHAR(255);

-- Add index for session_id for better performance
CREATE INDEX IF NOT EXISTS idx_verification_codes_session_id ON verification_codes(session_id);

