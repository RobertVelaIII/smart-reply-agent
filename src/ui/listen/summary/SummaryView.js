import { html, css, LitElement } from '../../assets/lit-core-2.7.4.min.js';

export class SummaryView extends LitElement {
    static styles = css`
        :host {
            display: block;
            width: 100%;
        }

        /* Inherit font styles from parent */

        /* highlight.js 스타일 추가 */
        .insights-container pre {
            background: rgba(0, 0, 0, 0.4) !important;
            border-radius: 8px !important;
            padding: 12px !important;
            margin: 8px 0 !important;
            overflow-x: auto !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
            white-space: pre !important;
            word-wrap: normal !important;
            word-break: normal !important;
        }

        .insights-container code {
            font-family: 'Monaco', 'Menlo', 'Consolas', monospace !important;
            font-size: 11px !important;
            background: transparent !important;
            white-space: pre !important;
            word-wrap: normal !important;
            word-break: normal !important;
        }

        .insights-container pre code {
            white-space: pre !important;
            word-wrap: normal !important;
            word-break: normal !important;
            display: block !important;
        }

        .insights-container p code {
            background: rgba(255, 255, 255, 0.1) !important;
            padding: 2px 4px !important;
            border-radius: 3px !important;
            color: #ffd700 !important;
        }

        .hljs-keyword {
            color: #ff79c6 !important;
        }
        .hljs-string {
            color: #f1fa8c !important;
        }
        .hljs-comment {
            color: #6272a4 !important;
        }
        .hljs-number {
            color: #bd93f9 !important;
        }
        .hljs-function {
            color: #50fa7b !important;
        }
        .hljs-variable {
            color: #8be9fd !important;
        }
        .hljs-built_in {
            color: #ffb86c !important;
        }
        .hljs-title {
            color: #50fa7b !important;
        }
        .hljs-attr {
            color: #50fa7b !important;
        }
        .hljs-tag {
            color: #ff79c6 !important;
        }

        .insights-container {
            overflow-y: auto;
            overflow-x: hidden;
            padding: 12px 16px 16px 16px;
            position: relative;
            z-index: 1;
            min-height: 150px;
            max-height: 100vh;
            height: 100%;
            flex: 1;
        }

        /* Visibility handled by parent component */

        .insights-container::-webkit-scrollbar {
            width: 8px;
        }
        .insights-container::-webkit-scrollbar-track {
            background: rgba(0, 0, 0, 0.1);
            border-radius: 4px;
        }
        .insights-container::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.3);
            border-radius: 4px;
        }
        .insights-container::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.5);
        }

        insights-title {
            color: rgba(255, 255, 255, 0.8);
            font-size: 15px;
            font-weight: 500;
            font-family: 'Helvetica Neue', sans-serif;
            margin: 12px 0 8px 0;
            display: block;
        }

        .insights-container h4 {
            color: #ffffff;
            font-size: 12px;
            font-weight: 600;
            margin: 12px 0 8px 0;
            padding: 4px 8px;
            border-radius: 4px;
            background: transparent;
            cursor: default;
        }

        .insights-container h4:hover {
            background: transparent;
        }

        .insights-container h4:first-child {
            margin-top: 0;
        }

        .outline-item {
            color: #ffffff;
            font-size: 11px;
            line-height: 1.4;
            margin: 4px 0;
            padding: 6px 8px;
            border-radius: 4px;
            background: transparent;
            transition: background-color 0.15s ease;
            cursor: pointer;
            word-wrap: break-word;
        }

        .outline-item:hover {
            background: rgba(255, 255, 255, 0.1);
        }

        .request-item {
            color: #ffffff;
            font-size: 12px;
            line-height: 1.2;
            margin: 4px 0;
            padding: 6px 8px;
            border-radius: 4px;
            background: transparent;
            cursor: default;
            word-wrap: break-word;
            transition: background-color 0.15s ease;
        }

        .request-item.clickable {
            cursor: pointer;
            transition: all 0.15s ease;
        }
        .request-item.clickable:hover {
            background: rgba(255, 255, 255, 0.1);
            transform: translateX(2px);
        }

        /* 마크다운 렌더링된 콘텐츠 스타일 */
        .markdown-content {
            color: #ffffff;
            font-size: 11px;
            line-height: 1.4;
            margin: 4px 0;
            padding: 6px 8px;
            border-radius: 4px;
            background: transparent;
            cursor: pointer;
            word-wrap: break-word;
            transition: all 0.15s ease;
        }

        .markdown-content:hover {
            background: rgba(255, 255, 255, 0.1);
            transform: translateX(2px);
        }

        .markdown-content p {
            margin: 4px 0;
        }

        .markdown-content ul,
        .markdown-content ol {
            margin: 4px 0;
            padding-left: 16px;
        }

        .markdown-content li {
            margin: 2px 0;
        }

        .markdown-content a {
            color: #8be9fd;
            text-decoration: none;
        }

        .markdown-content a:hover {
            text-decoration: underline;
        }

        .markdown-content strong {
            font-weight: 600;
            color: #f8f8f2;
        }

        .markdown-content em {
            font-style: italic;
            color: #f1fa8c;
        }

        .empty-state {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100px;
            color: rgba(255, 255, 255, 0.6);
            font-size: 12px;
            font-style: italic;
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
        
        .messages-container {
            max-height: 400px;
            overflow-y: auto;
        }
        
        .message-item {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 6px;
            padding: 8px 12px;
            margin: 4px 0;
            border-left: 2px solid rgba(255, 255, 255, 0.2);
        }
        
        .message-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 4px;
        }
        
        .message-sender {
            font-weight: 600;
            color: #66d9ff;
            font-size: 11px;
        }
        
        .message-time {
            font-size: 10px;
            color: rgba(255, 255, 255, 0.6);
            font-family: 'Monaco', 'Menlo', monospace;
        }
        
        .message-content {
            font-size: 12px;
            line-height: 1.4;
            color: rgba(255, 255, 255, 0.9);
        }
        
        .platform-header {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 12px;
            margin-bottom: 12px;
            background: rgba(255, 255, 255, 0.08);
            border-radius: 8px;
            border-left: 3px solid #66d9ff;
        }
        
        .platform-icon {
            width: 20px;
            height: 20px;
            border-radius: 4px;
            object-fit: contain;
            background: rgba(255, 255, 255, 0.1);
            padding: 2px;
        }
        
        .platform-name {
            font-size: 13px;
            font-weight: 600;
            color: #66d9ff;
        }
        
        .suggested-reply {
            background: rgba(0, 255, 0, 0.1);
            border: 1px solid rgba(0, 255, 0, 0.3);
            border-radius: 8px;
            padding: 8px 12px;
            margin-top: 12px;
            cursor: pointer;
            transition: all 0.15s ease;
        }
        
        .suggested-reply:hover {
            background: rgba(0, 255, 0, 0.15);
            border-color: rgba(0, 255, 0, 0.4);
        }
        
        .suggested-reply-label {
            font-size: 10px;
            color: rgba(0, 255, 0, 0.8);
            font-weight: 600;
            margin-bottom: 4px;
        }
        
        .suggested-reply-text {
            font-size: 12px;
            color: rgba(255, 255, 255, 0.9);
            line-height: 1.4;
        }
        
        /* Gemini analysis specific styles */
        .gemini-analysis-content {
            padding: 0;
        }
    `;

