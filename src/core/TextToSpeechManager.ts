import type { EventBus } from './EventBus.js';

/**
 * TextToSpeechManager handles text-to-speech for captions using pre-generated audio files
 * or the Web Speech API as fallback. Automatically speaks captions when they are shown.
 */
export class TextToSpeechManager {
  private eventBus: EventBus;
  private synthesis: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentCaptionId: string | null = null;
  private enabled: boolean = true;
  private voice: SpeechSynthesisVoice | null = null;
  private rate: number = 1.0;
  private pitch: number = 1.0;
  private volume: number = 1.0;
  private audioContext: AudioContext | null = null;
  private audioDestination: MediaStreamAudioDestinationNode | null = null;
  private audioStream: MediaStream | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private audioSource: MediaElementAudioSourceNode | null = null;
  private enableAudioCapture: boolean = false;
  private gainNode: GainNode | null = null;
  private useTabAudio: boolean = true; // Route through Web Audio API for tab audio capture
  private audioFileMap: Record<string, string> = {}; // Map caption IDs to audio file paths
  private readTextAudioFileMap: Record<string, string> = {}; // Map caption IDs to readText audio file paths
  private currentAudioElement: HTMLAudioElement | null = null; // Current playing audio element

  constructor(eventBus: EventBus, enabled: boolean = true, enableAudioCapture: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
    this.enableAudioCapture = enableAudioCapture;

    // Check if Speech Synthesis API is available
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synthesis = window.speechSynthesis;
      this.loadVoices();
      
      // Some browsers load voices asynchronously
      if (this.synthesis.onvoiceschanged !== undefined) {
        this.synthesis.onvoiceschanged = () => {
          this.loadVoices();
        };
      }
    }

    // Initialize audio capture if enabled
    if (this.enableAudioCapture) {
      this.initializeAudioCapture();
    }

