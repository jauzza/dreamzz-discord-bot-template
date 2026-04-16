# Dreamzz Discord Bot

This Discord bot handles premium verification for the dreamzz community. Users can verify their payment codes using the `/verify` command to get premium roles.

## Features

- **Payment Verification**: Users can verify their payment codes to get premium access
- **Role Assignment**: Automatically assigns monthly or lifetime premium roles based on payment plan
- **Supabase Integration**: Stores verification codes securely in Supabase
- **Code Expiration**: Verification codes expire after 24 hours
- **One-time Use**: Each verification code can only be used once

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env` file in the `discord-bot` directory with the following variables:

```env
# Discord Bot Configuration
DISCORD_GUILD_ID=YOUR_DISCORD_SERVER_ID_HERE

# Supabase Configuration
SUPABASE_URL=your_supabase_project_url_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
```

### 3. Discord Server Setup

1. **Invite the Bot**: Use the OAuth2 URL with proper scopes and permissions
2. **Create Roles**: Create the premium roles in your Discord server
3. **Update Role IDs**: Update the role IDs in `index.js`:
   ```javascript
   const MONTHLY_ROLE_ID = 'YOUR_MONTHLY_ROLE_ID';
   const LIFETIME_ROLE_ID = 'YOUR_LIFETIME_ROLE_ID';
   ```

### 4. Supabase Setup

1. **Create Table**: Create the `verification_codes` table with the following schema:
   ```sql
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
   ```

2. **Set Permissions**: Ensure the service role key has full access to the table

### 5. Deploy Commands

```bash
npm run deploy
```

### 6. Start the Bot

```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## Usage

Users can verify their premium access using the `/verify` command:

```
/verify code:ABC12345
```

The bot will:
1. Check if the code is valid and unused
2. Verify the code hasn't expired
3. Assign the appropriate premium role
4. Mark the code as used

## Commands

- `/verify <code>` - Verify payment code and get premium access

## Error Handling

The bot includes comprehensive error handling for:
- Invalid verification codes
- Expired codes
- Already verified users
- Role assignment failures
- Database connection issues

## Security Features

- **One-time Use**: Codes are destroyed after use
- **Expiration**: Codes expire after 24 hours
- **Role Validation**: Prevents duplicate role assignments
- **Guild Tracking**: Tracks which server the code was used in

## Deployment

When ready to deploy to production (e.g., Cybrancee):

1. Update environment variables
2. Set proper Discord server ID
3. Update role IDs for production server
4. Ensure Supabase production credentials are set
5. Deploy using your preferred hosting method

## Troubleshooting

### Common Issues

1. **Bot not responding to commands**: Check if commands are deployed and bot has proper permissions
2. **Role assignment failing**: Verify bot has "Manage Roles" permission and role hierarchy
3. **Database connection errors**: Check Supabase credentials and network access
4. **Code verification failing**: Ensure verification_codes table exists and has correct schema

### Logs

The bot provides detailed logging for debugging:
- Verification attempts
- Success/failure events
- Error details
- Command registration status

## Support

For issues or questions, check the logs and ensure all environment variables are properly set.
