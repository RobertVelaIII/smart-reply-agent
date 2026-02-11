// screenRecordingRenderer.js - Handles screen recording in the renderer process
class ScreenRecordingRenderer {
    constructor() {
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.isRecording = false;
        this.stream = null;
        
        console.log('[ScreenRecordingRenderer] Initialized');
    }

    async startRecording(sourceId) {
        if (this.isRecording) {
            console.warn('[ScreenRecordingRenderer] Recording already in progress');
            return { success: false, error: 'Recording already in progress' };
        }

        try {
            console.log('[ScreenRecordingRenderer] Starting screen recording with sourceId:', sourceId);
            this.recordedChunks = [];

            // Create media stream using the provided sourceId - SCREEN ONLY, NO AUDIO
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: false, // EXPLICITLY NO AUDIO - we only want screen recording
                video: {
                    mandatory: {
                        chromeMediaSource: 'desktop',
                        chromeMediaSourceId: sourceId,
                        minWidth: 1280,
                        maxWidth: 1920,
                        minHeight: 720,
                        maxHeight: 1080,
                        minFrameRate: 30,
                        maxFrameRate: 60
                    }
                }
            });

            // Set up MediaRecorder
            const options = { mimeType: 'video/webm;codecs=vp9' };
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                options.mimeType = 'video/webm;codecs=vp8';
                if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                    options.mimeType = 'video/webm';
                }
            }

            this.mediaRecorder = new MediaRecorder(this.stream, options);

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                    console.log('[ScreenRecordingRenderer] Data chunk received:', event.data.size, 'bytes');
                }
            };

            this.mediaRecorder.onstop = async () => {
                console.log('[ScreenRecordingRenderer] Recording stopped, saving...');
                await this.saveRecording();
            };

            this.mediaRecorder.onerror = (event) => {
                console.error('[ScreenRecordingRenderer] MediaRecorder error:', event.error);
            };

            this.mediaRecorder.onstart = () => {
                console.log('[ScreenRecordingRenderer] MediaRecorder started');
            };

            // Start recording
            this.mediaRecorder.start(1000); // Record in 1-second chunks
            this.isRecording = true;

            console.log('[ScreenRecordingRenderer] Screen recording started successfully');
            return { success: true };

        } catch (error) {
            console.error('[ScreenRecordingRenderer] Failed to start recording:', error);
            return { success: false, error: error.message };
        }
    }

    async stopRecording() {
        if (!this.isRecording || !this.mediaRecorder) {
            console.warn('[ScreenRecordingRenderer] No recording in progress');
            return { success: false, error: 'No recording in progress' };
        }

        try {
            console.log('[ScreenRecordingRenderer] Stopping screen recording...');
            
            // Stop the MediaRecorder
            this.mediaRecorder.stop();
            
            // Stop all tracks in the stream
            if (this.stream) {
                this.stream.getTracks().forEach(track => {
                    track.stop();
                    console.log('[ScreenRecordingRenderer] Stopped track:', track.kind);
                });
                this.stream = null;
            }

            this.isRecording = false;
            console.log('[ScreenRecordingRenderer] Recording stopped');

            return { success: true };

        } catch (error) {
            console.error('[ScreenRecordingRenderer] Failed to stop recording:', error);
            return { success: false, error: error.message };
        }
    }

    async saveRecording() {
        try {
            if (this.recordedChunks.length === 0) {
                throw new Error('No recorded data to save');
            }

            console.log('[ScreenRecordingRenderer] Saving', this.recordedChunks.length, 'chunks');

            // Create blob from recorded chunks
            const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
            
            // Convert blob to array buffer
            const arrayBuffer = await blob.arrayBuffer();
            const buffer = new Uint8Array(arrayBuffer);
            
            console.log('[ScreenRecordingRenderer] Created buffer of size:', buffer.length);

            // Send to main process to save
            if (window.api && window.api.screenRecording) {
                // We'll need to add this method to save from renderer
                const result = await window.api.screenRecording.saveRecordingData(buffer);
                if (result.success) {
                    console.log('[ScreenRecordingRenderer] Recording saved successfully:', result.filename);
                } else {
                    console.error('[ScreenRecordingRenderer] Failed to save recording:', result.error);
                }
            }

            // Clean up
            this.recordedChunks = [];

            return { success: true };

        } catch (error) {
            console.error('[ScreenRecordingRenderer] Failed to save recording:', error);
            return { success: false, error: error.message };
        }
    }

    getCurrentState() {
        return {
            isRecording: this.isRecording,
            chunksCount: this.recordedChunks.length
        };
    }
}

// Create global instance
window.screenRecordingRenderer = new ScreenRecordingRenderer();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScreenRecordingRenderer;
}
