#!/usr/bin/env node

/**
 * API Token Test Script
 * 
 * This script tests if your API token is correctly configured
 * and can successfully communicate with the external logging service.
 */

require('dotenv').config();
const axios = require('axios');

async function testApiToken() {
  console.log('🧪 Testing API Token Configuration...\n');

  // Check if token is configured
  if (!process.env.API_TOKEN) {
    console.log('❌ API_TOKEN is not set in .env file');
    process.exit(1);
  }

  if (process.env.API_TOKEN === 'your_provided_token_here' || 
      process.env.API_TOKEN === 'Bearer_Token_Please_Replace_With_Actual_Token') {
    console.log('❌ API_TOKEN is still set to placeholder value');
    console.log('📋 Please update API_TOKEN in .env file with your actual token');
    console.log('📖 See API_TOKEN_SETUP.md for instructions');
    process.exit(1);
  }

  console.log('✅ API_TOKEN is configured');
  console.log(`🔑 Token: ${process.env.API_TOKEN.substring(0, 10)}...`);
  console.log('\n🌐 Testing connection to external logging service...');

  try {
    // Test API call to external service
    const response = await axios.post(
      'http://20.244.56.144/evaluation-service/logs',
      {
        stack: 'backend',
        level: 'info',
        package: 'auth',
        message: 'API token test from MERN stack application'
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    console.log('✅ SUCCESS! API token is working correctly');
    console.log('📋 Response from logging service:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n🎉 Your MERN stack application should now work correctly!');

  } catch (error) {
    console.log('❌ FAILED! There was an error testing the API token:\n');

    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      console.log(`HTTP Status: ${status}`);
      console.log(`Response: ${JSON.stringify(data, null, 2)}`);

      if (status === 401) {
        console.log('\n💡 SOLUTION:');
        console.log('- The API token is invalid or expired');
        console.log('- Check if you copied the token correctly');
        console.log('- Ensure there are no extra spaces or characters');
        console.log('- Verify the token is still valid');
      } else if (status === 400) {
        console.log('\n💡 SOLUTION:');
        console.log('- The request format might be incorrect');
        console.log('- Check the API documentation');
      } else if (status === 403) {
        console.log('\n💡 SOLUTION:');
        console.log('- The API token does not have required permissions');
        console.log('- Contact the service provider');
      } else if (status === 429) {
        console.log('\n💡 SOLUTION:');
        console.log('- Rate limit exceeded, wait and try again');
      }

    } else if (error.request) {
      console.log('Network Error: Cannot reach the external logging service');
      console.log('💡 SOLUTION:');
      console.log('- Check your internet connection');
      console.log('- The external service might be temporarily down');
      console.log('- Try again in a few minutes');

    } else {
      console.log(`Unexpected Error: ${error.message}`);
    }

    console.log('\n📖 For more help, see API_TOKEN_SETUP.md');
    process.exit(1);
  }
}

// Run the test
testApiToken().catch(console.error);
