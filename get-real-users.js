require('dotenv').config({ path: './discord-bot/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function getRealUsers() {
  console.log('👥 Getting real users for second special affiliate...\n');

  try {
    // Get joins for the second special affiliate
    const { data: joins, error } = await supabase
      .from('affiliate_joins')
      .select('*')
      .eq('affiliate_user_id', '1431711353827102770')
      .order('joined_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('❌ Error fetching joins:', error);
      return;
    }

    console.log(`📊 Found ${joins ? joins.length : 0} joins for affiliate 1431711353827102770\n`);
    
    if (joins && joins.length > 0) {
      console.log('👤 Recent users who joined via PsAEr5aBRS:');
      joins.forEach((join, index) => {
        console.log(`${index + 1}. User ID: ${join.joined_user_id}`);
        console.log(`   Username: ${join.joined_user_tag}`);
        console.log(`   Joined: ${join.joined_at}`);
        console.log('');
      });

      // Show first few user IDs for testing
      console.log('🧪 You can use these real user IDs for testing:');
      joins.slice(0, 3).forEach((join, index) => {
        console.log(`${index + 1}. ${join.joined_user_id} (${join.joined_user_tag})`);
      });
    } else {
      console.log('📭 No joins found for this affiliate yet');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

getRealUsers();












