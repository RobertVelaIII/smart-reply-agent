import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';

export class CRMView extends LitElement {
    static styles = css`
        :host {
            display: block;
            width: 100%;
            height: 100%;
            color: #ffffff;
            background: transparent;
            border-radius: 7px;
        }

        .crm-container {
            display: flex;
            flex-direction: column;
            color: #ffffff;
            box-sizing: border-box;
            position: relative;
            background: rgba(0, 0, 0, 0.6);
            overflow: hidden;
            border-radius: 12px;
            width: 100%;
            height: 100%;
        }

        .crm-container::after {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            border-radius: 12px;
            padding: 1px;
            background: linear-gradient(169deg, rgba(255, 255, 255, 0.17) 0%, rgba(255, 255, 255, 0.08) 50%, rgba(255, 255, 255, 0.17) 100%);
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: destination-out;
            mask-composite: exclude;
            pointer-events: none;
        }

        .top-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 6px 16px;
            min-height: 32px;
            position: relative;
            z-index: 1;
            width: 100%;
            box-sizing: border-box;
            flex-shrink: 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .bar-left-text {
            color: white;
            font-size: 13px;
            font-family: 'Helvetica Neue', sans-serif;
            font-weight: 500;
        }

        .tab-container {
            display: flex;
            gap: 8px;
            margin: 8px 16px;
        }

        .tab-button {
            background: transparent;
            color: rgba(255, 255, 255, 0.7);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 6px;
            padding: 6px 12px;
            font-size: 11px;
            cursor: pointer;
            transition: all 0.15s ease;
        }

        .tab-button.active {
            background: rgba(255, 255, 255, 0.1);
            color: #ffffff;
            border-color: rgba(255, 255, 255, 0.4);
        }

        .tab-button:hover {
            background: rgba(255, 255, 255, 0.05);
        }

        .content-container {
            flex: 1;
            overflow-y: auto;
            padding: 0 16px 16px 16px;
        }

        .pending-reply-item {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 12px;
            margin-bottom: 8px;
            border-left: 3px solid #ff6b6b;
            transition: all 0.15s ease;
        }

        .pending-reply-item.high {
            border-left-color: #ff6b6b;
        }

        .pending-reply-item.normal {
            border-left-color: #ffd93d;
        }

        .pending-reply-item.low {
            border-left-color: #6bcf7f;
        }

        .pending-reply-item:hover {
            background: rgba(255, 255, 255, 0.08);
        }

        .reply-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
        }

        .contact-name {
            font-weight: 600;
            color: #66d9ff;
            font-size: 12px;
        }

        .urgency-badge {
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 600;
            text-transform: uppercase;
        }

        .urgency-badge.urgent {
            background: rgba(255, 107, 107, 0.2);
            color: #ff6b6b;
        }

        .urgency-badge.high {
            background: rgba(255, 107, 107, 0.15);
            color: #ff8e8e;
        }

        .urgency-badge.normal {
            background: rgba(255, 217, 61, 0.2);
            color: #ffd93d;
        }

        .urgency-badge.low {
            background: rgba(107, 207, 127, 0.2);
            color: #6bcf7f;
        }

        .context-summary {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.8);
            margin-bottom: 8px;
            line-height: 1.4;
        }

        .suggested-reply {
            background: rgba(0, 255, 0, 0.1);
            border: 1px solid rgba(0, 255, 0, 0.3);
            border-radius: 6px;
            padding: 8px;
            margin-bottom: 8px;
            font-size: 11px;
            line-height: 1.4;
        }

        .action-buttons {
            display: flex;
            gap: 6px;
        }

        .action-button {
            background: transparent;
            color: rgba(255, 255, 255, 0.8);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 10px;
            cursor: pointer;
            transition: all 0.15s ease;
        }

        .action-button:hover {
            background: rgba(255, 255, 255, 0.1);
        }

        .action-button.primary {
            background: rgba(102, 217, 255, 0.2);
            border-color: rgba(102, 217, 255, 0.4);
            color: #66d9ff;
        }

        .meeting-suggestion-item {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 12px;
            margin-bottom: 8px;
            border-left: 3px solid #66d9ff;
        }

        .meeting-title {
            font-weight: 600;
            color: #66d9ff;
            font-size: 12px;
            margin-bottom: 4px;
        }

        .meeting-time {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 8px;
        }

        .meeting-context {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.8);
            margin-bottom: 8px;
            line-height: 1.4;
        }

        .empty-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 200px;
            color: rgba(255, 255, 255, 0.6);
            font-size: 12px;
            text-align: center;
        }

        .empty-state-icon {
            font-size: 24px;
            margin-bottom: 8px;
            opacity: 0.5;
        }

        .loading-state {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100px;
            color: rgba(255, 255, 255, 0.7);
            font-size: 12px;
            gap: 8px;
        }

        .loading-spinner {
            width: 16px;
            height: 16px;
            border: 2px solid rgba(255, 255, 255, 0.2);
            border-top: 2px solid rgba(255, 255, 255, 0.8);
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `;

