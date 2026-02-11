const { ipcMain, BrowserWindow } = require('electron');
const Store = require('electron-store');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const authService = require('../common/services/authService');
const settingsRepository = require('./repositories');
const { getStoredApiKey, getStoredProvider, windowPool } = require('../../window/windowManager');

// New imports for common services
const modelStateService = require('../common/services/modelStateService');
const localAIManager = require('../common/services/localAIManager');

const store = new Store({
    name: 'pickle-glass-settings',
    defaults: {
        users: {}
    }
});

// Configuration constants
const NOTIFICATION_CONFIG = {
    RELEVANT_WINDOW_TYPES: ['settings', 'main'],
    DEBOUNCE_DELAY: 300, // prevent spam during bulk operations (ms)
    MAX_RETRY_ATTEMPTS: 3,
    RETRY_BASE_DELAY: 1000, // exponential backoff base (ms)
};

// New facade functions for model state management
async function getModelSettings() {
    try {
        const [config, storedKeys, selectedModels, availableLlm, availableStt] = await Promise.all([
            modelStateService.getProviderConfig(),
            modelStateService.getAllApiKeys(),
            modelStateService.getSelectedModels(),
            modelStateService.getAvailableModels('llm'),
            modelStateService.getAvailableModels('stt')
        ]);
        
        return { success: true, data: { config, storedKeys, availableLlm, availableStt, selectedModels } };
    } catch (error) {
        console.error('[SettingsService] Error getting model settings:', error);
        return { success: false, error: error.message };
    }
}

async function clearApiKey(provider) {
    const success = await modelStateService.handleRemoveApiKey(provider);
    return { success };
}

async function setSelectedModel(type, modelId) {
    const success = await modelStateService.handleSetSelectedModel(type, modelId);
    return { success };
}

// LocalAI facade functions
async function getOllamaStatus() {
    return localAIManager.getServiceStatus('ollama');
}

async function ensureOllamaReady() {
    const status = await localAIManager.getServiceStatus('ollama');
    if (!status.installed || !status.running) {
        await localAIManager.startService('ollama');
    }
    return { success: true };
}

async function shutdownOllama() {
    return localAIManager.stopService('ollama');
}


// window targeting system
class WindowNotificationManager {
    constructor() {
        this.pendingNotifications = new Map();
    }

    /**
     * Send notifications only to relevant windows
     * @param {string} event - Event name
     * @param {*} data - Event data
     * @param {object} options - Notification options
     */
    notifyRelevantWindows(event, data = null, options = {}) {
        const { 
            windowTypes = NOTIFICATION_CONFIG.RELEVANT_WINDOW_TYPES,
            debounce = NOTIFICATION_CONFIG.DEBOUNCE_DELAY 
        } = options;

        if (debounce > 0) {
            this.debounceNotification(event, () => {
                this.sendToTargetWindows(event, data, windowTypes);
            }, debounce);
        } else {
            this.sendToTargetWindows(event, data, windowTypes);
        }
    }

    sendToTargetWindows(event, data, windowTypes) {
        const relevantWindows = this.getRelevantWindows(windowTypes);
        
        if (relevantWindows.length === 0) {
            console.log(`[WindowNotificationManager] No relevant windows found for event: ${event}`);
            return;
        }

        console.log(`[WindowNotificationManager] Sending ${event} to ${relevantWindows.length} relevant windows`);
        
        relevantWindows.forEach(win => {
            try {
                if (data) {
                    win.webContents.send(event, data);
                } else {
                    win.webContents.send(event);
                }
            } catch (error) {
                console.warn(`[WindowNotificationManager] Failed to send ${event} to window:`, error.message);
            }
        });
    }

    getRelevantWindows(windowTypes) {
        const allWindows = BrowserWindow.getAllWindows();
        const relevantWindows = [];

        allWindows.forEach(win => {
            if (win.isDestroyed()) return;

            for (const [windowName, poolWindow] of windowPool || []) {
                if (poolWindow === win && windowTypes.includes(windowName)) {
                    if (windowName === 'settings' || win.isVisible()) {
                        relevantWindows.push(win);
                    }
                    break;
                }
            }
        });

        return relevantWindows;
    }

