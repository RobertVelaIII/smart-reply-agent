# Glass Smart Message Reply Agent – Complete Guide

## 📖 Project Overview

Glass is an Electron-based smart message reply agent that analyzes message content via screen capture and uses AI to generate personalized replies. This project adds **Smart CRM** and **Calendar scheduling** on top of the original app for a more complete message management and meeting scheduling experience.

### 🆕 New Features

- **Smart CRM**: Detects unreplied messages and manages contact relationships
- **Calendar integration**: Detects meeting requests and integrates with Google Calendar
- **Real-time notifications**: Alerts for important messages and upcoming meetings
- **Context-aware replies**: More personalized replies based on conversation history

## 🚀 Quick Start

### System Requirements

- **Node.js 20.x.x** (required)
- **Python 3.x** (for native dependency compilation)
- **Git** (for version control)

**Windows users also need:**
- Visual Studio Build Tools (for compiling native modules)

### Installation

#### 1. Check environment
```bash
# Check Node.js version
node --version
# Should show 20.x.x

# Check Python version
python --version
```

#### 2. One-step install (recommended)
```bash
cd reply-agent-main
npm run setup
```

#### 3. Manual install (alternative)
```bash
# Install main project dependencies
npm install

# Install frontend dependencies and build
cd pickleglass_web
npm install
npm run build
cd ..

# Start the app
npm start
```

## ⚙️ Configuration

### 1. AI Service Configuration

The app supports multiple AI providers. Configure at least one:

#### OpenAI API
- Get a key: https://platform.openai.com/api-keys
- In app: Settings → AI Configuration → OpenAI, then enter the key

#### Google Gemini API
- Get a key: https://aistudio.google.com/apikey
- In app: Settings → AI Configuration → Gemini, then enter the key

#### Claude API
- Get a key: https://console.anthropic.com/
- In app: Settings → AI Configuration → Claude, then enter the key

### 2. Google Calendar Integration (new)

To use calendar features, set up the Google Calendar API:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Calendar API
4. Create OAuth 2.0 credentials
5. Download the credentials file and configure it in the app

## 🎮 Feature Guide

### Core Features

#### 1. App Controls
- **Show/hide main window**: `Ctrl/Cmd + \`
- **AI Q&A mode**: `Ctrl/Cmd + Enter`
- **Move window**: `Ctrl/Cmd + Arrow keys`

#### 2. Message Reply Flow
1. Open the message interface you want to reply to (Gmail, Discord, Slack, WeChat, etc.)
2. Press `Ctrl/Cmd + Enter` to trigger AI analysis
3. The app captures the screen and analyzes the message
4. View AI-generated reply suggestions in the overlay
5. Copy or edit and send your reply

### New Features in Detail

#### 1. Smart CRM

**Location**: Main window → CRM tab

**Features**:
- **Unreplied message detection**: Scans the screen for messages and identifies unreplied ones
- **Priority ordering**: Sorts by sender importance and message urgency
- **Contact management**: Keeps contact info and conversation history
- **Smart reminders**: Shows important messages that need a reply in real time

**How to use**:
1. Switch to the "CRM" view
2. Check the "Pending Replies" tab for messages to reply to
3. Click "Reply Now" to reply quickly
4. Use the "Contacts" tab to manage contacts

#### 2. Calendar Scheduling

**Location**: Main window → CRM tab → Meeting Suggestions

**Features**:
- **Meeting request detection**: Detects time-related phrases in messages
- **Google Calendar integration**: Checks availability and avoids conflicts
- **Smart suggestions**: Suggests suitable meeting times
- **Meeting context**: Provides conversation context around meetings

**How to use**:
1. Mention a meeting time in a message (e.g. "meeting tomorrow at 3pm")
2. The system detects it and creates a meeting suggestion
3. Open the "Meeting Suggestions" tab to see suggestions
4. Click "Accept" to create a calendar event, or "Decline" to reject

#### 3. Real-time Notifications

**Location**: Notification area (top-right of the app)

**Features**:
- **Important message alerts**: Notifications for high-priority messages
- **Meeting reminders**: Upcoming meeting reminders
- **Reply reminders**: Reminders for messages left unreplied for too long

### Advanced Features

#### 1. Personalization
- **Reply style**: Adjust tone by platform (formal/casual)
- **Language habits**: Learn your writing style and common phrases
- **Priority rules**: Customize contact importance and message urgency

#### 2. Data Management
- **Local storage**: Data stored in a local SQLite database
- **Cloud sync**: Optional Firebase sync
- **Export**: Export conversation history and contact data

## 🔧 Development & Debugging

### Development mode
```bash
# Start the dev server
npm run watch:renderer

