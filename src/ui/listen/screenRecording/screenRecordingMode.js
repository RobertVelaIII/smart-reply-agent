// Screen Recording Mode - Disables all audio capture
// This file overrides audio capture functions when in screen recording mode

console.log('[ScreenRecordingMode] Initializing screen recording mode - disabling all audio capture');

// Override the listenCapture functions to prevent any audio capture
const originalStartCapture = window.pickleGlass?.startCapture;
const originalStopCapture = window.pickleGlass?.stopCapture;

// Replace startCapture with a no-op function
if (window.pickleGlass) {
    window.pickleGlass.startCapture = function() {
        console.log('[ScreenRecordingMode] Audio capture disabled - using screen recording instead');
        return Promise.resolve();
    };
    
    window.pickleGlass.stopCapture = function() {
        console.log('[ScreenRecordingMode] Audio capture stop disabled - using screen recording instead');
        return Promise.resolve();
    };
}

// Also override any direct calls to listenCapture
if (window.listenCapture) {
    window.listenCapture.startCapture = function() {
        console.log('[ScreenRecordingMode] Direct audio capture disabled - using screen recording instead');
        return Promise.resolve();
    };
    
    window.listenCapture.stopCapture = function() {
        console.log('[ScreenRecordingMode] Direct audio capture stop disabled - using screen recording instead');
        return Promise.resolve();
    };
}

// Override getUserMedia to prevent microphone access
const originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
navigator.mediaDevices.getUserMedia = function(constraints) {
    // If this is a request for audio (microphone), reject it
    if (constraints && constraints.audio && !constraints.video) {
        console.log('[ScreenRecordingMode] Blocking microphone access request');
        return Promise.reject(new Error('Microphone access disabled in screen recording mode'));
    }
    
    // If this is a mixed request with audio, remove the audio part
    if (constraints && constraints.audio && constraints.video) {
        console.log('[ScreenRecordingMode] Removing audio from mixed media request');
        const newConstraints = { ...constraints, audio: false };
        return originalGetUserMedia(newConstraints);
    }
    
    // Allow video-only requests (for screen recording)
    return originalGetUserMedia(constraints);
};

console.log('[ScreenRecordingMode] Screen recording mode initialized - all audio capture disabled');