    static properties = {
        structuredData: { type: Object },
        isVisible: { type: Boolean },
        hasCompletedRecording: { type: Boolean },
        geminiAnalysis: { type: Object },
        showGeminiAnalysis: { type: Boolean },
        isGeminiLoading: { type: Boolean },
        detectedPlatform: { type: String },
    };

    constructor() {
        super();
        this.structuredData = {
            summary: [],
            topic: { header: '', bullets: [] },
            actions: [],
            followUps: [],
        };
        this.isVisible = true;
        this.hasCompletedRecording = false;
        this.geminiAnalysis = null;
        this.showGeminiAnalysis = false;
        this.isGeminiLoading = false;
        this.detectedPlatform = 'unknown';

        // 마크다운 라이브러리 초기화
        this.marked = null;
        this.hljs = null;
        this.isLibrariesLoaded = false;
        this.DOMPurify = null;
        this.isDOMPurifyLoaded = false;

        this.loadLibraries();
    }

    connectedCallback() {
        super.connectedCallback();
        if (window.api) {
            window.api.summaryView.onSummaryUpdate((event, data) => {
                this.structuredData = data;
                this.requestUpdate();
            });
            
            // Listen for Gemini analysis results
            if (window.api.screenRecording) {
                window.api.screenRecording.onRecordingComplete((event, data) => {
                    console.log('[SummaryView] Recording completed, starting analysis...');
                    this.isGeminiLoading = true;
                    this.showGeminiAnalysis = true;
                    this.requestUpdate();
                });
            }
        }
        
        // Listen for Gemini analysis display events
        this.handleGeminiAnalysisDisplay = (event) => {
            console.log('[SummaryView] Received Gemini analysis display event:', event.detail);
            const analysisData = event.detail.analysis;
            
            // Extract the analysis data properly
            this.geminiAnalysis = analysisData;
            this.detectedPlatform = analysisData.platform || 'unknown';
            
            console.log('[SummaryView] Updated state:', {
                geminiAnalysis: this.geminiAnalysis,
                detectedPlatform: this.detectedPlatform,
                isGeminiLoading: this.isGeminiLoading
            });
            
            // Test platform icon loading
            if (this.detectedPlatform !== 'unknown') {
                this.testPlatformIconLoading(this.detectedPlatform);
            }
            
            this.isGeminiLoading = false;
            this.showGeminiAnalysis = true;
            this.requestUpdate();
        };
        
        window.addEventListener('gemini-analysis-display', this.handleGeminiAnalysisDisplay);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        if (window.api) {
            window.api.summaryView.removeAllSummaryUpdateListeners();
        }
        
        // Remove Gemini analysis event listener
        if (this.handleGeminiAnalysisDisplay) {
            window.removeEventListener('gemini-analysis-display', this.handleGeminiAnalysisDisplay);
        }
    }

