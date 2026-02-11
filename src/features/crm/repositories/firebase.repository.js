const { v4: uuidv4 } = require('uuid');
const { createEncryptedConverter } = require('../../common/repositories/firestoreConverter');
const firebaseClient = require('../../common/services/firebaseClient');

/**
 * Firebase implementation of CRM repository
 * Handles all CRM-related data operations for cloud storage with encryption
 */
class FirebaseCRMRepository {
    constructor() {
        this.db = firebaseClient.getFirestore();
        
        // Create encrypted converters for sensitive data
        this.contactConverter = createEncryptedConverter([
            'name', 'email', 'phone', 'notes', 'tags'
        ]);
        
        this.conversationConverter = createEncryptedConverter([
            'subject'
        ]);
        
        this.messageConverter = createEncryptedConverter([
            'content'
        ]);
        
        this.pendingReplyConverter = createEncryptedConverter([
            'suggested_reply', 'context_summary'
        ]);
        
        this.calendarEventConverter = createEncryptedConverter([
            'title', 'description', 'location', 'attendees'
        ]);
        
        this.meetingSuggestionConverter = createEncryptedConverter([
            'suggested_title', 'context'
        ]);
    }

    // Contact Management
    async createContact(uid, contactData) {
        const contactId = uuidv4();
        const now = Date.now();
        
        const contact = {
            id: contactId,
            name: contactData.name,
            email: contactData.email || null,
            phone: contactData.phone || null,
            platform: contactData.platform,
            platform_id: contactData.platformId || null,
            importance_score: contactData.importanceScore || 5,
            last_contact_at: null,
            total_messages: 0,
            response_time_avg: null,
            tags: contactData.tags || [],
            notes: contactData.notes || null,
            created_at: now,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('contacts').doc(contactId);
        
        await docRef.withConverter(this.contactConverter).set(contact);
        
        return { id: contactId, ...contactData };
    }

    async getContactById(uid, contactId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('contacts').doc(contactId);
        
        const doc = await docRef.withConverter(this.contactConverter).get();
        return doc.exists ? { id: doc.id, ...doc.data() } : null;
    }

    async getContactByPlatformId(uid, platform, platformId) {
        const query = this.db.collection('users').doc(uid)
            .collection('contacts')
            .where('platform', '==', platform)
            .where('platform_id', '==', platformId)
            .limit(1);
        
        const snapshot = await query.withConverter(this.contactConverter).get();
        
        if (snapshot.empty) return null;
        
        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() };
    }

