require('dotenv').config({ path: './discord-bot/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugAffiliateLinks() {
  console.log('🔍 Debugging affiliate_links table...\n');

  try {
    // Get all affiliate links
    const { data: affiliateLinks, error } = await supabase
      .from('affiliate_links')
      .select('*');

    if (error) {
      console.error('❌ Error accessing affiliate_links:', error);
      return;
    }

    console.log(`📊 Total affiliate links: ${affiliateLinks ? affiliateLinks.length : 0}`);
    
    if (affiliateLinks && affiliateLinks.length > 0) {
      console.log('\n📋 All affiliate links:');
      affiliateLinks.forEach((link, index) => {
        console.log(`${index + 1}. User ID: ${link.user_id}`);
        console.log(`   Invite Code: ${link.invite_code}`);
        console.log(`   Created: ${link.created_at}`);
        console.log('');
      });

      // Check for our special affiliates
      const specialAffiliate1 = affiliateLinks.find(link => link.invite_code === 'dYgjezvXCA');
      const specialAffiliate2 = affiliateLinks.find(link => link.invite_code === 'PsAEr5aBRS');
      const specialAffiliate2ByUserId = affiliateLinks.find(link => link.user_id === '1431711353827102770');

      console.log('🎯 Special Affiliate Check:');
      console.log(`First special affiliate (dYgjezvXCA): ${specialAffiliate1 ? 'Found' : 'NOT FOUND'}`);
      console.log(`Second special affiliate (PsAEr5aBRS): ${specialAffiliate2 ? 'Found' : 'NOT FOUND'}`);
      console.log(`Second special affiliate (by user ID 1431711353827102770): ${specialAffiliate2ByUserId ? 'Found' : 'NOT FOUND'}`);
      
      if (specialAffiliate2ByUserId) {
        console.log(`   Invite code: ${specialAffiliate2ByUserId.invite_code}`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

debugAffiliateLinks();












