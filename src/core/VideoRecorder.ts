import type { EventBus } from './EventBus.js';
import { AudioMixer } from './AudioMixer.js';

/**
 * VideoRecorder captures screen recordings during tour execution.
 * Automatically starts recording when tour starts and exports video when tour completes.
 */
export class VideoRecorder {
  private eventBus: EventBus;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private isRecording: boolean = false;
  private autoStart: boolean = true;
  private videoFileName: string = 'tour-recording';
  private dataAvailableHandler: ((event: Event) => void) | null = null;
  private recordingOptions: {
    videoFileName?: string;
    mimeType?: string;
    videoBitsPerSecond?: number;
    includeMicrophone?: boolean;
    captureSystemAudio?: boolean;
    backgroundMusicUrl?: string;
    backgroundMusicVolume?: number;
  } | null = null;
  private audioMixer: AudioMixer | null = null;
  private ttsAudioStream: MediaStream | null = null;
  private micStream: MediaStream | null = null;

  constructor(eventBus: EventBus, autoStart: boolean = true) {
    this.eventBus = eventBus;
    this.autoStart = autoStart;
    
    if (this.autoStart) {
      this.setupEventListeners();
    }
  }

  /**
   * Set up event listeners for automatic recording
   */
  private setupEventListeners(): void {
    this.eventBus.on('tour:start', () => {
      this.startRecording(this.recordingOptions || undefined).catch((error) => {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error('Failed to start video recording:', errorMessage, error);
        
        // Reset recording state on failure
        this.isRecording = false;
        this.mediaRecorder = null;
        
        this.eventBus.emit('error', {
          error: error instanceof Error ? error : new Error(errorMessage),
          context: { 
            action: 'video:start',
            reason: 'start_failed',
            errorName: error instanceof DOMException ? error.name : undefined,
          },
        });
      });
    });

    this.eventBus.on('tour:complete', () => {
      this.stopRecordingAndExport().catch((error) => {
        console.error('Failed to export video:', error);
        this.eventBus.emit('error', {
          error: error instanceof Error ? error : new Error(String(error)),
          context: { action: 'video:export' },
        });
      });
    });

    this.eventBus.on('tour:stop', () => {
      if (this.isRecording) {
        this.stopRecording().catch((error) => {
          console.error('Failed to stop video recording:', error);
        });
      }
    });
  }

  /**
   * Check if screen recording is supported
   * @returns True if MediaRecorder and getDisplayMedia are supported
   */
  static isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices !== 'undefined' &&
      typeof navigator.mediaDevices.getDisplayMedia !== 'undefined' &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  /**
   * Start recording the screen
   * @param options - Recording options
   * @returns Promise that resolves when recording starts
   */
  async startRecording(options?: {
    videoFileName?: string;
    mimeType?: string;
    videoBitsPerSecond?: number;
    includeMicrophone?: boolean; // Add microphone audio in addition to tab audio
    captureSystemAudio?: boolean; // Deprecated: Tab audio is now used instead of system audio
    backgroundMusicUrl?: string;
    backgroundMusicVolume?: number;
  }): Promise<void> {
    if (this.isRecording) {
      console.warn('Recording is already in progress');
      return;
    }

    if (!VideoRecorder.isSupported()) {
      throw new Error(
        'Screen recording is not supported in this browser. Please use a modern browser that supports MediaRecorder API.'
      );
    }

    try {
      // Request screen capture permission
      // IMPORTANT: 
      // 1. When the browser prompts, you MUST select a Chrome TAB (not screen or window)
      // 2. Tab audio will be automatically captured - no need to enable "Share system audio"
      // 
      // Note: getDisplayMedia() will show the browser's native sharing dialog and wait for user selection.
      // Recording will ONLY start AFTER the user selects a tab and clicks "Share".
      // We use preferCurrentTab: true to ensure the current tab appears in the dialog.
      console.log('Requesting screen sharing...');
      console.log('✅ IMPORTANT: Please select the current Chrome TAB in the dialog that appears.');
      console.log('✅ Tab audio will be automatically captured - TTS audio will be included in the recording.');
      
      // Use preferCurrentTab: true to force the current tab to be available in the dialog
      // This is the correct way to ensure the current tab appears for recording
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: 30,
        } as MediaTrackConstraints,
        audio: {
          // Request tab audio capture (not system audio)
          // Tab audio includes all audio from the tab, including TTS audio
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
        // 🔑 preferCurrentTab: true is critical - forces current tab to be available
        preferCurrentTab: true,
      } as DisplayMediaStreamOptions);