    // Handle session reset from parent
    resetAnalysis() {
        this.structuredData = {
            summary: [],
            topic: { header: '', bullets: [] },
            actions: [],
            followUps: [],
        };
        this.geminiAnalysis = null;
        this.showGeminiAnalysis = false;
        this.isGeminiLoading = false;
        this.detectedPlatform = 'unknown';
        this.requestUpdate();
    }

    async loadLibraries() {
        try {
            if (!window.marked) {
                await this.loadScript('../../../assets/marked-4.3.0.min.js');
            }

            if (!window.hljs) {
                await this.loadScript('../../../assets/highlight-11.9.0.min.js');
            }

            if (!window.DOMPurify) {
                await this.loadScript('../../../assets/dompurify-3.0.7.min.js');
            }

            this.marked = window.marked;
            this.hljs = window.hljs;
            this.DOMPurify = window.DOMPurify;

            if (this.marked && this.hljs) {
                this.marked.setOptions({
                    highlight: (code, lang) => {
                        if (lang && this.hljs.getLanguage(lang)) {
                            try {
                                return this.hljs.highlight(code, { language: lang }).value;
                            } catch (err) {
                                console.warn('Highlight error:', err);
                            }
                        }
                        try {
                            return this.hljs.highlightAuto(code).value;
                        } catch (err) {
                            console.warn('Auto highlight error:', err);
                        }
                        return code;
                    },
                    breaks: true,
                    gfm: true,
                    pedantic: false,
                    smartypants: false,
                    xhtml: false,
                });

                this.isLibrariesLoaded = true;
                console.log('Markdown libraries loaded successfully');
            }

            if (this.DOMPurify) {
                this.isDOMPurifyLoaded = true;
                console.log('DOMPurify loaded successfully in SummaryView');
            }
        } catch (error) {
            console.error('Failed to load libraries:', error);
        }
    }

    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    parseMarkdown(text) {
        if (!text) return '';

        if (!this.isLibrariesLoaded || !this.marked) {
            return text;
        }

        try {
            return this.marked(text);
        } catch (error) {
            console.error('Markdown parsing error:', error);
            return text;
        }
    }

