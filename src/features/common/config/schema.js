const LATEST_SCHEMA = {
    users: {
        columns: [
            { name: 'uid', type: 'TEXT PRIMARY KEY' },
            { name: 'display_name', type: 'TEXT NOT NULL' },
            { name: 'email', type: 'TEXT NOT NULL' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'auto_update_enabled', type: 'INTEGER DEFAULT 1' },
            { name: 'has_migrated_to_firebase', type: 'INTEGER DEFAULT 0' }
        ]
    },
    sessions: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'title', type: 'TEXT' },
            { name: 'session_type', type: 'TEXT DEFAULT \'ask\'' },
            { name: 'started_at', type: 'INTEGER' },
            { name: 'ended_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' },
            { name: 'updated_at', type: 'INTEGER' }
        ]
    },
    transcripts: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'session_id', type: 'TEXT NOT NULL' },
            { name: 'start_at', type: 'INTEGER' },
            { name: 'end_at', type: 'INTEGER' },
            { name: 'speaker', type: 'TEXT' },
            { name: 'text', type: 'TEXT' },
            { name: 'lang', type: 'TEXT' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    ai_messages: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'session_id', type: 'TEXT NOT NULL' },
            { name: 'sent_at', type: 'INTEGER' },
            { name: 'role', type: 'TEXT' },
            { name: 'content', type: 'TEXT' },
            { name: 'tokens', type: 'INTEGER' },
            { name: 'model', type: 'TEXT' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    summaries: {
        columns: [
            { name: 'session_id', type: 'TEXT PRIMARY KEY' },
            { name: 'generated_at', type: 'INTEGER' },
            { name: 'model', type: 'TEXT' },
            { name: 'text', type: 'TEXT' },
            { name: 'tldr', type: 'TEXT' },
            { name: 'bullet_json', type: 'TEXT' },
            { name: 'action_json', type: 'TEXT' },
            { name: 'tokens_used', type: 'INTEGER' },
            { name: 'updated_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    prompt_presets: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'title', type: 'TEXT NOT NULL' },
            { name: 'prompt', type: 'TEXT NOT NULL' },
            { name: 'is_default', type: 'INTEGER NOT NULL' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    ollama_models: {
        columns: [
            { name: 'name', type: 'TEXT PRIMARY KEY' },
            { name: 'size', type: 'TEXT NOT NULL' },
            { name: 'installed', type: 'INTEGER DEFAULT 0' },
            { name: 'installing', type: 'INTEGER DEFAULT 0' }
        ]
    },
    whisper_models: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'name', type: 'TEXT NOT NULL' },
            { name: 'size', type: 'TEXT NOT NULL' },
            { name: 'installed', type: 'INTEGER DEFAULT 0' },
            { name: 'installing', type: 'INTEGER DEFAULT 0' }
        ]
    },
    provider_settings: {
        columns: [
            { name: 'provider', type: 'TEXT NOT NULL' },
            { name: 'api_key', type: 'TEXT' },
            { name: 'selected_llm_model', type: 'TEXT' },
            { name: 'selected_stt_model', type: 'TEXT' },
            { name: 'is_active_llm', type: 'INTEGER DEFAULT 0' },
            { name: 'is_active_stt', type: 'INTEGER DEFAULT 0' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'updated_at', type: 'INTEGER' }
        ],
        constraints: ['PRIMARY KEY (provider)']
    },
    shortcuts: {
        columns: [
            { name: 'action', type: 'TEXT PRIMARY KEY' },
            { name: 'accelerator', type: 'TEXT NOT NULL' },
            { name: 'created_at', type: 'INTEGER' }
        ]
    },
    permissions: {
        columns: [
            { name: 'uid', type: 'TEXT PRIMARY KEY' },
            { name: 'keychain_completed', type: 'INTEGER DEFAULT 0' }
        ]
    },
    // CRM and Contact Management Tables
    contacts: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'name', type: 'TEXT NOT NULL' },
            { name: 'email', type: 'TEXT' },
            { name: 'phone', type: 'TEXT' },
            { name: 'platform', type: 'TEXT NOT NULL' }, // gmail, discord, slack, wechat, etc.
            { name: 'platform_id', type: 'TEXT' }, // platform-specific identifier
            { name: 'importance_score', type: 'INTEGER DEFAULT 5' }, // 1-10 scale
            { name: 'last_contact_at', type: 'INTEGER' },
            { name: 'total_messages', type: 'INTEGER DEFAULT 0' },
            { name: 'response_time_avg', type: 'INTEGER' }, // average response time in minutes
            { name: 'tags', type: 'TEXT' }, // JSON array of tags
            { name: 'notes', type: 'TEXT' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'updated_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    conversations: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'contact_id', type: 'TEXT NOT NULL' },
            { name: 'platform', type: 'TEXT NOT NULL' },
            { name: 'subject', type: 'TEXT' },
            { name: 'last_message_at', type: 'INTEGER' },
            { name: 'last_reply_at', type: 'INTEGER' },
            { name: 'message_count', type: 'INTEGER DEFAULT 0' },
            { name: 'status', type: 'TEXT DEFAULT \'active\'' }, // active, archived, muted
            { name: 'priority', type: 'TEXT DEFAULT \'normal\'' }, // low, normal, high, urgent
            { name: 'created_at', type: 'INTEGER' },
            { name: 'updated_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    messages: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'conversation_id', type: 'TEXT NOT NULL' },
            { name: 'contact_id', type: 'TEXT NOT NULL' },
            { name: 'sender', type: 'TEXT NOT NULL' }, // 'user' or 'contact'
            { name: 'content', type: 'TEXT NOT NULL' },
            { name: 'timestamp', type: 'INTEGER NOT NULL' },
            { name: 'is_read', type: 'INTEGER DEFAULT 0' },
            { name: 'is_replied', type: 'INTEGER DEFAULT 0' },
            { name: 'platform_message_id', type: 'TEXT' }, // platform-specific message ID
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    pending_replies: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'conversation_id', type: 'TEXT NOT NULL' },
            { name: 'contact_id', type: 'TEXT NOT NULL' },
            { name: 'message_id', type: 'TEXT NOT NULL' },
            { name: 'priority_score', type: 'INTEGER DEFAULT 5' }, // calculated priority
            { name: 'urgency_level', type: 'TEXT DEFAULT \'normal\'' }, // low, normal, high, urgent
            { name: 'suggested_reply', type: 'TEXT' },
            { name: 'context_summary', type: 'TEXT' },
            { name: 'detected_at', type: 'INTEGER' },
            { name: 'reminder_sent', type: 'INTEGER DEFAULT 0' },
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    // Calendar Integration Tables
    calendar_events: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'google_event_id', type: 'TEXT' },
            { name: 'title', type: 'TEXT NOT NULL' },
            { name: 'description', type: 'TEXT' },
            { name: 'start_time', type: 'INTEGER NOT NULL' },
            { name: 'end_time', type: 'INTEGER NOT NULL' },
            { name: 'attendees', type: 'TEXT' }, // JSON array of attendee info
            { name: 'location', type: 'TEXT' },
            { name: 'status', type: 'TEXT DEFAULT \'confirmed\'' }, // confirmed, tentative, cancelled
            { name: 'created_at', type: 'INTEGER' },
            { name: 'updated_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    },
    meeting_suggestions: {
        columns: [
            { name: 'id', type: 'TEXT PRIMARY KEY' },
            { name: 'uid', type: 'TEXT NOT NULL' },
            { name: 'conversation_id', type: 'TEXT NOT NULL' },
            { name: 'contact_id', type: 'TEXT NOT NULL' },
            { name: 'suggested_title', type: 'TEXT NOT NULL' },
            { name: 'suggested_time', type: 'INTEGER' },
            { name: 'duration_minutes', type: 'INTEGER DEFAULT 60' },
            { name: 'context', type: 'TEXT' },
            { name: 'status', type: 'TEXT DEFAULT \'pending\'' }, // pending, accepted, declined, expired
            { name: 'created_at', type: 'INTEGER' },
            { name: 'sync_state', type: 'TEXT DEFAULT \'clean\'' }
        ]
    }
};

module.exports = LATEST_SCHEMA; 