      // Check if we got video tracks (required for recording)
      const videoTracks = displayStream.getVideoTracks();
      if (videoTracks.length === 0) {
        throw new Error('No video tracks available. Screen sharing permission may have been denied or cancelled.');
      }

      // Validate that a TAB was selected (not screen or window)
      // Recording should only start when a Chrome tab is selected
      const firstVideoTrack = videoTracks[0];
      const settings = firstVideoTrack.getSettings();
      const displaySurface = settings.displaySurface;
      
      console.log(`✅ User selected: ${displaySurface || 'unknown'}`);
      console.log(`   Video track settings:`, settings);
      
      // displaySurface can be: 'browser' (tab), 'window' (application window), or 'screen' (entire screen)
      if (displaySurface && displaySurface !== 'browser') {
        // User selected screen or window instead of a tab
        // Stop the stream and throw an error
        displayStream.getTracks().forEach(track => track.stop());
        throw new Error(
          `Invalid selection: You selected "${displaySurface}" instead of a Chrome tab. ` +
          `Please try again and select a Chrome TAB from the dialog. ` +
          `Recording will only start when a tab is selected.`
        );
      }
      
      if (!displaySurface || displaySurface !== 'browser') {
        // Fallback check - if displaySurface is not available, warn but continue
        console.warn('⚠️ Could not verify tab selection. Proceeding with recording, but please ensure you selected a Chrome tab.');
      } else {
        console.log('✅ Chrome tab selected - recording will start now.');
      }

      // Check if video tracks are active
      const activeVideoTracks = videoTracks.filter(track => track.readyState === 'live');
      if (activeVideoTracks.length === 0) {
        displayStream.getTracks().forEach(track => track.stop());
        throw new Error('Video tracks are not active. Screen sharing may have been stopped immediately after starting.');
      }

      // Check if we got audio tracks from tab (includes TTS audio)
      const displayAudioTracks = displayStream.getAudioTracks();
      
      // Initialize AudioMixer to merge additional audio sources (mic, music)
      // Note: Tab audio tracks are used directly - they can't be routed through Web Audio API
      this.audioMixer = new AudioMixer(this.eventBus);
      await this.audioMixer.enable();

      // Tab audio tracks are used directly (they include TTS audio from SpeechSynthesis)
      // We don't route them through AudioMixer because getDisplayMedia tracks
      // can't be used with createMediaStreamSource
      if (displayAudioTracks.length > 0) {
        console.log(`✅ Tab audio captured: ${displayAudioTracks.length} track(s) (includes TTS audio)`);
      } else {
        console.warn(
          '⚠️ WARNING: No tab audio captured!\n' +
          'TTS audio may not be recorded if tab audio is not enabled.\n' +
          'Make sure to select a tab (not screen/window) when prompted for screen sharing.'
        );
        this.eventBus.emit('video:warning', {
          message: '⚠️ Tab audio may not be captured. Make sure to select a tab when prompted.',
        });
      }

      // Add TTS audio source if available (from Web Audio API routing)
      // This is optional - tab audio already includes TTS from SpeechSynthesis
      if (this.ttsAudioStream && this.ttsAudioStream.getAudioTracks().length > 0) {
        this.audioMixer.addTTSSource(this.ttsAudioStream);
        console.log('✅ TTS audio source added to mixer (Web Audio API)');
      }

