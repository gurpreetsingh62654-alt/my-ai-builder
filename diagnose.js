const fs = require('fs');

console.log('\n🔍 RUNNING SYSTEM DIAGNOSTIC...\n');
let hasError = false;

if (!fs.existsSync('.env.local')) {
  console.log('❌ CRITICAL ERROR: .env.local file is completely missing!');
  hasError = true;
} else {
  const env = fs.readFileSync('.env.local', 'utf8');
  
  const requiredKeys = [
    'OPENAI_API_KEY', 
    'ANTHROPIC_API_KEY', 
    'E2B_API_KEY', 
    'NEXT_PUBLIC_SUPABASE_URL', 
    'NEXT_PUBLIC_SUPABASE_ANON_KEY'
  ];

  requiredKeys.forEach(key => {
    // Check if the key is missing entirely or left blank (e.g., KEY= or KEY="")
    const keyRegex = new RegExp(`${key}=(?!["']?$)`, 'm');
    
    if (!env.includes(key)) {
      console.log(`❌ ERROR: Completely missing ${key}`);
      hasError = true;
    } else if (!keyRegex.test(env)) {
      console.log(`❌ ERROR: ${key} exists but is EMPTY. You need to paste your key in.`);
      hasError = true;
    } else {
      console.log(`✅ SUCCESS: ${key} is securely loaded.`);
    }
  });
}

console.log('\n----------------------------------------');
if (hasError) {
  console.log('🛑 ENGINE CRASH PREVENTED.');
  console.log('Your website is showing a blank screen because of the ❌ errors above.');
  console.log('Fix them in your .env.local file, save it, and run this test again.\n');
  process.exit(1);
} else {
  console.log('🚀 ALL SYSTEMS GO!');
  console.log('Your environment is perfect. You can now run: npm run dev\n');
}