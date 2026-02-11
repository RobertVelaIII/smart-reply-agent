import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';

export class CRMOverlay extends LitElement {
    static styles = css`
        :host {
            position: fixed;
            top: 20px;
            right: 20px;
            width: 320px;
            max-height: 80vh;
            z-index: 10000;
            pointer-events: none;
        }

        .notification-container {
            pointer-events: auto;
            background: rgba(0, 0, 0, 0.85);
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            margin-bottom: 12px;
            overflow: hidden;
            transform: translateX(100%);
            animation: slideIn 0.3s ease-out forwards;
        }

        .notification-container.urgent {
            border-left: 4px solid #ff6b6b;
        }

        .notification-container.high {
            border-left: 4px solid #ff8e8e;
        }

        .notification-container.normal {
            border-left: 4px solid #ffd93d;
        }

        .notification-container.low {
            border-left: 4px solid #6bcf7f;
        }

        @keyframes slideIn {
            to {
                transform: translateX(0);
            }
        }

        .notification-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 16px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .notification-title {
            font-size: 13px;
            font-weight: 600;
            color: #ffffff;
        }

        .urgency-indicator {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #ff6b6b;
        }

        .urgency-indicator.high {
            background: #ff8e8e;
        }

        .urgency-indicator.normal {
            background: #ffd93d;
        }

        .urgency-indicator.low {
            background: #6bcf7f;
        }

        .notification-content {
            padding: 12px 16px;
        }

        .contact-info {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 8px;
        }

        .contact-avatar {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background: linear-gradient(45deg, #66d9ff, #8be9fd);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: 600;
            color: #000;
        }

        .contact-details {
            flex: 1;
        }

        .contact-name {
            font-size: 12px;
            font-weight: 600;
            color: #66d9ff;
        }

        .contact-platform {
            font-size: 10px;
            color: rgba(255, 255, 255, 0.6);
            text-transform: uppercase;
        }

        .message-preview {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.9);
            line-height: 1.4;
            margin-bottom: 8px;
            max-height: 60px;
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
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

        .notification-actions {
            display: flex;
            gap: 6px;
            margin-top: 8px;
        }

        .action-button {
            flex: 1;
            background: transparent;
            color: rgba(255, 255, 255, 0.8);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 6px;
            padding: 6px 8px;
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

        .action-button.primary:hover {
            background: rgba(102, 217, 255, 0.3);
        }

        .close-button {
            background: transparent;
            border: none;
            color: rgba(255, 255, 255, 0.6);
            cursor: pointer;
            padding: 4px;
            border-radius: 4px;
            transition: all 0.15s ease;
        }

        .close-button:hover {
            background: rgba(255, 255, 255, 0.1);
            color: rgba(255, 255, 255, 0.8);
        }

        .meeting-notification {
            border-left: 4px solid #66d9ff;
        }

        .meeting-title {
            font-size: 12px;
            font-weight: 600;
            color: #66d9ff;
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
            line-height: 1.4;
        }

        .auto-dismiss {
            position: absolute;
            bottom: 0;
            left: 0;
            height: 2px;
            background: rgba(255, 255, 255, 0.3);
            animation: countdown 5s linear forwards;
        }

        @keyframes countdown {
            from {
                width: 100%;
            }
            to {
                width: 0%;
            }
        }
    `;

    static properties = {
        notifications: { type: Array },
        isVisible: { type: Boolean }
    };

    constructor() {
        super();
        this.notifications = [];
        this.isVisible = true;
        this.autoDismissTimeouts = new Map();
    }

    connectedCallback() {
        super.connectedCallback();
        this.setupEventListeners();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.cleanupTimeouts();
    }

    setupEventListeners() {
        // Listen for pending reply reminders from main process
        if (window.api && window.api.crm) {
            window.api.crm.onPendingReplyReminder((event, data) => {
                this.addNotification({
                    type: 'pending-reply',
                    id: data.id,
                    contactName: data.contactName,
                    urgencyLevel: data.urgencyLevel,
                    suggestedReply: data.suggestedReply,
                    contextSummary: data.contextSummary
                });
            });
        }
    }