      // Get microphone audio if requested
      if (options?.includeMicrophone) {
        try {
          this.micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          this.audioMixer.addMicrophoneSource(this.micStream);
          console.log('✅ Microphone audio source added to mixer');
        } catch (audioError) {
          console.warn('Could not access microphone, continuing without microphone audio:', audioError);
        }
      }

      // Load background music if URL is provided
      if (options?.backgroundMusicUrl) {
        const musicVolume = options.backgroundMusicVolume ?? 0.15;
        try {
          await this.audioMixer.loadBackgroundMusic(options.backgroundMusicUrl, musicVolume, true);
          console.log('✅ Background music loaded and added to mixer');
        } catch (musicError) {
          console.warn('Could not load background music, continuing without music:', musicError);
        }
      }

      // Get mixed audio stream from AudioMixer (mic + music + optional TTS Web Audio stream)
      const mixedAudioStream = this.audioMixer.getMixedStream();
      
      // Combine all audio tracks: tab audio (direct) + mixed audio (mic + music + optional TTS Web Audio)
      const allAudioTracks = [
        ...displayAudioTracks, // Tab audio tracks (includes TTS) - used directly
        ...(mixedAudioStream ? mixedAudioStream.getAudioTracks() : []), // Mixed audio (mic + music + optional TTS Web Audio)
      ];
      
      // Combine video tracks with all audio tracks
      const allTracks = [
        ...videoTracks,
        ...allAudioTracks,
      ];

      // Create final stream with video + all audio
      this.stream = new MediaStream(allTracks);
      
      console.log(`✅ Recording stream created: ${videoTracks.length} video track(s) + ${allAudioTracks.length} audio track(s)`);
      console.log(`   - Tab audio: ${displayAudioTracks.length} track(s) (includes TTS)`);
      console.log(`   - Mixed audio: ${mixedAudioStream ? mixedAudioStream.getAudioTracks().length : 0} track(s) (mic + music + optional TTS Web Audio)`);
      
      // Check if we have audio tracks
      if (allAudioTracks.length === 0) {
        console.warn(
          '⚠️ WARNING: No audio tracks available!\n' +
          'Make sure to select a tab with audio when prompted, or enable microphone/background music.'
        );
        this.eventBus.emit('video:warning', {
          message: '⚠️ No audio tracks available. Recording may be silent.',
        });
      }

      // Set video file name if provided
      if (options?.videoFileName) {
        this.videoFileName = options.videoFileName;
      }

      // Determine MIME type
      const mimeType = options?.mimeType || this.getSupportedMimeType();
      if (!mimeType) {
        throw new Error('No supported video MIME type found');
      }

      // Create MediaRecorder
      const recorderOptions: MediaRecorderOptions = {
        mimeType,
      };

      if (options?.videoBitsPerSecond) {
        recorderOptions.videoBitsPerSecond = options.videoBitsPerSecond;
      }

      this.mediaRecorder = new MediaRecorder(this.stream, recorderOptions);

      // Collect recorded chunks
      this.recordedChunks = [];
      this.dataAvailableHandler = (event: Event) => {
        const blobEvent = event as { data?: Blob };
        if (blobEvent.data && blobEvent.data.size > 0) {
          this.recordedChunks.push(blobEvent.data);
          console.log(`Collected video chunk: ${blobEvent.data.size} bytes (total chunks: ${this.recordedChunks.length})`);
        }
      };
      
      // Use addEventListener for better control
      this.mediaRecorder.addEventListener('dataavailable', this.dataAvailableHandler);