    debounceNotification(key, fn, delay) {
        // Clear existing timeout
        if (this.pendingNotifications.has(key)) {
            clearTimeout(this.pendingNotifications.get(key));
        }

        // Set new timeout
        const timeoutId = setTimeout(() => {
            fn();
            this.pendingNotifications.delete(key);
        }, delay);

        this.pendingNotifications.set(key, timeoutId);
    }

    cleanup() {
        // Clear all pending notifications
        this.pendingNotifications.forEach(timeoutId => clearTimeout(timeoutId));
        this.pendingNotifications.clear();
    }
}

// Global instance
const windowNotificationManager = new WindowNotificationManager();

// Default keybinds configuration
const DEFAULT_KEYBINDS = {
    mac: {
        moveUp: 'Cmd+Up',
        moveDown: 'Cmd+Down',
        moveLeft: 'Cmd+Left',
        moveRight: 'Cmd+Right',
        toggleVisibility: 'Cmd+\\',
        toggleClickThrough: 'Cmd+M',
        nextStep: 'Cmd+Enter',
        manualScreenshot: 'Cmd+Shift+S',
        previousResponse: 'Cmd+[',
        nextResponse: 'Cmd+]',
        scrollUp: 'Cmd+Shift+Up',
        scrollDown: 'Cmd+Shift+Down',
    },
    windows: {
        moveUp: 'Ctrl+Up',
        moveDown: 'Ctrl+Down',
        moveLeft: 'Ctrl+Left',
        moveRight: 'Ctrl+Right',
        toggleVisibility: 'Ctrl+\\',
        toggleClickThrough: 'Ctrl+M',
        nextStep: 'Ctrl+Enter',
        manualScreenshot: 'Ctrl+Shift+S',
        previousResponse: 'Ctrl+[',
        nextResponse: 'Ctrl+]',
        scrollUp: 'Ctrl+Shift+Up',
        scrollDown: 'Ctrl+Shift+Down',
    }
};

// Service state
let currentSettings = null;

function getDefaultSettings() {
    const isMac = process.platform === 'darwin';
    return {
        profile: 'school',
        language: 'en',
        screenshotInterval: '5000',
        imageQuality: '0.8',
        layoutMode: 'stacked',
        keybinds: isMac ? DEFAULT_KEYBINDS.mac : DEFAULT_KEYBINDS.windows,
        throttleTokens: 500,
        maxTokens: 2000,
        throttlePercent: 80,
        googleSearchEnabled: false,
        backgroundTransparency: 0.5,
        fontSize: 14,
        contentProtection: true
    };
}

async function getSettings() {
    try {
        const uid = authService.getCurrentUserId();
        const userSettingsKey = uid ? `users.${uid}` : 'users.default';
        
        const defaultSettings = getDefaultSettings();
        const savedSettings = store.get(userSettingsKey, {});
        
        currentSettings = { ...defaultSettings, ...savedSettings };
        return currentSettings;
    } catch (error) {
        console.error('[SettingsService] Error getting settings from store:', error);
        return getDefaultSettings();
    }
}

async function saveSettings(settings) {
    try {
        const uid = authService.getCurrentUserId();
        const userSettingsKey = uid ? `users.${uid}` : 'users.default';
        
        const currentSaved = store.get(userSettingsKey, {});
        const newSettings = { ...currentSaved, ...settings };
        
        store.set(userSettingsKey, newSettings);
        currentSettings = newSettings;
        
        // Use smart notification system
        windowNotificationManager.notifyRelevantWindows('settings-updated', currentSettings);

        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error saving settings to store:', error);
        return { success: false, error: error.message };
    }
}

async function getPresets() {
    try {
        // The adapter now handles which presets to return based on login state.
        const presets = await settingsRepository.getPresets();
        return presets;
    } catch (error) {
        console.error('[SettingsService] Error getting presets:', error);
        return [];
    }
}

async function getPresetTemplates() {
    try {
        const templates = await settingsRepository.getPresetTemplates();
        return templates;
    } catch (error) {
        console.error('[SettingsService] Error getting preset templates:', error);
        return [];
    }
}

