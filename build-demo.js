#!/usr/bin/env node

/**
 * Simple build script for the demo
 * Compiles TypeScript files to JavaScript for browser use
 */

const fs = require('fs');
const path = require('path');

// Check if TypeScript is available
let tsc;
try {
  tsc = require.resolve('typescript/bin/tsc');
} catch (e) {
  console.error('❌ TypeScript not found. Please install it:');
  console.error('   npm install typescript --save-dev');
  console.error('   or');
  console.error('   npm install -g typescript');
  process.exit(1);
}

const { execSync } = require('child_process');

console.log('🔨 Building TypeScript files...');

try {
  // Build TypeScript
  execSync('npx tsc', { stdio: 'inherit', cwd: __dirname });
  console.log('✅ Build complete!');
  console.log('');
  console.log('📝 Next steps:');
  console.log('   1. Run: ./run-demo.sh');
  console.log('   2. Or: python3 -m http.server 8000');
  console.log('   3. Open: http://localhost:8000/demo/index.html');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}

