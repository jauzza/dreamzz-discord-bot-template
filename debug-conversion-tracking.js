require('dotenv').config({ path: './discord-bot/.env' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugConversionTracking() {
  console.log('🔍 Debugging conversion_tracking table...\n');

  try {
    // Check if table exists by trying to select from it
    const { data: allData, error: selectError } = await supabase
      .from('conversion_tracking')
      .select('*');

    if (selectError) {
      console.error('❌ Error accessing conversion_tracking table:', selectError);
      console.log('\n📋 The table might not exist. Creating it now...');
      
      // Create the table
      const { error: createError } = await supabase.rpc('create_conversion_tracking_table');
      if (createError) {
        console.error('❌ Error creating table:', createError);
        return;
      }
      console.log('✅ Table created successfully!');
      return;
    }

    console.log(`📊 Total records in conversion_tracking: ${allData ? allData.length : 0}`);
    
    if (allData && allData.length > 0) {
      console.log('\n📋 Recent records:');
      allData.slice(0, 5).forEach((record, index) => {
        console.log(`${index + 1}. Affiliate: ${record.affiliate_user_id}`);
        console.log(`   Converted: ${record.converted_user_id}`);
        console.log(`   Number: ${record.conversion_number}`);
        console.log(`   Counted: ${record.counted}`);
        console.log(`   Date: ${record.converted_at}`);
        console.log('');
      });

      // Check for specific affiliate
      const secondAffiliateData = allData.filter(record => 
        record.affiliate_user_id === '1431711353827102770'
      );
      
      console.log(`🎯 Records for second special affiliate (1431711353827102770): ${secondAffiliateData.length}`);
      
      if (secondAffiliateData.length > 0) {
        secondAffiliateData.forEach((record, index) => {
          console.log(`${index + 1}. Conversion #${record.conversion_number} - Counted: ${record.counted}`);
        });
      }

      // Check hidden sales (counted: false)
      const hiddenSales = allData.filter(record => record.counted === false);
      console.log(`\n🔍 Hidden sales (counted: false): ${hiddenSales.length}`);
      
      if (hiddenSales.length > 0) {
        hiddenSales.forEach((record, index) => {
          console.log(`${index + 1}. Affiliate: ${record.affiliate_user_id} - Conversion #${record.conversion_number}`);
        });
      }
    } else {
      console.log('📭 No records found in conversion_tracking table');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

debugConversionTracking();
