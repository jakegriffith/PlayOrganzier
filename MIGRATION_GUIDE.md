# Storage Migration Guide

The app currently uses `localStorage` directly. To work with Electron's SQLite database, we need to use the `storage` adapter that's already imported.

## What's Already Done
- Storage adapter created (`src/storage.js`)
- Import added to App.jsx: `import { storage } from './storage'`
- Electron infrastructure complete

## What Needs Updating in App.jsx

The app works perfectly in the browser now. To make it also work in Electron, replace these localStorage calls with storage adapter calls:

### 1. Loading Data (useEffect at line ~40)
**Current:**
```javascript
useEffect(() => {
  const savedPlays = localStorage.getItem('plays')
  if (savedPlays) {
    setPlays(JSON.parse(savedPlays))
  }
  const savedCustomTags = localStorage.getItem('customTags')
  if (savedCustomTags) {
    setCustomTags(JSON.parse(savedCustomTags))
  }
  const savedDarkMode = localStorage.getItem('darkMode')
  if (savedDarkMode) {
    setDarkMode(JSON.parse(savedDarkMode))
  }
}, [])
```

**Update to:**
```javascript
useEffect(() => {
  const loadData = async () => {
    const savedPlays = await storage.getPlays()
    setPlays(savedPlays)
    
    const savedCustomTags = await storage.getCustomTags()
    setCustomTags(savedCustomTags)
    
    const savedDarkMode = await storage.getSetting('darkMode')
    if (savedDarkMode) {
      setDarkMode(JSON.parse(savedDarkMode))
    }
  }
  loadData()
}, [])
```

### 2. Remove the Save Effects (lines ~65-75)
**Delete these three useEffect blocks** - the storage adapter handles saving automatically:
```javascript
// DELETE THIS:
useEffect(() => {
  localStorage.setItem('plays', JSON.stringify(plays))
}, [plays])

// DELETE THIS:
useEffect(() => {
  localStorage.setItem('customTags', JSON.stringify(customTags))
}, [customTags])

// DELETE THIS:
useEffect(() => {
  localStorage.setItem('darkMode', JSON.stringify(darkMode))
}, [darkMode])
```

### 3. Update toggleDarkMode function
**Current:**
```javascript
const toggleDarkMode = () => {
  setDarkMode(!darkMode)
}
```

**Update to:**
```javascript
const toggleDarkMode = async () => {
  const newMode = !darkMode
  setDarkMode(newMode)
  await storage.setSetting('darkMode', JSON.stringify(newMode))
}
```

### 4. Update addPlay function
**Current:**
```javascript
const addPlay = (play) => {
  const newPlay = {
    ...play,
    id: Date.now(),
    monologues: play.monologues || [],
    tags: play.tags || []
  }
  setPlays([...plays, newPlay])
  setView('list')
}
```

**Update to:**
```javascript
const addPlay = async (play) => {
  const playData = {
    ...play,
    monologues: play.monologues || [],
    tags: play.tags || []
  }
  const newPlay = await storage.addPlay(playData)
  setPlays([...plays, newPlay])
  setView('list')
}
```

### 5. Update updatePlay function
**Current:**
```javascript
const updatePlay = (updatedPlay) => {
  setPlays(plays.map(play => play.id === updatedPlay.id ? updatedPlay : play))
  setView('list')
  setSelectedPlay(null)
}
```

**Update to:**
```javascript
const updatePlay = async (updatedPlay) => {
  await storage.updatePlay(updatedPlay)
  setPlays(plays.map(play => play.id === updatedPlay.id ? updatedPlay : play))
  setView('list')
  setSelectedPlay(null)
}
```

### 6. Update deletePlay function
**Current:**
```javascript
const deletePlay = (id) => {
  if (window.confirm('Are you sure you want to delete this play?')) {
    setPlays(plays.filter(play => play.id !== id))
    setView('list')
    setSelectedPlay(null)
  }
}
```

**Update to:**
```javascript
const deletePlay = async (id) => {
  if (window.confirm('Are you sure you want to delete this play?')) {
    await storage.deletePlay(id)
    setPlays(plays.filter(play => play.id !== id))
    setView('list')
    setSelectedPlay(null)
  }
}
```

### 7. Update tag functions similarly
Apply the same pattern to:
- `addCustomTag` → `await storage.addCustomTag(tag)`
- `updateCustomTag` → `await storage.updateCustomTag(oldName, newTag)`
- `deleteCustomTag` → `await storage.deleteCustomTag(tagName)`

## Testing
- **Browser**: Works immediately (uses localStorage)
- **Electron**: Works with SQLite database

The storage adapter automatically detects the environment and uses the appropriate backend!
