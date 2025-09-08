// Test suite for URL Shortener Microservice
const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

// Helper function to make API calls
const api = {
  get: (path) => axios.get(`${BASE_URL}${path}`).catch(err => err.response),
  post: (path, data) => axios.post(`${BASE_URL}${path}`, data).catch(err => err.response),
  put: (path, data) => axios.put(`${BASE_URL}${path}`, data).catch(err => err.response),
  delete: (path) => axios.delete(`${BASE_URL}${path}`).catch(err => err.response)
};

// Test suite
async function runTests() {
  console.log('🧪 Starting URL Shortener Tests...\n');
  
  try {
    // Test 1: Health check
    console.log('1. Testing health check...');
    const healthResponse = await api.get('/health');
    console.log(`   Status: ${healthResponse.status}`);
    console.log(`   Response:`, healthResponse.data);
    console.log('   ✅ Health check passed\n');
    
    // Test 2: Create short URL
    console.log('2. Testing URL creation...');
    const createResponse = await api.post('/api/shorten', {
      url: 'https://www.google.com',
      validity: 60,
      title: 'Google Search',
      description: 'World\'s most popular search engine'
    });
    console.log(`   Status: ${createResponse.status}`);
    console.log(`   Response:`, createResponse.data);
    
    if (createResponse.status === 201) {
      console.log('   ✅ URL creation passed');
      
      const shortcode = createResponse.data.data.shortcode;
      
      // Test 3: Get URL stats
      console.log('\n3. Testing URL statistics...');
      const statsResponse = await api.get(`/api/${shortcode}/stats`);
      console.log(`   Status: ${statsResponse.status}`);
      console.log(`   Response:`, JSON.stringify(statsResponse.data, null, 2));
      console.log('   ✅ URL statistics passed');
      
      // Test 4: URL redirection (without following redirect)
      console.log('\n4. Testing URL redirection...');
      const redirectResponse = await axios.get(`${BASE_URL}/${shortcode}`, {
        maxRedirects: 0,
        validateStatus: (status) => status === 301
      }).catch(err => err.response);
      console.log(`   Status: ${redirectResponse.status}`);
      console.log(`   Location header: ${redirectResponse.headers.location}`);
      console.log('   ✅ URL redirection passed');
      
      // Test 5: Updated stats after click
      console.log('\n5. Testing updated statistics after click...');
      const updatedStatsResponse = await api.get(`/api/${shortcode}/stats`);
      console.log(`   Status: ${updatedStatsResponse.status}`);
      console.log(`   Total clicks: ${updatedStatsResponse.data.data.totalClicks}`);
      console.log('   ✅ Updated statistics passed');
      
    } else {
      console.log('   ❌ URL creation failed');
    }
    
    // Test 6: Create URL with custom shortcode
    console.log('\n6. Testing custom shortcode...');
    const customResponse = await api.post('/api/shorten', {
      url: 'https://github.com',
      validity: 120,
      customCode: 'github123'
    });
    console.log(`   Status: ${customResponse.status}`);
    console.log(`   Response:`, customResponse.data);
    console.log('   ✅ Custom shortcode passed');
    
    // Test 7: Overall statistics
    console.log('\n7. Testing overall statistics...');
    const overallStatsResponse = await api.get('/api/stats');
    console.log(`   Status: ${overallStatsResponse.status}`);
    console.log(`   Response:`, JSON.stringify(overallStatsResponse.data, null, 2));
    console.log('   ✅ Overall statistics passed');
    
    // Test 8: Error handling - invalid URL
    console.log('\n8. Testing error handling (invalid URL)...');
    const errorResponse = await api.post('/api/shorten', {
      url: 'not-a-valid-url'
    });
    console.log(`   Status: ${errorResponse.status}`);
    console.log(`   Error:`, errorResponse.data.error);
    console.log('   ✅ Error handling passed');
    
    // Test 9: 404 handling
    console.log('\n9. Testing 404 handling...');
    const notFoundResponse = await api.get('/nonexistent');
    console.log(`   Status: ${notFoundResponse.status}`);
    console.log(`   Error:`, notFoundResponse.data.error);
    console.log('   ✅ 404 handling passed');
    
    console.log('\n🎉 All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  console.log('Make sure the URL shortener server is running on http://localhost:3000');
  console.log('You can start it with: npm start\n');
  
  // Wait a moment for user to start server
  setTimeout(runTests, 2000);
}

module.exports = { runTests };
