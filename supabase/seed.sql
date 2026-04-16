-- Seed data for development and testing
-- This file will be run after migrations

-- Insert some test verification codes (these will expire in 24 hours)
INSERT INTO verification_codes (code, plan, session_id) VALUES
  ('TEST1234', 'monthly', 'test-session-monthly-001'),
  ('TEST5678', 'lifetime', 'test-session-lifetime-001'),
  ('DEMO9999', 'monthly', 'test-session-monthly-002');

-- Note: These codes are for testing only and should not be used in production
-- They will automatically expire after 24 hours due to the trigger
