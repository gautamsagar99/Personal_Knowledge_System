# Personal Brain

A private, offline-first, cross-platform personal knowledge system. Designed to be a simple, reliable, and secure markdown-based notes application using local directories instead of databases.

## Features

- **Offline-First:** Your notes are stored purely as `.md` files in a local vault directory of your choice.
- **Auto-Save:** Seamless background saving as you type.
- **Rich Markdown Editor:** Split pane with a raw markdown editor and a beautiful live preview rendering GitHub Flavored Markdown (GFM).
- **Dark/Light Mode:** First-class support for light and dark themes.
- **Vault Configuration:** Easily switch between different local folders.

## Technology Stack

- **Electron:** Cross-platform desktop framework.
- **React 19 & TypeScript:** Modern UI development.
- **Vite:** Lightning-fast build tooling (via `electron-vite`).
- **Tailwind CSS v4:** Beautiful, utility-first styling.

## Installation

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd Personal_Knowledge_System
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```

## Running Locally

To start the application in development mode with Hot Module Replacement (HMR):
```bash
npm run dev
```

## Building the Executable

To package the application into a standalone Windows `.exe` installer, we recommend using `electron-packager` to bypass common NPM caching issues on Windows:

```bash
npx electron-packager . "Personal Brain" --platform=win32 --arch=x64 --out dist --overwrite
```
*Note: The traditional `npm run build:win` is also available via `electron-builder`.*

## Architecture

- `src/main`: Electron main process (IPC handlers, file system operations).
- `src/preload`: Preload scripts bridging Main and Renderer securely.
- `src/renderer`: React frontend code.