      // Handle errors
      this.mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        this.eventBus.emit('error', {
          error: new Error('MediaRecorder error occurred'),
          context: { action: 'video:record' },
        });
      };

      // Start recording with timeslice to ensure regular data collection
      // Using 1000ms timeslice ensures we get regular chunks
      this.mediaRecorder.start(1000); // Collect data every second
      this.isRecording = true;
      
      // Log for debugging
      console.log('Video recording started with MIME type:', mimeType);

      // Handle stream end (user stops sharing)
      const videoTrack = this.stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          console.warn('⚠️ Screen sharing ended by user. Recording will stop.');
          if (this.isRecording) {
            this.stopRecording().catch((error) => {
              console.error('Failed to stop recording after stream ended:', error);
            });
          }
        });
        
        // Also listen for track state changes
        videoTrack.addEventListener('mute', () => {
          console.warn('⚠️ Video track was muted');
        });
        
        videoTrack.addEventListener('unmute', () => {
          console.log('✅ Video track was unmuted');
        });
      }

      this.eventBus.emit('video:start', {
        recording: true,
      });
    } catch (error) {
      // Clean up on error
      this.cleanup();
      
      // Provide more helpful error messages
      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
          throw new Error('Screen recording permission was denied. Please allow screen sharing when prompted by your browser.');
        } else if (error.name === 'NotFoundError' || error.name === 'NotReadableError') {
          throw new Error('Could not access screen. Please ensure no other application is using screen recording.');
        } else if (error.name === 'AbortError') {
          throw new Error('Screen sharing was cancelled. Please try again and select a screen/window to share.');
        }
      }
      
      // Re-throw original error if we can't provide a better message
      throw error;
    }
  }

  /**
   * Stop recording
   * @returns Promise that resolves when recording stops and all data is collected
   */
  async stopRecording(): Promise<void> {
    if (!this.isRecording || !this.mediaRecorder) {
      return;
    }

    return new Promise((resolve) => {
      if (!this.mediaRecorder) {
        this.isRecording = false;
        resolve();
        return;
      }

      const state = this.mediaRecorder.state;
      
      if (state === 'inactive') {
        this.isRecording = false;
        resolve();
        return;
      }

      // Handle recording stop
      const stopHandler = () => {
        this.isRecording = false;
        
        // Remove the event listener if it exists
        if (this.dataAvailableHandler && this.mediaRecorder) {
          this.mediaRecorder.removeEventListener('dataavailable', this.dataAvailableHandler);
        }
        
        console.log(`Recording stopped. Total chunks collected: ${this.recordedChunks.length}`);
        
        // Wait to ensure all chunks are fully collected and processed
        setTimeout(() => {
          this.eventBus.emit('video:stop', {
            recording: false,
          });
          resolve();
        }, 300);
      };

      // Set up stop handler before stopping
      this.mediaRecorder.onstop = stopHandler;

      // Request final data chunk if recording
      if (state === 'recording') {
        try {
          this.mediaRecorder.requestData();
        } catch (error) {
          console.warn('Failed to request final data chunk:', error);
        }
      }

      // Stop the recorder (this will trigger final dataavailable event and onstop)
      if (state === 'recording' || state === 'paused') {
        try {
          this.mediaRecorder.stop();
        } catch (error) {
          console.error('Error stopping MediaRecorder:', error);
          // If stop fails, still resolve after a delay
          setTimeout(() => {
            stopHandler();
          }, 500);
        }
      } else {
        // Already stopping or stopped
        stopHandler();
      }
    });
  }

  /**
   * Stop recording and export video file
   * @returns Promise that resolves when video is exported
   */
  async stopRecordingAndExport(): Promise<void> {
    // Check if recording was ever started
    if (!this.mediaRecorder && !this.isRecording) {
      const errorMsg = 'Recording was never started. Please ensure video recording is enabled and the tour was started.';
      console.error(errorMsg);
      this.eventBus.emit('error', {
        error: new Error(errorMsg),
        context: { action: 'video:export', reason: 'recording_never_started' },
      });
      throw new Error(errorMsg);
    }

    // If MediaRecorder exists, check its state
    if (this.mediaRecorder) {
      const state = this.mediaRecorder.state;
      console.log(`MediaRecorder state before stop: ${state}, chunks collected: ${this.recordedChunks.length}`);
      
      // If recording never actually started (e.g., user denied permission), we won't have chunks
      if (state === 'inactive' && this.recordedChunks.length === 0) {
        const errorMsg = 'Recording was not active. The browser may have denied screen recording permission, or recording failed to start.';
        console.error(errorMsg);
        this.eventBus.emit('error', {
          error: new Error(errorMsg),
          context: { action: 'video:export', reason: 'recording_not_active', state },
        });
        throw new Error(errorMsg);
      }
    }

    await this.stopRecording();
    
    // Additional delay to ensure all chunks are fully collected and processed
    // MediaRecorder may need time to finalize all data chunks
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Verify we have chunks before exporting
    if (this.recordedChunks.length === 0) {
      // Provide detailed diagnostics
      const diagnostics = {
        mediaRecorderExists: !!this.mediaRecorder,
        mediaRecorderState: this.mediaRecorder?.state || 'none',
        streamExists: !!this.stream,
        streamActive: this.stream?.active || false,
        videoTracks: this.stream?.getVideoTracks().length || 0,
        audioTracks: this.stream?.getAudioTracks().length || 0,
        wasRecording: this.isRecording,
      };
      
      console.error('Video recording diagnostics:', diagnostics);
      
      let errorMsg = 'No video data was recorded. ';
      
      if (!this.mediaRecorder) {
        errorMsg += 'MediaRecorder was never created. Recording may have failed to start.';
      } else if (this.mediaRecorder.state === 'inactive') {
        errorMsg += 'MediaRecorder was inactive. The browser may have denied screen recording permission, or the recording stream ended prematurely.';
      } else if (!this.stream || !this.stream.active) {
        errorMsg += 'The recording stream is not active. The user may have stopped screen sharing.';
      } else if (this.stream.getVideoTracks().length === 0) {
        errorMsg += 'No video tracks found in the stream. Screen sharing may not have been granted.';
      } else {
        errorMsg += 'Please ensure recording was active and the browser has permission to record. Check the browser console for more details.';
      }
      
      console.error(errorMsg);
      this.eventBus.emit('error', {
        error: new Error(errorMsg),
        context: { action: 'video:export', reason: 'no_chunks', diagnostics },
      });
      throw new Error(errorMsg);
    }
    
    // Calculate total size for debugging
    const totalSize = this.recordedChunks.reduce((sum, chunk) => sum + chunk.size, 0);
    console.log(`Exporting video: ${this.recordedChunks.length} chunks, ${totalSize} bytes total`);
    
    // Verify chunks have actual data
    const chunksWithData = this.recordedChunks.filter(chunk => chunk.size > 0);
    if (chunksWithData.length === 0) {
      const errorMsg = 'All recorded chunks are empty. This may indicate a MediaRecorder configuration issue.';
      console.error(errorMsg);
      this.eventBus.emit('error', {
        error: new Error(errorMsg),
        context: { action: 'video:export', reason: 'empty_chunks', totalChunks: this.recordedChunks.length },
      });
      throw new Error(errorMsg);
    }
    
    try {
      await this.exportVideo();
    } catch (error) {
      // Re-throw with more context
      const errorMsg = `Failed to export video: ${error instanceof Error ? error.message : String(error)}`;
      console.error(errorMsg);
      this.eventBus.emit('error', {
        error: error instanceof Error ? error : new Error(errorMsg),
        context: { action: 'video:export', reason: 'export_failed' },
      });
      throw new Error(errorMsg);
    } finally {
      // Clean up after export
      this.cleanupMediaRecorder();
      this.cleanup();
    }
  }

  /**
   * Export recorded video as a downloadable file
   * @param fileName - Optional custom file name (without extension)
   * @returns Promise that resolves when video is exported
   */
  async exportVideo(fileName?: string): Promise<void> {
    if (this.recordedChunks.length === 0) {
      throw new Error('No video data recorded');
    }

    // Get the MIME type from the first chunk or default to webm
    const mimeType = this.mediaRecorder?.mimeType || 'video/webm';
    const blob = new Blob(this.recordedChunks, { type: mimeType });
    
    // Verify blob has data
    if (blob.size === 0) {
      throw new Error('Recorded video blob is empty');
    }
    
    const url = URL.createObjectURL(blob);
    
    const name = fileName || this.videoFileName;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const finalFileName = `${name}-${timestamp}.${extension}`;

    // Create download link
    const a = document.createElement('a');
    a.href = url;
    a.download = finalFileName;
    a.style.display = 'none';
    
    // Ensure the link is in the DOM before clicking (required for some browsers)
    document.body.appendChild(a);
    
    // Trigger download
    try {
      a.click();
    } catch (error) {
      console.error('Failed to trigger download:', error);
      // Fallback: open in new window
      window.open(url, '_blank');
    }
    
    // Remove link after a short delay
    setTimeout(() => {
      document.body.removeChild(a);
      // Clean up URL after download has time to start
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    }, 100);

    this.eventBus.emit('video:export', {
      fileName: finalFileName,
      blob,
    });
  }

  /**
   * Get supported MIME type for video recording
   * @returns Supported MIME type or null
   */
  private getSupportedMimeType(): string | null {
    const types = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    return null;
  }

  /**
   * Clean up resources
   */
  private cleanup(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    
    // Clean up microphone stream
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    
    // Clean up audio mixer
    if (this.audioMixer) {
      this.audioMixer.destroy();
      this.audioMixer = null;
    }
    
    // Don't clear mediaRecorder here if we need it for export
    // It will be cleared after export completes
    this.isRecording = false;
  }

  /**
   * Clean up media recorder (call after export)
   */
  private cleanupMediaRecorder(): void {
    if (this.mediaRecorder && this.dataAvailableHandler) {
      this.mediaRecorder.removeEventListener('dataavailable', this.dataAvailableHandler);
    }
    this.mediaRecorder = null;
    this.dataAvailableHandler = null;
  }

  /**
   * Check if currently recording
   * @returns True if recording is in progress
   */
  isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  /**
   * Set the video file name for export
   * @param fileName - File name (without extension)
   */
  setVideoFileName(fileName: string): void {
    this.videoFileName = fileName;
  }

  /**
   * Set recording options
   * @param options - Recording options
   */
  setRecordingOptions(options: {
    videoFileName?: string;
    mimeType?: string;
    videoBitsPerSecond?: number;
    includeMicrophone?: boolean;
    captureSystemAudio?: boolean;
    backgroundMusicUrl?: string;
    backgroundMusicVolume?: number;
  }): void {
    this.recordingOptions = options;
    if (options?.videoFileName) {
      this.videoFileName = options.videoFileName;
    }
  }
  
  /**
   * Get the audio mixer instance
   * @returns Audio mixer instance or null
   */
  getAudioMixer(): AudioMixer | null {
    return this.audioMixer;
  }

  /**
   * Set TTS audio stream to mix with video recording
   * @param stream - TTS audio stream from TextToSpeechManager
   */
  setTTSAudioStream(stream: MediaStream | null): void {
    this.ttsAudioStream = stream;
  }

  /**
   * Enable or disable automatic recording
   * @param enabled - Whether to enable automatic recording
   */
  setAutoStart(enabled: boolean): void {
    this.autoStart = enabled;
    if (enabled) {
      this.setupEventListeners();
    }
  }

  /**
   * Destroy the recorder and clean up resources
   */
  destroy(): void {
    if (this.isRecording) {
      this.stopRecording().catch(() => {
        // Ignore errors during cleanup
      });
    }
    this.cleanup();
    this.recordedChunks = [];
  }
}

