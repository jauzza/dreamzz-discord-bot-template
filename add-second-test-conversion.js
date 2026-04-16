require('dotenv').config({ path: './discord-bot/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function addSecondTestConversion() {
  console.log('🧪 Adding second test conversion for second special affiliate...\n');

  try {
    // Add a second test conversion for the second special affiliate
    const { data, error } = await supabase
      .from('conversion_tracking')
      .insert({
        affiliate_user_id: '1431711353827102770',
        converted_user_id: '888888888888888888', // Second test user ID
        conversion_number: 2,
        counted: true // Second conversion should count for affiliate
      });

    if (error) {
      console.error('❌ Error adding second test conversion:', error);
      return;
    }

    console.log('✅ Second test conversion added!');
    console.log('📊 This should show up in /hidden-sales as a COUNTED sale');

    // Now check what's in the table
    const { data: allData } = await supabase
      .from('conversion_tracking')
      .select('*')
      .eq('affiliate_user_id', '1431711353827102770')
      .order('conversion_number', { ascending: true });

    console.log(`\n📋 All records for affiliate 1431711353827102770:`);
    
    if (allData && allData.length > 0) {
      allData.forEach((record, index) => {
        console.log(`${index + 1}. Conversion #${record.conversion_number}`);
        console.log(`   Converted User: ${record.converted_user_id}`);
        console.log(`   Counted: ${record.counted} (${record.counted ? 'GOES TO AFFILIATE' : 'GOES TO PLATFORM'})`);
        console.log('');
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

addSecondTestConversion();












