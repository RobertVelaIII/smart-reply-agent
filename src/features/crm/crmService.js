const { v4: uuidv4 } = require('uuid');
const crmRepository = require('./repositories');
const { createLLM } = require('../common/ai/factory');
const modelStateService = require('../common/services/modelStateService');
const calendarService = require('../calendar/calendarService');

/**
 * CRM Service - Core business logic for contact management and message tracking
 * Handles intelligent message detection, priority scoring, and reply suggestions
 */
class CRMService {
    constructor() {
        this.messageDetectionInterval = null;
        this.isMonitoring = false;
        this.lastScreenshotTime = 0;
        this.screenshotCooldown = 5000; // 5 seconds between screenshots
    }

    /**
     * Start monitoring for unread messages and pending replies
     */
    async startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        console.log('[CRMService] Starting message monitoring...');
        
        // Check for pending replies every 30 seconds
        this.messageDetectionInterval = setInterval(async () => {
            try {
                await this.checkForPendingReplies();
            } catch (error) {
                console.error('[CRMService] Error checking pending replies:', error);
            }
        }, 30000);
    }

    /**
     * Stop monitoring
     */
    stopMonitoring() {
        if (this.messageDetectionInterval) {
            clearInterval(this.messageDetectionInterval);
            this.messageDetectionInterval = null;
        }
        this.isMonitoring = false;
        console.log('[CRMService] Stopped message monitoring');
    }

    /**
     * Process a screenshot and detect messages that need replies
     */
    async processScreenshotForMessages(screenshotData, platform, messages) {
        const now = Date.now();
        
        // Rate limiting for screenshots
        if (now - this.lastScreenshotTime < this.screenshotCooldown) {
            return;
        }
        
        this.lastScreenshotTime = now;
        
        try {
            // Analyze messages for reply needs
            const pendingReplies = await this.analyzeMessagesForReplies(messages, platform);
            
            // Process each pending reply
            for (const pendingReply of pendingReplies) {
                await this.processPendingReply(pendingReply);
            }
            
        } catch (error) {
            console.error('[CRMService] Error processing screenshot for messages:', error);
        }
    }

    /**
     * Analyze messages to determine which ones need replies
     */
    async analyzeMessagesForReplies(messages, platform) {
        const pendingReplies = [];
        
        for (const message of messages) {
            // Skip if message is from user (not a contact)
            if (message.sender === 'user') continue;
            
            // Check if this message already has a pending reply
            const existingPendingReply = await this.getExistingPendingReply(message);
            if (existingPendingReply) continue;
            
            // Analyze message content for reply urgency
            const analysis = await this.analyzeMessageUrgency(message, platform);
            
            if (analysis.needsReply) {
                pendingReplies.push({
                    message,
                    platform,
                    urgencyLevel: analysis.urgencyLevel,
                    priorityScore: analysis.priorityScore,
                    contextSummary: analysis.contextSummary,
                    suggestedReply: analysis.suggestedReply
                });
            }
            
            // Check for meeting requests
            const meetingRequest = await calendarService.detectMeetingRequest(message, platform);
            if (meetingRequest && meetingRequest.hasMeeting) {
                await this.processMeetingRequest(message, platform, meetingRequest);
            }
        }
        
        return pendingReplies;
    }

    /**
     * Analyze a single message for urgency and reply needs
     */
    async analyzeMessageUrgency(message, platform) {
        try {
            const modelInfo = await modelStateService.getCurrentModelInfo('llm');
            if (!modelInfo || !modelInfo.apiKey) {
                throw new Error('AI model not configured');
            }

            const urgencyPrompt = `
Analyze this message for reply urgency and generate a response suggestion.

Message: "${message.content}"
Platform: ${platform}
Timestamp: ${new Date(message.timestamp).toISOString()}

Please respond in JSON format:
{
    "needsReply": boolean,
    "urgencyLevel": "low" | "normal" | "high" | "urgent",
    "priorityScore": number (1-10),
    "contextSummary": "Brief context of what this message is about",
    "suggestedReply": "Suggested reply text (empty if no reply needed)"
}

Consider:
- Is this a question that needs an answer?
- Is this urgent (time-sensitive)?
- Is this from an important contact?
- Does this require immediate attention?
- Platform-specific communication patterns (${platform})
`;

            const llm = createLLM(modelInfo.provider, {
                apiKey: modelInfo.apiKey,
                model: modelInfo.model,
                temperature: 0.3,
                maxTokens: 500
            });

            const response = await llm.chat([
                { role: 'user', content: urgencyPrompt }
            ]);

            const analysis = JSON.parse(response.content);
            
            return {
                needsReply: analysis.needsReply || false,
                urgencyLevel: analysis.urgencyLevel || 'normal',
                priorityScore: analysis.priorityScore || 5,
                contextSummary: analysis.contextSummary || '',
                suggestedReply: analysis.suggestedReply || ''
            };

        } catch (error) {
            console.error('[CRMService] Error analyzing message urgency:', error);
            return {
                needsReply: false,
                urgencyLevel: 'normal',
                priorityScore: 5,
                contextSummary: '',
                suggestedReply: ''
            };
        }
    }

    /**
     * Process a pending reply by creating database entries
     */
    async processPendingReply(pendingReplyData) {
        try {
            const { message, platform, urgencyLevel, priorityScore, contextSummary, suggestedReply } = pendingReplyData;
            
            // Get or create contact
            const contact = await this.getOrCreateContact(message, platform);
            
            // Get or create conversation
            const conversation = await this.getOrCreateConversation(contact.id, platform, message);
            
            // Create pending reply entry
            await crmRepository.addPendingReply({
                conversationId: conversation.id,
                contactId: contact.id,
                messageId: message.id || uuidv4(),
                priorityScore,
                urgencyLevel,
                suggestedReply,
                contextSummary
            });
            
            console.log(`[CRMService] Created pending reply for ${contact.name} (${urgencyLevel} priority)`);
            
        } catch (error) {
            console.error('[CRMService] Error processing pending reply:', error);
        }
    }

    /**
     * Get or create a contact based on message data
     */
    async getOrCreateContact(message, platform) {
        // Try to find existing contact by platform ID
        let contact = await crmRepository.getContactByPlatformId(platform, message.senderId);
        
        if (!contact) {
            // Create new contact
            contact = await crmRepository.createContact({
                name: message.senderName || message.sender || 'Unknown Contact',
                email: message.senderEmail || null,
                platform,
                platformId: message.senderId || null,
                importanceScore: this.calculateInitialImportanceScore(message, platform)
            });
        } else {
            // Update last contact time
            await crmRepository.updateContact(contact.id, {
                last_contact_at: Date.now()
            });
        }
        
        return contact;
    }

    /**
     * Get or create a conversation
     */
    async getOrCreateConversation(contactId, platform, message) {
        // For now, create a new conversation for each message
        // In a more sophisticated implementation, you might group messages by thread/subject
        const conversation = await crmRepository.createConversation({
            contactId,
            platform,
            subject: this.extractConversationSubject(message),
            priority: this.determineConversationPriority(message)
        });
        
        return conversation;
    }

    /**
     * Calculate initial importance score for a contact
     */
    calculateInitialImportanceScore(message, platform) {
        let score = 5; // Default score
        
        // Platform-specific scoring
        switch (platform) {
            case 'gmail':
                score = 7; // Emails are generally more important
                break;
            case 'slack':
                score = 6; // Work communication
                break;
            case 'discord':
                score = 4; // More casual
                break;
            case 'wechat':
                score = 5; // Mixed personal/professional
                break;
        }
        
        // Adjust based on message content
        const content = message.content.toLowerCase();
        if (content.includes('urgent') || content.includes('asap') || content.includes('emergency')) {
            score += 2;
        }
        if (content.includes('meeting') || content.includes('call') || content.includes('deadline')) {
            score += 1;
        }
        
        return Math.min(10, Math.max(1, score));
    }

    /**
     * Extract conversation subject from message
     */
    extractConversationSubject(message) {
        // Simple subject extraction - could be enhanced with AI
        const content = message.content;
        if (content.length > 50) {
            return content.substring(0, 47) + '...';
        }
        return content;
    }

    /**
     * Determine conversation priority
     */
    determineConversationPriority(message) {
        const content = message.content.toLowerCase();
        
        if (content.includes('urgent') || content.includes('emergency')) {
            return 'urgent';
        }
        if (content.includes('important') || content.includes('deadline')) {
            return 'high';
        }
        if (content.includes('question') || content.includes('?')) {
            return 'normal';
        }
        
        return 'low';
    }

    /**
     * Check if a message already has a pending reply
     */
    async getExistingPendingReply(message) {
        // This would check if there's already a pending reply for this message
        // Implementation depends on how you identify unique messages
        return null;
    }

    /**
     * Check for pending replies and send notifications
     */
    async checkForPendingReplies() {
        try {
            const pendingReplies = await crmRepository.getPendingReplies(10);
            
            for (const pendingReply of pendingReplies) {
                // Check if reminder should be sent
                const timeSinceDetection = Date.now() - pendingReply.detected_at;
                const reminderThreshold = this.getReminderThreshold(pendingReply.urgency_level);
                
                if (timeSinceDetection > reminderThreshold && !pendingReply.reminder_sent) {
                    await this.sendReminderNotification(pendingReply);
                    await crmRepository.updatePendingReply(pendingReply.id, {
                        reminder_sent: true
                    });
                }
            }
            
        } catch (error) {
            console.error('[CRMService] Error checking pending replies:', error);
        }
    }

    /**
     * Get reminder threshold based on urgency level
     */
    getReminderThreshold(urgencyLevel) {
        switch (urgencyLevel) {
            case 'urgent': return 5 * 60 * 1000; // 5 minutes
            case 'high': return 15 * 60 * 1000; // 15 minutes
            case 'normal': return 60 * 60 * 1000; // 1 hour
            case 'low': return 4 * 60 * 60 * 1000; // 4 hours
            default: return 60 * 60 * 1000; // 1 hour
        }
    }

    /**
     * Send reminder notification for pending reply
     */
    async sendReminderNotification(pendingReply) {
        // This would integrate with the UI to show notifications
        console.log(`[CRMService] Reminder: Reply needed for ${pendingReply.contact_name} (${pendingReply.urgency_level})`);
        
        // Emit event to UI
        const { BrowserWindow } = require('electron');
        BrowserWindow.getAllWindows().forEach(win => {
            if (win.webContents) {
                win.webContents.send('pending-reply-reminder', {
                    id: pendingReply.id,
                    contactName: pendingReply.contact_name,
                    urgencyLevel: pendingReply.urgency_level,
                    suggestedReply: pendingReply.suggested_reply,
                    contextSummary: pendingReply.context_summary
                });
            }
        });
    }

    /**
     * Mark a pending reply as resolved
     */
    async resolvePendingReply(pendingReplyId) {
        try {
            await crmRepository.deletePendingReply(pendingReplyId);
            console.log(`[CRMService] Resolved pending reply: ${pendingReplyId}`);
        } catch (error) {
            console.error('[CRMService] Error resolving pending reply:', error);
        }
    }

    /**
     * Get all pending replies for UI display
     */
    async getPendingRepliesForUI() {
        try {
            return await crmRepository.getPendingReplies(20);
        } catch (error) {
            console.error('[CRMService] Error getting pending replies for UI:', error);
            return [];
        }
    }

    /**
     * Get contact conversation history for context
     */
    async getContactHistory(contactId, limit = 10) {
        try {
            const conversations = await crmRepository.getConversationsByContactId(contactId);
            const history = [];
            
            for (const conversation of conversations.slice(0, limit)) {
                const messages = await crmRepository.getMessagesByConversationId(conversation.id, 5);
                history.push({
                    conversation,
                    messages
                });
            }
            
            return history;
        } catch (error) {
            console.error('[CRMService] Error getting contact history:', error);
            return [];
        }
    }

    /**
     * Process a meeting request detected in a message
     */
    async processMeetingRequest(message, platform, meetingRequest) {
        try {
            // Get or create contact
            const contact = await this.getOrCreateContact(message, platform);
            
            // Get or create conversation
            const conversation = await this.getOrCreateConversation(contact.id, platform, message);
            
            // Create meeting suggestion
            const meetingSuggestion = await crmRepository.createMeetingSuggestion({
                conversationId: conversation.id,
                contactId: contact.id,
                suggestedTitle: meetingRequest.title,
                suggestedTime: meetingRequest.suggestedTime,
                durationMinutes: meetingRequest.duration || 60,
                context: meetingRequest.context
            });
            
            console.log(`[CRMService] Created meeting suggestion: ${meetingRequest.title}`);
            
            // If calendar service is ready, try to process the meeting
            if (calendarService.isReady()) {
                try {
                    const result = await calendarService.processMeetingSuggestion(meetingSuggestion);
                    if (result.success) {
                        console.log('[CRMService] Meeting scheduled successfully');
                    } else {
                        console.log('[CRMService] Meeting scheduling failed:', result.message);
                    }
                } catch (calendarError) {
                    console.warn('[CRMService] Calendar processing failed:', calendarError.message);
                }
            }
            
        } catch (error) {
            console.error('[CRMService] Error processing meeting request:', error);
        }
    }

    /**
     * Get meeting suggestions for UI display
     */
    async getMeetingSuggestionsForUI() {
        try {
            return await crmRepository.getMeetingSuggestions(10);
        } catch (error) {
            console.error('[CRMService] Error getting meeting suggestions for UI:', error);
            return [];
        }
    }

    /**
     * Accept a meeting suggestion
     */
    async acceptMeetingSuggestion(suggestionId) {
        try {
            const suggestion = await crmRepository.getMeetingSuggestionById(suggestionId);
            if (!suggestion) {
                throw new Error('Meeting suggestion not found');
            }
            
            if (calendarService.isReady()) {
                const result = await calendarService.processMeetingSuggestion(suggestion);
                if (result.success) {
                    await crmRepository.updateMeetingSuggestion(suggestionId, {
                        status: 'accepted'
                    });
                    return { success: true, event: result.event };
                } else {
                    return { success: false, message: result.message, alternatives: result.alternatives };
                }
            } else {
                return { success: false, message: 'Calendar service not authenticated' };
            }
        } catch (error) {
            console.error('[CRMService] Error accepting meeting suggestion:', error);
            return { success: false, message: error.message };
        }
    }

    /**
     * Decline a meeting suggestion
     */
    async declineMeetingSuggestion(suggestionId) {
        try {
            await crmRepository.updateMeetingSuggestion(suggestionId, {
                status: 'declined'
            });
            return { success: true };
        } catch (error) {
            console.error('[CRMService] Error declining meeting suggestion:', error);
            return { success: false, message: error.message };
        }
    }
}

module.exports = new CRMService();
