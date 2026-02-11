// renderer.js - Updated for screen recording
const listenCapture = require('./listenCapture.js');
const params        = new URLSearchParams(window.location.search);
const isListenView  = params.get('view') === 'listen';

// Import screen recording renderer
require('../screenRecording/screenRecordingRenderer.js');

// Enable screen recording mode (disables all audio capture)
require('../screenRecording/screenRecordingMode.js');

window.pickleGlass = {
    startCapture: listenCapture.startCapture,
    stopCapture: listenCapture.stopCapture,
    isLinux: listenCapture.isLinux,
    isMacOS: listenCapture.isMacOS,
    captureManualScreenshot: listenCapture.captureManualScreenshot,
    getCurrentScreenshot: listenCapture.getCurrentScreenshot,
    // Add screen recording functions
    startScreenRecording: async (sourceId) => {
        if (window.screenRecordingRenderer) {
            return await window.screenRecordingRenderer.startRecording(sourceId);
        }
        return { success: false, error: 'Screen recording renderer not available' };
    },
    stopScreenRecording: async () => {
        if (window.screenRecordingRenderer) {
            return await window.screenRecordingRenderer.stopRecording();
        }
        return { success: false, error: 'Screen recording renderer not available' };
    }
};

// Handle screen recording state changes
window.api.renderer.onChangeListenCaptureState(async (_event, { status }) => {
    if (!isListenView) {
        console.log('[Renderer] Non-listen view: ignoring capture-state change');
        return;
    }
    
    if (status === "stop") {
        console.log('[Renderer] Session ended – stopping screen recording');
        // Stop screen recording instead of audio capture
        if (window.screenRecordingRenderer) {
            await window.screenRecordingRenderer.stopRecording();
        }
        // NO audio capture for screen recording mode
    } else {
        console.log('[Renderer] Session initialized – waiting for screen recording start signal');
        // The actual screen recording start will be handled by the screen-recording-start event
        // NO audio capture for screen recording mode
    }
});

// Listen for specific screen recording events
if (window.api && window.api.screenRecording) {
    window.api.screenRecording.onScreenRecordingStart(async (_event, { sourceId, sessionId }) => {
        if (!isListenView) {
            return;
        }
        console.log('[Renderer] Starting screen recording with sourceId:', sourceId);
        if (window.screenRecordingRenderer) {
            const result = await window.screenRecordingRenderer.startRecording(sourceId);
            if (!result.success) {
                console.error('[Renderer] Failed to start screen recording:', result.error);
            }
        }
    });

    window.api.screenRecording.onScreenRecordingStop(async (_event, data) => {
        if (!isListenView) {
            return;
        }
        console.log('[Renderer] Stopping screen recording');
        if (window.screenRecordingRenderer) {
            const result = await window.screenRecordingRenderer.stopRecording();
            if (!result.success) {
                console.error('[Renderer] Failed to stop screen recording:', result.error);
            }
        }
    });
}
