const { GoogleGenAI, createUserContent, createPartFromUri } = require('@google/genai');
const fs = require('fs');
const path = require('path');

class GeminiVideoService {
    constructor() {
        this.ai = null;
        this.callbacks = {
            onAnalysisStart: null,
            onAnalysisComplete: null,
            onAnalysisError: null,
            onStatusUpdate: null
        };
        
        console.log('[GeminiVideoService] Service initialized');
    }

    setCallbacks(callbacks) {
        this.callbacks = { ...this.callbacks, ...callbacks };
    }

    async initializeAI() {
        try {
            // Get API key from settings or environment
            const apiKey = process.env.GEMINI_API_KEY || "AIzaSyAnqxjLovNlFT7U68fM0d31ef9g8bMHAJA";
            
            if (!apiKey) {
                throw new Error('Gemini API key not found. Please set GEMINI_API_KEY environment variable.');
            }

            this.ai = new GoogleGenAI({
                apiKey: apiKey
            });

            console.log('[GeminiVideoService] AI client initialized successfully');
            return true;
        } catch (error) {
            console.error('[GeminiVideoService] Failed to initialize AI client:', error);
            return false;
        }
    }

    async analyzeVideoRecording(videoFilePath, sessionId) {
        if (!this.ai) {
            const initialized = await this.initializeAI();
            if (!initialized) {
                const error = 'Failed to initialize Gemini AI client';
                this.callbacks.onAnalysisError?.(error);
                return { success: false, error };
            }
        }

        try {
            console.log('[GeminiVideoService] Starting video analysis for:', videoFilePath);
            this.callbacks.onAnalysisStart?.({ sessionId, videoPath: videoFilePath });
            this.callbacks.onStatusUpdate?.('Uploading video to Gemini...');

            // Check if file exists
            if (!fs.existsSync(videoFilePath)) {
                throw new Error(`Video file not found: ${videoFilePath}`);
            }

            // Get file stats
            const stats = fs.statSync(videoFilePath);
            console.log('[GeminiVideoService] Video file size:', (stats.size / 1024 / 1024).toFixed(2), 'MB');

            // Upload the video file
            console.log('[GeminiVideoService] Uploading video file to Gemini...');
            const myfile = await this.ai.files.upload({
                file: videoFilePath,
                config: { mimeType: "video/webm" },
            });

            console.log('[GeminiVideoService] Video uploaded successfully:', myfile.uri);
            this.callbacks.onStatusUpdate?.('Video uploaded. Processing...');

            // Wait for file to be processed
            console.log('[GeminiVideoService] Waiting for file to be processed...');
            await new Promise(resolve => setTimeout(resolve, 3000));

            this.callbacks.onStatusUpdate?.('Analyzing video content...');

            // Generate content analysis
            console.log('[GeminiVideoService] Generating content analysis...');
            const response = await this.ai.models.generateContent({
                model: "gemini-2.0-flash-exp",
                contents: createUserContent([
                    createPartFromUri(myfile.uri, myfile.mimeType),
                    `Extract the messages as json format list of messages with sender, time, and message. If there are no visible messages or text in the video, provide an empty array. Focus on chat messages, conversations, or any text-based communication visible in the screen recording. Also include detected platform like, slack, discord, wechat etc
                    Return JSON in this format
                    {
                        "platform": "...", // platform in lower case
                        "messages": [
                            {"sender": '..', "time": 'DD/MM/YYYY, HH:MM', "message": '...' },
                            ... all included messages
                        ]
                    }`,
                ]),
            });

            console.log('[GeminiVideoService] Analysis complete!');
            
            let analysisResult;
            try {
                // Try to parse the response as JSON
                const responseText = response.text;
                console.log('[GeminiVideoService] Raw response:', responseText);
                
                // Save the raw response to a file for debugging
                const fs = require('fs');
                const path = require('path');
                const debugFile = path.join(__dirname, '../../../gemini_debug_response.json');
                fs.writeFileSync(debugFile, JSON.stringify({
                    timestamp: new Date().toISOString(),
                    rawResponse: responseText,
                    sessionId: sessionId
                }, null, 2));
                console.log('[GeminiVideoService] Raw response saved to:', debugFile);
                
                // Extract JSON from the response (it might be wrapped in markdown code blocks)
                const jsonMatch = responseText.match(/```json\n?([\s\S]*?)\n?```/) || responseText.match(/\[([\s\S]*?)\]/);
                
                if (jsonMatch) {
                    const jsonString = jsonMatch[1] || jsonMatch[0];
                    analysisResult = JSON.parse(jsonString);
                } else {
                    // If no JSON found, try parsing the entire response
                    analysisResult = JSON.parse(responseText);
                }

                console.log('[GeminiVideoService] Parsed analysis result:', analysisResult);
                
                // Save the parsed result to a file for debugging
                const parsedDebugFile = path.join(__dirname, '../../../gemini_parsed_result.json');
                fs.writeFileSync(parsedDebugFile, JSON.stringify({
                    timestamp: new Date().toISOString(),
                    parsedResult: analysisResult,
                    sessionId: sessionId
                }, null, 2));
                console.log('[GeminiVideoService] Parsed result saved to:', parsedDebugFile);
                
            } catch (parseError) {
                console.warn('[GeminiVideoService] Failed to parse JSON response, using raw text:', parseError);
                // If JSON parsing fails, create a structured response with the raw text
                analysisResult = {
                    platform: "unknown",
                    messages: [{
                        sender: "Gemini Analysis",
                        time: new Date().toLocaleTimeString(),
                        message: response.text
                    }]
                };
            }

            // Clean up the uploaded file from Gemini (optional)
            try {
                await this.ai.files.delete(myfile.name);
                console.log('[GeminiVideoService] Cleaned up uploaded file');
            } catch (cleanupError) {
                console.warn('[GeminiVideoService] Failed to cleanup uploaded file:', cleanupError);
            }

            const result = {
                success: true,
                sessionId,
                videoPath: videoFilePath,
                analysisResult,
                fileUri: myfile.uri,
                timestamp: new Date().toISOString()
            };

            this.callbacks.onAnalysisComplete?.(result);
            this.callbacks.onStatusUpdate?.('Video analysis completed!');

            return result;

        } catch (error) {
            console.error('[GeminiVideoService] Video analysis failed:', error);
            const errorMessage = `Video analysis failed: ${error.message}`;
            this.callbacks.onAnalysisError?.(errorMessage);
            this.callbacks.onStatusUpdate?.(errorMessage);
            
            return { 
                success: false, 
                error: error.message,
                sessionId,
                videoPath: videoFilePath
            };
        }
    }

    // Method to test the service with a sample video
    async testAnalysis(videoPath) {
        console.log('[GeminiVideoService] Running test analysis...');
        return await this.analyzeVideoRecording(videoPath, 'test-session');
    }

    // Get service status
    getStatus() {
        return {
            initialized: !!this.ai,
            ready: !!this.ai
        };
    }
}

module.exports = GeminiVideoService;
