-- Create verification_codes table for Discord premium verification
CREATE TABLE verification_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(8) UNIQUE NOT NULL,
  plan VARCHAR(10) NOT NULL CHECK (plan IN ('monthly', 'lifetime')),
  session_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP WITH TIME ZONE,
  used_by VARCHAR(255),
  used_in_guild VARCHAR(255)
);

-- Create indexes for better performance
CREATE INDEX idx_verification_codes_code ON verification_codes(code);
CREATE INDEX idx_verification_codes_session_id ON verification_codes(session_id);
CREATE INDEX idx_verification_codes_expires_at ON verification_codes(expires_at);

-- Create a function to automatically set expires_at
CREATE OR REPLACE FUNCTION set_expires_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.expires_at = NOW() + INTERVAL '24 hours';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically set expiration
CREATE TRIGGER trigger_set_expires_at
  BEFORE INSERT ON verification_codes
  FOR EACH ROW
  EXECUTE FUNCTION set_expires_at();

-- Enable Row Level Security (RLS)
ALTER TABLE verification_codes ENABLE ROW LEVEL SECURITY;

-- Create policies for service role access
CREATE POLICY "Service role can do everything" ON verification_codes
  FOR ALL USING (true);

-- Create policy for read-only access
CREATE POLICY "Read verification codes" ON verification_codes
  FOR SELECT USING (true);

-- Add comments for documentation
COMMENT ON TABLE verification_codes IS 'Stores Discord verification codes for premium access';
COMMENT ON COLUMN verification_codes.code IS 'Unique 8-character verification code';
COMMENT ON COLUMN verification_codes.plan IS 'Subscription plan type (monthly or lifetime)';
COMMENT ON COLUMN verification_codes.session_id IS 'Stripe checkout session ID';
COMMENT ON COLUMN verification_codes.expires_at IS 'When the code expires (24 hours from creation)';
COMMENT ON COLUMN verification_codes.used IS 'Whether the code has been used';
COMMENT ON COLUMN verification_codes.used_by IS 'Discord user ID who used the code';
COMMENT ON COLUMN verification_codes.used_in_guild IS 'Discord server ID where code was used';