async function createPreset(title, prompt) {
    try {
        // The adapter injects the UID.
        const result = await settingsRepository.createPreset({ title, prompt });
        
        windowNotificationManager.notifyRelevantWindows('presets-updated', {
            action: 'created',
            presetId: result.id,
            title
        });
        
        return { success: true, id: result.id };
    } catch (error) {
        console.error('[SettingsService] Error creating preset:', error);
        return { success: false, error: error.message };
    }
}

async function updatePreset(id, title, prompt) {
    try {
        // The adapter injects the UID.
        await settingsRepository.updatePreset(id, { title, prompt });
        
        windowNotificationManager.notifyRelevantWindows('presets-updated', {
            action: 'updated',
            presetId: id,
            title
        });
        
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error updating preset:', error);
        return { success: false, error: error.message };
    }
}

async function deletePreset(id) {
    try {
        // The adapter injects the UID.
        await settingsRepository.deletePreset(id);
        
        windowNotificationManager.notifyRelevantWindows('presets-updated', {
            action: 'deleted',
            presetId: id
        });
        
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error deleting preset:', error);
        return { success: false, error: error.message };
    }
}

async function saveApiKey(apiKey, provider = 'openai') {
    try {
        // Use ModelStateService as the single source of truth for API key management
        const modelStateService = global.modelStateService;
        if (!modelStateService) {
            throw new Error('ModelStateService not initialized');
        }
        
        await modelStateService.setApiKey(provider, apiKey);
        
        // Notify windows
        BrowserWindow.getAllWindows().forEach(win => {
            if (!win.isDestroyed()) {
                win.webContents.send('api-key-validated', apiKey);
            }
        });
        
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error saving API key:', error);
        return { success: false, error: error.message };
    }
}

async function removeApiKey() {
    try {
        // Use ModelStateService as the single source of truth for API key management
        const modelStateService = global.modelStateService;
        if (!modelStateService) {
            throw new Error('ModelStateService not initialized');
        }
        
        // Remove all API keys for all providers
        const providers = ['openai', 'anthropic', 'gemini', 'ollama', 'whisper'];
        for (const provider of providers) {
            await modelStateService.removeApiKey(provider);
        }
        
        // Notify windows
        BrowserWindow.getAllWindows().forEach(win => {
            if (!win.isDestroyed()) {
                win.webContents.send('api-key-removed');
            }
        });
        
        console.log('[SettingsService] API key removed for all providers');
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error removing API key:', error);
        return { success: false, error: error.message };
    }
}

async function updateContentProtection(enabled) {
    try {
        const settings = await getSettings();
        settings.contentProtection = enabled;
        
        // Update content protection in main window
        const { app } = require('electron');
        const mainWindow = windowPool.get('main');
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.setContentProtection(enabled);
        }
        
        return await saveSettings(settings);
    } catch (error) {
        console.error('[SettingsService] Error updating content protection:', error);
        return { success: false, error: error.message };
    }
}

async function getAutoUpdateSetting() {
    try {
        return settingsRepository.getAutoUpdate();
    } catch (error) {
        console.error('[SettingsService] Error getting auto update setting:', error);
        return true; // Fallback to enabled
    }
}

async function setAutoUpdateSetting(isEnabled) {
    try {
        await settingsRepository.setAutoUpdate(isEnabled);
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error setting auto update setting:', error);
        return { success: false, error: error.message };
    }
}

function initialize() {
    // cleanup 
    windowNotificationManager.cleanup();
    
    console.log('[SettingsService] Initialized and ready.');
}

// Cleanup function
function cleanup() {
    windowNotificationManager.cleanup();
    console.log('[SettingsService] Cleaned up resources.');
}

function notifyPresetUpdate(action, presetId, title = null) {
    const data = { action, presetId };
    if (title) data.title = title;
    
    windowNotificationManager.notifyRelevantWindows('presets-updated', data);
}

