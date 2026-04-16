-- Create content_requests table
CREATE TABLE IF NOT EXISTS content_requests (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  link TEXT NOT NULL,
  message_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'))
);

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_content_requests_user_id ON content_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_content_requests_created_at ON content_requests(created_at);
CREATE INDEX IF NOT EXISTS idx_content_requests_status ON content_requests(status);

-- Enable RLS
ALTER TABLE content_requests ENABLE ROW LEVEL SECURITY;

-- Create policy for service role (bot access)
CREATE POLICY "Service role can manage content requests" ON content_requests
  FOR ALL USING (auth.role() = 'service_role');

-- Create policy for users to read their own requests
CREATE POLICY "Users can read their own requests" ON content_requests
  FOR SELECT USING (auth.uid()::text = user_id);