# In another terminal, start the app
npm start
```

### Debugging
1. **Logs**: Detailed logs are printed in the console while the app runs
2. **DevTools**: Press `F12` to open Developer Tools
3. **Database**: Use an SQLite client to inspect the local database

### Production build
```bash
# Build all components
npm run build:all

# Package the app
npm run build
```

## 🐛 Troubleshooting

### 1. Dependency install issues
```bash
# Clear cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### 2. Native module build failure (Windows)
```bash
# Install Windows build tools
npm install --global windows-build-tools
```

### 3. Permissions (macOS)
- System Preferences → Security & Privacy → Privacy → Screen Recording
- Allow the Glass app to record the screen

### 4. Port in use
```bash
# Find process using the port
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows
```

## 📊 Feature Comparison

| Feature | Original Glass | Enhanced Glass |
|--------|----------------|----------------|
| Basic message reply | ✅ | ✅ |
| Multi-platform support | ✅ | ✅ |
| Multiple AI providers | ✅ | ✅ |
| Smart CRM | ❌ | ✅ **New** |
| Calendar integration | ❌ | ✅ **New** |
| Real-time notifications | ❌ | ✅ **New** |
| Contact management | ❌ | ✅ **New** |
| Meeting detection | ❌ | ✅ **New** |
| Priority ordering | ❌ | ✅ **New** |
| Historical context | ❌ | ✅ **New** |

## 🎯 Example Use Cases

### Use case 1: Important email
1. Open Gmail and see an unread email from an important client
2. The system detects and marks it as high priority
3. A notification appears in the top-right
4. Use the shortcut to trigger AI analysis
5. Get a personalized reply based on past conversations

### Use case 2: Team meeting
1. Receive a Slack message like "meeting tomorrow afternoon to discuss project progress"
2. The system detects the meeting request
3. It checks your Google Calendar for free slots
4. Meeting suggestions appear in the CRM
5. Accept with one click to create a calendar event

### Use case 3: Multiple conversations
1. Handle messages from Discord, WeChat, and Gmail at once
2. CRM collects all pending replies
3. They are shown in priority order
4. Work through them so important messages are not missed

## 🔒 Privacy & Security

- **Local processing**: Message analysis runs locally; sensitive data is not uploaded
- **Encryption**: End-to-end encryption for cloud sync
- **Permissions**: Minimal permissions; only what’s needed is requested
- **Open source**: Full source code is available for review

## 📈 Performance

- **Caching**: Caches common AI responses to reduce API calls
- **Async processing**: Message analysis runs in the background
- **Resource management**: Cleans up temporary files and manages memory
- **Network**: Retry and error handling for API calls

## 🚀 Roadmap

- **More platforms**: Support for additional messaging apps
- **AI models**: Integration with more advanced models
- **Team features**: Shared templates and collaboration
- **Mobile**: Mobile app support

## 💡 Ideas for Future Enhancements

After the core features, here are some optional ideas that could make Glass smarter and more useful:

### 🧠 Learning & Adaptation

**Idea**: The AI learns your reply patterns and adapts to your style over time.
- **Rationale**: The system can generate replies but doesn’t learn. By comparing your actual replies to AI suggestions, we could train a more personalized model.
- **Implementation**: Fine-tune a Transformer model and use user feedback for reinforcement learning.
- **Benefit**: Over time, the AI could sound more like you and even predict how you’d reply.