    handleMarkdownClick(originalText) {
        this.handleRequestClick(originalText);
    }

    renderMarkdownContent() {
        if (!this.isLibrariesLoaded || !this.marked) {
            return;
        }

        const markdownElements = this.shadowRoot.querySelectorAll('[data-markdown-id]');
        markdownElements.forEach(element => {
            const originalText = element.getAttribute('data-original-text');
            if (originalText) {
                try {
                    let parsedHTML = this.parseMarkdown(originalText);

                    if (this.isDOMPurifyLoaded && this.DOMPurify) {
                        parsedHTML = this.DOMPurify.sanitize(parsedHTML);

                        if (this.DOMPurify.removed && this.DOMPurify.removed.length > 0) {
                            console.warn('Unsafe content detected in insights, showing plain text');
                            element.textContent = '⚠️ ' + originalText;
                            return;
                        }
                    }

                    element.innerHTML = parsedHTML;
                } catch (error) {
                    console.error('Error rendering markdown for element:', error);
                    element.textContent = originalText;
                }
            }
        });
    }

    async handleRequestClick(requestText) {
        console.log('🔥 Analysis request clicked:', requestText);

        if (window.api) {
            try {
                const result = await window.api.summaryView.sendQuestionFromSummary(requestText);

                if (result.success) {
                    console.log('✅ Question sent to AskView successfully');
                } else {
                    console.error('❌ Failed to send question to AskView:', result.error);
                }
            } catch (error) {
                console.error('❌ Error in handleRequestClick:', error);
            }
        }
    }
    

    getPlatformIconPath(platform) {
        // Map platform names to icon names
        const platformIconMap = {
            'email': 'gmail',  // Map email to gmail icon
            'gmail': 'gmail',
            'discord': 'discord',
            'slack': 'slack',
            'wechat': 'wechat'
        };
        
        const iconName = platformIconMap[platform.toLowerCase()] || platform.toLowerCase();
        
        // Use the build directory where the icons are now copied
        const possiblePaths = [
            `../../../public/build/${iconName}.png`,
            `../../public/build/${iconName}.png`,
            `../public/build/${iconName}.png`,
            `public/build/${iconName}.png`,
            `build/${iconName}.png`,
            `../../../../public/assets/${iconName}.png`,
            `../../../public/assets/${iconName}.png`,
            `../../public/assets/${iconName}.png`,
            `../public/assets/${iconName}.png`,
            `public/assets/${iconName}.png`,
            `assets/${iconName}.png`,
            `/${iconName}.png`
        ];
        
        const selectedPath = possiblePaths[0];
        console.log(`[SummaryView] Platform: ${platform} -> Icon: ${iconName}, Path: ${selectedPath}`);
        console.log(`[SummaryView] Window location: ${window.location.origin}`);
        
        // Return the first path (we'll let the browser try to load it)
        return selectedPath;
    }

    getDisplayPlatformName(platform) {
        // Map platform names to display names
        const platformDisplayMap = {
            'email': 'Gmail',
            'gmail': 'Gmail',
            'discord': 'Discord',
            'slack': 'Slack',
            'wechat': 'WeChat'
        };
        
        return platformDisplayMap[platform.toLowerCase()] || platform.charAt(0).toUpperCase() + platform.slice(1);
    }

    async tryLoadPlatformIcon(platform) {
        const possiblePaths = [
            `../../../../public/assets/${platform}.png`,
            `../../../public/assets/${platform}.png`,
            `../../public/assets/${platform}.png`,
            `../public/assets/${platform}.png`,
            `public/assets/${platform}.png`,
            `assets/${platform}.png`,
            `/${platform}.png`
        ];
        
        for (const path of possiblePaths) {
            try {
                const response = await fetch(path, { method: 'HEAD' });
                if (response.ok) {
                    console.log(`[SummaryView] Found platform icon at: ${path}`);
                    return path;
                }
            } catch (error) {
                console.log(`[SummaryView] Failed to load icon from: ${path}`);
            }
        }
        
        console.log(`[SummaryView] No platform icon found for: ${platform}`);
        return null;
    }

