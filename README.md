# Play Organizer

A beautiful, minimalist desktop application for organizing plays with Kindle-inspired design.

## Features

- **Playwright Organization** - Separate first/last name fields with alphabetical sorting by last name
- **Multiple Named Tags** - Preset tags (Contemporary, Classical, Teaching Use, Award Winning) plus unlimited custom tags
- **Multiple Tags Per Play** - Assign as many tags as needed to each play
- **Filtering** - Filter by ANY selected tags
- **Awards Tracking** - Optional field to track awards
- **Monologues** - Store multiple monologues per play with character names and references
- **Search & Filter** - By title, playwright, tags, or year
- **Dark Mode** - Toggle switch with saved preference
- **Clean Design** - Minimalist, Kindle-inspired aesthetic in both light and dark modes
- **Persistent Storage** - SQLite database (Electron) or localStorage (Web)

## Running the Application

### Web Version (Browser)
```bash
npm install
npm start
```
Open http://localhost:3000 in your browser.

### Desktop Version (Electron with SQLite)
```bash
npm install
npm run electron:dev
```

### Building Desktop App
```bash
npm run electron:build
```

This creates a distributable .dmg file in the `release` folder.

## Project Structure

```
Play Organizer/
├── src/
│   ├── App.jsx          # Main React application
│   ├── App.css          # Styles with dark mode support
│   ├── storage.js       # Storage adapter (Electron/localStorage)
│   ├── main.jsx         # React entry point
│   └── index.css        # Global styles
├── electron/
│   ├── main.js          # Electron main process (SQLite database)
│   └── preload.js       # Electron preload script (IPC bridge)
├── build/               # App icons (add your custom icon here)
├── dist/                # Built web app (generated)
├── release/             # Built desktop app (generated)
├── package.json         # Dependencies and scripts
└── vite.config.js       # Vite configuration

```

## Custom Icon

To add a custom icon:
1. Create a 512x512 PNG file
2. Save it as `build/icon.png`
3. Run `npm run electron:build`

## Tech Stack

- **React** - UI framework
- **Electron** - Desktop app framework
- **SQLite** (better-sqlite3) - Database for desktop app
- **Vite** - Build tool
- **CSS** - Styling with dark mode support

## Database Schema (Electron)

- **plays** - Main play information
- **play_tags** - Many-to-many relationship for tags
- **monologues** - Monologue storage
- **custom_tags** - User-created tags
- **settings** - App preferences (dark mode, etc.)

## License

MIT
