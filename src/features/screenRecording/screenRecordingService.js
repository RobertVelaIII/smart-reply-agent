const { desktopCapturer, app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const GeminiVideoService = require('../gemini/geminiVideoService');

class ScreenRecordingService {
    constructor() {
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.isRecording = false;
        this.currentSessionId = null;
        this.callbacks = {
            onStatusUpdate: null,
            onRecordingComplete: null,
            onGeminiAnalysisStart: null,
            onGeminiAnalysisComplete: null,
            onGeminiAnalysisError: null
        };
        
        // Initialize Gemini service
        this.geminiService = new GeminiVideoService();
        this.setupGeminiCallbacks();
        
        // Create recordings directory if it doesn't exist
        this.recordingsDir = path.join(app.getPath('videos'), 'Glass Recordings');
        if (!fs.existsSync(this.recordingsDir)) {
            fs.mkdirSync(this.recordingsDir, { recursive: true });
        }
        
        console.log('[ScreenRecordingService] Service initialized. Recordings will be saved to:', this.recordingsDir);
    }

    setupGeminiCallbacks() {
        this.geminiService.setCallbacks({
            onAnalysisStart: (data) => {
                console.log('[ScreenRecordingService] Gemini analysis started:', data);
                this.callbacks.onStatusUpdate?.('Starting video analysis...');
                this.callbacks.onGeminiAnalysisStart?.(data);
            },
            onAnalysisComplete: (result) => {
                console.log('[ScreenRecordingService] Gemini analysis completed:', result);
                this.callbacks.onStatusUpdate?.('Video analysis completed!');
                this.callbacks.onGeminiAnalysisComplete?.(result);
            },
            onAnalysisError: (error) => {
                console.error('[ScreenRecordingService] Gemini analysis error:', error);
                this.callbacks.onStatusUpdate?.('Video analysis failed');
                this.callbacks.onGeminiAnalysisError?.(error);
            },
            onStatusUpdate: (status) => {
                this.callbacks.onStatusUpdate?.(status);
            }
        });
    }

    setCallbacks(callbacks) {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }

    async startRecording(sessionId) {
        if (this.isRecording) {
            console.warn('[ScreenRecordingService] Recording already in progress');
            return { success: false, error: 'Recording already in progress' };
        }

        try {
            console.log('[ScreenRecordingService] Starting screen recording...');
            this.currentSessionId = sessionId;
            this.recordedChunks = [];

            // Get available screen sources
            const inputSources = await desktopCapturer.getSources({
                types: ['screen'],
                thumbnailSize: { width: 150, height: 150 }
            });

            if (inputSources.length === 0) {
                throw new Error('No screen sources available. Please make sure screen recording permissions are granted.');
            }

            // Use the first (primary) screen
            const primaryScreen = inputSources[0];
            console.log('[ScreenRecordingService] Using screen:', primaryScreen.name, 'ID:', primaryScreen.id);
            
            // Store the source ID to be used by renderer process
            this.currentSourceId = primaryScreen.id;
            this.isRecording = true;

            this.callbacks.onStatusUpdate?.('Recording screen...');
            console.log('[ScreenRecordingService] Screen recording started successfully');

            return { success: true, sourceId: primaryScreen.id };

        } catch (error) {
            console.error('[ScreenRecordingService] Failed to start recording:', error);
            this.callbacks.onStatusUpdate?.('Failed to start screen recording');
            return { success: false, error: error.message };
        }
    }

    async stopRecording() {
        if (!this.isRecording) {
            console.warn('[ScreenRecordingService] No recording in progress');
            return { success: false, error: 'No recording in progress' };
        }

        try {
            console.log('[ScreenRecordingService] Stopping screen recording...');
            
            this.isRecording = false;
            this.callbacks.onStatusUpdate?.('Processing recording...');

            return { success: true };

        } catch (error) {
            console.error('[ScreenRecordingService] Failed to stop recording:', error);
            this.callbacks.onStatusUpdate?.('Failed to stop recording');
            return { success: false, error: error.message };
        }
    }

    async saveRecording(recordedData) {
        try {
            if (!recordedData || recordedData.length === 0) {
                throw new Error('No recorded data to save');
            }

            // Generate filename with timestamp
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `glass-recording-${timestamp}.webm`;
            const filePath = path.join(this.recordingsDir, filename);

            // Save the buffer data
            fs.writeFileSync(filePath, recordedData);

            console.log('[ScreenRecordingService] Recording saved successfully:', filePath);
            this.callbacks.onStatusUpdate?.(`Recording saved: ${filename}`);
            
            const recordingData = {
                filePath,
                filename,
                sessionId: this.currentSessionId,
                size: recordedData.length
            };
            
            this.callbacks.onRecordingComplete?.(recordingData);

            // Start Gemini analysis after saving
            this.startGeminiAnalysis(filePath, this.currentSessionId);

            // Clean up session ID
            this.currentSessionId = null;

            return { success: true, filePath, filename };

        } catch (error) {
            console.error('[ScreenRecordingService] Failed to save recording:', error);
            this.callbacks.onStatusUpdate?.('Failed to save recording');
            return { success: false, error: error.message };
        }
    }

    async startGeminiAnalysis(videoFilePath, sessionId) {
        try {
            console.log('[ScreenRecordingService] Starting Gemini analysis for video:', videoFilePath);
            
            // Run analysis in the background
            this.geminiService.analyzeVideoRecording(videoFilePath, sessionId)
                .then((result) => {
                    if (result.success) {
                        console.log('[ScreenRecordingService] Gemini analysis successful');
                    } else {
                        console.error('[ScreenRecordingService] Gemini analysis failed:', result.error);
                    }
                })
                .catch((error) => {
                    console.error('[ScreenRecordingService] Gemini analysis error:', error);
                });
                
        } catch (error) {
            console.error('[ScreenRecordingService] Failed to start Gemini analysis:', error);
            this.callbacks.onGeminiAnalysisError?.(error.message);
        }
    }

    getRecordingsDirectory() {
        return this.recordingsDir;
    }

    isCurrentlyRecording() {
        return this.isRecording;
    }

    // Get list of saved recordings
    getSavedRecordings() {
        try {
            const files = fs.readdirSync(this.recordingsDir);
            const recordings = files
                .filter(file => file.endsWith('.webm'))
                .map(file => {
                    const filePath = path.join(this.recordingsDir, file);
                    const stats = fs.statSync(filePath);
                    return {
                        filename: file,
                        filePath,
                        size: stats.size,
                        created: stats.birthtime,
                        modified: stats.mtime
                    };
                })
                .sort((a, b) => b.created - a.created); // Sort by newest first

            return recordings;
        } catch (error) {
            console.error('[ScreenRecordingService] Failed to get saved recordings:', error);
            return [];
        }
    }
}

module.exports = ScreenRecordingService;