    async testPlatformIconLoading(platform) {
        // Map platform names to icon names
        const platformIconMap = {
            'email': 'gmail',  // Map email to gmail icon
            'gmail': 'gmail',
            'discord': 'discord',
            'slack': 'slack',
            'wechat': 'wechat'
        };
        
        const iconName = platformIconMap[platform.toLowerCase()] || platform.toLowerCase();
        
        console.log(`[SummaryView] Testing platform icon loading for: ${platform} -> ${iconName}`);
        const possiblePaths = [
            `../../../public/build/${iconName}.png`,
            `../../public/build/${iconName}.png`,
            `../public/build/${iconName}.png`,
            `public/build/${iconName}.png`,
            `build/${iconName}.png`,
            `../../../../public/assets/${iconName}.png`,
            `../../../public/assets/${iconName}.png`,
            `../../public/assets/${iconName}.png`,
            `../public/assets/${iconName}.png`,
            `public/assets/${iconName}.png`,
            `assets/${iconName}.png`,
            `/${iconName}.png`
        ];
        
        for (const path of possiblePaths) {
            try {
                console.log(`[SummaryView] Testing path: ${path}`);
                const response = await fetch(path, { method: 'HEAD' });
                console.log(`[SummaryView] Response for ${path}:`, response.status, response.ok);
                if (response.ok) {
                    console.log(`[SummaryView] ✅ Found platform icon at: ${path}`);
                    return path;
                }
            } catch (error) {
                console.log(`[SummaryView] ❌ Failed to load icon from: ${path}`, error);
            }
        }
        
        console.log(`[SummaryView] ❌ No platform icon found for: ${platform} -> ${iconName}`);
        return null;
    }


    async handleCopyMessages() {
        console.log('💬 Copy messages clicked');
        try {
            const textToCopy = this.getSummaryText();
            await navigator.clipboard.writeText(textToCopy);
            console.log('✅ Messages copied to clipboard');
        } catch (error) {
            console.error('❌ Failed to copy messages:', error);
        }
    }

    getSummaryText() {
        // If we have Gemini analysis, prioritize that for copying
        if (this.geminiAnalysis && this.geminiAnalysis.messages) {
            const platform = this.detectedPlatform !== 'unknown' ? `Platform: ${this.getDisplayPlatformName(this.detectedPlatform)}\n\n` : '';
            const messages = this.geminiAnalysis.messages.map(msg => 
                `${msg.sender} (${msg.time}): ${msg.message}`
            ).join('\n');
            return platform + messages;
        }

        // Fallback to regular structured data
        const data = this.structuredData || { summary: [], topic: { header: '', bullets: [] }, actions: [] };
        let sections = [];

        if (data.summary && data.summary.length > 0) {
            sections.push(`Current Summary:\n${data.summary.map(s => `• ${s}`).join('\n')}`);
        }

        if (data.topic && data.topic.header && data.topic.bullets.length > 0) {
            sections.push(`\n${data.topic.header}:\n${data.topic.bullets.map(b => `• ${b}`).join('\n')}`);
        }

        if (data.actions && data.actions.length > 0) {
            sections.push(`\nActions:\n${data.actions.map(a => `▸ ${a}`).join('\n')}`);
        }

        if (data.followUps && data.followUps.length > 0) {
            sections.push(`\nFollow-Ups:\n${data.followUps.map(f => `▸ ${f}`).join('\n')}`);
        }

        return sections.join('\n\n').trim();
    }