    async updateContact(uid, contactId, updateData) {
        const now = Date.now();
        const updateFields = {
            ...updateData,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('contacts').doc(contactId);
        
        await docRef.withConverter(this.contactConverter).update(updateFields);
        
        return { id: contactId, ...updateData };
    }

    async getAllContacts(uid) {
        const query = this.db.collection('users').doc(uid)
            .collection('contacts')
            .orderBy('last_contact_at', 'desc')
            .orderBy('created_at', 'desc');
        
        const snapshot = await query.withConverter(this.contactConverter).get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    }

    async deleteContact(uid, contactId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('contacts').doc(contactId);
        
        await docRef.delete();
        return true;
    }

    // Conversation Management
    async createConversation(uid, conversationData) {
        const conversationId = uuidv4();
        const now = Date.now();
        
        const conversation = {
            id: conversationId,
            contact_id: conversationData.contactId,
            platform: conversationData.platform,
            subject: conversationData.subject || null,
            last_message_at: now,
            last_reply_at: null,
            message_count: 0,
            status: 'active',
            priority: conversationData.priority || 'normal',
            created_at: now,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('conversations').doc(conversationId);
        
        await docRef.withConverter(this.conversationConverter).set(conversation);
        
        return { id: conversationId, ...conversationData };
    }

    async getConversationById(uid, conversationId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('conversations').doc(conversationId);
        
        const doc = await docRef.withConverter(this.conversationConverter).get();
        return doc.exists ? { id: doc.id, ...doc.data() } : null;
    }

    async getConversationsByContactId(uid, contactId) {
        const query = this.db.collection('users').doc(uid)
            .collection('conversations')
            .where('contact_id', '==', contactId)
            .orderBy('last_message_at', 'desc');
        
        const snapshot = await query.withConverter(this.conversationConverter).get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    }

    async updateConversation(uid, conversationId, updateData) {
        const now = Date.now();
        const updateFields = {
            ...updateData,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('conversations').doc(conversationId);
        
        await docRef.withConverter(this.conversationConverter).update(updateFields);
        
        return { id: conversationId, ...updateData };
    }

    async getAllActiveConversations(uid) {
        const query = this.db.collection('users').doc(uid)
            .collection('conversations')
            .where('status', '==', 'active')
            .orderBy('last_message_at', 'desc');
        
        const snapshot = await query.withConverter(this.conversationConverter).get();
        
        // Get contact information for each conversation
        const conversations = await Promise.all(
            snapshot.docs.map(async (doc) => {
                const conversationData = doc.data();
                const contact = await this.getContactById(uid, conversationData.contact_id);
                
                return {
                    id: doc.id,
                    ...conversationData,
                    contact_name: contact?.name || 'Unknown',
                    contact_email: contact?.email || null,
                    importance_score: contact?.importance_score || 5
                };
            })
        );
        
        return conversations;
    }

    // Message Management
    async addMessage(uid, messageData) {
        const messageId = uuidv4();
        const now = Date.now();
        
        const message = {
            id: messageId,
            conversation_id: messageData.conversationId,
            contact_id: messageData.contactId,
            sender: messageData.sender,
            content: messageData.content,
            timestamp: messageData.timestamp || now,
            is_read: messageData.isRead || false,
            is_replied: messageData.isReplied || false,
            platform_message_id: messageData.platformMessageId || null,
            created_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('messages').doc(messageId);
        
        await docRef.withConverter(this.messageConverter).set(message);
        
        // Update conversation stats
        await this.updateConversationStats(uid, messageData.conversationId);
        
        return { id: messageId, ...messageData };
    }

    async getMessagesByConversationId(uid, conversationId, limit = 50) {
        const query = this.db.collection('users').doc(uid)
            .collection('messages')
            .where('conversation_id', '==', conversationId)
            .orderBy('timestamp', 'desc')
            .limit(limit);
        
        const snapshot = await query.withConverter(this.messageConverter).get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    }

    async markMessageAsRead(uid, messageId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('messages').doc(messageId);
        
        await docRef.update({ is_read: true });
        return true;
    }

    async markMessageAsReplied(uid, messageId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('messages').doc(messageId);
        
        await docRef.update({ is_replied: true });
        return true;
    }

    async updateConversationStats(uid, conversationId) {
        // Get message count and latest timestamps
        const messagesQuery = this.db.collection('users').doc(uid)
            .collection('messages')
            .where('conversation_id', '==', conversationId)
            .orderBy('timestamp', 'desc');
        
        const messagesSnapshot = await messagesQuery.get();
        
        const messageCount = messagesSnapshot.size;
        const lastMessageAt = messagesSnapshot.docs[0]?.data().timestamp || null;
        
        // Get last reply timestamp
        const repliesQuery = this.db.collection('users').doc(uid)
            .collection('messages')
            .where('conversation_id', '==', conversationId)
            .where('sender', '==', 'user')
            .orderBy('timestamp', 'desc')
            .limit(1);
        
        const repliesSnapshot = await repliesQuery.get();
        const lastReplyAt = repliesSnapshot.docs[0]?.data().timestamp || null;
        
        // Update conversation
        const conversationRef = this.db.collection('users').doc(uid)
            .collection('conversations').doc(conversationId);
        
        await conversationRef.update({
            message_count: messageCount,
            last_message_at: lastMessageAt,
            last_reply_at: lastReplyAt,
            updated_at: Date.now()
        });
    }

    // Pending Replies Management
    async addPendingReply(uid, pendingReplyData) {
        const pendingReplyId = uuidv4();
        const now = Date.now();
        
        const pendingReply = {
            id: pendingReplyId,
            conversation_id: pendingReplyData.conversationId,
            contact_id: pendingReplyData.contactId,
            message_id: pendingReplyData.messageId,
            priority_score: pendingReplyData.priorityScore || 5,
            urgency_level: pendingReplyData.urgencyLevel || 'normal',
            suggested_reply: pendingReplyData.suggestedReply || null,
            context_summary: pendingReplyData.contextSummary || null,
            detected_at: now,
            reminder_sent: false,
            created_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('pending_replies').doc(pendingReplyId);
        
        await docRef.withConverter(this.pendingReplyConverter).set(pendingReply);
        
        return { id: pendingReplyId, ...pendingReplyData };
    }

    async getPendingReplies(uid, limit = 20) {
        const query = this.db.collection('users').doc(uid)
            .collection('pending_replies')
            .orderBy('priority_score', 'desc')
            .orderBy('detected_at', 'asc')
            .limit(limit);
        
        const snapshot = await query.withConverter(this.pendingReplyConverter).get();
        
        // Get contact and conversation information
        const pendingReplies = await Promise.all(
            snapshot.docs.map(async (doc) => {
                const pendingReplyData = doc.data();
                const contact = await this.getContactById(uid, pendingReplyData.contact_id);
                const conversation = await this.getConversationById(uid, pendingReplyData.conversation_id);
                
                return {
                    id: doc.id,
                    ...pendingReplyData,
                    contact_name: contact?.name || 'Unknown',
                    platform: contact?.platform || 'unknown',
                    importance_score: contact?.importance_score || 5,
                    conversation_subject: conversation?.subject || null
                };
            })
        );
        
        return pendingReplies;
    }

    async updatePendingReply(uid, pendingReplyId, updateData) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('pending_replies').doc(pendingReplyId);
        
        await docRef.withConverter(this.pendingReplyConverter).update(updateData);
        
        return { id: pendingReplyId, ...updateData };
    }

    async deletePendingReply(uid, pendingReplyId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('pending_replies').doc(pendingReplyId);
        
        await docRef.delete();
        return true;
    }

    // Calendar Events Management
    async createCalendarEvent(uid, eventData) {
        const eventId = uuidv4();
        const now = Date.now();
        
        const event = {
            id: eventId,
            google_event_id: eventData.googleEventId || null,
            title: eventData.title,
            description: eventData.description || null,
            start_time: eventData.startTime,
            end_time: eventData.endTime,
            attendees: eventData.attendees || [],
            location: eventData.location || null,
            status: eventData.status || 'confirmed',
            created_at: now,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('calendar_events').doc(eventId);
        
        await docRef.withConverter(this.calendarEventConverter).set(event);
        
        return { id: eventId, ...eventData };
    }

    async getCalendarEvents(uid, startTime, endTime) {
        const query = this.db.collection('users').doc(uid)
            .collection('calendar_events')
            .where('start_time', '>=', startTime)
            .where('end_time', '<=', endTime)
            .orderBy('start_time', 'asc');
        
        const snapshot = await query.withConverter(this.calendarEventConverter).get();
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    }

    async updateCalendarEvent(uid, eventId, updateData) {
        const now = Date.now();
        const updateFields = {
            ...updateData,
            updated_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('calendar_events').doc(eventId);
        
        await docRef.withConverter(this.calendarEventConverter).update(updateFields);
        
        return { id: eventId, ...updateData };
    }

    async deleteCalendarEvent(uid, eventId) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('calendar_events').doc(eventId);
        
        await docRef.delete();
        return true;
    }

    // Meeting Suggestions Management
    async createMeetingSuggestion(uid, suggestionData) {
        const suggestionId = uuidv4();
        const now = Date.now();
        
        const suggestion = {
            id: suggestionId,
            conversation_id: suggestionData.conversationId,
            contact_id: suggestionData.contactId,
            suggested_title: suggestionData.suggestedTitle,
            suggested_time: suggestionData.suggestedTime,
            duration_minutes: suggestionData.durationMinutes || 60,
            context: suggestionData.context || null,
            status: 'pending',
            created_at: now
        };

        const docRef = this.db.collection('users').doc(uid)
            .collection('meeting_suggestions').doc(suggestionId);
        
        await docRef.withConverter(this.meetingSuggestionConverter).set(suggestion);
        
        return { id: suggestionId, ...suggestionData };
    }

    async getMeetingSuggestions(uid, limit = 10) {
        const query = this.db.collection('users').doc(uid)
            .collection('meeting_suggestions')
            .where('status', '==', 'pending')
            .orderBy('suggested_time', 'asc')
            .limit(limit);
        
        const snapshot = await query.withConverter(this.meetingSuggestionConverter).get();
        
        // Get contact and conversation information
        const suggestions = await Promise.all(
            snapshot.docs.map(async (doc) => {
                const suggestionData = doc.data();
                const contact = await this.getContactById(uid, suggestionData.contact_id);
                const conversation = await this.getConversationById(uid, suggestionData.conversation_id);
                
                return {
                    id: doc.id,
                    ...suggestionData,
                    contact_name: contact?.name || 'Unknown',
                    platform: contact?.platform || 'unknown',
                    conversation_subject: conversation?.subject || null
                };
            })
        );
        
        return suggestions;
    }

    async updateMeetingSuggestion(uid, suggestionId, updateData) {
        const docRef = this.db.collection('users').doc(uid)
            .collection('meeting_suggestions').doc(suggestionId);
        
        await docRef.withConverter(this.meetingSuggestionConverter).update(updateData);
        
        return { id: suggestionId, ...updateData };
    }
}

module.exports = new FirebaseCRMRepository();
