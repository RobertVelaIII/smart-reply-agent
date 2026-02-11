const { BrowserWindow } = require('electron');
const { createStreamingLLM } = require('../common/ai/factory');
// Lazy require helper to avoid circular dependency issues
const getWindowManager = () => require('../../window/windowManager');
const internalBridge = require('../../bridge/internalBridge');

const getWindowPool = () => {
    try {
        return getWindowManager().windowPool;
    } catch {
        return null;
    }
};

const sessionRepository = require('../common/repositories/session');
const askRepository = require('./repositories');
const { getSystemPrompt } = require('../common/prompts/promptBuilder');
const path = require('node:path');
const fs = require('node:fs');
const os = require('os');
const util = require('util');
const execFile = util.promisify(require('child_process').execFile);
const { desktopCapturer } = require('electron');
const modelStateService = require('../common/services/modelStateService');
const authService = require('../common/services/authService');
const crmService = require('../crm/crmService');

// Try to load sharp, but don't fail if it's not available
let sharp;
try {
    sharp = require('sharp');
    console.log('[AskService] Sharp module loaded successfully');
} catch (error) {
    console.warn('[AskService] Sharp module not available:', error.message);
    console.warn('[AskService] Screenshot functionality will work with reduced image processing capabilities');
    sharp = null;
}
let lastScreenshot = null;

// Helper functions for loading setup data
async function getSetupPromptsFilePath() {
    const homeDir = os.homedir();
    const promptsDir = path.join(homeDir, '.pickle-glass', 'setup-prompts');
    return path.join(promptsDir, 'prompts.json');
}

async function getSetupAnswersFilePath() {
    const uid = authService.getCurrentUserId();
    const userDir = uid ? `user_${uid}` : 'default';
    const setupAnswersDir = path.join(os.homedir(), '.pickle-glass', 'setup-answers');
    const filePath = path.join(setupAnswersDir, `${userDir}_setup_answers.json`);
    
    // Ensure directory exists
    try {
        await fs.promises.mkdir(setupAnswersDir, { recursive: true });
    } catch (error) {
        console.error('[AskService] Error creating setup answers directory:', error);
    }
    
    return filePath;
}

async function loadSetupPrompts() {
    try {
        const filePath = await getSetupPromptsFilePath();
        
        // Check if file exists
        try {
            await fs.promises.access(filePath);
        } catch (error) {
            // File doesn't exist, return default structure
            return {
                gmail: "You are writing a professional email reply. Keep the tone polite, formal, and concise, but not overly stiff. Write in complete sentences and use standard email structure (greeting, body, closing). Avoid slang or emojis. The length should usually be 3–6 sentences. Always maintain a professional tone, with clear action items or confirmations when relevant.",
                discord: "You are replying in a Discord chat. Keep the tone casual, conversational, and sometimes playful. Shorter responses (1–3 sentences) are best. It's okay to use light humor, internet slang, abbreviations, or emojis depending on the context. Avoid long paragraphs. The goal is to sound friendly and quick, like chatting with teammates or friends in real time.",
                wechat: "You are replying in a WeChat message. Keep the tone casual and friendly, similar to texting. Short responses (1–2 sentences) work best. You can use emojis, casual language, and abbreviations. The goal is to sound natural and conversational, like chatting with friends or family.",
                imessage: "You are replying in an iMessage. Keep the tone casual and conversational, like texting a friend. Short responses (1–3 sentences) are best. You can use emojis, casual language, and abbreviations. The goal is to sound natural and friendly, like chatting with someone you know well."
            };
        }
        
        const fileContent = await fs.promises.readFile(filePath, 'utf8');
        return JSON.parse(fileContent);
    } catch (error) {
        console.error('[AskService] Error loading setup prompts:', error);
        return null;
    }
}