    renderGeminiAnalysis() {
        // Show loading state during processing
        if (this.isGeminiLoading) {
            return html`
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <span>Processing video...</span>
                </div>
            `;
        }

        if (!this.geminiAnalysis) {
            return html`<div class="empty-state">No analysis available...</div>`;
        }

        const { messages } = this.geminiAnalysis;
        const detectedPlatform = this.detectedPlatform || 'unknown';

        // Only show messages, no titles or extra text
        if (!messages || messages.length === 0) {
            return html`<div class="empty-state">No messages found</div>`;
        }

        // Show ALL messages without any limit
        return html`
            <div class="gemini-analysis-content">
                ${detectedPlatform !== 'unknown' ? html`
                    <div class="platform-header">
                        <img class="platform-icon" src="${this.getPlatformIconPath(detectedPlatform)}" alt="${detectedPlatform}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" onload="console.log('Platform icon loaded successfully:', this.src);" />
                        <div class="platform-icon-fallback" style="display: none; width: 20px; height: 20px; border-radius: 4px; background: #66d9ff; color: white; font-size: 10px; font-weight: bold; align-items: center; justify-content: center;">${detectedPlatform.charAt(0).toUpperCase()}</div>
                        <span class="platform-name">${this.getDisplayPlatformName(detectedPlatform)}</span>
                    </div>
                ` : ''}
                
                
                ${messages.map(msg => html`
                    <div class="message-item">
                        <div class="message-header">
                            <span class="message-sender">${msg.sender}</span>
                            <span class="message-time">${msg.time}</span>
                        </div>
                        <div class="message-content">${msg.message}</div>
                    </div>
                `)}
            </div>
        `;
    }

    updated(changedProperties) {
        super.updated(changedProperties);
        this.renderMarkdownContent();
    }

    render() {
        if (!this.isVisible) {
            return html`<div style="display: none;"></div>`;
        }

        const data = this.structuredData || {
            summary: [],
            topic: { header: '', bullets: [] },
            actions: [],
        };

        const hasAnyContent = data.summary.length > 0 || data.topic.bullets.length > 0 || data.actions.length > 0;
        const hasGeminiContent = this.showGeminiAnalysis && (this.geminiAnalysis || this.isGeminiLoading);

        return html`
            <div class="insights-container">
                ${hasGeminiContent
                    ? this.renderGeminiAnalysis()
                    : !hasAnyContent
                    ? html`<div class="empty-state">No insights yet...</div>`
                    : html`
                        <insights-title>Current Summary</insights-title>
                        ${data.summary.length > 0
                            ? data.summary
                                  .slice(0, 5)
                                  .map(
                                      (bullet, index) => html`
                                          <div
                                              class="markdown-content"
                                              data-markdown-id="summary-${index}"
                                              data-original-text="${bullet}"
                                              @click=${() => this.handleMarkdownClick(bullet)}
                                          >
                                              ${bullet}
                                          </div>
                                      `
                                  )
                            : html` <div class="request-item">No content yet...</div> `}
                        ${data.topic.header
                            ? html`
                                  <insights-title>${data.topic.header}</insights-title>
                                  ${data.topic.bullets
                                      .slice(0, 3)
                                      .map(
                                          (bullet, index) => html`
                                              <div
                                                  class="markdown-content"
                                                  data-markdown-id="topic-${index}"
                                                  data-original-text="${bullet}"
                                                  @click=${() => this.handleMarkdownClick(bullet)}
                                              >
                                                  ${bullet}
                                              </div>
                                          `
                                      )}
                              `
                            : ''}
                        ${data.actions.length > 0
                            ? html`
                                  <insights-title>Actions</insights-title>
                                  ${data.actions
                                      .slice(0, 5)
                                      .map(
                                          (action, index) => html`
                                              <div
                                                  class="markdown-content"
                                                  data-markdown-id="action-${index}"
                                                  data-original-text="${action}"
                                                  @click=${() => this.handleMarkdownClick(action)}
                                              >
                                                  ${action}
                                              </div>
                                          `
                                      )}
                              `
                            : ''}
                        ${this.hasCompletedRecording && data.followUps && data.followUps.length > 0
                            ? html`
                                  <insights-title>Follow-Ups</insights-title>
                                  ${data.followUps.map(
                                      (followUp, index) => html`
                                          <div
                                              class="markdown-content"
                                              data-markdown-id="followup-${index}"
                                              data-original-text="${followUp}"
                                              @click=${() => this.handleMarkdownClick(followUp)}
                                          >
                                              ${followUp}
                                          </div>
                                      `
                                  )}
                              `
                            : ''}
                    `}
            </div>
        `;
    }
}

customElements.define('summary-view', SummaryView); 