### 🎭 Sentiment-aware Replies

**Idea**: Analyze message sentiment and suggest replies that match the tone.
- **Rationale**: Replies should vary by sentiment—more positive for good news, more careful for bad news.
- **Implementation**: Add a sentiment model and generate replies that fit the detected sentiment.
- **Benefit**: Optional “mood mode,” e.g. “I’m in a bad mood today, keep replies gentler.”

### 🌍 Multi-language

**Idea**: Detect message language and reply in the same language.
- **Rationale**: In global workflows, messages come in many languages; auto-detection and switching would save time.
- **Implementation**: Language detection plus a multilingual LLM (e.g. English, Chinese, Japanese, Korean).
- **Benefit**: Could also learn how you mix languages (e.g. replying in Chinese to English emails).

### 📊 Communication Analytics

**Idea**: Analyze your communication patterns and suggest efficiency improvements.
- **Rationale**: Reply time, message length, and wording can reveal bottlenecks.
- **Implementation**: Data analysis and simple visualizations, plus a personal communication report.
- **Benefit**: E.g. “You take ~3 minutes to reply to clients on average; consider using templates.”

### 🎨 Reply Templates by Contact Type

**Idea**: Automatically choose reply templates based on contact category.
- **Rationale**: Boss, clients, friends, and family need different tones.
- **Implementation**: Use contact importance, relationship type, and history to pick or adapt templates.
- **Benefit**: Optional “role play” mode, e.g. “Today I want to sound more professional.”

### 🔮 Predictive Replies

**Idea**: Predict how the other person might respond and prepare follow-up replies.
- **Rationale**: In important conversations, anticipating reactions helps you prepare better answers.
- **Implementation**: Dialogue prediction model plus history to predict likely directions.
- **Benefit**: Useful in negotiations; you can prepare for different outcomes.

### 🎵 Voice Reply

**Idea**: Convert text replies to natural speech for voice messages.
- **Rationale**: Voice can feel more personal in supportive or celebratory contexts.
- **Implementation**: Integrate TTS with multiple voices and emotions.
- **Benefit**: Option to clone your voice so the AI can send voice messages as you.

### 🕐 Smart Time Management

**Idea**: Analyze message urgency and suggest when to reply.
- **Rationale**: Not every message needs an immediate reply; the system could learn your habits.
- **Implementation**: Use calendar, work patterns, and past reply times to suggest timing.
- **Benefit**: E.g. “This contact usually doesn’t reply after 8pm; consider replying tomorrow morning.”

### 🎯 Focus Mode

**Idea**: Adjust message handling based on your current focus (e.g. deep work vs. available).
- **Rationale**: Constant notifications can break focus; the system could infer your state.
- **Implementation**: Use screen activity, app usage, and time patterns to infer focus.
- **Benefit**: “Do not disturb” mode that still surfaces truly urgent messages.

### 🤝 Team Collaboration

**Idea**: Share reply templates and best practices across the team.
- **Rationale**: Shared style and practices can improve team efficiency.
- **Implementation**: Cloud-backed sharing with template versioning and team learning.
- **Benefit**: A “team knowledge base” so new members learn the team’s communication style.

### Summary

These ideas share one goal: **have the AI understand you, not just generate text**. By learning your behavior, communication habits, and rhythm, the system can offer more personalized and useful help.

Each idea aims for:
1. **Usefulness**: Address real pain points
2. **Feasibility**: Build on current tech
3. **Simplicity**: No extra complexity for users
4. **Differentiation**: Unique value

They can be implemented in stages, each improving the experience and paving the way for the next.

## 📞 Support

If you run into issues:

1. **Check logs**: Look at console error messages
2. **Verify config**: Confirm API keys and permissions
3. **Restart**: Try restarting the app
4. **Docs**: See the Troubleshooting section above
5. **Report**: Open a GitHub Issue with details

---

**Note**: This guide reflects the current version; behavior may change in future updates. Check the project changelog periodically.

**Version**: v0.2.4 + CRM & Calendar Features  
**Last updated**: September 14, 2025
