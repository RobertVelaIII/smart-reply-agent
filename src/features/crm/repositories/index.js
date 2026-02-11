const authService = require('../../common/services/authService');
const sqliteRepository = require('./sqlite.repository');
const firebaseRepository = require('./firebase.repository');

/**
 * Repository factory for CRM data access
 * Automatically selects between SQLite (local) and Firebase (cloud) based on user authentication
 */
class CRMRepositoryFactory {
    constructor() {
        this.sqliteRepo = sqliteRepository;
        this.firebaseRepo = firebaseRepository;
    }

    /**
     * Get the appropriate repository based on user authentication status
     */
    getRepository() {
        const currentUser = authService.getCurrentUser();
        return currentUser ? this.firebaseRepo : this.sqliteRepo;
    }

    /**
     * Get current user ID for data operations
     */
    getCurrentUserId() {
        return authService.getCurrentUserId();
    }
}

const factory = new CRMRepositoryFactory();

// Contact Management
async function createContact(contactData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.createContact(uid, contactData);
}

async function getContactById(contactId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getContactById(uid, contactId);
}

async function getContactByPlatformId(platform, platformId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getContactByPlatformId(uid, platform, platformId);
}

async function updateContact(contactId, updateData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.updateContact(uid, contactId, updateData);
}

async function getAllContacts() {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getAllContacts(uid);
}

async function deleteContact(contactId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.deleteContact(uid, contactId);
}

// Conversation Management
async function createConversation(conversationData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.createConversation(uid, conversationData);
}

async function getConversationById(conversationId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getConversationById(uid, conversationId);
}

async function getConversationsByContactId(contactId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getConversationsByContactId(uid, contactId);
}

async function updateConversation(conversationId, updateData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.updateConversation(uid, conversationId, updateData);
}

async function getAllActiveConversations() {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getAllActiveConversations(uid);
}

// Message Management
async function addMessage(messageData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.addMessage(uid, messageData);
}

async function getMessagesByConversationId(conversationId, limit = 50) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getMessagesByConversationId(uid, conversationId, limit);
}

async function markMessageAsRead(messageId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.markMessageAsRead(uid, messageId);
}

async function markMessageAsReplied(messageId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.markMessageAsReplied(uid, messageId);
}

// Pending Replies Management
async function addPendingReply(pendingReplyData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.addPendingReply(uid, pendingReplyData);
}

async function getPendingReplies(limit = 20) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getPendingReplies(uid, limit);
}

async function updatePendingReply(pendingReplyId, updateData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.updatePendingReply(uid, pendingReplyId, updateData);
}

async function deletePendingReply(pendingReplyId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.deletePendingReply(uid, pendingReplyId);
}

// Calendar Events Management
async function createCalendarEvent(eventData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.createCalendarEvent(uid, eventData);
}

async function getCalendarEvents(startTime, endTime) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getCalendarEvents(uid, startTime, endTime);
}

async function updateCalendarEvent(eventId, updateData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.updateCalendarEvent(uid, eventId, updateData);
}

async function deleteCalendarEvent(eventId) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.deleteCalendarEvent(uid, eventId);
}

// Meeting Suggestions Management
async function createMeetingSuggestion(suggestionData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.createMeetingSuggestion(uid, suggestionData);
}

async function getMeetingSuggestions(limit = 10) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.getMeetingSuggestions(uid, limit);
}

async function updateMeetingSuggestion(suggestionId, updateData) {
    const repo = factory.getRepository();
    const uid = factory.getCurrentUserId();
    return await repo.updateMeetingSuggestion(uid, suggestionId, updateData);
}

module.exports = {
    // Contact Management
    createContact,
    getContactById,
    getContactByPlatformId,
    updateContact,
    getAllContacts,
    deleteContact,
    
    // Conversation Management
    createConversation,
    getConversationById,
    getConversationsByContactId,
    updateConversation,
    getAllActiveConversations,
    
    // Message Management
    addMessage,
    getMessagesByConversationId,
    markMessageAsRead,
    markMessageAsReplied,
    
    // Pending Replies Management
    addPendingReply,
    getPendingReplies,
    updatePendingReply,
    deletePendingReply,
    
    // Calendar Events Management
    createCalendarEvent,
    getCalendarEvents,
    updateCalendarEvent,
    deleteCalendarEvent,
    
    // Meeting Suggestions Management
    createMeetingSuggestion,
    getMeetingSuggestions,
    updateMeetingSuggestion
};