    static properties = {
        currentTab: { type: String },
        pendingReplies: { type: Array },
        meetingSuggestions: { type: Array },
        isLoading: { type: Boolean }
    };

    constructor() {
        super();
        this.currentTab = 'pending';
        this.pendingReplies = [];
        this.meetingSuggestions = [];
        this.isLoading = false;
    }

    connectedCallback() {
        super.connectedCallback();
        this.loadData();
        
        // Set up periodic refresh
        this.refreshInterval = setInterval(() => {
            this.loadData();
        }, 30000); // Refresh every 30 seconds
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }

    async loadData() {
        this.isLoading = true;
        
        try {
            if (this.currentTab === 'pending') {
                await this.loadPendingReplies();
            } else if (this.currentTab === 'meetings') {
                await this.loadMeetingSuggestions();
            }
        } catch (error) {
            console.error('[CRMView] Error loading data:', error);
        } finally {
            this.isLoading = false;
        }
    }

    async loadPendingReplies() {
        try {
            if (window.api && window.api.crm) {
                const result = await window.api.crm.getPendingReplies();
                this.pendingReplies = result || [];
            }
        } catch (error) {
            console.error('[CRMView] Error loading pending replies:', error);
            this.pendingReplies = [];
        }
    }

    async loadMeetingSuggestions() {
        try {
            if (window.api && window.api.crm) {
                const result = await window.api.crm.getMeetingSuggestions();
                this.meetingSuggestions = result || [];
            }
        } catch (error) {
            console.error('[CRMView] Error loading meeting suggestions:', error);
            this.meetingSuggestions = [];
        }
    }

    switchTab(tab) {
        this.currentTab = tab;
        this.loadData();
    }

    async resolvePendingReply(replyId) {
        try {
            if (window.api && window.api.crm) {
                await window.api.crm.resolvePendingReply(replyId);
                await this.loadPendingReplies();
            }
        } catch (error) {
            console.error('[CRMView] Error resolving pending reply:', error);
        }
    }

    async acceptMeetingSuggestion(suggestionId) {
        try {
            if (window.api && window.api.crm) {
                const result = await window.api.crm.acceptMeetingSuggestion(suggestionId);
                if (result.success) {
                    await this.loadMeetingSuggestions();
                } else {
                    console.warn('[CRMView] Meeting acceptance failed:', result.message);
                }
            }
        } catch (error) {
            console.error('[CRMView] Error accepting meeting suggestion:', error);
        }
    }

    async declineMeetingSuggestion(suggestionId) {
        try {
            if (window.api && window.api.crm) {
                await window.api.crm.declineMeetingSuggestion(suggestionId);
                await this.loadMeetingSuggestions();
            }
        } catch (error) {
            console.error('[CRMView] Error declining meeting suggestion:', error);
        }
    }

