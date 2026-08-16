# Personal Finance

A simple, local-only personal budgeting desktop app for Windows, with an AI assistant powered by the Claude API.

No accounts, no cloud sync. All data is stored in a single JSON file on your computer.

## Features

- **Dashboard** — current balance, total income, total expenses, recent transactions, goal progress.
- **Income & Expenses** — add/edit/delete transactions with category, description, and date; full history table.
- **Goals** — create savings goals with a target amount, current saved amount, and deadline; visual progress bars.
- **AI Assistant** — ask questions about your finances in plain English. The assistant is given your full transaction history, balance, and goals as context, so it can answer things like:
  - "How much did I spend this month?"
  - "Where am I spending too much?"
  - "Can I afford to spend $500?"
  - "How long will it take me to reach my goal?"
  - "Analyze my finances and give me some advice."

## Setup

```
npm install
npm start
```

On first launch, go to the **AI Assistant** tab and paste in a Claude API key (get one at
[console.anthropic.com](https://console.anthropic.com)). The key is saved locally on your
machine (in the same JSON data file as your transactions) and is sent directly to Anthropic's
API only when you ask a question — it never goes anywhere else. Because it's stored in plain
text on disk, keep your computer/user account secured, the same as you would for any local
config file containing a secret.

## Where your data lives

All data (transactions, goals, settings, API key) is stored in a single file:

- Windows: `%APPDATA%\personal-finance-ai\finance-data.json`
- macOS: `~/Library/Application Support/personal-finance-ai/finance-data.json`
- Linux: `~/.config/personal-finance-ai/finance-data.json`

Back it up or delete it like any other file — there is no cloud copy.

## Building a Windows installer

```
npm install
npm run dist
```

This produces an NSIS installer (`.exe`) in `dist/` using `electron-builder`. Run it on Windows
(or cross-build from another OS with Wine installed) to get a standalone installable app.

For a quick unpacked build without an installer:

```
npm run dist:dir
```

## Project structure

```
main.js       Electron main process: window creation, IPC handlers
preload.js    Secure bridge exposing a minimal `window.api` to the renderer
store.js      Local JSON data store (transactions, goals, settings)
claude.js     Builds financial context and calls the Claude API
src/
  index.html  App shell (sidebar nav + 4 sections)
  styles.css  Styling
  app.js      Renderer UI logic
```