async function loadSetupAnswers() {
    try {
        const filePath = await getSetupAnswersFilePath();
        
        // Check if file exists
        try {
            await fs.promises.access(filePath);
        } catch (error) {
            // File doesn't exist, return default structure
            return {
                gmail: [
                    { question: "Hi [Name], I wanted to check if it would be possible to move our meeting from this Thursday to sometime next week instead. I'm happy to adjust to your availability — would you be free on Tuesday or Wednesday afternoon?", reply: "" },
                    { question: "Dear [Name], I sent over the draft contract yesterday afternoon and just wanted to follow up to confirm that you received it. Please let me know if everything came through correctly, and if you have any initial feedback or questions.", reply: "" }
                ],
                discord: [
                    { question: "Are you hopping on later tonight?", reply: "" },
                    { question: "Do you want me to send you the file now or wait until tomorrow?", reply: "" }
                ],
                wechat: [
                    { question: "你晚上有空一起吃饭吗？ (Do you have time for dinner tonight?)", reply: "" },
                    { question: "周末要不要打球？ (Want to play basketball this weekend?)", reply: "" }
                ],
                imessage: [
                    { question: "Did you land safely?", reply: "" },
                    { question: "What do you want to eat for dinner tonight?", reply: "" }
                ]
            };
        }
        
        const fileContent = await fs.promises.readFile(filePath, 'utf8');
        const data = JSON.parse(fileContent);
        return data;
    } catch (error) {
        console.error('[AskService] Error loading setup answers:', error);
        return null;
    }
}

async function getCurrentGeminiAnalysisData() {
    try {
        // Get the SummaryService instance from ListenService
        const listenService = require('../listen/listenService');
        const summaryService = listenService.summaryService;
        
        if (summaryService && summaryService.geminiAnalysisData) {
            return summaryService.geminiAnalysisData.analysisResult;
        }
        
        return null;
    } catch (error) {
        console.error('[AskService] Error getting Gemini analysis data:', error);
        return null;
    }
}