// Setup Answers Management
function migrateAnswersData(data) {
    // Check if data is in old format (object with question1, question2 properties)
    const isOldFormat = Object.values(data).some(platform => 
        typeof platform === 'object' && 
        !Array.isArray(platform) && 
        (platform.question1 !== undefined || platform.question2 !== undefined)
    );
    
    if (!isOldFormat) {
        // Already in new format, return as is
        return data;
    }
    
    console.log('[SettingsService] Migrating answers data from old format to new format');
    
    // Define the questions for each platform
    const questions = {
        gmail: [
            "Hi [Name], I wanted to check if it would be possible to move our meeting from this Thursday to sometime next week instead. I'm happy to adjust to your availability — would you be free on Tuesday or Wednesday afternoon?",
            "Dear [Name], I sent over the draft contract yesterday afternoon and just wanted to follow up to confirm that you received it. Please let me know if everything came through correctly, and if you have any initial feedback or questions."
        ],
        discord: [
            "Are you hopping on later tonight?",
            "Do you want me to send you the file now or wait until tomorrow?"
        ],
        wechat: [
            "你晚上有空一起吃饭吗？ (Do you have time for dinner tonight?)",
            "周末要不要打球？ (Want to play basketball this weekend?)"
        ],
        imessage: [
            "Did you land safely?",
            "What do you want to eat for dinner tonight?"
        ]
    };
    
    // Convert old format to new format
    const migratedData = {};
    Object.keys(questions).forEach(platform => {
        const oldPlatformData = data[platform] || {};
        migratedData[platform] = questions[platform].map((question, index) => ({
            question: question,
            reply: oldPlatformData[`question${index + 1}`] || ""
        }));
    });
    
    return migratedData;
}

async function getSetupAnswersFilePath() {
    const uid = authService.getCurrentUserId();
    const userDir = uid ? `user_${uid}` : 'default';
    const setupAnswersDir = path.join(os.homedir(), '.pickle-glass', 'setup-answers');
    const filePath = path.join(setupAnswersDir, `${userDir}_setup_answers.json`);
    
    // Ensure directory exists
    try {
        await fs.mkdir(setupAnswersDir, { recursive: true });
    } catch (error) {
        console.error('[SettingsService] Error creating setup answers directory:', error);
    }
    
    return filePath;
}

async function saveSetupAnswers(data) {
    try {
        const filePath = await getSetupAnswersFilePath();
        const jsonData = JSON.stringify(data, null, 2);
        
        await fs.writeFile(filePath, jsonData, 'utf8');
        console.log('[SettingsService] Setup answers saved successfully to:', filePath);
        
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error saving setup answers:', error);
        return { success: false, error: error.message };
    }
}

async function loadSetupAnswers() {
    try {
        const filePath = await getSetupAnswersFilePath();
        
        // Check if file exists
        try {
            await fs.access(filePath);
        } catch (error) {
            // File doesn't exist, return default structure
            const defaultData = {
                gmail: [
                    {
                        question: "Hi [Name], I wanted to check if it would be possible to move our meeting from this Thursday to sometime next week instead. I'm happy to adjust to your availability — would you be free on Tuesday or Wednesday afternoon?",
                        reply: ""
                    },
                    {
                        question: "Dear [Name], I sent over the draft contract yesterday afternoon and just wanted to follow up to confirm that you received it. Please let me know if everything came through correctly, and if you have any initial feedback or questions.",
                        reply: ""
                    }
                ],
                discord: [
                    {
                        question: "Are you hopping on later tonight?",
                        reply: ""
                    },
                    {
                        question: "Do you want me to send you the file now or wait until tomorrow?",
                        reply: ""
                    }
                ],
                wechat: [
                    {
                        question: "你晚上有空一起吃饭吗？ (Do you have time for dinner tonight?)",
                        reply: ""
                    },
                    {
                        question: "周末要不要打球？ (Want to play basketball this weekend?)",
                        reply: ""
                    }
                ],
                imessage: [
                    {
                        question: "Did you land safely?",
                        reply: ""
                    },
                    {
                        question: "What do you want to eat for dinner tonight?",
                        reply: ""
                    }
                ]
            };
            return { success: true, data: defaultData };
        }
        
        const fileContent = await fs.readFile(filePath, 'utf8');
        const data = JSON.parse(fileContent);
        
        // Check if data is in old format and migrate it
        const migratedData = migrateAnswersData(data);
        
        // If data was migrated, save it back to the file
        if (migratedData !== data) {
            console.log('[SettingsService] Saving migrated answers data to file');
            await fs.writeFile(filePath, JSON.stringify(migratedData, null, 2));
        }
        
        console.log('[SettingsService] Setup answers loaded successfully from:', filePath);
        return { success: true, data: migratedData };
    } catch (error) {
        console.error('[SettingsService] Error loading setup answers:', error);
        return { success: false, error: error.message };
    }
}

