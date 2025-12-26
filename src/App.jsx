import React, { useState, useEffect } from 'react'
import './App.css'
import { storage } from './storage'

// Default preset tags
const PRESET_TAGS = [
  { name: 'Contemporary', color: '#6bcf7f' },
  { name: 'Classical', color: '#4d96ff' },
  { name: 'Teaching Use', color: '#ff6b6b' },
  { name: 'Award Winning', color: '#ffa500' }
]

const TAG_COLORS = [
  { name: 'Red', hex: '#ff6b6b' },
  { name: 'Orange', hex: '#ffa500' },
  { name: 'Yellow', hex: '#ffd93d' },
  { name: 'Green', hex: '#6bcf7f' },
  { name: 'Blue', hex: '#4d96ff' },
  { name: 'Purple', hex: '#b084cc' },
  { name: 'Pink', hex: '#ff9ed8' },
  { name: 'Gray', hex: '#999999' }
]

function App() {
  const [plays, setPlays] = useState([])
  const [customTags, setCustomTags] = useState([])
  const [view, setView] = useState('list') // 'list', 'add', 'edit', 'detail', 'manageTags'
  const [selectedPlay, setSelectedPlay] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('title') // 'title', 'playwright', 'year'
  const [filterPlaywright, setFilterPlaywright] = useState('all')
  const [filterTags, setFilterTags] = useState([]) // Array of tag names to filter by
  const [darkMode, setDarkMode] = useState(false)

  // Load plays, custom tags, and dark mode on mount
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

  // Apply dark mode class to body
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
  }, [darkMode])

  const toggleDarkMode = async () => {
    const newMode = !darkMode
    setDarkMode(newMode)
    await storage.setSetting('darkMode', JSON.stringify(newMode))
  }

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

  const updatePlay = async (updatedPlay) => {
    await storage.updatePlay(updatedPlay)
    setPlays(plays.map(play => play.id === updatedPlay.id ? updatedPlay : play))
    setView('list')
    setSelectedPlay(null)
  }

  const deletePlay = async (id) => {
    if (window.confirm('Are you sure you want to delete this play?')) {
      await storage.deletePlay(id)
      setPlays(plays.filter(play => play.id !== id))
      setView('list')
      setSelectedPlay(null)
    }
  }

  const addCustomTag = async (tag) => {
    await storage.addCustomTag(tag)
    setCustomTags([...customTags, tag])
  }

  const updateCustomTag = async (oldName, newTag) => {
    await storage.updateCustomTag(oldName, newTag)
    setCustomTags(customTags.map(tag => tag.name === oldName ? newTag : tag))
    // Update all plays that use this tag
    setPlays(plays.map(play => ({
      ...play,
      tags: play.tags?.map(t => t === oldName ? newTag.name : t) || []
    })))
  }

  const deleteCustomTag = async (tagName) => {
    if (window.confirm(`Delete tag "${tagName}"? It will be removed from all plays.`)) {
      await storage.deleteCustomTag(tagName)
      setCustomTags(customTags.filter(tag => tag.name !== tagName))
      // Remove from all plays
      setPlays(plays.map(play => ({
        ...play,
        tags: play.tags?.filter(t => t !== tagName) || []
      })))
    }
  }

  // Helper function to get full playwright name
  const getPlaywrightName = (play) => {
    // Handle old format (single playwright field)
    if (play.playwright && !play.playwrightFirstName) {
      return play.playwright
    }
    // New format (separate first and last name)
    return `${play.playwrightFirstName || ''} ${play.playwrightLastName || ''}`.trim()
  }

  // Get all available tags (preset + custom)
  const getAllTags = () => {
    return [...PRESET_TAGS, ...customTags]
  }

  const getFilteredAndSortedPlays = () => {
    let filtered = plays

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(play => {
        const fullName = getPlaywrightName(play)
        return play.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
               fullName.toLowerCase().includes(searchQuery.toLowerCase())
      })
    }

    // Playwright filter
    if (filterPlaywright !== 'all') {
      filtered = filtered.filter(play => getPlaywrightName(play) === filterPlaywright)
    }

    // Tags filter - show plays that have ANY of the selected tags
    if (filterTags.length > 0) {
      filtered = filtered.filter(play => {
        const playTags = play.tags || []
        return filterTags.some(filterTag => playTags.includes(filterTag))
      })
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title)
      } else if (sortBy === 'playwright') {
        // Sort by last name first, then first name
        const aLastName = a.playwrightLastName || a.playwright || ''
        const bLastName = b.playwrightLastName || b.playwright || ''
        const lastNameCompare = aLastName.localeCompare(bLastName)
        if (lastNameCompare !== 0) return lastNameCompare
        
        const aFirstName = a.playwrightFirstName || ''
        const bFirstName = b.playwrightFirstName || ''
        return aFirstName.localeCompare(bFirstName)
      } else if (sortBy === 'year') {
        return (a.year || 0) - (b.year || 0)
      }
      return 0
    })

    return filtered
  }

  const getUniquePlaywrights = () => {
    return [...new Set(plays.map(play => getPlaywrightName(play)))].sort()
  }

  // Get all unique tags used in plays
  const getUsedTags = () => {
    const allTags = getAllTags()
    const usedTagNames = new Set()
    plays.forEach(play => {
      if (play.tags) {
        play.tags.forEach(tag => usedTagNames.add(tag))
      }
    })
    return allTags.filter(tag => usedTagNames.has(tag.name))
  }

  return (
    <div className="app">
      {view === 'list' && (
        <ListView
          plays={getFilteredAndSortedPlays()}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          sortBy={sortBy}
          setSortBy={setSortBy}
          filterPlaywright={filterPlaywright}
          setFilterPlaywright={setFilterPlaywright}
          filterTags={filterTags}
          setFilterTags={setFilterTags}
          playwrights={getUniquePlaywrights()}
          availableTags={getUsedTags()}
          allTags={getAllTags()}
          onAddPlay={() => setView('add')}
          onManageTags={() => setView('manageTags')}
          onViewPlay={(play) => {
            setSelectedPlay(play)
            setView('detail')
          }}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      {view === 'add' && (
        <PlayForm
          onSave={addPlay}
          onCancel={() => setView('list')}
          allTags={getAllTags()}
          onManageTags={() => setView('manageTags')}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      {view === 'edit' && selectedPlay && (
        <PlayForm
          play={selectedPlay}
          onSave={updatePlay}
          onCancel={() => {
            setView('detail')
            setSelectedPlay(null)
          }}
          allTags={getAllTags()}
          onManageTags={() => setView('manageTags')}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      {view === 'detail' && selectedPlay && (
        <DetailView
          play={selectedPlay}
          onEdit={() => setView('edit')}
          onDelete={deletePlay}
          onBack={() => {
            setView('list')
            setSelectedPlay(null)
          }}
          allTags={getAllTags()}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}

      {view === 'manageTags' && (
        <ManageTagsView
          customTags={customTags}
          onAddTag={addCustomTag}
          onUpdateTag={updateCustomTag}
          onDeleteTag={deleteCustomTag}
          onBack={() => setView('list')}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      )}
    </div>
  )
}

function ListView({ plays, searchQuery, setSearchQuery, sortBy, setSortBy, filterPlaywright, setFilterPlaywright, filterTags, setFilterTags, playwrights, availableTags, allTags, onAddPlay, onManageTags, onViewPlay, darkMode, onToggleDarkMode }) {
  // Helper to get playwright name
  const getPlaywrightName = (play) => {
    if (play.playwright && !play.playwrightFirstName) {
      return play.playwright
    }
    return `${play.playwrightFirstName || ''} ${play.playwrightLastName || ''}`.trim()
  }

  // Get tag info by name
  const getTagInfo = (tagName) => {
    return allTags.find(t => t.name === tagName)
  }

  const toggleTagFilter = (tagName) => {
    if (filterTags.includes(tagName)) {
      setFilterTags(filterTags.filter(t => t !== tagName))
    } else {
      setFilterTags([...filterTags, tagName])
    }
  }

  return (
    <div className="list-view">
      <header className="header">
        <h1>Play Organizer</h1>
        <div className="header-actions">
          <label className="dark-mode-toggle-container" title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
            <input 
              type="checkbox" 
              checked={darkMode} 
              onChange={onToggleDarkMode}
              className="dark-mode-checkbox"
            />
            <span className="toggle-slider"></span>
          </label>
          <button className="manage-tags-button" onClick={onManageTags}>Manage Tags</button>
          <button className="add-button" onClick={onAddPlay}>+ Add Play</button>
        </div>
      </header>

      <div className="controls">
        <input
          type="text"
          className="search-input"
          placeholder="Search plays or playwrights..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <div className="filters">
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="select">
            <option value="title">Sort: A-Z</option>
            <option value="playwright">Sort: Playwright</option>
            <option value="year">Sort: Year</option>
          </select>

          <select value={filterPlaywright} onChange={(e) => setFilterPlaywright(e.target.value)} className="select">
            <option value="all">All Playwrights</option>
            {playwrights.map(pw => (
              <option key={pw} value={pw}>{pw}</option>
            ))}
          </select>
        </div>

        {availableTags.length > 0 && (
          <div className="tag-filters">
            <span className="filter-label">Filter by tags:</span>
            <div className="tag-filter-buttons">
              {availableTags.map(tag => (
                <button
                  key={tag.name}
                  className={`tag-filter-button ${filterTags.includes(tag.name) ? 'active' : ''}`}
                  style={{ 
                    backgroundColor: filterTags.includes(tag.name) ? tag.color : 'transparent',
                    borderColor: tag.color,
                    color: filterTags.includes(tag.name) ? '#ffffff' : tag.color
                  }}
                  onClick={() => toggleTagFilter(tag.name)}
                >
                  {tag.name}
                </button>
              ))}
              {filterTags.length > 0 && (
                <button className="clear-filters-button" onClick={() => setFilterTags([])}>
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="plays-list">
        {plays.length === 0 ? (
          <div className="empty-state">
            <p>No plays found. Click "Add Play" to get started.</p>
          </div>
        ) : (
          plays.map(play => (
            <div
              key={play.id}
              className="play-card"
              onClick={() => onViewPlay(play)}
            >
              <div className="play-card-header">
                <h3>{play.title}</h3>
              </div>
              <p className="playwright">{getPlaywrightName(play)}</p>
              {play.year && <p className="year">{play.year}</p>}
              {play.tags && play.tags.length > 0 && (
                <div className="play-tags">
                  {play.tags.map(tagName => {
                    const tagInfo = getTagInfo(tagName)
                    return tagInfo ? (
                      <span
                        key={tagName}
                        className="tag-badge"
                        style={{ backgroundColor: tagInfo.color }}
                      >
                        {tagInfo.name}
                      </span>
                    ) : null
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function PlayForm({ play, onSave, onCancel, allTags, onManageTags }) {
  const [formData, setFormData] = useState({
    title: play?.title || '',
    playwrightFirstName: play?.playwrightFirstName || '',
    playwrightLastName: play?.playwrightLastName || '',
    playwright: play?.playwright || '',
    year: play?.year || '',
    awards: play?.awards || '',
    synopsis: play?.synopsis || '',
    thoughts: play?.thoughts || '',
    futureUse: play?.futureUse || '',
    tags: play?.tags || [],
    monologues: play?.monologues || []
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title || (!formData.playwrightFirstName && !formData.playwrightLastName)) {
      alert('Title and Playwright name are required')
      return
    }
    const { playwright, ...dataToSave } = formData
    onSave(play ? { ...dataToSave, id: play.id } : dataToSave)
  }

  const toggleTag = (tagName) => {
    if (formData.tags.includes(tagName)) {
      setFormData({ ...formData, tags: formData.tags.filter(t => t !== tagName) })
    } else {
      setFormData({ ...formData, tags: [...formData.tags, tagName] })
    }
  }

  const addMonologue = () => {
    setFormData({
      ...formData,
      monologues: [...formData.monologues, { character: '', text: '', reference: '' }]
    })
  }

  const updateMonologue = (index, field, value) => {
    const newMonologues = [...formData.monologues]
    newMonologues[index][field] = value
    setFormData({ ...formData, monologues: newMonologues })
  }

  const deleteMonologue = (index) => {
    setFormData({
      ...formData,
      monologues: formData.monologues.filter((_, i) => i !== index)
    })
  }

  return (
    <div className="form-view">
      <header className="header">
        <h1>{play ? 'Edit Play' : 'Add New Play'}</h1>
        <button className="cancel-button" onClick={onCancel}>Cancel</button>
      </header>

      <form className="play-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Playwright First Name *</label>
            <input
              type="text"
              value={formData.playwrightFirstName}
              onChange={(e) => setFormData({ ...formData, playwrightFirstName: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Playwright Last Name *</label>
            <input
              type="text"
              value={formData.playwrightLastName}
              onChange={(e) => setFormData({ ...formData, playwrightLastName: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Year Written</label>
          <input
            type="number"
            value={formData.year}
            onChange={(e) => setFormData({ ...formData, year: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Awards</label>
          <textarea
            rows="2"
            value={formData.awards}
            onChange={(e) => setFormData({ ...formData, awards: e.target.value })}
            placeholder="e.g., Pulitzer Prize 2020, Tony Award Best Play 2021"
          />
        </div>

        <div className="form-group">
          <div className="tags-header">
            <label>Tags</label>
            <button type="button" className="manage-tags-link" onClick={onManageTags}>
              + Create Custom Tag
            </button>
          </div>
          <div className="tag-checkboxes">
            {allTags.map(tag => (
              <label key={tag.name} className="tag-checkbox">
                <input
                  type="checkbox"
                  checked={formData.tags.includes(tag.name)}
                  onChange={() => toggleTag(tag.name)}
                />
                <span className="tag-checkbox-label" style={{ borderColor: tag.color }}>
                  <span className="tag-color-dot" style={{ backgroundColor: tag.color }} />
                  {tag.name}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>Synopsis</label>
          <textarea
            rows="4"
            value={formData.synopsis}
            onChange={(e) => setFormData({ ...formData, synopsis: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Personal Thoughts</label>
          <textarea
            rows="4"
            value={formData.thoughts}
            onChange={(e) => setFormData({ ...formData, thoughts: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Future Use Notes</label>
          <textarea
            rows="4"
            value={formData.futureUse}
            onChange={(e) => setFormData({ ...formData, futureUse: e.target.value })}
          />
        </div>

        <div className="monologues-section">
          <div className="section-header">
            <h2>Monologues</h2>
            <button type="button" className="add-monologue-button" onClick={addMonologue}>
              + Add Monologue
            </button>
          </div>

          {formData.monologues.map((monologue, index) => (
            <div key={index} className="monologue-item">
              <div className="monologue-header">
                <h3>Monologue {index + 1}</h3>
                <button type="button" className="delete-button" onClick={() => deleteMonologue(index)}>
                  Delete
                </button>
              </div>

              <div className="form-group">
                <label>Character Name</label>
                <input
                  type="text"
                  value={monologue.character}
                  onChange={(e) => updateMonologue(index, 'character', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Reference (Act/Scene/Page)</label>
                <input
                  type="text"
                  value={monologue.reference}
                  onChange={(e) => updateMonologue(index, 'reference', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Monologue Text</label>
                <textarea
                  rows="6"
                  value={monologue.text}
                  onChange={(e) => updateMonologue(index, 'text', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="form-actions">
          <button type="submit" className="save-button">Save Play</button>
          <button type="button" className="cancel-button" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  )
}

function DetailView({ play, onEdit, onDelete, onBack, allTags }) {
  const getPlaywrightName = () => {
    if (play.playwright && !play.playwrightFirstName) {
      return play.playwright
    }
    return `${play.playwrightFirstName || ''} ${play.playwrightLastName || ''}`.trim()
  }

  const getTagInfo = (tagName) => {
    return allTags.find(t => t.name === tagName)
  }

  return (
    <div className="detail-view">
      <header className="header">
        <button className="back-button" onClick={onBack}>← Back</button>
        <div className="header-actions">
          <button className="edit-button" onClick={onEdit}>Edit</button>
          <button className="delete-button" onClick={() => onDelete(play.id)}>Delete</button>
        </div>
      </header>

      <div className="detail-content">
        <div className="detail-header">
          <h1>{play.title}</h1>
        </div>

        {play.tags && play.tags.length > 0 && (
          <div className="detail-tags">
            {play.tags.map(tagName => {
              const tagInfo = getTagInfo(tagName)
              return tagInfo ? (
                <span
                  key={tagName}
                  className="tag-badge-large"
                  style={{ backgroundColor: tagInfo.color }}
                >
                  {tagInfo.name}
                </span>
              ) : null
            })}
          </div>
        )}

        <div className="detail-meta">
          <p className="playwright"><strong>Playwright:</strong> {getPlaywrightName()}</p>
          {play.year && <p className="year"><strong>Year:</strong> {play.year}</p>}
        </div>

        {play.awards && (
          <div className="detail-section">
            <h2>Awards</h2>
            <p>{play.awards}</p>
          </div>
        )}

        {play.synopsis && (
          <div className="detail-section">
            <h2>Synopsis</h2>
            <p>{play.synopsis}</p>
          </div>
        )}

        {play.thoughts && (
          <div className="detail-section">
            <h2>Personal Thoughts</h2>
            <p>{play.thoughts}</p>
          </div>
        )}

        {play.futureUse && (
          <div className="detail-section">
            <h2>Future Use Notes</h2>
            <p>{play.futureUse}</p>
          </div>
        )}

        {play.monologues && play.monologues.length > 0 && (
          <div className="detail-section">
            <h2>Monologues</h2>
            {play.monologues.map((monologue, index) => (
              <div key={index} className="monologue-detail">
                <h3>{monologue.character || `Monologue ${index + 1}`}</h3>
                {monologue.reference && <p className="reference">{monologue.reference}</p>}
                <p className="monologue-text">{monologue.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ManageTagsView({ customTags, onAddTag, onUpdateTag, onDeleteTag, onBack }) {
  const [isAdding, setIsAdding] = useState(false)
  const [editingTag, setEditingTag] = useState(null)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0].hex)

  const handleAddTag = () => {
    if (!newTagName.trim()) {
      alert('Please enter a tag name')
      return
    }
    if ([...PRESET_TAGS, ...customTags].some(t => t.name.toLowerCase() === newTagName.trim().toLowerCase())) {
      alert('A tag with this name already exists')
      return
    }
    onAddTag({ name: newTagName.trim(), color: newTagColor })
    setNewTagName('')
    setNewTagColor(TAG_COLORS[0].hex)
    setIsAdding(false)
  }

  const handleUpdateTag = () => {
    if (!newTagName.trim()) {
      alert('Please enter a tag name')
      return
    }
    onUpdateTag(editingTag.name, { name: newTagName.trim(), color: newTagColor })
    setEditingTag(null)
    setNewTagName('')
    setNewTagColor(TAG_COLORS[0].hex)
  }

  const startEdit = (tag) => {
    setEditingTag(tag)
    setNewTagName(tag.name)
    setNewTagColor(tag.color)
    setIsAdding(false)
  }

  const cancelEdit = () => {
    setEditingTag(null)
    setIsAdding(false)
    setNewTagName('')
    setNewTagColor(TAG_COLORS[0].hex)
  }

  return (
    <div className="manage-tags-view">
      <header className="header">
        <h1>Manage Tags</h1>
        <button className="back-button" onClick={onBack}>← Back</button>
      </header>

      <div className="manage-tags-content">
        <div className="tags-section">
          <h2>Preset Tags</h2>
          <p className="section-description">These tags are always available and cannot be deleted.</p>
          <div className="tags-list">
            {PRESET_TAGS.map(tag => (
              <div key={tag.name} className="tag-item">
                <span className="tag-badge-large" style={{ backgroundColor: tag.color }}>
                  {tag.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="tags-section">
          <h2>Custom Tags</h2>
          <div className="tags-list">
            {customTags.map(tag => (
              <div key={tag.name} className="tag-item">
                {editingTag && editingTag.name === tag.name ? (
                  <div className="tag-edit-form">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="Tag name"
                    />
                    <select value={newTagColor} onChange={(e) => setNewTagColor(e.target.value)}>
                      {TAG_COLORS.map(color => (
                        <option key={color.hex} value={color.hex}>{color.name}</option>
                      ))}
                    </select>
                    <button className="save-tag-button" onClick={handleUpdateTag}>Save</button>
                    <button className="cancel-tag-button" onClick={cancelEdit}>Cancel</button>
                  </div>
                ) : (
                  <>
                    <span className="tag-badge-large" style={{ backgroundColor: tag.color }}>
                      {tag.name}
                    </span>
                    <div className="tag-actions">
                      <button className="edit-tag-button" onClick={() => startEdit(tag)}>Edit</button>
                      <button className="delete-tag-button" onClick={() => onDeleteTag(tag.name)}>Delete</button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {isAdding ? (
            <div className="tag-add-form">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tag name"
                autoFocus
              />
              <select value={newTagColor} onChange={(e) => setNewTagColor(e.target.value)}>
                {TAG_COLORS.map(color => (
                  <option key={color.hex} value={color.hex}>{color.name}</option>
                ))}
              </select>
              <button className="save-tag-button" onClick={handleAddTag}>Add Tag</button>
              <button className="cancel-tag-button" onClick={cancelEdit}>Cancel</button>
            </div>
          ) : (
            <button className="add-custom-tag-button" onClick={() => setIsAdding(true)}>
              + Add Custom Tag
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