async function callCustomReplyAPI(userQuestion, geminiData, platformPrompt, userReplyExamples) {
    try {
        const apiUrl = 'https://email.globalstarxyz.com/glass_reply';
        
        const requestPayload = {
            platform: geminiData?.platform || 'unknown',
            messages: geminiData?.messages || [],
            user_question: userQuestion,
            platform_prompt: platformPrompt,
            how_user_reply: userReplyExamples
        };
        
        console.log('[AskService] Calling custom API with payload:', JSON.stringify(requestPayload, null, 2));
        
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestPayload)
        });
        
        if (!response.ok) {
            throw new Error(`API request failed with status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('[AskService] API response:', result);
        
        return result;
    } catch (error) {
        console.error('[AskService] Error calling custom API:', error);
        throw error;
    }
}

async function captureScreenshot(options = {}) {
    if (process.platform === 'darwin') {
        try {
            const tempPath = path.join(os.tmpdir(), `screenshot-${Date.now()}.jpg`);

            await execFile('screencapture', ['-x', '-t', 'jpg', tempPath]);

            const imageBuffer = await fs.promises.readFile(tempPath);
            await fs.promises.unlink(tempPath);

            if (sharp) {
                try {
                    // Try using sharp for optimal image processing
                    const resizedBuffer = await sharp(imageBuffer)
                        .resize({ height: 384 })
                        .jpeg({ quality: 80 })
                        .toBuffer();

                    const base64 = resizedBuffer.toString('base64');
                    const metadata = await sharp(resizedBuffer).metadata();

                    lastScreenshot = {
                        base64,
                        width: metadata.width,
                        height: metadata.height,
                        timestamp: Date.now(),
                    };

                    return { success: true, base64, width: metadata.width, height: metadata.height };
                } catch (sharpError) {
                    console.warn('Sharp module failed, falling back to basic image processing:', sharpError.message);
                }
            }
            
            // Fallback: Return the original image without resizing
            console.log('[AskService] Using fallback image processing (no resize/compression)');
            const base64 = imageBuffer.toString('base64');
            
            lastScreenshot = {
                base64,
                width: null, // We don't have metadata without sharp
                height: null,
                timestamp: Date.now(),
            };

            return { success: true, base64, width: null, height: null };
        } catch (error) {
            console.error('Failed to capture screenshot:', error);
            return { success: false, error: error.message };
        }
    }

    try {
        const sources = await desktopCapturer.getSources({
            types: ['screen'],
            thumbnailSize: {
                width: 1920,
                height: 1080,
            },
        });

        if (sources.length === 0) {
            throw new Error('No screen sources available');
        }
        const source = sources[0];
        const buffer = source.thumbnail.toJPEG(70);
        const base64 = buffer.toString('base64');
        const size = source.thumbnail.getSize();

        return {
            success: true,
            base64,
            width: size.width,
            height: size.height,
        };
    } catch (error) {
        console.error('Failed to capture screenshot using desktopCapturer:', error);
        return {
            success: false,
            error: error.message,
        };
    }
}

/**
 * @class
 * @description
 */
class AskService {
    constructor() {
        this.abortController = null;
        this.state = {
            isVisible: false,
            isLoading: false,
            isStreaming: false,
            currentQuestion: '',
            currentResponse: '',
            showTextInput: true,
        };
        console.log('[AskService] Service instance created.');
    }

    _broadcastState() {
        const askWindow = getWindowPool()?.get('ask');
        if (askWindow && !askWindow.isDestroyed()) {
            askWindow.webContents.send('ask:stateUpdate', this.state);
        }
    }

    async toggleAskButton(inputScreenOnly = false) {
        const askWindow = getWindowPool()?.get('ask');

        let shouldSendScreenOnly = false;
        if (inputScreenOnly && this.state.showTextInput && askWindow && askWindow.isVisible()) {
            shouldSendScreenOnly = true;
            await this.sendMessage('', []);
            return;
        }

        const hasContent = this.state.isLoading || this.state.isStreaming || (this.state.currentResponse && this.state.currentResponse.length > 0);

        if (askWindow && askWindow.isVisible() && hasContent) {
            this.state.showTextInput = !this.state.showTextInput;
            this._broadcastState();
        } else {
            if (askWindow && askWindow.isVisible()) {
                internalBridge.emit('window:requestVisibility', { name: 'ask', visible: false });
                this.state.isVisible = false;
            } else {
                console.log('[AskService] Showing hidden Ask window');
                internalBridge.emit('window:requestVisibility', { name: 'ask', visible: true });
                this.state.isVisible = true;
            }
            if (this.state.isVisible) {
                this.state.showTextInput = true;
                this._broadcastState();
            }
        }
    }

    async closeAskWindow () {
            if (this.abortController) {
                this.abortController.abort('Window closed by user');
                this.abortController = null;
            }
    
            this.state = {
                isVisible      : false,
                isLoading      : false,
                isStreaming    : false,
                currentQuestion: '',
                currentResponse: '',
                showTextInput  : true,
            };
            this._broadcastState();
    
            internalBridge.emit('window:requestVisibility', { name: 'ask', visible: false });
    
            return { success: true };
        }
    

    /**
     * 
     * @param {string[]} conversationTexts
     * @returns {string}
     * @private
     */
    _formatConversationForPrompt(conversationTexts) {
        if (!conversationTexts || conversationTexts.length === 0) {
            return 'No conversation history available.';
        }
        return conversationTexts.slice(-30).join('\n');
    }

    /**
     * 
     * @param {string} userPrompt
     * @returns {Promise<{success: boolean, response?: string, error?: string}>}
     */
    async sendMessage(userPrompt, conversationHistoryRaw=[]) {
        internalBridge.emit('window:requestVisibility', { name: 'ask', visible: true });
        this.state = {
            ...this.state,
            isLoading: true,
            isStreaming: false,
            currentQuestion: userPrompt,
            currentResponse: '',
            showTextInput: false,
        };
        this._broadcastState();

        if (this.abortController) {
            this.abortController.abort('New request received.');
        }
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        let sessionId;

        try {
            console.log(`[AskService] 🤖 Processing message: ${userPrompt.substring(0, 50)}...`);

            sessionId = await sessionRepository.getOrCreateActive('ask');
            await askRepository.addAiMessage({ sessionId, role: 'user', content: userPrompt.trim() });
            console.log(`[AskService] DB: Saved user prompt to session ${sessionId}`);
            
            // Get Gemini analysis data
            const geminiData = await getCurrentGeminiAnalysisData();
            console.log('[AskService] Gemini analysis data:', geminiData);
            
            if (!geminiData || !geminiData.platform || !geminiData.messages) {
                throw new Error('No Gemini analysis data available. Please ensure you have completed a screen recording session first.');
            }
            
            // Process messages for CRM - detect pending replies
            try {
                await crmService.processScreenshotForMessages(
                    lastScreenshot, 
                    geminiData.platform, 
                    geminiData.messages
                );
            } catch (crmError) {
                console.warn('[AskService] CRM processing failed (non-critical):', crmError.message);
            }
            
            // Load setup data
            const [setupPrompts, setupAnswers] = await Promise.all([
                loadSetupPrompts(),
                loadSetupAnswers()
            ]);
            
            if (!setupPrompts || !setupAnswers) {
                throw new Error('Failed to load setup prompts or answers.');
            }
            
            // Get platform-specific data
            const platform = geminiData.platform.toLowerCase();
            const platformPrompt = setupPrompts[platform] || setupPrompts.discord; // fallback to discord
            const userReplyExamples = setupAnswers[platform] || setupAnswers.discord; // fallback to discord
            
            console.log('[AskService] Using platform:', platform);
            console.log('[AskService] Platform prompt:', platformPrompt);
            console.log('[AskService] User reply examples:', userReplyExamples);
            
            // Call custom API
            const apiResponse = await callCustomReplyAPI(userPrompt, geminiData, platformPrompt, userReplyExamples);
            
            // Process the API response
            let responseText = '';
            if (apiResponse.assistant_message) {
                responseText += `**Analysis:** ${apiResponse.assistant_message}\n\n`;
            }
            
            if (apiResponse.suggested_replies && apiResponse.suggested_replies.length > 0) {
                responseText += `**Suggested Replies:**\n\n`;
                apiResponse.suggested_replies.forEach((reply, index) => {
                    responseText += `${index + 1}. ${reply}\n\n`;
                });
            }
            
            // Update state with the response
            this.state = {
                ...this.state,
                isLoading: false,
                isStreaming: false,
                currentResponse: responseText,
                showTextInput: true,
            };
            this._broadcastState();
            
            // Save the response to database
            if (responseText) {
                try {
                    await askRepository.addAiMessage({ sessionId, role: 'assistant', content: responseText });
                    console.log(`[AskService] DB: Saved assistant response to session ${sessionId}`);
                } catch (dbError) {
                    console.error("[AskService] DB: Failed to save assistant response:", dbError);
                }
            }
            
            return { success: true };

        } catch (error) {
            console.error('[AskService] Error during message processing:', error);
            this.state = {
                ...this.state,
                isLoading: false,
                isStreaming: false,
                showTextInput: true,
            };
            this._broadcastState();

            const askWin = getWindowPool()?.get('ask');
            if (askWin && !askWin.isDestroyed()) {
                const streamError = error.message || 'Unknown error occurred';
                askWin.webContents.send('ask-response-stream-error', { error: streamError });
            }

            return { success: false, error: error.message };
        }
    }

    /**
     * 
     * @param {ReadableStreamDefaultReader} reader
     * @param {BrowserWindow} askWin
     * @param {number} sessionId 
     * @param {AbortSignal} signal
     * @returns {Promise<void>}
     * @private
     */
    async _processStream(reader, askWin, sessionId, signal) {
        const decoder = new TextDecoder();
        let fullResponse = '';

        try {
            this.state.isLoading = false;
            this.state.isStreaming = true;
            this._broadcastState();
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim() !== '');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.substring(6);
                        if (data === '[DONE]') {
                            return; 
                        }
                        try {
                            const json = JSON.parse(data);
                            const token = json.choices[0]?.delta?.content || '';
                            if (token) {
                                fullResponse += token;
                                this.state.currentResponse = fullResponse;
                                this._broadcastState();
                            }
                        } catch (error) {
                        }
                    }
                }
            }
        } catch (streamError) {
            if (signal.aborted) {
                console.log(`[AskService] Stream reading was intentionally cancelled. Reason: ${signal.reason}`);
            } else {
                console.error('[AskService] Error while processing stream:', streamError);
                if (askWin && !askWin.isDestroyed()) {
                    askWin.webContents.send('ask-response-stream-error', { error: streamError.message });
                }
            }
        } finally {
            this.state.isStreaming = false;
            this.state.currentResponse = fullResponse;
            this._broadcastState();
            if (fullResponse) {
                 try {
                    await askRepository.addAiMessage({ sessionId, role: 'assistant', content: fullResponse });
                    console.log(`[AskService] DB: Saved partial or full assistant response to session ${sessionId} after stream ended.`);
                } catch(dbError) {
                    console.error("[AskService] DB: Failed to save assistant response after stream ended:", dbError);
                }
            }
        }
    }

    /**
     * 멀티모달 관련 에러인지 판단
     * @private
     */
    _isMultimodalError(error) {
        const errorMessage = error.message?.toLowerCase() || '';
        return (
            errorMessage.includes('vision') ||
            errorMessage.includes('image') ||
            errorMessage.includes('multimodal') ||
            errorMessage.includes('unsupported') ||
            errorMessage.includes('image_url') ||
            errorMessage.includes('400') ||  // Bad Request often for unsupported features
            errorMessage.includes('invalid') ||
            errorMessage.includes('not supported')
        );
    }

}

const askService = new AskService();

module.exports = askService;


