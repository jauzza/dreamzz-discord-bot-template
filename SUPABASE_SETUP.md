# Supabase Setup Guide for Dreamzz

This guide will help you set up Supabase for the Discord verification system.

## 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - **Name**: `dreamzz-verification`
   - **Database Password**: Choose a strong password
   - **Region**: Choose closest to your users
5. Click "Create new project"
6. Wait for the project to be created (this may take a few minutes)

## 2. Get Project Credentials

1. In your project dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (e.g., `https://your-project.supabase.co`)
   - **anon public** key
   - **service_role** key (keep this secret!)

## 3. Create the Database Table

1. Go to **SQL Editor** in your Supabase dashboard
2. Create a new query and paste this SQL:

```sql
-- Create verification_codes table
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

-- Create policy for read-only access (if needed)
CREATE POLICY "Read verification codes" ON verification_codes
  FOR SELECT USING (true);
```

3. Click **Run** to execute the SQL

## 4. Set Up Environment Variables

### For the Main Next.js App

Create or update your `.env.local` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Other existing variables...
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
```

### For the Discord Bot

Create a `.env` file in the `discord-bot` directory:

```env
# Discord Bot Configuration
DISCORD_GUILD_ID=your_discord_server_id_here

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

## 5. Test the Setup

### Test Database Connection

1. Go to **Table Editor** in Supabase
2. Click on `verification_codes` table
3. You should see an empty table with the correct structure

### Test API Endpoints

1. Start your Next.js app: `npm run dev`
2. Test the cleanup endpoint: `GET /api/cleanup-expired`
3. You should get a response with stats (all zeros initially)

## 6. Security Considerations

### Row Level Security (RLS)

The table has RLS enabled with policies that:
- Allow the service role full access
- Allow read access for verification
- Prevent unauthorized modifications

### API Keys

- **anon key**: Safe to expose in client-side code
- **service_role key**: Keep secret, only use server-side
- Never commit `.env` files to version control

## 7. Monitoring and Maintenance

### Database Monitoring

1. Go to **Dashboard** → **Database** to monitor:
   - Table sizes
   - Query performance
   - Connection usage

### Automatic Cleanup

The system automatically:
- Expires codes after 24 hours
- Cleans up expired codes via API endpoint
- Tracks usage statistics

### Manual Cleanup

You can manually trigger cleanup:
```bash
curl -X POST http://localhost:3000/api/cleanup-expired
```

## 8. Troubleshooting

### Common Issues

1. **Connection refused**: Check if Supabase URL is correct
2. **Authentication failed**: Verify API keys
3. **Table not found**: Ensure SQL was executed successfully
4. **Permission denied**: Check RLS policies

### Debug Queries

Test database access with these queries in SQL Editor:

```sql
-- Check table structure
\d verification_codes

-- Check if data can be inserted
INSERT INTO verification_codes (code, plan, session_id) 
VALUES ('TEST123', 'monthly', 'test-session');

-- Check if data can be read
SELECT * FROM verification_codes;

-- Clean up test data
DELETE FROM verification_codes WHERE code = 'TEST123';
```

## 9. Production Deployment

When deploying to production:

1. **Environment Variables**: Update all URLs and keys
2. **Database**: Ensure production database is properly configured
3. **Monitoring**: Set up alerts for database issues
4. **Backup**: Enable automatic backups in Supabase
5. **SSL**: Ensure all connections use HTTPS

## 10. Support

If you encounter issues:

1. Check Supabase logs in the dashboard
2. Verify environment variables are set correctly
3. Test database connectivity
4. Check RLS policies
5. Review Supabase documentation at [supabase.com/docs](https://supabase.com/docs)
