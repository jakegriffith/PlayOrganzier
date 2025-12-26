const { app, BrowserWindow, ipcMain, Menu } = require('electron')
const path = require('path')
const Database = require('better-sqlite3')

let mainWindow
let db

// Initialize SQLite database
function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'plays.db')
  db = new Database(dbPath)
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS plays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      playwrightFirstName TEXT,
      playwrightLastName TEXT,
      playwright TEXT,
      year INTEGER,
      awards TEXT,
      synopsis TEXT,
      thoughts TEXT,
      futureUse TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS play_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      playId INTEGER NOT NULL,
      tagName TEXT NOT NULL,
      FOREIGN KEY (playId) REFERENCES plays(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS monologues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      playId INTEGER NOT NULL,
      character TEXT,
      reference TEXT,
      text TEXT,
      FOREIGN KEY (playId) REFERENCES plays(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS custom_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `)

  console.log('Database initialized at:', dbPath)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#ffffff'
  })

  // Load the app
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:3000')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // Create application menu
  createMenu()
}

function createMenu() {
  const template = [
    {
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'File',
      submenu: [
        { role: 'close' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// Database IPC handlers
ipcMain.handle('db:getPlays', () => {
  try {
    const plays = db.prepare('SELECT * FROM plays ORDER BY id DESC').all()
    
    // Get tags and monologues for each play
    plays.forEach(play => {
      play.tags = db.prepare('SELECT tagName FROM play_tags WHERE playId = ?').all(play.id).map(t => t.tagName)
      play.monologues = db.prepare('SELECT character, reference, text FROM monologues WHERE playId = ?').all(play.id)
    })
    
    return plays
  } catch (error) {
    console.error('Error getting plays:', error)
    return []
  }
})

ipcMain.handle('db:addPlay', (event, play) => {
  try {
    const result = db.prepare(`
      INSERT INTO plays (title, playwrightFirstName, playwrightLastName, playwright, year, awards, synopsis, thoughts, futureUse)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      play.title,
      play.playwrightFirstName || null,
      play.playwrightLastName || null,
      play.playwright || null,
      play.year || null,
      play.awards || null,
      play.synopsis || null,
      play.thoughts || null,
      play.futureUse || null
    )
    
    const playId = result.lastInsertRowid
    
    // Insert tags
    if (play.tags && play.tags.length > 0) {
      const insertTag = db.prepare('INSERT INTO play_tags (playId, tagName) VALUES (?, ?)')
      play.tags.forEach(tag => insertTag.run(playId, tag))
    }
    
    // Insert monologues
    if (play.monologues && play.monologues.length > 0) {
      const insertMonologue = db.prepare('INSERT INTO monologues (playId, character, reference, text) VALUES (?, ?, ?, ?)')
      play.monologues.forEach(m => insertMonologue.run(playId, m.character, m.reference, m.text))
    }
    
    return { ...play, id: playId }
  } catch (error) {
    console.error('Error adding play:', error)
    throw error
  }
})

ipcMain.handle('db:updatePlay', (event, play) => {
  try {
    db.prepare(`
      UPDATE plays 
      SET title = ?, playwrightFirstName = ?, playwrightLastName = ?, playwright = ?, year = ?, awards = ?, synopsis = ?, thoughts = ?, futureUse = ?
      WHERE id = ?
    `).run(
      play.title,
      play.playwrightFirstName || null,
      play.playwrightLastName || null,
      play.playwright || null,
      play.year || null,
      play.awards || null,
      play.synopsis || null,
      play.thoughts || null,
      play.futureUse || null,
      play.id
    )
    
    // Delete existing tags and monologues
    db.prepare('DELETE FROM play_tags WHERE playId = ?').run(play.id)
    db.prepare('DELETE FROM monologues WHERE playId = ?').run(play.id)
    
    // Insert new tags
    if (play.tags && play.tags.length > 0) {
      const insertTag = db.prepare('INSERT INTO play_tags (playId, tagName) VALUES (?, ?)')
      play.tags.forEach(tag => insertTag.run(play.id, tag))
    }
    
    // Insert new monologues
    if (play.monologues && play.monologues.length > 0) {
      const insertMonologue = db.prepare('INSERT INTO monologues (playId, character, reference, text) VALUES (?, ?, ?, ?)')
      play.monologues.forEach(m => insertMonologue.run(play.id, m.character, m.reference, m.text))
    }
    
    return play
  } catch (error) {
    console.error('Error updating play:', error)
    throw error
  }
})

ipcMain.handle('db:deletePlay', (event, id) => {
  try {
    db.prepare('DELETE FROM plays WHERE id = ?').run(id)
    return true
  } catch (error) {
    console.error('Error deleting play:', error)
    throw error
  }
})

ipcMain.handle('db:getCustomTags', () => {
  try {
    return db.prepare('SELECT name, color FROM custom_tags').all()
  } catch (error) {
    console.error('Error getting custom tags:', error)
    return []
  }
})

ipcMain.handle('db:addCustomTag', (event, tag) => {
  try {
    db.prepare('INSERT INTO custom_tags (name, color) VALUES (?, ?)').run(tag.name, tag.color)
    return tag
  } catch (error) {
    console.error('Error adding custom tag:', error)
    throw error
  }
})

ipcMain.handle('db:updateCustomTag', (event, oldName, newTag) => {
  try {
    db.prepare('UPDATE custom_tags SET name = ?, color = ? WHERE name = ?').run(newTag.name, newTag.color, oldName)
    // Update tag references in play_tags
    db.prepare('UPDATE play_tags SET tagName = ? WHERE tagName = ?').run(newTag.name, oldName)
    return newTag
  } catch (error) {
    console.error('Error updating custom tag:', error)
    throw error
  }
})

ipcMain.handle('db:deleteCustomTag', (event, tagName) => {
  try {
    db.prepare('DELETE FROM custom_tags WHERE name = ?').run(tagName)
    db.prepare('DELETE FROM play_tags WHERE tagName = ?').run(tagName)
    return true
  } catch (error) {
    console.error('Error deleting custom tag:', error)
    throw error
  }
})

ipcMain.handle('db:getSetting', (event, key) => {
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
    return row ? row.value : null
  } catch (error) {
    console.error('Error getting setting:', error)
    return null
  }
})

ipcMain.handle('db:setSetting', (event, key, value) => {
  try {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
    return true
  } catch (error) {
    console.error('Error setting setting:', error)
    throw error
  }
})

app.whenReady().then(() => {
  initDatabase()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  if (db) {
    db.close()
  }
})