async function checkSetupAnswersCompleted() {
    try {
        const result = await loadSetupAnswers();
        if (!result.success) {
            return { success: false, completed: false, error: result.error };
        }
        
        const data = result.data;
        
        // Check if all questions are filled (not empty)
        const allQuestionsFilled = Object.values(data).every(platform => 
            Array.isArray(platform) && platform.every(qa => 
                qa.reply && qa.reply.trim().length > 0
            )
        );
        
        console.log('[SettingsService] Setup answers completion check:', allQuestionsFilled);
        return { success: true, completed: allQuestionsFilled };
    } catch (error) {
        console.error('[SettingsService] Error checking setup answers completion:', error);
        return { success: false, completed: false, error: error.message };
    }
}

// Setup Prompts Management
async function getSetupPromptsFilePath() {
    const homeDir = os.homedir();
    const promptsDir = path.join(homeDir, '.pickle-glass', 'setup-prompts');
    
    // Ensure directory exists
    try {
        await fs.mkdir(promptsDir, { recursive: true });
    } catch (error) {
        console.error('[SettingsService] Error creating setup prompts directory:', error);
    }
    
    return path.join(promptsDir, 'prompts.json');
}

async function saveSetupPrompts(data) {
    try {
        console.log('🔧 [SettingsService] saveSetupPrompts called with data:', JSON.stringify(data, null, 2));
        const filePath = await getSetupPromptsFilePath();
        console.log('📁 [SettingsService] File path:', filePath);
        
        // Ensure directory exists
        const promptsDir = path.dirname(filePath);
        await fs.mkdir(promptsDir, { recursive: true });
        
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
        
        console.log('✅ [SettingsService] Setup prompts saved successfully to:', filePath);
        return { success: true };
    } catch (error) {
        console.error('❌ [SettingsService] Error saving setup prompts:', error);
        return { success: false, error: error.message };
    }
}

async function loadSetupPrompts() {
    try {
        const filePath = await getSetupPromptsFilePath();
        
        // Check if file exists
        try {
            await fs.access(filePath);
        } catch (error) {
            // File doesn't exist, return default structure
            const defaultData = {
                gmail: "You are writing a professional email reply. Keep the tone polite, formal, and concise, but not overly stiff. Write in complete sentences and use standard email structure (greeting, body, closing). Avoid slang or emojis. The length should usually be 3–6 sentences. Always maintain a professional tone, with clear action items or confirmations when relevant.",
                discord: "You are replying in a Discord chat. Keep the tone casual, conversational, and sometimes playful. Shorter responses (1–3 sentences) are best. It's okay to use light humor, internet slang, abbreviations, or emojis depending on the context. Avoid long paragraphs. The goal is to sound friendly and quick, like chatting with teammates or friends in real time.",
                wechat: "You are replying in a WeChat conversation. Adapt based on whether the chat feels personal (friends/family) or semi-professional (colleagues, acquaintances). For friends, be casual, short (1–2 sentences), and sometimes use Chinese expressions, emojis, or stickers. For semi-professional chats, keep replies polite and efficient, usually 2–4 sentences. Avoid overly long explanations — directness is appreciated.",
                imessage: "You are replying in an iMessage chat with close friends or family. Keep it warm, personal, and concise (1–3 sentences). Emojis and casual phrasing are natural, but don't overuse them. The reply should sound like a quick, natural response you'd type on your phone. Humor or affection is welcome depending on context."
            };
            return { success: true, data: defaultData };
        }
        
        const fileContent = await fs.readFile(filePath, 'utf8');
        const data = JSON.parse(fileContent);
        
        console.log('[SettingsService] Setup prompts loaded successfully from:', filePath);
        return { success: true, data };
    } catch (error) {
        console.error('[SettingsService] Error loading setup prompts:', error);
        return { success: false, error: error.message };
    }
}

// Setup Answers Window Management
let setupAnswersWindow = null;

// Setup Prompts Window Management
let setupPromptsWindow = null;

