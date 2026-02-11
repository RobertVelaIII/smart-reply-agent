const { v4: uuidv4 } = require('uuid');
const sqliteClient = require('../../common/services/sqliteClient');

/**
 * SQLite implementation of CRM repository
 * Handles all CRM-related data operations for local storage
 */
class SQLiteCRMRepository {
    constructor() {
        this.db = sqliteClient.getDatabase();
    }

    // Contact Management
    async createContact(uid, contactData) {
        const contactId = uuidv4();
        const now = Date.now();
        
        const contact = {
            id: contactId,
            uid,
            name: contactData.name,
            email: contactData.email || null,
            phone: contactData.phone || null,
            platform: contactData.platform,
            platform_id: contactData.platformId || null,
            importance_score: contactData.importanceScore || 5,
            last_contact_at: null,
            total_messages: 0,
            response_time_avg: null,
            tags: contactData.tags ? JSON.stringify(contactData.tags) : null,
            notes: contactData.notes || null,
            created_at: now,
            updated_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO contacts (
                id, uid, name, email, phone, platform, platform_id, importance_score,
                last_contact_at, total_messages, response_time_avg, tags, notes,
                created_at, updated_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            contact.id, contact.uid, contact.name, contact.email, contact.phone,
            contact.platform, contact.platform_id, contact.importance_score,
            contact.last_contact_at, contact.total_messages, contact.response_time_avg,
            contact.tags, contact.notes, contact.created_at, contact.updated_at, contact.sync_state
        );

        return { id: contactId, ...contactData };
    }

    async getContactById(uid, contactId) {
        const stmt = this.db.prepare('SELECT * FROM contacts WHERE id = ? AND uid = ?');
        const contact = stmt.get(contactId, uid);
        
        if (contact) {
            contact.tags = contact.tags ? JSON.parse(contact.tags) : [];
        }
        
        return contact;
    }

    async getContactByPlatformId(uid, platform, platformId) {
        const stmt = this.db.prepare('SELECT * FROM contacts WHERE platform = ? AND platform_id = ? AND uid = ?');
        const contact = stmt.get(platform, platformId, uid);
        
        if (contact) {
            contact.tags = contact.tags ? JSON.parse(contact.tags) : [];
        }
        
        return contact;
    }

    async updateContact(uid, contactId, updateData) {
        const now = Date.now();
        const fields = [];
        const values = [];

        Object.keys(updateData).forEach(key => {
            if (key === 'tags' && Array.isArray(updateData[key])) {
                fields.push(`${key} = ?`);
                values.push(JSON.stringify(updateData[key]));
            } else if (updateData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        });

        if (fields.length === 0) return null;

        fields.push('updated_at = ?');
        values.push(now);
        values.push(contactId, uid);

        const stmt = this.db.prepare(`
            UPDATE contacts SET ${fields.join(', ')} WHERE id = ? AND uid = ?
        `);

        const result = stmt.run(...values);
        return result.changes > 0 ? { id: contactId, ...updateData } : null;
    }

    async getAllContacts(uid) {
        const stmt = this.db.prepare('SELECT * FROM contacts WHERE uid = ? ORDER BY last_contact_at DESC, created_at DESC');
        const contacts = stmt.all(uid);
        
        return contacts.map(contact => ({
            ...contact,
            tags: contact.tags ? JSON.parse(contact.tags) : []
        }));
    }

    async deleteContact(uid, contactId) {
        const stmt = this.db.prepare('DELETE FROM contacts WHERE id = ? AND uid = ?');
        const result = stmt.run(contactId, uid);
        return result.changes > 0;
    }

    // Conversation Management
    async createConversation(uid, conversationData) {
        const conversationId = uuidv4();
        const now = Date.now();
        
        const conversation = {
            id: conversationId,
            uid,
            contact_id: conversationData.contactId,
            platform: conversationData.platform,
            subject: conversationData.subject || null,
            last_message_at: now,
            last_reply_at: null,
            message_count: 0,
            status: 'active',
            priority: conversationData.priority || 'normal',
            created_at: now,
            updated_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO conversations (
                id, uid, contact_id, platform, subject, last_message_at,
                last_reply_at, message_count, status, priority, created_at, updated_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            conversation.id, conversation.uid, conversation.contact_id, conversation.platform,
            conversation.subject, conversation.last_message_at, conversation.last_reply_at,
            conversation.message_count, conversation.status, conversation.priority,
            conversation.created_at, conversation.updated_at, conversation.sync_state
        );

        return { id: conversationId, ...conversationData };
    }

    async getConversationById(uid, conversationId) {
        const stmt = this.db.prepare('SELECT * FROM conversations WHERE id = ? AND uid = ?');
        return stmt.get(conversationId, uid);
    }

    async getConversationsByContactId(uid, contactId) {
        const stmt = this.db.prepare('SELECT * FROM conversations WHERE contact_id = ? AND uid = ? ORDER BY last_message_at DESC');
        return stmt.all(contactId, uid);
    }

    async updateConversation(uid, conversationId, updateData) {
        const now = Date.now();
        const fields = [];
        const values = [];

        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        });

        if (fields.length === 0) return null;

        fields.push('updated_at = ?');
        values.push(now);
        values.push(conversationId, uid);

        const stmt = this.db.prepare(`
            UPDATE conversations SET ${fields.join(', ')} WHERE id = ? AND uid = ?
        `);

        const result = stmt.run(...values);
        return result.changes > 0 ? { id: conversationId, ...updateData } : null;
    }

    async getAllActiveConversations(uid) {
        const stmt = this.db.prepare(`
            SELECT c.*, ct.name as contact_name, ct.email as contact_email, ct.importance_score
            FROM conversations c
            JOIN contacts ct ON c.contact_id = ct.id
            WHERE c.uid = ? AND c.status = 'active'
            ORDER BY c.last_message_at DESC
        `);
        return stmt.all(uid);
    }

    // Message Management
    async addMessage(uid, messageData) {
        const messageId = uuidv4();
        const now = Date.now();
        
        const message = {
            id: messageId,
            uid,
            conversation_id: messageData.conversationId,
            contact_id: messageData.contactId,
            sender: messageData.sender,
            content: messageData.content,
            timestamp: messageData.timestamp || now,
            is_read: messageData.isRead || 0,
            is_replied: messageData.isReplied || 0,
            platform_message_id: messageData.platformMessageId || null,
            created_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO messages (
                id, uid, conversation_id, contact_id, sender, content, timestamp,
                is_read, is_replied, platform_message_id, created_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            message.id, message.uid, message.conversation_id, message.contact_id,
            message.sender, message.content, message.timestamp, message.is_read,
            message.is_replied, message.platform_message_id, message.created_at, message.sync_state
        );

        // Update conversation stats
        await this.updateConversationStats(uid, messageData.conversationId);

        return { id: messageId, ...messageData };
    }

    async getMessagesByConversationId(uid, conversationId, limit = 50) {
        const stmt = this.db.prepare(`
            SELECT * FROM messages 
            WHERE conversation_id = ? AND uid = ? 
            ORDER BY timestamp DESC 
            LIMIT ?
        `);
        return stmt.all(conversationId, uid, limit);
    }

    async markMessageAsRead(uid, messageId) {
        const stmt = this.db.prepare('UPDATE messages SET is_read = 1 WHERE id = ? AND uid = ?');
        const result = stmt.run(messageId, uid);
        return result.changes > 0;
    }

    async markMessageAsReplied(uid, messageId) {
        const stmt = this.db.prepare('UPDATE messages SET is_replied = 1 WHERE id = ? AND uid = ?');
        const result = stmt.run(messageId, uid);
        return result.changes > 0;
    }

    async updateConversationStats(uid, conversationId) {
        const stmt = this.db.prepare(`
            UPDATE conversations SET 
                message_count = (SELECT COUNT(*) FROM messages WHERE conversation_id = ? AND uid = ?),
                last_message_at = (SELECT MAX(timestamp) FROM messages WHERE conversation_id = ? AND uid = ?),
                last_reply_at = (SELECT MAX(timestamp) FROM messages WHERE conversation_id = ? AND uid = ? AND sender = 'user')
            WHERE id = ? AND uid = ?
        `);
        stmt.run(conversationId, uid, conversationId, uid, conversationId, uid, conversationId, uid);
    }

    // Pending Replies Management
    async addPendingReply(uid, pendingReplyData) {
        const pendingReplyId = uuidv4();
        const now = Date.now();
        
        const pendingReply = {
            id: pendingReplyId,
            uid,
            conversation_id: pendingReplyData.conversationId,
            contact_id: pendingReplyData.contactId,
            message_id: pendingReplyData.messageId,
            priority_score: pendingReplyData.priorityScore || 5,
            urgency_level: pendingReplyData.urgencyLevel || 'normal',
            suggested_reply: pendingReplyData.suggestedReply || null,
            context_summary: pendingReplyData.contextSummary || null,
            detected_at: now,
            reminder_sent: 0,
            created_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO pending_replies (
                id, uid, conversation_id, contact_id, message_id, priority_score,
                urgency_level, suggested_reply, context_summary, detected_at,
                reminder_sent, created_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            pendingReply.id, pendingReply.uid, pendingReply.conversation_id, pendingReply.contact_id,
            pendingReply.message_id, pendingReply.priority_score, pendingReply.urgency_level,
            pendingReply.suggested_reply, pendingReply.context_summary, pendingReply.detected_at,
            pendingReply.reminder_sent, pendingReply.created_at, pendingReply.sync_state
        );

        return { id: pendingReplyId, ...pendingReplyData };
    }

    async getPendingReplies(uid, limit = 20) {
        const stmt = this.db.prepare(`
            SELECT pr.*, c.name as contact_name, c.platform, c.importance_score,
                   conv.subject as conversation_subject
            FROM pending_replies pr
            JOIN contacts c ON pr.contact_id = c.id
            JOIN conversations conv ON pr.conversation_id = conv.id
            WHERE pr.uid = ?
            ORDER BY pr.priority_score DESC, pr.detected_at ASC
            LIMIT ?
        `);
        return stmt.all(uid, limit);
    }

    async updatePendingReply(uid, pendingReplyId, updateData) {
        const fields = [];
        const values = [];

        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        });

        if (fields.length === 0) return null;

        values.push(pendingReplyId, uid);

        const stmt = this.db.prepare(`
            UPDATE pending_replies SET ${fields.join(', ')} WHERE id = ? AND uid = ?
        `);

        const result = stmt.run(...values);
        return result.changes > 0 ? { id: pendingReplyId, ...updateData } : null;
    }

    async deletePendingReply(uid, pendingReplyId) {
        const stmt = this.db.prepare('DELETE FROM pending_replies WHERE id = ? AND uid = ?');
        const result = stmt.run(pendingReplyId, uid);
        return result.changes > 0;
    }

    // Calendar Events Management
    async createCalendarEvent(uid, eventData) {
        const eventId = uuidv4();
        const now = Date.now();
        
        const event = {
            id: eventId,
            uid,
            google_event_id: eventData.googleEventId || null,
            title: eventData.title,
            description: eventData.description || null,
            start_time: eventData.startTime,
            end_time: eventData.endTime,
            attendees: eventData.attendees ? JSON.stringify(eventData.attendees) : null,
            location: eventData.location || null,
            status: eventData.status || 'confirmed',
            created_at: now,
            updated_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO calendar_events (
                id, uid, google_event_id, title, description, start_time, end_time,
                attendees, location, status, created_at, updated_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            event.id, event.uid, event.google_event_id, event.title, event.description,
            event.start_time, event.end_time, event.attendees, event.location,
            event.status, event.created_at, event.updated_at, event.sync_state
        );

        return { id: eventId, ...eventData };
    }

    async getCalendarEvents(uid, startTime, endTime) {
        const stmt = this.db.prepare(`
            SELECT * FROM calendar_events 
            WHERE uid = ? AND start_time >= ? AND end_time <= ?
            ORDER BY start_time ASC
        `);
        const events = stmt.all(uid, startTime, endTime);
        
        return events.map(event => ({
            ...event,
            attendees: event.attendees ? JSON.parse(event.attendees) : []
        }));
    }

    async updateCalendarEvent(uid, eventId, updateData) {
        const now = Date.now();
        const fields = [];
        const values = [];

        Object.keys(updateData).forEach(key => {
            if (key === 'attendees' && Array.isArray(updateData[key])) {
                fields.push(`${key} = ?`);
                values.push(JSON.stringify(updateData[key]));
            } else if (updateData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        });

        if (fields.length === 0) return null;

        fields.push('updated_at = ?');
        values.push(now);
        values.push(eventId, uid);

        const stmt = this.db.prepare(`
            UPDATE calendar_events SET ${fields.join(', ')} WHERE id = ? AND uid = ?
        `);

        const result = stmt.run(...values);
        return result.changes > 0 ? { id: eventId, ...updateData } : null;
    }

    async deleteCalendarEvent(uid, eventId) {
        const stmt = this.db.prepare('DELETE FROM calendar_events WHERE id = ? AND uid = ?');
        const result = stmt.run(eventId, uid);
        return result.changes > 0;
    }

    // Meeting Suggestions Management
    async createMeetingSuggestion(uid, suggestionData) {
        const suggestionId = uuidv4();
        const now = Date.now();
        
        const suggestion = {
            id: suggestionId,
            uid,
            conversation_id: suggestionData.conversationId,
            contact_id: suggestionData.contactId,
            suggested_title: suggestionData.suggestedTitle,
            suggested_time: suggestionData.suggestedTime,
            duration_minutes: suggestionData.durationMinutes || 60,
            context: suggestionData.context || null,
            status: 'pending',
            created_at: now,
            sync_state: 'clean'
        };

        const stmt = this.db.prepare(`
            INSERT INTO meeting_suggestions (
                id, uid, conversation_id, contact_id, suggested_title, suggested_time,
                duration_minutes, context, status, created_at, sync_state
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            suggestion.id, suggestion.uid, suggestion.conversation_id, suggestion.contact_id,
            suggestion.suggested_title, suggestion.suggested_time, suggestion.duration_minutes,
            suggestion.context, suggestion.status, suggestion.created_at, suggestion.sync_state
        );

        return { id: suggestionId, ...suggestionData };
    }

    async getMeetingSuggestions(uid, limit = 10) {
        const stmt = this.db.prepare(`
            SELECT ms.*, c.name as contact_name, c.platform, conv.subject as conversation_subject
            FROM meeting_suggestions ms
            JOIN contacts c ON ms.contact_id = c.id
            JOIN conversations conv ON ms.conversation_id = conv.id
            WHERE ms.uid = ? AND ms.status = 'pending'
            ORDER BY ms.suggested_time ASC
            LIMIT ?
        `);
        return stmt.all(uid, limit);
    }

    async updateMeetingSuggestion(uid, suggestionId, updateData) {
        const fields = [];
        const values = [];

        Object.keys(updateData).forEach(key => {
            if (updateData[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updateData[key]);
            }
        });

        if (fields.length === 0) return null;

        values.push(suggestionId, uid);

        const stmt = this.db.prepare(`
            UPDATE meeting_suggestions SET ${fields.join(', ')} WHERE id = ? AND uid = ?
        `);

        const result = stmt.run(...values);
        return result.changes > 0 ? { id: suggestionId, ...updateData } : null;
    }
}

module.exports = new SQLiteCRMRepository();
