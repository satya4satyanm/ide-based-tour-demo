import type { EventBus } from './EventBus.js';

/**
 * AudioMixer uses Web Audio API to merge multiple audio sources:
 * - Microphone audio
 * - TTS audio
 * - Background music
 * 
 * All sources are mixed into a single MediaStream that can be used for recording.
 */
export class AudioMixer {
  private eventBus: EventBus;
  private audioContext: AudioContext | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;
  private outputStream: MediaStream | null = null;
  private enabled: boolean = false;
  
  // Audio sources
  private micSource: MediaStreamAudioSourceNode | null = null;
  private ttsSource: MediaStreamAudioSourceNode | null = null;
  private tabAudioSource: MediaStreamAudioSourceNode | null = null;
  private musicSource: MediaElementAudioSourceNode | null = null;
  
  // Gain nodes for volume control
  private micGainNode: GainNode | null = null;
  private ttsGainNode: GainNode | null = null;
  private tabAudioGainNode: GainNode | null = null;
  private musicGainNode: GainNode | null = null;
  
  // Background music
  private musicElement: HTMLAudioElement | null = null;
  private musicVolume: number = 0.15; // Subtle background music (15% volume)
  
  // Volume levels (0.0 to 1.0)
  private micVolume: number = 1.0;
  private ttsVolume: number = 1.0;
  
  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  /**
   * Check if audio mixing is supported
   * @returns True if Web Audio API is supported
   */
  static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof AudioContext !== 'undefined' &&
      typeof MediaStreamAudioDestinationNode !== 'undefined'
    );
  }

  /**
   * Initialize the audio context and mixer
   */
  private async initializeAudioContext(): Promise<void> {
    if (!AudioMixer.isSupported()) {
      throw new Error('Audio mixing is not supported in this browser');
    }

    try {
      // Create audio context
      this.audioContext = new AudioContext();
      
      // Resume audio context if suspended (required for user interaction)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      
      // Create destination node for output stream
      this.destinationNode = this.audioContext.createMediaStreamDestination();
      this.outputStream = this.destinationNode.stream;
      
      // Create gain nodes for each source
      this.micGainNode = this.audioContext.createGain();
      this.ttsGainNode = this.audioContext.createGain();
      this.tabAudioGainNode = this.audioContext.createGain();
      this.musicGainNode = this.audioContext.createGain();
      
      // Set initial volumes
      this.micGainNode.gain.value = this.micVolume;
      this.ttsGainNode.gain.value = this.ttsVolume;
      this.tabAudioGainNode.gain.value = 1.0; // Tab audio at full volume (includes TTS)
      this.musicGainNode.gain.value = this.musicVolume;
      
      // Connect gain nodes to destination
      this.micGainNode.connect(this.destinationNode);
      this.ttsGainNode.connect(this.destinationNode);
      this.tabAudioGainNode.connect(this.destinationNode);
      this.musicGainNode.connect(this.destinationNode);
      
      this.enabled = true;
      this.eventBus.emit('audio:mixer:ready', {});
      console.log('✅ Audio mixer initialized');
    } catch (error) {
      console.error('Failed to initialize audio mixer:', error);
      throw error;
    }
  }

  /**
   * Enable the audio mixer
   */
  async enable(): Promise<void> {
    if (this.enabled) {
      return;
    }
    
    await this.initializeAudioContext();
  }

  /**
   * Disable the audio mixer
   */
  disable(): void {
    if (!this.enabled) {
      return;
    }
    
    this.enabled = false;
    this.cleanup();
  }

  /**
   * Add microphone audio source
   * @param micStream - Microphone MediaStream from getUserMedia
   */
  addMicrophoneSource(micStream: MediaStream | null): void {
    if (!this.enabled || !this.audioContext || !this.micGainNode) {
      console.warn('Audio mixer not enabled, cannot add microphone source');
      return;
    }

    // Remove existing microphone source
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }

    if (micStream && micStream.getAudioTracks().length > 0) {
      try {
        this.micSource = this.audioContext.createMediaStreamSource(micStream);
        this.micSource.connect(this.micGainNode);
        console.log('✅ Microphone audio added to mixer');
      } catch (error) {
        console.error('Failed to add microphone source:', error);
      }
    }
  }

  /**
   * Add TTS audio source
   * @param ttsStream - TTS MediaStream from TextToSpeechManager
   */
  addTTSSource(ttsStream: MediaStream | null): void {
    if (!this.enabled || !this.audioContext || !this.ttsGainNode) {
      console.warn('Audio mixer not enabled, cannot add TTS source');
      return;
    }

    // Remove existing TTS source
    if (this.ttsSource) {
      this.ttsSource.disconnect();
      this.ttsSource = null;
    }

    if (ttsStream && ttsStream.getAudioTracks().length > 0) {
      try {
        this.ttsSource = this.audioContext.createMediaStreamSource(ttsStream);
        this.ttsSource.connect(this.ttsGainNode);
        console.log('✅ TTS audio added to mixer');
      } catch (error) {
        console.error('Failed to add TTS source:', error);
      }
    }
  }

  /**
   * Add tab audio source (includes TTS audio from SpeechSynthesis)
   * @param tabAudioStream - Tab audio MediaStream from getDisplayMedia
   */
  addTabAudioSource(tabAudioStream: MediaStream | null): void {
    if (!this.enabled || !this.audioContext || !this.tabAudioGainNode) {
      console.warn('Audio mixer not enabled, cannot add tab audio source');
      return;
    }

    // Remove existing tab audio source
    if (this.tabAudioSource) {
      this.tabAudioSource.disconnect();
      this.tabAudioSource = null;
    }

    if (tabAudioStream && tabAudioStream.getAudioTracks().length > 0) {
      try {
        this.tabAudioSource = this.audioContext.createMediaStreamSource(tabAudioStream);
        this.tabAudioSource.connect(this.tabAudioGainNode);
        console.log('✅ Tab audio added to mixer (includes TTS from SpeechSynthesis)');
      } catch (error) {
        console.error('Failed to add tab audio source:', error);
      }
    }
  }

  /**
   * Load and add background music
   * @param musicUrl - URL to background music file (MP3, OGG, etc.)
   * @param volume - Volume level (0.0 to 1.0), defaults to subtle 0.15
   * @param loop - Whether to loop the music, defaults to true
   */
  async loadBackgroundMusic(
    musicUrl: string,
    volume: number = 0.15,
    loop: boolean = true
  ): Promise<void> {
    if (!this.enabled || !this.audioContext || !this.musicGainNode) {
      console.warn('Audio mixer not enabled, cannot load background music');
      return;
    }

    // Clean up existing music
    this.stopBackgroundMusic();

    this.musicVolume = Math.max(0, Math.min(1, volume));

    try {
      // Create audio element
      this.musicElement = document.createElement('audio');
      this.musicElement.style.display = 'none';
      this.musicElement.crossOrigin = 'anonymous';
      this.musicElement.loop = loop;
      this.musicElement.preload = 'auto';
      document.body.appendChild(this.musicElement);

      // Create media element source
      this.musicSource = this.audioContext.createMediaElementSource(this.musicElement);
      this.musicSource.connect(this.musicGainNode);
      
      // Also connect to speakers so user can hear it
      this.musicGainNode.connect(this.audioContext.destination);

      // Set volume
      this.musicGainNode.gain.value = this.musicVolume;

      // Load and play music
      return new Promise((resolve, reject) => {
        if (!this.musicElement) {
          reject(new Error('Music element not created'));
          return;
        }

        const onCanPlay = () => {
          this.musicElement?.removeEventListener('canplay', onCanPlay);
          this.musicElement?.removeEventListener('error', onError);
          
          // Play music
          this.musicElement?.play().then(() => {
            console.log('✅ Background music loaded and playing');
            this.eventBus.emit('audio:music:loaded', { url: musicUrl });
            resolve();
          }).catch(reject);
        };

        const onError = (error: Event) => {
          this.musicElement?.removeEventListener('canplay', onCanPlay);
          this.musicElement?.removeEventListener('error', onError);
          console.error('Failed to load background music:', error);
          reject(error);
        };

        this.musicElement.addEventListener('canplay', onCanPlay);
        this.musicElement.addEventListener('error', onError);
        this.musicElement.src = musicUrl;
      });
    } catch (error) {
      console.error('Failed to load background music:', error);
      this.cleanupMusic();
      throw error;
    }
  }

  /**
   * Stop background music
   */
  stopBackgroundMusic(): void {
    if (this.musicElement) {
      this.musicElement.pause();
      this.musicElement.currentTime = 0;
    }
    this.cleanupMusic();
  }

  /**
   * Clean up music resources
   */
  private cleanupMusic(): void {
    if (this.musicSource) {
      try {
        this.musicSource.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.musicSource = null;
    }
    
    if (this.musicElement) {
      this.musicElement.pause();
      this.musicElement.src = '';
      this.musicElement.remove();
      this.musicElement = null;
    }
  }

  /**
   * Get the mixed audio output stream
   * @returns MediaStream with all mixed audio sources
   */
  getMixedStream(): MediaStream | null {
    if (!this.enabled || !this.outputStream) {
      return null;
    }
    return this.outputStream;
  }

  /**
   * Set microphone volume
   * @param volume - Volume level (0.0 to 1.0)
   */
  setMicrophoneVolume(volume: number): void {
    this.micVolume = Math.max(0, Math.min(1, volume));
    if (this.micGainNode) {
      this.micGainNode.gain.value = this.micVolume;
    }
  }

  /**
   * Set TTS volume
   * @param volume - Volume level (0.0 to 1.0)
   */
  setTTSVolume(volume: number): void {
    this.ttsVolume = Math.max(0, Math.min(1, volume));
    if (this.ttsGainNode) {
      this.ttsGainNode.gain.value = this.ttsVolume;
    }
  }

  /**
   * Set background music volume
   * @param volume - Volume level (0.0 to 1.0)
   */
  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicGainNode) {
      this.musicGainNode.gain.value = this.musicVolume;
    }
  }

  /**
   * Get microphone volume
   * @returns Current microphone volume (0.0 to 1.0)
   */
  getMicrophoneVolume(): number {
    return this.micVolume;
  }

  /**
   * Get TTS volume
   * @returns Current TTS volume (0.0 to 1.0)
   */
  getTTSVolume(): number {
    return this.ttsVolume;
  }

  /**
   * Get background music volume
   * @returns Current music volume (0.0 to 1.0)
   */
  getMusicVolume(): number {
    return this.musicVolume;
  }

  /**
   * Check if audio mixer is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Clean up resources
   */
  private cleanup(): void {
    // Disconnect sources
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.micSource = null;
    }

    if (this.ttsSource) {
      try {
        this.ttsSource.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.ttsSource = null;
    }

    if (this.tabAudioSource) {
      try {
        this.tabAudioSource.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.tabAudioSource = null;
    }

    this.cleanupMusic();

    // Clean up gain nodes
    if (this.micGainNode) {
      try {
        this.micGainNode.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.micGainNode = null;
    }

    if (this.ttsGainNode) {
      try {
        this.ttsGainNode.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.ttsGainNode = null;
    }

    if (this.musicGainNode) {
      try {
        this.musicGainNode.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.musicGainNode = null;
    }

    if (this.tabAudioGainNode) {
      try {
        this.tabAudioGainNode.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
      this.tabAudioGainNode = null;
    }

    // Clean up audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch((error) => {
        console.warn('Error closing audio context:', error);
      });
    }
    this.audioContext = null;
    this.destinationNode = null;
    this.outputStream = null;
  }

  /**
   * Destroy the audio mixer
   */
  destroy(): void {
    this.disable();
  }
}