    addNotification(notification) {
        const id = notification.id || Date.now().toString();
        const newNotification = {
            id,
            timestamp: Date.now(),
            ...notification
        };

        this.notifications = [...this.notifications, newNotification];

        // Auto-dismiss after 10 seconds
        const timeout = setTimeout(() => {
            this.removeNotification(id);
        }, 10000);

        this.autoDismissTimeouts.set(id, timeout);
    }

    removeNotification(id) {
        this.notifications = this.notifications.filter(n => n.id !== id);
        
        // Clear timeout
        const timeout = this.autoDismissTimeouts.get(id);
        if (timeout) {
            clearTimeout(timeout);
            this.autoDismissTimeouts.delete(id);
        }
    }

    cleanupTimeouts() {
        this.autoDismissTimeouts.forEach(timeout => clearTimeout(timeout));
        this.autoDismissTimeouts.clear();
    }

    async handleAction(notification, action) {
        try {
            if (action === 'resolve') {
                if (window.api && window.api.crm) {
                    await window.api.crm.resolvePendingReply(notification.id);
                }
            } else if (action === 'accept') {
                if (window.api && window.api.crm) {
                    await window.api.crm.acceptMeetingSuggestion(notification.id);
                }
            } else if (action === 'decline') {
                if (window.api && window.api.crm) {
                    await window.api.crm.declineMeetingSuggestion(notification.id);
                }
            } else if (action === 'copy') {
                await navigator.clipboard.writeText(notification.suggestedReply);
            }
            
            this.removeNotification(notification.id);
        } catch (error) {
            console.error('[CRMOverlay] Error handling action:', error);
        }
    }

    formatTime(timestamp) {
        if (!timestamp) return 'No time specified';
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }

    render() {
        if (!this.isVisible || this.notifications.length === 0) {
            return html``;
        }

        return html`
            ${this.notifications.map(notification => html`
                <div class="notification-container ${notification.type === 'meeting' ? 'meeting-notification' : notification.urgencyLevel}">
                    <div class="auto-dismiss"></div>
                    
                    <div class="notification-header">
                        <div class="notification-title">
                            ${notification.type === 'pending-reply' ? 'Reply Needed' : 'Meeting Request'}
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <div class="urgency-indicator ${notification.urgencyLevel}"></div>
                            <button 
                                class="close-button"
                                @click=${() => this.removeNotification(notification.id)}
                            >
                                ×
                            </button>
                        </div>
                    </div>
                    
                    <div class="notification-content">
                        ${notification.type === 'pending-reply' ? this.renderPendingReplyNotification(notification) : this.renderMeetingNotification(notification)}
                    </div>
                </div>
            `)}
        `;
    }

    renderPendingReplyNotification(notification) {
        return html`
            <div class="contact-info">
                <div class="contact-avatar">${this.getInitials(notification.contactName)}</div>
                <div class="contact-details">
                    <div class="contact-name">${notification.contactName}</div>
                    <div class="contact-platform">${notification.platform || 'Unknown'}</div>
                </div>
            </div>
            
            <div class="message-preview">${notification.contextSummary}</div>
            
            ${notification.suggestedReply ? html`
                <div class="suggested-reply">
                    <strong>Suggested Reply:</strong><br>
                    ${notification.suggestedReply}
                </div>
            ` : ''}
            
            <div class="notification-actions">
                <button 
                    class="action-button primary"
                    @click=${() => this.handleAction(notification, 'resolve')}
                >
                    Mark Resolved
                </button>
                ${notification.suggestedReply ? html`
                    <button 
                        class="action-button"
                        @click=${() => this.handleAction(notification, 'copy')}
                    >
                        Copy Reply
                    </button>
                ` : ''}
            </div>
        `;
    }

    renderMeetingNotification(notification) {
        return html`
            <div class="meeting-title">${notification.title}</div>
            <div class="meeting-time">${this.formatTime(notification.suggestedTime)}</div>
            <div class="meeting-context">${notification.context}</div>
            
            <div class="notification-actions">
                <button 
                    class="action-button primary"
                    @click=${() => this.handleAction(notification, 'accept')}
                >
                    Accept
                </button>
                <button 
                    class="action-button"
                    @click=${() => this.handleAction(notification, 'decline')}
                >
                    Decline
                </button>
            </div>
        `;
    }
}

customElements.define('crm-overlay', CRMOverlay);