    if (this.enabled) {
      this.setupEventListeners();
    }
  }

  /**
   * Check if text-to-speech is supported
   * @returns True if Speech Synthesis API is supported
   */
  static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      'SpeechSynthesisUtterance' in window
    );
  }

  /**
   * Check if audio capture is supported
   * @returns True if Web Audio API is supported
   */
  static isAudioCaptureSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof AudioContext !== 'undefined' &&
      typeof MediaStreamAudioDestinationNode !== 'undefined'
    );
  }

  /**
   * Initialize audio capture using Web Audio API
   * This routes TTS audio through a MediaStream that can be recorded as tab audio
   */
  private initializeAudioCapture(): void {
    if (!TextToSpeechManager.isAudioCaptureSupported()) {
      console.warn('Audio capture not supported, TTS will play through system audio');
      return;
    }

    try {
      // Create audio context
      this.audioContext = new AudioContext();
      
      // Create destination node for capturing audio
      this.audioDestination = this.audioContext.createMediaStreamDestination();
      
      // Get the audio stream (this will be used for tab audio capture)
      this.audioStream = this.audioDestination.stream;
      
      // Create audio element for routing TTS through Web Audio API
      this.audioElement = document.createElement('audio');
      this.audioElement.style.display = 'none';
      this.audioElement.crossOrigin = 'anonymous'; // Allow CORS for TTS audio sources
      document.body.appendChild(this.audioElement);
      
      // Connect audio element to destination for tab audio capture
      this.audioSource = this.audioContext.createMediaElementSource(this.audioElement);
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = this.volume;
      
      // Connect: audio source -> gain -> destination (for recording)
      this.audioSource.connect(this.gainNode);
      this.gainNode.connect(this.audioDestination);
      
      // Also connect to speakers so user can hear it
      this.gainNode.connect(this.audioContext.destination);
      
      this.eventBus.emit('tts:audio:capture:ready', {});
      console.log('✅ TTS audio capture infrastructure initialized');
      console.log('✅ TTS audio will be routed through Web Audio API for tab audio capture');
    } catch (error) {
      console.error('Failed to initialize TTS audio capture:', error);
      this.cleanupAudioCapture();
    }
  }

  /**
   * Get the audio stream for mixing with video recording
   * @returns MediaStream with TTS audio or null
   * Note: SpeechSynthesis outputs to system audio, which will be captured via tab audio.
   * This stream provides a connection point for AudioMixer, but the actual TTS audio
   * will be captured through tab audio recording.
   */
  getAudioStream(): MediaStream | null {
    if (!this.enableAudioCapture || !this.audioStream) {
      return null;
    }
    // Return the audio stream from Web Audio API
    // Note: SpeechSynthesis doesn't expose its audio stream, so this stream
    // serves as a connection point. The actual TTS audio will be captured
    // via tab audio when recording with getDisplayMedia.
    return this.audioStream;
  }

  /**
   * Enable or disable audio capture
   * @param enable - Whether to enable audio capture
   */
  setAudioCaptureEnabled(enable: boolean): void {
    if (this.enableAudioCapture === enable) {
      return;
    }
    
    this.enableAudioCapture = enable;
    
    if (enable) {
      this.initializeAudioCapture();
    } else {
      this.cleanupAudioCapture();
    }
  }

  /**
   * Clean up audio capture resources
   */
  private cleanupAudioCapture(): void {
    if (this.audioSource) {
      try {
        this.audioSource.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.audioSource = null;
    }
    
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
      this.audioElement.remove();
      this.audioElement = null;
    }
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch(() => {
        // Ignore close errors
      });
    }
    this.audioContext = null;
    this.audioDestination = null;
    this.audioStream = null;
  }

  /**
   * Load available voices
   */
  private loadVoices(): void {
    if (!this.synthesis) {
      return;
    }

    const voices = this.synthesis.getVoices();
    
    // Helper function to check if a voice is likely female
    const isFemaleVoice = (voice: SpeechSynthesisVoice): boolean => {
      const name = voice.name.toLowerCase();
      // Common female voice indicators
      return name.includes('female') || 
             name.includes('woman') || 
             name.includes('samantha') ||
             name.includes('karen') ||
             name.includes('victoria') ||
             name.includes('zira') ||
             name.includes('hazel') ||
             name.includes('susan') ||
             name.includes('linda') ||
             name.includes('sara') ||
             name.includes('sally') ||
             name.includes('kate') ||
             name.includes('moira') ||
             name.includes('tessa') ||
             name.includes('veena') ||
             name.includes('fiona');
    };
    
    // Try to find a preferred female voice (English, native quality)
    // Prefer voices that sound natural and human-like
    // Priority: Female Enhanced/Premium voices > Female Google voices > Female Microsoft voices > Female others > Male voices
    const preferredVoices = voices.filter(
      (voice) =>
        voice.lang.startsWith('en') &&
        (voice.name.includes('Enhanced') || 
         voice.name.includes('Premium') ||
         voice.name.includes('Google') ||
         voice.name.includes('Microsoft'))
    );

    // Filter for female voices first
    const femalePreferredVoices = preferredVoices.filter(isFemaleVoice);
    
    if (femalePreferredVoices.length > 0) {
      // Prefer Enhanced/Premium female voices first
      const enhanced = femalePreferredVoices.find(v => 
        v.name.includes('Enhanced') || v.name.includes('Premium')
      );
      this.voice = enhanced || femalePreferredVoices[0];
    } else if (preferredVoices.length > 0) {
      // Fallback to any preferred voice if no female preferred voices found
      const enhanced = preferredVoices.find(v => 
        v.name.includes('Enhanced') || v.name.includes('Premium')
      );
      this.voice = enhanced || preferredVoices[0];
    } else {
      // Fallback: try to find any high-quality English female voice
      const englishVoices = voices.filter((voice) => voice.lang.startsWith('en'));
      const femaleEnglishVoices = englishVoices.filter(isFemaleVoice);
      
      if (femaleEnglishVoices.length > 0) {
        // Prefer localService female voices (usually higher quality)
        const localFemaleVoices = femaleEnglishVoices.filter(v => v.localService);
        if (localFemaleVoices.length > 0) {
          this.voice = localFemaleVoices[0];
        } else {
          this.voice = femaleEnglishVoices[0];
        }
      } else {
        // Last resort: any English voice
        const localVoices = englishVoices.filter(v => v.localService);
        if (localVoices.length > 0) {
          this.voice = localVoices[0];
        } else if (englishVoices.length > 0) {
          this.voice = englishVoices[0];
        } else {
          this.voice = voices[0] || null;
        }
      }
    }
    
    // Set default rate for more natural speech (slightly slower)
    this.rate = 0.95;
  }

  /**
   * Set up event listeners for automatic TTS
   */
  private setupEventListeners(): void {
    this.eventBus.on('caption:show', (payload) => {
      if (this.enabled && payload.caption?.text) {
        // Store the caption ID for completion event
        this.currentCaptionId = payload.captionId;
        // Stop any previous speech before starting new one
        // This prevents interruption errors
        this.stop();
        // Small delay to ensure previous speech is fully stopped
        setTimeout(() => {
          // Check if audio file exists for this caption
          const audioFilePath = this.audioFileMap[payload.captionId];
          if (audioFilePath) {
            this.playAudioFile(audioFilePath, payload.captionId);
          } else {
            // Fallback to Web Speech API
            this.speak(payload.caption.text);
          }
        }, 50);
      } else {
        // If TTS is disabled, emit completion immediately so captions can advance
        this.eventBus.emit('tts:complete', { captionId: payload.captionId });
      }
    });

    // Don't stop on caption:complete - let TTS finish naturally
    // Only stop when tour stops or a new caption starts

    this.eventBus.on('tour:stop', () => {
      this.stop();
    });

    this.eventBus.on('tour:pause', () => {
      this.pause();
    });

    this.eventBus.on('tour:resume', () => {
      this.resume();
    });
  }

  /**
   * Estimate speech duration based on text length and rate
   * @param text - Text to estimate duration for
   * @param rate - Speech rate (defaults to current rate)
   * @returns Estimated duration in milliseconds
   */
  estimateSpeechDuration(text: string, rate?: number): number {
    // Average reading speed: ~150-200 words per minute
    // Using 175 words per minute as baseline
    const wordsPerMinute = 175 * (rate ?? this.rate);
    const wordCount = text.trim().split(/\s+/).length;
    const minutes = wordCount / wordsPerMinute;
    // Add 20% buffer for pauses and natural speech patterns
    return Math.ceil(minutes * 60 * 1000 * 1.2);
  }

  /**
   * Speak the given text
   * @param text - Text to speak
   * @param options - Optional speech options
   */
  speak(
    text: string,
    options?: {
      rate?: number;
      pitch?: number;
      volume?: number;
      voice?: SpeechSynthesisVoice;
    }
  ): void {
    // If audio capture is enabled, use Web Audio API route for tab audio
    if (this.enableAudioCapture && this.useTabAudio && this.audioElement && this.audioContext) {
      this.speakViaWebAudio(text, options);
      return;
    }

    // Fallback to standard Web Speech API (system audio)
    if (!this.synthesis || !TextToSpeechManager.isSupported()) {
      console.warn('Text-to-speech is not supported in this browser');
      // Emit completion immediately if TTS is not supported
      const captionId = this.currentCaptionId ?? undefined;
      this.currentCaptionId = null;
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    // Stop any current speech
    this.stop();

    if (!text || text.trim().length === 0) {
      // Emit completion immediately for empty text
      const captionId = this.currentCaptionId ?? undefined;
      this.currentCaptionId = null;
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set voice
    if (options?.voice) {
      utterance.voice = options.voice;
    } else if (this.voice) {
      utterance.voice = this.voice;
    }

    // Set speech parameters
    utterance.rate = options?.rate ?? this.rate;
    utterance.pitch = options?.pitch ?? this.pitch;
    utterance.volume = options?.volume ?? this.volume;

    // Set language (default to English)
    utterance.lang = this.voice?.lang || 'en-US';

    // Handle events
    utterance.onend = () => {
      if (this.currentUtterance === utterance) {
        const captionId = this.currentCaptionId ?? undefined;
        this.currentUtterance = null;
        this.currentCaptionId = null;
        // Emit completion event so caption can advance
        this.eventBus.emit('tts:complete', { captionId });
      }
    };

    utterance.onerror = (event) => {
      // Only log non-interrupted errors (interrupted is expected when switching captions)
      if (event.error !== 'interrupted') {
        console.error('Speech synthesis error:', event);
      }
      if (this.currentUtterance === utterance) {
        const captionId = this.currentCaptionId ?? undefined;
        this.currentUtterance = null;
        this.currentCaptionId = null;
        // Emit completion event even on error so caption can advance
        this.eventBus.emit('tts:complete', { captionId });
      }
    };

    this.currentUtterance = utterance;
    
    // Emit TTS start event
    const captionId = this.currentCaptionId ?? undefined;
    this.eventBus.emit('tts:start', { captionId });
    
    this.synthesis.speak(utterance);
  }

  /**
   * Speak text via Web Audio API for tab audio capture
   * Note: SpeechSynthesis outputs to system audio, which is captured via tab audio.
   * This method uses SpeechSynthesis normally - the audio will be captured when
   * recording with tab audio enabled.
   */
  private async speakViaWebAudio(
    text: string,
    options?: {
      rate?: number;
      pitch?: number;
      volume?: number;
      voice?: SpeechSynthesisVoice;
    }
  ): Promise<void> {
    // Ensure audio context is running (required for Web Audio API)
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    // Use standard SpeechSynthesis - it outputs to system audio which is captured via tab audio
    // We don't need special routing since tab audio capture handles it automatically
    if (!this.synthesis || !TextToSpeechManager.isSupported()) {
      console.warn('Text-to-speech is not supported in this browser');
      const captionId = this.currentCaptionId ?? undefined;
      this.currentCaptionId = null;
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    // Stop any current speech
    this.stop();

    if (!text || text.trim().length === 0) {
      const captionId = this.currentCaptionId ?? undefined;
      this.currentCaptionId = null;
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set voice
    if (options?.voice) {
      utterance.voice = options.voice;
    } else if (this.voice) {
      utterance.voice = this.voice;
    }

    // Set speech parameters
    utterance.rate = options?.rate ?? this.rate;
    utterance.pitch = options?.pitch ?? this.pitch;
    utterance.volume = options?.volume ?? this.volume;

    // Set language (default to English)
    utterance.lang = this.voice?.lang || 'en-US';

    // Handle events
    utterance.onend = () => {
      if (this.currentUtterance === utterance) {
        const captionId = this.currentCaptionId ?? undefined;
        this.currentUtterance = null;
        this.currentCaptionId = null;
        this.eventBus.emit('tts:complete', { captionId });
      }
    };

    utterance.onerror = (event) => {
      if (event.error !== 'interrupted') {
        console.error('Speech synthesis error:', event);
      }
      if (this.currentUtterance === utterance) {
        const captionId = this.currentCaptionId ?? undefined;
        this.currentUtterance = null;
        this.currentCaptionId = null;
        this.eventBus.emit('tts:complete', { captionId });
      }
    };

    this.currentUtterance = utterance;
    
    // Emit TTS start event
    const captionId = this.currentCaptionId ?? undefined;
    this.eventBus.emit('tts:start', { captionId });
    
    // Use SpeechSynthesis normally - audio will be captured via tab audio
    this.synthesis.speak(utterance);
  }



  /**
   * Set audio file map for pre-generated audio files
   * @param audioMap - Map of caption IDs to audio file paths
   */
  setAudioFileMap(audioMap: Record<string, string>): void {
    this.audioFileMap = audioMap;
    console.log(`✅ Audio file map set with ${Object.keys(audioMap).length} entries`);
  }

  /**
   * Set readText audio file map for pre-generated readText audio files
   * @param audioMap - Map of caption IDs to readText audio file paths
   */
  setReadTextAudioFileMap(audioMap: Record<string, string>): void {
    this.readTextAudioFileMap = audioMap;
    console.log(`✅ ReadText audio file map set with ${Object.keys(audioMap).length} entries`);
  }

  /**
   * Get readText audio file map
   * @returns Map of caption IDs to readText audio file paths
   */
  getReadTextAudioFileMap(): Record<string, string> {
    return this.readTextAudioFileMap;
  }

  /**
   * Play pre-generated readText audio file
   * @param audioFilePath - Path to audio file
   * @param captionId - Caption ID for event tracking
   */
  async playReadTextAudioFile(audioFilePath: string, captionId: string): Promise<void> {
    await this.playAudioFile(audioFilePath, captionId);
  }

  /**
   * Play pre-generated audio file via Web Audio API
   * @param audioFilePath - Path to audio file
   * @param captionId - Caption ID for event tracking
   */
  private async playAudioFile(audioFilePath: string, captionId: string): Promise<void> {
    if (!TextToSpeechManager.isAudioCaptureSupported()) {
      console.warn('Web Audio API not supported, falling back to Web Speech API');
      // Fallback to Web Speech API - but we don't have the text here
      // This shouldn't happen if audio files are properly set up
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    // Ensure audio context is initialized
    if (!this.audioContext) {
      this.initializeAudioCapture();
    }

    if (!this.audioContext || !this.audioElement) {
      console.error('Audio context not initialized');
      this.eventBus.emit('tts:complete', { captionId });
      return;
    }

    // Resume audio context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    // Stop any current audio
    this.stop();

    try {
      // Create new audio element for this file
      const audioEl = document.createElement('audio');
      audioEl.style.display = 'none';
      audioEl.crossOrigin = 'anonymous';
      audioEl.preload = 'auto';
      document.body.appendChild(audioEl);

      // Set up audio source node
      const sourceNode = this.audioContext.createMediaElementSource(audioEl);
      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = this.volume;

      // Connect: source -> gain -> destination (for recording)
      sourceNode.connect(gainNode);
      gainNode.connect(this.audioDestination!);

      // Also connect to speakers so user can hear it
      gainNode.connect(this.audioContext.destination);

      // Store reference to current audio element
      this.currentAudioElement = audioEl;

      // Set up event handlers
      const onEnded = () => {
        cleanup();
        // Use the captionId parameter (for readText audio) or currentCaptionId (for regular captions)
        const captionIdToEmit = captionId || (this.currentCaptionId ?? undefined);
        // Only clear currentCaptionId if this was a regular caption audio (not readText)
        if (!captionId || captionId === this.currentCaptionId) {
          this.currentCaptionId = null;
        }
        this.eventBus.emit('tts:complete', { captionId: captionIdToEmit });
      };

      const onError = (error: Event) => {
        console.error('Audio playback error:', error);
        cleanup();
        // Use the captionId parameter (for readText audio) or currentCaptionId (for regular captions)
        const captionIdToEmit = captionId || (this.currentCaptionId ?? undefined);
        // Only clear currentCaptionId if this was a regular caption audio (not readText)
        if (!captionId || captionId === this.currentCaptionId) {
          this.currentCaptionId = null;
        }
        this.eventBus.emit('tts:complete', { captionId: captionIdToEmit });
      };

      const cleanup = () => {
        audioEl.removeEventListener('ended', onEnded);
        audioEl.removeEventListener('error', onError);
        try {
          sourceNode.disconnect();
          gainNode.disconnect();
        } catch (e) {
          // Ignore disconnect errors
        }
        audioEl.pause();
        audioEl.src = '';
        audioEl.remove();
        if (this.currentAudioElement === audioEl) {
          this.currentAudioElement = null;
        }
      };

      audioEl.addEventListener('ended', onEnded);
      audioEl.addEventListener('error', onError);

      // Load and play audio
      audioEl.src = audioFilePath;
      
      // Emit TTS start event
      this.eventBus.emit('tts:start', { captionId });

      await audioEl.play();
      console.log(`✅ Playing audio file: ${audioFilePath}`);
    } catch (error) {
      console.error('Failed to play audio file:', error);
      this.eventBus.emit('tts:complete', { captionId });
    }
  }

  /**
   * Stop current speech
   */
  stop(): void {
    if (this.synthesis) {
      // Check if speaking or paused before canceling to avoid errors
      if (this.synthesis.speaking || this.synthesis.paused) {
        this.synthesis.cancel();
      }
    }
    if (this.currentUtterance) {
      this.currentUtterance = null;
      this.currentCaptionId = null;
    }
    // Stop audio element if playing
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;
    }
    // Stop current audio file if playing
    if (this.currentAudioElement) {
      this.currentAudioElement.pause();
      this.currentAudioElement.currentTime = 0;
      this.currentAudioElement.remove();
      this.currentAudioElement = null;
    }
  }

  /**
   * Pause current speech
   */
  pause(): void {
    if (this.synthesis && this.synthesis.speaking) {
      this.synthesis.pause();
    }
    // Pause audio file if playing
    if (this.currentAudioElement && !this.currentAudioElement.paused) {
      this.currentAudioElement.pause();
    }
  }

  /**
   * Resume paused speech
   */
  resume(): void {
    if (this.synthesis && this.synthesis.paused) {
      this.synthesis.resume();
    }
    // Resume audio file if paused
    if (this.currentAudioElement && this.currentAudioElement.paused) {
      this.currentAudioElement.play().catch((error) => {
        console.error('Failed to resume audio playback:', error);
      });
    }
  }

  /**
   * Enable or disable text-to-speech
   * @param enabled - Whether to enable TTS
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    
    if (!enabled) {
      this.stop();
    } else {
      this.setupEventListeners();
    }
  }

  /**
   * Check if TTS is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Set speech rate (0.1 to 10)
   * @param rate - Speech rate
   */
  setRate(rate: number): void {
    this.rate = Math.max(0.1, Math.min(10, rate));
  }

  /**
   * Set speech pitch (0 to 2)
   * @param pitch - Speech pitch
   */
  setPitch(pitch: number): void {
    this.pitch = Math.max(0, Math.min(2, pitch));
  }

  /**
   * Set speech volume (0 to 1)
   * @param volume - Speech volume
   */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    // Update gain node volume if available
    if (this.gainNode) {
      this.gainNode.gain.value = this.volume;
    }
  }

  /**
   * Set the voice to use
   * @param voice - Speech synthesis voice
   */
  setVoice(voice: SpeechSynthesisVoice): void {
    this.voice = voice;
  }

  /**
   * Get available voices
   * @returns Array of available voices
   */
  getVoices(): SpeechSynthesisVoice[] {
    if (!this.synthesis) {
      return [];
    }
    return this.synthesis.getVoices();
  }

  /**
   * Get the current voice
   * @returns Current voice or null
   */
  getCurrentVoice(): SpeechSynthesisVoice | null {
    return this.voice;
  }

  /**
   * Check if currently speaking
   * @returns True if speaking
   */
  isSpeaking(): boolean {
    return this.synthesis ? this.synthesis.speaking : false;
  }

  /**
   * Check if currently paused
   * @returns True if paused
   */
  isPaused(): boolean {
    return this.synthesis ? this.synthesis.paused : false;
  }

  /**
   * Destroy the TTS manager and clean up
   */
  destroy(): void {
    this.stop();
    this.enabled = false;
    this.cleanupAudioCapture();
    this.synthesis = null;
    this.currentUtterance = null;
    this.voice = null;
  }
}

