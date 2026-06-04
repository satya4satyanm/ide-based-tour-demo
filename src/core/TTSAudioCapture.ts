import type { EventBus } from './EventBus.js';

/**
 * TTSAudioCapture captures TTS audio output using Web Audio API.
 * This allows TTS audio to be included in video recordings.
 */
export class TTSAudioCapture {
  private eventBus: EventBus;
  private audioContext: AudioContext | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;
  private audioStream: MediaStream | null = null;
  private enabled: boolean = false;
  private gainNode: GainNode | null = null;

  constructor(eventBus: EventBus, enabled: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
  }

  /**
   * Check if TTS audio capture is supported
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
   * Initialize audio context and destination node
   */
  private initializeAudioContext(): void {
    if (!TTSAudioCapture.isSupported()) {
      throw new Error('TTS audio capture is not supported in this browser');
    }

    try {
      // Create audio context
      this.audioContext = new AudioContext();
      
      // Create destination node for capturing audio
      this.destinationNode = this.audioContext.createMediaStreamDestination();
      
      // Create gain node for volume control
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = 1.0;
      
      // Connect gain node to destination
      this.gainNode.connect(this.destinationNode);
      
      // Get the audio stream
      this.audioStream = this.destinationNode.stream;
      
      this.eventBus.emit('tts:audio:capture:ready', {});
    } catch (error) {
      console.error('Failed to initialize TTS audio capture:', error);
      throw error;
    }
  }

  /**
   * Get the audio stream for mixing with video recording
   * @returns MediaStream with TTS audio or null
   */
  getAudioStream(): MediaStream | null {
    if (!this.enabled || !this.audioStream) {
      return null;
    }
    return this.audioStream;
  }

  /**
   * Enable TTS audio capture
   */
  enable(): void {
    if (this.enabled) {
      return;
    }
    
    this.enabled = true;
    this.initializeAudioContext();
  }

  /**
   * Disable TTS audio capture
   */
  disable(): void {
    if (!this.enabled) {
      return;
    }
    
    this.enabled = false;
    this.cleanup();
  }

  /**
   * Set the volume/gain for captured audio
   * @param volume - Volume level (0.0 to 1.0)
   */
  setVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    if (this.gainNode) {
      this.gainNode.gain.value = clampedVolume;
    }
  }

  /**
   * Check if TTS audio capture is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Clean up resources
   */
  private cleanup(): void {
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch((error) => {
        console.warn('Error closing audio context:', error);
      });
    }
    this.audioContext = null;
    this.destinationNode = null;
    this.audioStream = null;
    this.gainNode = null;
  }

  /**
   * Destroy the TTS audio capture
   */
  destroy(): void {
    this.disable();
  }
}

