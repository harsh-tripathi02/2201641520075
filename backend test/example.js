// Example usage of the URL Shortener API
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function demonstrateURLShortener() {
  console.log('🔗 URL Shortener Demo\n');
  
  try {
    // 1. Create a short URL
    console.log('1. Creating a short URL...');
    const createResponse = await axios.post(`${BASE_URL}/api/shorten`, {
      url: 'https://www.github.com',
      validity: 60, // 1 hour
      title: 'GitHub',
      description: 'The world\'s leading software development platform'
    });
    
    const { shortcode, shortUrl } = createResponse.data.data;
    console.log(`   ✅ Created: ${shortUrl}`);
    console.log(`   📧 Shortcode: ${shortcode}\n`);
    
    // 2. Get initial stats
    console.log('2. Getting initial statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/api/${shortcode}/stats`);
    console.log(`   📊 Total clicks: ${statsResponse.data.data.totalClicks}`);
    console.log(`   📅 Created: ${new Date(statsResponse.data.data.created).toLocaleString()}\n`);
    
    // 3. "Click" the URL (follow redirect)
    console.log('3. Simulating URL clicks...');
    for (let i = 0; i < 3; i++) {
      try {
        await axios.get(`${BASE_URL}/${shortcode}`, {
          maxRedirects: 0,
          validateStatus: (status) => status === 301
        });
        console.log(`   👆 Click ${i + 1} registered`);
      } catch (error) {
        if (error.response && error.response.status === 301) {
          console.log(`   👆 Click ${i + 1} registered`);
        }
      }
    }
    
    // 4. Get updated stats
    console.log('\n4. Getting updated statistics...');
    const updatedStatsResponse = await axios.get(`${BASE_URL}/api/${shortcode}/stats`);
    const stats = updatedStatsResponse.data.data;
    console.log(`   📊 Total clicks: ${stats.totalClicks}`);
    console.log(`   🕐 Last clicked: ${new Date(stats.lastClicked).toLocaleString()}`);
    console.log(`   📈 Daily stats:`, stats.analytics.dailyStats);
    
    // 5. Create URL with custom shortcode
    console.log('\n5. Creating URL with custom shortcode...');
    const customResponse = await axios.post(`${BASE_URL}/api/shorten`, {
      url: 'https://www.google.com',
      customCode: 'google-search',
      validity: 120
    });
    console.log(`   ✅ Custom URL: ${customResponse.data.data.shortUrl}`);
    
    // 6. Get overall statistics
    console.log('\n6. Getting overall service statistics...');
    const overallStatsResponse = await axios.get(`${BASE_URL}/api/stats`);
    const overallStats = overallStatsResponse.data.data;
    console.log(`   🔢 Total URLs: ${overallStats.overview.totalUrls}`);
    console.log(`   ✅ Active URLs: ${overallStats.overview.activeUrls}`);
    console.log(`   📈 Total clicks: ${overallStats.overview.totalClicks}`);
    
    console.log('\n🎉 Demo completed successfully!');
    console.log(`\n💡 Try visiting: ${shortUrl}`);
    console.log(`💡 Try visiting: ${customResponse.data.data.shortUrl}`);
    
  } catch (error) {
    console.error('❌ Demo failed:', error.response?.data || error.message);
  }
}

// Export for use in other files
module.exports = { demonstrateURLShortener };

// Run demo if this file is executed directly
if (require.main === module) {
  console.log('Make sure the URL shortener server is running on http://localhost:3000');
  console.log('Start it with: npm start\n');
  
  setTimeout(demonstrateURLShortener, 1000);
}