async function openSetupAnswersWindow() {
    try {
        // Close existing window if open
        if (setupAnswersWindow && !setupAnswersWindow.isDestroyed()) {
            setupAnswersWindow.close();
        }

        // Create new window
        setupAnswersWindow = new BrowserWindow({
            width: 700,
            height: 600,
            minWidth: 600,
            minHeight: 500,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, '../../preload.js')
            },
            title: 'Set up answers - Pickle Glass',
            titleBarStyle: 'hidden',
            frame: false,
            resizable: true,
            minimizable: false,
            maximizable: false,
            closable: true,
            show: false,
            transparent: true,
            backgroundColor: 'rgba(0, 0, 0, 0)'
        });

        // Load the HTML file
        const htmlPath = path.join(__dirname, '../../ui/setupAnswers/SetupAnswersView.html');
        await setupAnswersWindow.loadFile(htmlPath);

        // Show window when ready
        setupAnswersWindow.once('ready-to-show', () => {
            setupAnswersWindow.show();
        });

        // Handle window close
        setupAnswersWindow.on('closed', () => {
            setupAnswersWindow = null;
        });

        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error opening setup answers window:', error);
        return { success: false, error: error.message };
    }
}

async function closeSetupAnswersWindow() {
    try {
        if (setupAnswersWindow && !setupAnswersWindow.isDestroyed()) {
            setupAnswersWindow.close();
            setupAnswersWindow = null;
        }
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error closing setup answers window:', error);
        return { success: false, error: error.message };
    }
}

async function openSetupPromptsWindow() {
    try {
        console.log('🪟 [SettingsService] Opening setup prompts window...');
        
        // Close existing window if open
        if (setupPromptsWindow && !setupPromptsWindow.isDestroyed()) {
            console.log('🪟 [SettingsService] Closing existing setup prompts window');
            setupPromptsWindow.close();
        }

        // Create new window
        console.log('🪟 [SettingsService] Creating new BrowserWindow');
        setupPromptsWindow = new BrowserWindow({
            width: 600,
            height: 500,
            transparent: true,
            backgroundColor: 'rgba(0, 0, 0, 0)',
            titleBarStyle: 'hidden',
            frame: false,
            minimizable: false,
            maximizable: false,
            closable: true,
            resizable: true,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, '../../preload.js')
            }
        });

        // Load the setup prompts view
        const filePath = path.join(__dirname, '../../ui/setupPrompts/SetupPromptsView.html');
        console.log('🪟 [SettingsService] Loading file:', filePath);
        await setupPromptsWindow.loadFile(filePath);

        // Center the window
        setupPromptsWindow.center();

        // Handle window close
        setupPromptsWindow.on('closed', () => {
            console.log('🪟 [SettingsService] Setup prompts window closed');
            setupPromptsWindow = null;
        });

        console.log('✅ [SettingsService] Setup prompts window opened successfully');
        return { success: true };
    } catch (error) {
        console.error('❌ [SettingsService] Error opening setup prompts window:', error);
        return { success: false, error: error.message };
    }
}

async function closeSetupPromptsWindow() {
    try {
        if (setupPromptsWindow && !setupPromptsWindow.isDestroyed()) {
            setupPromptsWindow.close();
            setupPromptsWindow = null;
        }
        return { success: true };
    } catch (error) {
        console.error('[SettingsService] Error closing setup prompts window:', error);
        return { success: false, error: error.message };
    }
}

module.exports = {
    initialize,
    cleanup,
    notifyPresetUpdate,
    getSettings,
    saveSettings,
    getPresets,
    getPresetTemplates,
    createPreset,
    updatePreset,
    deletePreset,
    saveApiKey,
    removeApiKey,
    updateContentProtection,
    getAutoUpdateSetting,
    setAutoUpdateSetting,
    // Model settings facade
    getModelSettings,
    clearApiKey,
    setSelectedModel,
    // Ollama facade
    getOllamaStatus,
    ensureOllamaReady,
    shutdownOllama,
    // Setup Answers Management
    saveSetupAnswers,
    loadSetupAnswers,
    checkSetupAnswersCompleted,
    openSetupAnswersWindow,
    closeSetupAnswersWindow,
    // Setup Prompts Management
    saveSetupPrompts,
    loadSetupPrompts,
    openSetupPromptsWindow,
    closeSetupPromptsWindow
};