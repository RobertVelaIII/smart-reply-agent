# 🚀 Glass CRM & Calendar Features

## 新增功能概述

基于现有的消息回复代理系统，我们添加了智能CRM和日历调度功能，让Glass成为一个完整的智能助手。

## 🎯 智能CRM特性

### 1. 未回复消息检测
- **自动检测**: 系统会自动扫描屏幕上的消息，识别需要回复的内容
- **智能优先级**: 根据消息内容、发送者重要性和紧急程度自动评分
- **实时提醒**: 在覆盖层中显示未处理消息，提供"立即回复"按钮

### 2. 联系人智能管理
- **自动创建**: 首次检测到新联系人时自动创建记录
- **历史跟踪**: 记录每个联系人的对话历史和回复时间
- **重要性评分**: 基于互动频率和内容重要性自动评分
- **平台识别**: 支持Gmail、Discord、Slack、微信等平台

### 3. 智能回复建议
- **上下文理解**: 基于对话历史生成个性化回复
- **平台适配**: 根据不同平台的沟通风格调整回复语气
- **一键复制**: 快速复制建议回复到剪贴板

## 📅 日历调度功能

### 1. 会议检测与调度
- **智能识别**: 使用AI检测消息中的时间安排语句
- **时间解析**: 支持"明天见面"、"下午3点开会"等自然语言
- **Google Calendar集成**: 自动检查空闲时间并创建会议邀请
- **冲突检测**: 自动推荐替代时间

### 2. 会议上下文
- **背景提取**: 从联系人近期对话中提取相关背景
- **会议提醒**: 会议前显示"对话速览"
- **跟进提醒**: 会议结束后提醒发送跟进消息

## 🎨 用户界面增强

### 1. CRM视图
- **待回复消息**: 显示所有需要回复的消息，按优先级排序
- **会议建议**: 显示检测到的会议请求
- **联系人管理**: 查看和管理所有联系人

### 2. 智能覆盖层
- **实时通知**: 在屏幕右上角显示重要消息提醒
- **快速操作**: 一键标记已处理、复制回复、接受/拒绝会议
- **自动消失**: 10秒后自动隐藏通知

## 🔧 技术实现

### 数据库架构
```sql
-- 联系人表
contacts (id, name, email, platform, importance_score, ...)

-- 对话表  
conversations (id, contact_id, platform, subject, priority, ...)

-- 消息表
messages (id, conversation_id, sender, content, timestamp, ...)

-- 待回复表
pending_replies (id, message_id, priority_score, suggested_reply, ...)

-- 日历事件表
calendar_events (id, title, start_time, end_time, attendees, ...)

-- 会议建议表
meeting_suggestions (id, suggested_title, suggested_time, status, ...)
```

### 服务架构
- **CRMService**: 核心业务逻辑，处理消息检测和优先级评分
- **CalendarService**: Google Calendar集成，处理会议调度
- **Repository Pattern**: 双重数据库支持（SQLite本地 + Firebase云端）

## 🚀 使用方法

### 1. 启动CRM监控
系统会在应用启动时自动开始监控消息。无需额外配置。

### 2. 查看待回复消息
- 在主界面切换到"CRM"视图
- 查看"Pending Replies"标签页
- 按优先级查看需要回复的消息

### 3. 处理会议请求
- 在"Meeting Suggestions"标签页查看检测到的会议请求
- 点击"Accept"自动创建Google Calendar事件
- 点击"Decline"拒绝会议请求

### 4. Google Calendar集成
- 首次使用需要在设置中配置Google Calendar API
- 获取OAuth2授权后即可自动创建会议事件

## 📊 智能特性

### 优先级评分算法
```javascript
// 基础分数 (1-10)
let score = platform === 'gmail' ? 7 : 5;

// 内容关键词加分
if (content.includes('urgent')) score += 2;
if (content.includes('meeting')) score += 1;

// 联系人重要性
score += contact.importance_score * 0.3;

// 时间因素
const hoursSinceMessage = (now - message.timestamp) / (1000 * 60 * 60);
if (hoursSinceMessage > 24) score += 1; // 超过24小时未回复
```

### 会议检测模式
```javascript
const meetingPatterns = [
    /(?:tomorrow|today|next week|monday|tuesday)/i,
    /(?:morning|afternoon|evening|3pm|2:30)/i,
    /(?:meet|meeting|call|schedule|book)/i,
    /(?:zoom|teams|google meet|skype)/i
];
```

## 🔒 隐私与安全

- **本地优先**: 默认使用本地SQLite数据库
- **加密存储**: Firebase中的敏感数据自动加密
- **用户控制**: 用户可以选择是否启用云端同步

## 🎯 未来扩展

### 计划中的功能
1. **智能分类**: 自动将消息分类为工作、个人、紧急等
2. **情感分析**: 检测消息情感，调整回复语气
3. **多语言支持**: 支持中文、英文等多种语言的消息处理
4. **团队协作**: 支持团队共享联系人和会议安排
5. **AI学习**: 基于用户行为持续优化回复建议

### 自定义选项
- 调整优先级评分权重
- 自定义会议检测关键词
- 设置不同平台的回复风格
- 配置通知频率和方式

## 🐛 故障排除

### 常见问题
1. **CRM监控未启动**: 检查应用是否完全启动，查看控制台日志
2. **Google Calendar连接失败**: 确认API密钥和OAuth2配置正确
3. **消息检测不准确**: 调整AI模型的温度参数或添加自定义关键词

### 调试模式
在开发者工具中查看以下日志：
- `[CRMService]` - CRM相关操作
- `[CalendarService]` - 日历相关操作
- `[AskService]` - 消息分析过程

## 📝 更新日志

### v0.2.5 (当前版本)
- ✅ 智能CRM特性完整实现
- ✅ Google Calendar集成
- ✅ 增强UI覆盖层
- ✅ 双重数据库支持
- ✅ 实时消息监控

---

**注意**: 这些功能基于现有的Glass代码库构建，完全兼容原有的消息回复功能。新功能会在后台自动运行，不会影响现有工作流程。
