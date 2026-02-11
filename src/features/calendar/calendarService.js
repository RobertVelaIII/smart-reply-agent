const { google } = require('googleapis');
const { v4: uuidv4 } = require('uuid');
const crmRepository = require('../crm/repositories');
const { createLLM } = require('../common/ai/factory');
const modelStateService = require('../common/services/modelStateService');

/**
 * Calendar Service - Handles Google Calendar integration and meeting scheduling
 * Detects meeting requests in messages and manages calendar events
 */
class CalendarService {
    constructor() {
        this.oauth2Client = null;
        this.calendar = null;
        this.isAuthenticated = false;
        this.meetingDetectionPatterns = [
            // Time patterns
            /(?:tomorrow|today|next week|this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
            /(?:morning|afternoon|evening|night)/i,
            /(?:am|pm|\d{1,2}:\d{2}|\d{1,2} o'clock)/i,
            /(?:meet|meeting|call|call with|schedule|book|arrange)/i,
            /(?:zoom|teams|google meet|skype|discord)/i,
            // Date patterns
            /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}/i,
            /\b\d{1,2}\/\d{1,2}\/\d{2,4}/,
            /\b\d{1,2}-\d{1,2}-\d{2,4}/,
            // Duration patterns
            /(?:for|duration|lasts?)\s+(?:\d+\s+)?(?:minutes?|hours?|mins?|hrs?)/i
        ];
    }

    /**
     * Initialize Google Calendar API with OAuth2
     */
    async initialize(credentials) {
        try {
            if (!credentials || !credentials.clientId || !credentials.clientSecret) {
                throw new Error('Google Calendar credentials not provided');
            }

            this.oauth2Client = new google.auth.OAuth2(
                credentials.clientId,
                credentials.clientSecret,
                'urn:ietf:wg:oauth:2.0:oob' // For desktop app
            );

            // Check if we have stored tokens
            const tokens = await this.getStoredTokens();
            if (tokens) {
                this.oauth2Client.setCredentials(tokens);
                this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
                this.isAuthenticated = true;
                console.log('[CalendarService] Google Calendar authenticated with stored tokens');
            }

        } catch (error) {
            console.error('[CalendarService] Initialization failed:', error);
            throw error;
        }
    }

    /**
     * Get stored OAuth tokens
     */
    async getStoredTokens() {
        // This would typically read from secure storage
        // For now, return null to require fresh authentication
        return null;
    }

    /**
     * Store OAuth tokens securely
     */
    async storeTokens(tokens) {
        // This would typically store in secure storage
        console.log('[CalendarService] Tokens stored (implementation needed)');
    }

    /**
     * Get authorization URL for OAuth2 flow
     */
    getAuthUrl() {
        if (!this.oauth2Client) {
            throw new Error('Calendar service not initialized');
        }

        const scopes = [
            'https://www.googleapis.com/auth/calendar',
            'https://www.googleapis.com/auth/calendar.events'
        ];

        return this.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent'
        });
    }

    /**
     * Complete OAuth2 flow with authorization code
     */
    async completeAuth(code) {
        try {
            const { tokens } = await this.oauth2Client.getToken(code);
            this.oauth2Client.setCredentials(tokens);
            await this.storeTokens(tokens);
            
            this.calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
            this.isAuthenticated = true;
            
            console.log('[CalendarService] Google Calendar authentication completed');
            return true;
        } catch (error) {
            console.error('[CalendarService] Authentication failed:', error);
            throw error;
        }
    }

    /**
     * Check if service is authenticated
     */
    isReady() {
        return this.isAuthenticated && this.calendar !== null;
    }

    /**
     * Detect meeting requests in message content
     */
    async detectMeetingRequest(message, platform) {
        try {
            const content = message.content.toLowerCase();
            
            // Check for meeting-related keywords
            const hasMeetingKeywords = this.meetingDetectionPatterns.some(pattern => 
                pattern.test(content)
            );

            if (!hasMeetingKeywords) {
                return null;
            }

            // Use AI to extract meeting details
            const meetingDetails = await this.extractMeetingDetails(message, platform);
            
            if (meetingDetails && meetingDetails.hasMeeting) {
                return {
                    hasMeeting: true,
                    title: meetingDetails.title,
                    suggestedTime: meetingDetails.suggestedTime,
                    duration: meetingDetails.duration,
                    attendees: meetingDetails.attendees,
                    context: meetingDetails.context
                };
            }

            return null;
        } catch (error) {
            console.error('[CalendarService] Error detecting meeting request:', error);
            return null;
        }
    }

    /**
     * Extract meeting details using AI
     */
    async extractMeetingDetails(message, platform) {
        try {
            const modelInfo = await modelStateService.getCurrentModelInfo('llm');
            if (!modelInfo || !modelInfo.apiKey) {
                throw new Error('AI model not configured');
            }

            const extractionPrompt = `
Extract meeting details from this message. Respond in JSON format only.

Message: "${message.content}"
Platform: ${platform}
Sender: ${message.sender || 'Unknown'}

Extract the following information:
{
    "hasMeeting": boolean,
    "title": "Meeting title or subject",
    "suggestedTime": "ISO timestamp or null if not specified",
    "duration": number (minutes, default 60),
    "attendees": ["list of attendee names or emails"],
    "context": "Brief context about the meeting purpose"
}

Rules:
- Only return true for hasMeeting if there's a clear meeting request
- Parse time references like "tomorrow 3pm", "next Tuesday", "this Friday afternoon"
- Extract attendee names or emails if mentioned
- Keep title concise and descriptive
- If no specific time, set suggestedTime to null
`;

            const llm = createLLM(modelInfo.provider, {
                apiKey: modelInfo.apiKey,
                model: modelInfo.model,
                temperature: 0.2,
                maxTokens: 300
            });

            const response = await llm.chat([
                { role: 'user', content: extractionPrompt }
            ]);

            const details = JSON.parse(response.content);
            return details;

        } catch (error) {
            console.error('[CalendarService] Error extracting meeting details:', error);
            return { hasMeeting: false };
        }
    }

    /**
     * Check calendar availability for suggested time
     */
    async checkAvailability(suggestedTime, duration = 60) {
        if (!this.isReady()) {
            throw new Error('Calendar service not authenticated');
        }

        try {
            const startTime = new Date(suggestedTime);
            const endTime = new Date(startTime.getTime() + duration * 60000);

            const response = await this.calendar.freebusy.query({
                resource: {
                    timeMin: startTime.toISOString(),
                    timeMax: endTime.toISOString(),
                    items: [{ id: 'primary' }]
                }
            });

            const busyTimes = response.data.calendars.primary.busy || [];
            return busyTimes.length === 0; // Available if no busy times

        } catch (error) {
            console.error('[CalendarService] Error checking availability:', error);
            return false;
        }
    }

    /**
     * Find alternative times if suggested time is busy
     */
    async findAlternativeTimes(suggestedTime, duration = 60, maxAlternatives = 3) {
        if (!this.isReady()) {
            throw new Error('Calendar service not authenticated');
        }

        try {
            const alternatives = [];
            const baseTime = new Date(suggestedTime);
            
            // Check next 7 days for alternatives
            for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
                for (let hourOffset = 0; hourOffset < 8; hourOffset += 2) {
                    const alternativeTime = new Date(baseTime);
                    alternativeTime.setDate(alternativeTime.getDate() + dayOffset);
                    alternativeTime.setHours(9 + hourOffset, 0, 0, 0); // 9am, 11am, 1pm, 3pm, 5pm
                    
                    const isAvailable = await this.checkAvailability(alternativeTime, duration);
                    if (isAvailable) {
                        alternatives.push(alternativeTime.toISOString());
                        if (alternatives.length >= maxAlternatives) {
                            break;
                        }
                    }
                }
                if (alternatives.length >= maxAlternatives) {
                    break;
                }
            }

            return alternatives;

        } catch (error) {
            console.error('[CalendarService] Error finding alternative times:', error);
            return [];
        }
    }

    /**
     * Create a calendar event
     */
    async createEvent(eventData) {
        if (!this.isReady()) {
            throw new Error('Calendar service not authenticated');
        }

        try {
            const event = {
                summary: eventData.title,
                description: eventData.description || '',
                start: {
                    dateTime: eventData.startTime,
                    timeZone: 'UTC'
                },
                end: {
                    dateTime: eventData.endTime,
                    timeZone: 'UTC'
                },
                attendees: eventData.attendees || [],
                location: eventData.location || '',
                reminders: {
                    useDefault: false,
                    overrides: [
                        { method: 'email', minutes: 24 * 60 },
                        { method: 'popup', minutes: 10 }
                    ]
                }
            };

            const response = await this.calendar.events.insert({
                calendarId: 'primary',
                resource: event
            });

            // Store in local database
            await crmRepository.createCalendarEvent({
                googleEventId: response.data.id,
                title: eventData.title,
                description: eventData.description,
                startTime: new Date(eventData.startTime).getTime(),
                endTime: new Date(eventData.endTime).getTime(),
                attendees: eventData.attendees,
                location: eventData.location,
                status: 'confirmed'
            });

            console.log('[CalendarService] Event created:', response.data.id);
            return response.data;

        } catch (error) {
            console.error('[CalendarService] Error creating event:', error);
            throw error;
        }
    }

    /**
     * Get upcoming events
     */
    async getUpcomingEvents(days = 7) {
        if (!this.isReady()) {
            throw new Error('Calendar service not authenticated');
        }

        try {
            const now = new Date();
            const future = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

            const response = await this.calendar.events.list({
                calendarId: 'primary',
                timeMin: now.toISOString(),
                timeMax: future.toISOString(),
                maxResults: 50,
                singleEvents: true,
                orderBy: 'startTime'
            });

            return response.data.items || [];

        } catch (error) {
            console.error('[CalendarService] Error getting upcoming events:', error);
            return [];
        }
    }

    /**
     * Process meeting suggestion and create calendar event
     */
    async processMeetingSuggestion(meetingSuggestion) {
        try {
            const { conversationId, contactId, suggestedTitle, suggestedTime, durationMinutes, context } = meetingSuggestion;
            
            // Check if time is available
            const isAvailable = await this.checkAvailability(suggestedTime, durationMinutes);
            
            if (!isAvailable) {
                // Find alternative times
                const alternatives = await this.findAlternativeTimes(suggestedTime, durationMinutes);
                
                // Create meeting suggestion with alternatives
                await crmRepository.createMeetingSuggestion({
                    conversationId,
                    contactId,
                    suggestedTitle,
                    suggestedTime,
                    durationMinutes,
                    context: `${context}\n\nOriginal time unavailable. Alternative times: ${alternatives.join(', ')}`
                });
                
                return {
                    success: false,
                    message: 'Suggested time is busy',
                    alternatives
                };
            }

            // Create the event
            const startTime = new Date(suggestedTime);
            const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
            
            const eventData = {
                title: suggestedTitle,
                description: context,
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                attendees: [] // Would be populated from contact info
            };

            const event = await this.createEvent(eventData);
            
            // Update meeting suggestion status
            await crmRepository.updateMeetingSuggestion(meetingSuggestion.id, {
                status: 'accepted'
            });

            return {
                success: true,
                event,
                message: 'Meeting scheduled successfully'
            };

        } catch (error) {
            console.error('[CalendarService] Error processing meeting suggestion:', error);
            throw error;
        }
    }

    /**
     * Get meeting context for upcoming meetings
     */
    async getMeetingContext(eventId) {
        try {
            // Get the calendar event
            const response = await this.calendar.events.get({
                calendarId: 'primary',
                eventId: eventId
            });

            const event = response.data;
            
            // Find related conversations/contacts
            const conversations = await crmRepository.getAllActiveConversations();
            const relatedConversations = conversations.filter(conv => {
                // Match attendees with contacts
                const attendees = event.attendees || [];
                return attendees.some(attendee => 
                    attendee.email && conv.contact_email === attendee.email
                );
            });

            // Get recent conversation history
            const context = [];
            for (const conv of relatedConversations.slice(0, 3)) {
                const messages = await crmRepository.getMessagesByConversationId(conv.id, 5);
                context.push({
                    contact: conv.contact_name,
                    platform: conv.platform,
                    recentMessages: messages.slice(0, 3)
                });
            }

            return {
                event,
                relatedConversations: context
            };

        } catch (error) {
            console.error('[CalendarService] Error getting meeting context:', error);
            return null;
        }
    }
}

module.exports = new CalendarService();
