# Cypher - Cybersecurity Terminal IDE

$env:PATH = "/opt/homebrew/opt/node@20/bin:$env:PATH"
npm run dev:with-electron

<div align="center">

![Cypher Logo](https://via.placeholder.com/200x80/1f2937/60a5fa?text=CYPHER)

**A lightweight, AI-powered terminal IDE designed for cybersecurity professionals**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v22.15.1+-green.svg)](https://nodejs.org/)
[![Electron](https://img.shields.io/badge/Electron-v28+-blue.svg)](https://www.electronjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5.3+-blue.svg)](https://www.typescriptlang.org/)

[Features](#features) • [Installation](#installation) • [Usage](#usage) • [Configuration](#configuration) • [Development](#development) • [Contributing](#contributing)

</div>

## 🚀 Features

### 🖥️ **Advanced Terminal Integration**
- **Multi-shell support**: bash, zsh, fish (Unix), PowerShell, cmd.exe (Windows)
- **Multiple terminal tabs** with easy switching
- **Real-time terminal emulation** using xterm.js and node-pty
- **Full ANSI escape code support** with colors and cursor movements
- **Dynamic window resizing** that adapts to your workspace

### 🤖 **AI-Powered Assistant**
- **OpenAI GPT-4 integration** for intelligent cybersecurity assistance
- **Context-aware suggestions** based on command output
- **Specialized cybersecurity knowledge** for tools like nmap, metasploit, burp suite, etc.
- **Slash commands** for quick AI interactions:
  - `/explain` - Explain the last command and its purpose
  - `/analyze` - Analyze command output for security insights
  - `/fix` - Get help troubleshooting errors and failures

### 🛡️ **Cybersecurity Focus**
- **Security tool integration** and command explanation
- **Vulnerability analysis** from scan results
- **Best practices recommendations** for security testing
- **Penetration testing workflow** assistance
- **Network reconnaissance** guidance

### 🎨 **Modern UI/UX**
- **Dark mode** optimized for long terminal sessions
- **Clean, minimal interface** built with React and TailwindCSS
- **Responsive layout** with collapsible AI sidebar
- **Status bar** showing connection state, terminal info, and system details
- **Cross-platform compatibility** (macOS, Linux, Windows)

## 📋 Prerequisites

- **Node.js** v22.15.1 or later
- **npm** or **yarn** package manager
- **Git** for cloning the repository
- **OpenAI API key** (for AI features)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/cypher.git
cd cypher
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Create a `.env` file in the root directory (optional):

```env
OPENAI_API_KEY=your_openai_api_key_here
```

Note: You can also configure the API key through the app's settings panel.

## 🚀 Usage

### Development Mode

Start the application in development mode with hot reload:

```bash
npm run dev
```

This will:
- Start the React development server on `http://localhost:5173`
- Launch the Electron app in development mode
- Enable hot reloading for both frontend and backend changes

### Production Build

Build the application for production:

```bash
npm run build
```

### Create Distributable Packages

Build for all platforms:

```bash
npm run build:all
```

Or build for specific platforms:

```bash
# macOS
npm run build -- --mac

# Windows
npm run build -- --win

# Linux
npm run build -- --linux
```

## ⚙️ Configuration

### API Key Setup

1. **Open Cypher** and click the AI assistant toggle in the status bar
2. **Navigate to Settings** tab in the sidebar
3. **Enter your OpenAI API Key** in the designated field
4. **Click Save** to store the key securely

Alternatively, set the `OPENAI_API_KEY` environment variable.

### Terminal Settings

Customize your terminal experience through the settings panel:

- **Default Shell**: Set your preferred shell (bash, zsh, fish, etc.)
- **Font Size**: Adjust terminal font size (10-24px)
- **Font Family**: Choose your preferred monospace font

### Custom Prompts

Add custom AI prompts for repeated tasks:

1. Open **Settings** → **AI Configuration**
2. Add new **Custom Prompts** with shortcuts
3. Use shortcuts in the AI chat for quick access

## 🎯 Usage Examples

### Basic Terminal Operations

```bash
# Start a new terminal session
Ctrl+T (or Cmd+T on macOS)

# Toggle AI assistant (open/close)
Ctrl+L (or Cmd+L on macOS)

# Clear terminal
Ctrl+K (or Cmd+K on macOS)
```

### Dynamic UI Controls

**🎛️ Resizable AI Sidebar** - Drag the left edge of the AI sidebar to adjust width
- **Minimum width**: 280px - Compact for quick interactions  
- **Maximum width**: 600px - Expanded for detailed analysis
- **Smooth resizing** - Real-time feedback while dragging

**📜 Smart Auto-Scroll** - Chat automatically follows streaming AI responses
- **Intelligent tracking** - Only auto-scrolls when you're near the bottom
- **Manual control** - Scroll up to read previous messages without interruption
- **Quick return** - Blue scroll button appears to jump back to streaming response
- **Smooth animations** - Seamless scrolling experience during conversations

**💬 Enhanced Chat Input** - Multiline textarea with advanced controls
- **Multiline support** - Type longer, more detailed questions and requests
- **Smart placeholder** - Clear instructions including keyboard shortcuts
- **Keyboard shortcuts** - `Enter` to send, `Shift+Enter` for new lines (like modern chat apps)
- **Stop generation** - Red stop button to halt AI responses at any time
- **Visual feedback** - Dynamic button states and helpful status indicators

### ⌨️ Global Keyboard Shortcuts

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Cmd+L` / `Ctrl+L` | Toggle Chat Assistant | Opens/closes AI sidebar and focuses chat input when opening |
| `Cmd+T` / `Ctrl+T` | New Terminal | Starts a new terminal session |
| `Cmd+K` / `Ctrl+K` | Clear Terminal | Clears the current terminal |
| `Enter` | Send Message | Send message in chat (when input focused) |
| `Shift+Enter` | New Line | Add new line in chat input |

### AI Assistant Commands

**🔥 NEW: Real-Time Streaming AI** - ChatGPT-like streaming responses with markdown formatting!  
**🎯 NEW: Terminal Awareness** - The AI can now see your commands and output in real-time!

```bash
# Run a security scan
nmap -sV -sC target.com

# Use quick action buttons in the AI sidebar:
# 📊 "Analyze Current Terminal" - Get analysis of what you're doing
# 🔍 "Explain Last Command" - Understand the command you just ran
# 📈 "Analyze Last Output" - Detailed analysis of your most recent command and its output
# 💡 "Suggest Next Steps" - Get recommendations for follow-up actions

# Or ask directly:
"What am I looking at?"
"Explain this nmap output"
"What should I do next?"

# Analyze the scan results
/analyze

# Get help if something fails
/fix
```

### Cybersecurity Workflows

1. **Network Reconnaissance**:
   ```bash
   nmap -sn 192.168.1.0/24
   /analyze
   ```

2. **Port Scanning**:
   ```bash
   nmap -sS -O target.com
   /explain
   ```

3. **Vulnerability Assessment**:
   ```bash
   nikto -h http://target.com
   /analyze
   ```

## 🏗️ Development

### Project Structure

```
cypher/
├── electron/                 # Electron main process
│   ├── main.js              # App entry point
│   ├── preload.js           # Preload scripts for security
│   ├── menu.js              # Application menus
│   └── server.js            # Backend server (Express + Socket.io)
├── src/                     # React frontend
│   ├── components/          # React components
│   │   ├── Terminal.tsx     # xterm.js integration
│   │   ├── Sidebar.tsx      # AI assistant panel
│   │   └── StatusBar.tsx    # Status information
│   ├── contexts/            # React contexts
│   │   ├── TerminalContext.tsx
│   │   ├── AIContext.tsx
│   │   └── SettingsContext.tsx
│   ├── services/            # Business logic
│   │   └── aiService.ts     # AI integration
│   ├── types/               # TypeScript definitions
│   │   └── index.ts
│   ├── App.tsx              # Main app component
│   ├── main.tsx             # React entry point
│   └── index.css            # Global styles
├── package.json             # Dependencies and scripts
├── tsconfig.json            # TypeScript configuration
├── tailwind.config.js       # TailwindCSS configuration
├── vite.config.ts           # Vite build configuration
└── README.md                # This file
```

### Key Technologies

- **Frontend**: React 18, TypeScript, TailwindCSS
- **Terminal**: xterm.js, node-pty
- **Backend**: Node.js, Express, Socket.io
- **Desktop**: Electron 28
- **AI**: OpenAI GPT-4 API
- **Build**: Vite, Electron Builder

### Development Scripts

```bash
# Start development server
npm run dev

# Start only React dev server
npm run dev:react

# Start only Electron
npm run dev:electron

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint
```

### Adding New Features

1. **Terminal Features**: Modify `src/components/Terminal.tsx` and `electron/server.js`
2. **AI Features**: Update `src/services/aiService.ts` and `src/contexts/AIContext.tsx`
3. **UI Components**: Add new components in `src/components/`
4. **Settings**: Extend `src/types/index.ts` and `src/contexts/SettingsContext.tsx`

## 🤝 Contributing

We welcome contributions from the cybersecurity community!

### Getting Started

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Guidelines

- Follow **TypeScript** best practices
- Use **meaningful commit messages**
- Add **tests** for new features
- Update **documentation** as needed
- Follow **existing code style**

### Reporting Issues

- Use the **GitHub Issues** tracker
- Include **system information** (OS, Node.js version, etc.)
- Provide **steps to reproduce** the issue
- Include **error logs** and **screenshots** if applicable

## 📜 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **xterm.js** team for the excellent terminal emulator
- **Electron** team for the cross-platform framework
- **OpenAI** for the powerful AI capabilities
- **React** and **TailwindCSS** communities for the amazing tools
- **Cybersecurity community** for inspiration and feedback

## 📞 Support

- **Documentation**: [docs.cypher-app.com](https://docs.cypher-app.com)
- **Issues**: [GitHub Issues](https://github.com/your-username/cypher/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/cypher/discussions)
- **Email**: support@cypher-app.com

---

<div align="center">

**Built with ❤️ for the cybersecurity community**

[⬆ Back to top](#cypher---cybersecurity-terminal-ide)

</div>
