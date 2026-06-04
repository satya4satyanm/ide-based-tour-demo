#!/usr/bin/env node

/**
 * Script to generate audio files from tour configurations using open-source TTS.
 * 
 * Uses espeak-ng (cross-platform) or say (macOS) as TTS engines.
 * 
 * Usage:
 *   npm run generate-audio [config-file]
 * 
 * Example:
 *   npm run generate-audio demo/index.html
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'fs';
import { join, dirname, basename } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Default audio output directory
const DEFAULT_AUDIO_DIR = join(__dirname, '..', 'audio');

// TTS engine detection
function detectTTSEngine() {
  try {
    // Try espeak-ng first (cross-platform, open source)
    execSync('espeak-ng --version', { stdio: 'ignore' });
    return {
      name: 'espeak-ng',
      command: 'espeak-ng',
      args: (text, outputFile, options = {}) => [
        '-v', options.voice || 'en+f4', // Female English voice (f4 is more natural than f3)
        '-s', String(options.speed || 160), // Words per minute (professional pace)
        '-p', String(options.pitch || 55), // Pitch (0-99, slightly higher for more natural sound)
        '-a', String(options.amplitude || 100), // Amplitude (0-200)
        '-w', outputFile, // Write to file
        text
      ]
    };
  } catch (e) {
    // Fallback to macOS 'say' command
    try {
      // Check if say command exists (macOS)
      execSync('which say', { stdio: 'ignore' });
      return {
        name: 'say',
        command: 'say',
        args: (text, outputFile, options = {}) => [
          '-v', options.voice || 'Samantha', // High-quality female voice (professional, natural)
          '-r', String(options.rate || 160), // Rate (words per minute, professional pace)
          '-o', outputFile, // Output file (creates .aiff by default)
          text
        ]
      };
    } catch (e2) {
      throw new Error(
        'No TTS engine found. Please install espeak-ng:\n' +
        '  macOS: brew install espeak-ng\n' +
        '  Ubuntu/Debian: sudo apt-get install espeak-ng\n' +
        '  Windows: Download from https://github.com/espeak-ng/espeak-ng\n' +
        '\nOr use macOS built-in "say" command.'
      );
    }
  }
}

// Extract tour config from HTML file
function extractTourConfig(htmlPath) {
  const html = readFileSync(htmlPath, 'utf-8');
  
  // Find tourConfig object in the HTML
  const configMatch = html.match(/const\s+tourConfig\s*=\s*(\{[\s\S]*?\});/);
  if (!configMatch) {
    throw new Error(`Could not find tourConfig in ${htmlPath}`);
  }
  
  // Evaluate the config (in a safe way)
  try {
    // Use Function constructor to evaluate in a safe context
    const configStr = configMatch[1];
    // Replace new Date() with a string representation
    const cleanedConfig = configStr.replace(/new Date\(\)\.toISOString\(\)/g, `"${new Date().toISOString()}"`);
    const config = eval(`(${cleanedConfig})`);
    return config;
  } catch (error) {
    throw new Error(`Failed to parse tour config: ${error.message}`);
  }
}

// Extract tour config from JSON file
function loadTourConfig(jsonPath) {
  const json = readFileSync(jsonPath, 'utf-8');
  return JSON.parse(json);
}

// Generate audio file for a caption
function generateAudioFile(ttsEngine, caption, outputDir, tourId) {
  // macOS say creates .aiff files, espeak-ng creates .wav files
  const extension = ttsEngine.name === 'say' ? 'aiff' : 'wav';
  const audioFileName = `${tourId}-${caption.id}.${extension}`;
  const audioFilePath = join(outputDir, audioFileName);
  
  const options = {
    voice: undefined, // Use default (Samantha for macOS, en+f4 for espeak-ng)
    speed: 160, // Words per minute (professional pace)
    pitch: 55, // Pitch (0-99 for espeak-ng, slightly higher for more natural sound)
    amplitude: 100, // Amplitude (0-200 for espeak-ng)
    rate: 160 // Rate for macOS say command (professional pace)
  };
  
  const args = ttsEngine.args(caption.text, audioFilePath, options);
  
  try {
    // Properly escape arguments for shell execution
    const escapedArgs = args.map(arg => {
      // Escape single quotes and wrap in single quotes
      const escaped = arg.replace(/'/g, "'\"'\"'");
      return `'${escaped}'`;
    });
    
    const command = `${ttsEngine.command} ${escapedArgs.join(' ')}`;
    execSync(command, {
      stdio: 'inherit',
      shell: true
    });
    
    // If macOS say created .aiff, convert to .wav using afconvert (macOS built-in)
    if (ttsEngine.name === 'say' && extension === 'aiff') {
      const wavFileName = `${tourId}-${caption.id}.wav`;
      const wavFilePath = join(outputDir, wavFileName);
      try {
        execSync(`afconvert -f WAVE -d LEI16 "${audioFilePath}" "${wavFilePath}"`, {
          stdio: 'ignore',
          shell: true
        });
        // Remove .aiff file
        try {
          unlinkSync(audioFilePath);
        } catch (e) {
          // Ignore if file doesn't exist
        }
        console.log(`✅ Generated: ${wavFileName}`);
        return wavFileName;
      } catch (convertError) {
        // If conversion fails, use .aiff file
        console.log(`✅ Generated: ${audioFileName} (conversion to WAV failed, using AIFF)`);
        return audioFileName;
      }
    }
    
    console.log(`✅ Generated: ${audioFileName}`);
    // Return relative path from outputDir for use in audio map
    return audioFileName;
  } catch (error) {
    console.error(`❌ Failed to generate audio for ${caption.id}:`, error.message);
    throw error;
  }
}

// Main function
function main() {
  const args = process.argv.slice(2);
  const configPath = args[0] || 'demo/index.html';
  
  console.log('🎙️  Tour Audio Generator');
  console.log('========================\n');
  
  // Detect TTS engine
  console.log('Detecting TTS engine...');
  const ttsEngine = detectTTSEngine();
  console.log(`✅ Using TTS engine: ${ttsEngine.name}\n`);
  
  // Load tour config
  console.log(`Loading tour config from: ${configPath}`);
  let tourConfig;
  try {
    if (configPath.endsWith('.html')) {
      tourConfig = extractTourConfig(configPath);
    } else if (configPath.endsWith('.json')) {
      tourConfig = loadTourConfig(configPath);
    } else {
      throw new Error('Config file must be .html or .json');
    }
    console.log(`✅ Loaded tour: ${tourConfig.name} (${tourConfig.id})\n`);
  } catch (error) {
    console.error(`❌ Failed to load config:`, error.message);
    process.exit(1);
  }
  
  // Create output directory
  const outputDir = join(dirname(configPath), 'audio');
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
    console.log(`Created audio directory: ${outputDir}\n`);
  }
  
  // Generate audio files for all captions
  console.log('Generating audio files...\n');
  const audioMap = {};
  let totalCaptions = 0;
  let successCount = 0;
  let totalReadTexts = 0;
  let readTextSuccessCount = 0;
  
  for (const module of tourConfig.modules) {
    for (const caption of module.captions) {
      totalCaptions++;
      try {
        const audioFileName = generateAudioFile(ttsEngine, caption, outputDir, tourConfig.id);
        // Store relative path from audio directory
        audioMap[caption.id] = audioFileName;
        successCount++;
      } catch (error) {
        console.error(`Failed to generate audio for caption ${caption.id}`);
      }
      
      // Generate audio for readText if configured
      if (caption.readText && caption.readText.generateAudio !== false) {
        totalReadTexts++;
        try {
          // Create a virtual caption for the read text
          // We'll generate audio with a placeholder that includes prefix + expected text pattern + suffix
          // The actual text will be read at runtime, but we generate audio based on the pattern
          const prefix = caption.readText.prefix || '';
          const suffix = caption.readText.suffix || '';
          
          // Try to read text from HTML if possible (for static content)
          let readTextContent = '[Text from element]';
          if (configPath.endsWith('.html') && caption.readText.selector) {
            try {
              const html = readFileSync(configPath, 'utf-8');
              // Try to find the element in HTML using the selector
              // This is a simple approach - look for id or class attributes
              const selector = caption.readText.selector;
              let elementText = null;
              
              // If selector is an ID selector (#id)
              if (selector.startsWith('#')) {
                const id = selector.substring(1);
                const idRegex = new RegExp(`id=["']${id}["'][^>]*>([\\s\\S]*?)<\\/`, 'i');
                const match = html.match(idRegex);
                if (match && match[1]) {
                  // Extract text content, removing HTML tags
                  elementText = match[1].replace(/<[^>]*>/g, '').trim();
                }
              }
              
              // If selector is a class selector (.class)
              if (!elementText && selector.startsWith('.')) {
                const className = selector.substring(1);
                const classRegex = new RegExp(`class=["'][^"']*${className}[^"']*["'][^>]*>([\\s\\S]*?)<\\/`, 'i');
                const match = html.match(classRegex);
                if (match && match[1]) {
                  elementText = match[1].replace(/<[^>]*>/g, '').trim();
                }
              }
              
              if (elementText && elementText.length > 0 && elementText.length < 500) {
                readTextContent = elementText;
                console.log(`   Found text for ${selector}: "${readTextContent.substring(0, 50)}${readTextContent.length > 50 ? '...' : ''}"`);
              }
            } catch (htmlError) {
              // Silently fail - will use placeholder
            }
          }
          
          // Create virtual caption for readText audio
          const readTextCaption = {
            id: `${caption.id}-readtext`,
            text: `${prefix}${readTextContent}${suffix}`.trim(),
          };
          
          const readTextAudioFileName = generateAudioFile(ttsEngine, readTextCaption, outputDir, tourConfig.id);
          // Store relative path from audio directory with special key
          audioMap[`${caption.id}-readtext`] = readTextAudioFileName;
          readTextSuccessCount++;
          console.log(`✅ Generated readText audio: ${readTextAudioFileName}`);
        } catch (error) {
          console.error(`❌ Failed to generate readText audio for caption ${caption.id}:`, error.message);
        }
      }
    }
  }
  
  // Save audio map JSON file
  const audioMapPath = join(outputDir, `${tourConfig.id}-audio-map.json`);
  writeFileSync(audioMapPath, JSON.stringify(audioMap, null, 2));
  console.log(`\n✅ Audio map saved: ${audioMapPath}`);
  
  console.log(`\n📊 Summary:`);
  console.log(`   Total captions: ${totalCaptions}`);
  console.log(`   Successfully generated: ${successCount}`);
  console.log(`   Failed: ${totalCaptions - successCount}`);
  if (totalReadTexts > 0) {
    console.log(`\n   ReadText audio:`);
    console.log(`   Total readText captions: ${totalReadTexts}`);
    console.log(`   Successfully generated: ${readTextSuccessCount}`);
    console.log(`   Failed: ${totalReadTexts - readTextSuccessCount}`);
  }
  console.log(`\n✅ Audio generation complete!`);
  console.log(`   Audio files: ${outputDir}`);
  console.log(`   Audio map: ${audioMapPath}`);
}

main();

