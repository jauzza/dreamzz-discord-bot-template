require('dotenv').config({ path: './discord-bot/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function addTestConversion() {
  console.log('🧪 Adding test conversion for second special affiliate...\n');

  try {
    // Add a test conversion for the second special affiliate
    const { data, error } = await supabase
      .from('conversion_tracking')
      .insert({
        affiliate_user_id: '1431711353827102770',
        converted_user_id: '999999999999999999', // Test user ID
        conversion_number: 1,
        counted: false // First conversion should not count
      });

    if (error) {
      console.error('❌ Error adding test conversion:', error);
      return;
    }

    console.log('✅ Test conversion added!');
    console.log('📊 This should show up in /hidden-sales as a hidden sale');

    // Now check what's in the table
    const { data: allData } = await supabase
      .from('conversion_tracking')
      .select('*');

    console.log(`\n📋 Total records now: ${allData ? allData.length : 0}`);
    
    if (allData && allData.length > 0) {
      allData.forEach((record, index) => {
        console.log(`${index + 1}. Affiliate: ${record.affiliate_user_id}`);
        console.log(`   Converted: ${record.converted_user_id}`);
        console.log(`   Number: ${record.conversion_number}`);
        console.log(`   Counted: ${record.counted}`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

addTestConversion();