    formatTime(timestamp) {
        if (!timestamp) return 'No time specified';
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    render() {
        return html`
            <div class="crm-container">
                <div class="top-bar">
                    <div class="bar-left-text">Smart CRM</div>
                </div>
                
                <div class="tab-container">
                    <button 
                        class="tab-button ${this.currentTab === 'pending' ? 'active' : ''}"
                        @click=${() => this.switchTab('pending')}
                    >
                        Pending Replies (${this.pendingReplies.length})
                    </button>
                    <button 
                        class="tab-button ${this.currentTab === 'meetings' ? 'active' : ''}"
                        @click=${() => this.switchTab('meetings')}
                    >
                        Meeting Suggestions (${this.meetingSuggestions.length})
                    </button>
                </div>
                
                <div class="content-container">
                    ${this.isLoading ? this.renderLoadingState() : this.renderContent()}
                </div>
            </div>
        `;
    }

    renderLoadingState() {
        return html`
            <div class="loading-state">
                <div class="loading-spinner"></div>
                Loading...
            </div>
        `;
    }

    renderContent() {
        if (this.currentTab === 'pending') {
            return this.renderPendingReplies();
        } else if (this.currentTab === 'meetings') {
            return this.renderMeetingSuggestions();
        }
        return html`<div class="empty-state">Select a tab to view content</div>`;
    }

    renderPendingReplies() {
        if (this.pendingReplies.length === 0) {
            return html`
                <div class="empty-state">
                    <div class="empty-state-icon">✅</div>
                    <div>No pending replies</div>
                    <div style="font-size: 10px; margin-top: 4px; opacity: 0.7;">
                        All messages have been handled
                    </div>
                </div>
            `;
        }

        return html`
            ${this.pendingReplies.map(reply => html`
                <div class="pending-reply-item ${reply.urgency_level}">
                    <div class="reply-header">
                        <div class="contact-name">${reply.contact_name}</div>
                        <div class="urgency-badge ${reply.urgency_level}">${reply.urgency_level}</div>
                    </div>
                    
                    <div class="context-summary">${reply.context_summary}</div>
                    
                    ${reply.suggested_reply ? html`
                        <div class="suggested-reply">
                            <strong>Suggested Reply:</strong><br>
                            ${reply.suggested_reply}
                        </div>
                    ` : ''}
                    
                    <div class="action-buttons">
                        <button 
                            class="action-button primary"
                            @click=${() => this.resolvePendingReply(reply.id)}
                        >
                            Mark as Resolved
                        </button>
                        <button 
                            class="action-button"
                            @click=${() => this.copyToClipboard(reply.suggested_reply)}
                        >
                            Copy Reply
                        </button>
                    </div>
                </div>
            `)}
        `;
    }

    renderMeetingSuggestions() {
        if (this.meetingSuggestions.length === 0) {
            return html`
                <div class="empty-state">
                    <div class="empty-state-icon">📅</div>
                    <div>No meeting suggestions</div>
                    <div style="font-size: 10px; margin-top: 4px; opacity: 0.7;">
                        Meeting requests will appear here
                    </div>
                </div>
            `;
        }

        return html`
            ${this.meetingSuggestions.map(suggestion => html`
                <div class="meeting-suggestion-item">
                    <div class="meeting-title">${suggestion.suggested_title}</div>
                    <div class="meeting-time">${this.formatTime(suggestion.suggested_time)}</div>
                    
                    ${suggestion.context ? html`
                        <div class="meeting-context">${suggestion.context}</div>
                    ` : ''}
                    
                    <div class="action-buttons">
                        <button 
                            class="action-button primary"
                            @click=${() => this.acceptMeetingSuggestion(suggestion.id)}
                        >
                            Accept
                        </button>
                        <button 
                            class="action-button"
                            @click=${() => this.declineMeetingSuggestion(suggestion.id)}
                        >
                            Decline
                        </button>
                    </div>
                </div>
            `)}
        `;
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            // Could show a toast notification here
        } catch (error) {
            console.error('[CRMView] Error copying to clipboard:', error);
        }
    }
}

customElements.define('crm-view', CRMView);
