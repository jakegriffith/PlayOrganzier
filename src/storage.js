// Storage adapter that works with both Electron and browser localStorage

const isElectron = typeof window !== 'undefined' && window.electronAPI && window.electronAPI.isElectron

export const storage = {
  // Check if running in Electron
  isElectron,

  // Plays
  async getPlays() {
    if (isElectron) {
      return await window.electronAPI.getPlays()
    } else {
      const saved = localStorage.getItem('plays')
      return saved ? JSON.parse(saved) : []
    }
  },

  async savePlays(plays) {
    if (!isElectron) {
      localStorage.setItem('plays', JSON.stringify(plays))
    }
    // In Electron, individual play operations handle saving
  },

  async addPlay(play) {
    if (isElectron) {
      return await window.electronAPI.addPlay(play)
    } else {
      const plays = await this.getPlays()
      const newPlay = { ...play, id: Date.now() }
      plays.push(newPlay)
      await this.savePlays(plays)
      return newPlay
    }
  },

  async updatePlay(play) {
    if (isElectron) {
      return await window.electronAPI.updatePlay(play)
    } else {
      const plays = await this.getPlays()
      const index = plays.findIndex(p => p.id === play.id)
      if (index !== -1) {
        plays[index] = play
        await this.savePlays(plays)
      }
      return play
    }
  },

  async deletePlay(id) {
    if (isElectron) {
      return await window.electronAPI.deletePlay(id)
    } else {
      const plays = await this.getPlays()
      const filtered = plays.filter(p => p.id !== id)
      await this.savePlays(filtered)
      return true
    }
  },

  // Custom Tags
  async getCustomTags() {
    if (isElectron) {
      return await window.electronAPI.getCustomTags()
    } else {
      const saved = localStorage.getItem('customTags')
      return saved ? JSON.parse(saved) : []
    }
  },

  async saveCustomTags(tags) {
    if (!isElectron) {
      localStorage.setItem('customTags', JSON.stringify(tags))
    }
  },

  async addCustomTag(tag) {
    if (isElectron) {
      return await window.electronAPI.addCustomTag(tag)
    } else {
      const tags = await this.getCustomTags()
      tags.push(tag)
      await this.saveCustomTags(tags)
      return tag
    }
  },

  async updateCustomTag(oldName, newTag) {
    if (isElectron) {
      return await window.electronAPI.updateCustomTag(oldName, newTag)
    } else {
      const tags = await this.getCustomTags()
      const index = tags.findIndex(t => t.name === oldName)
      if (index !== -1) {
        tags[index] = newTag
        await this.saveCustomTags(tags)
      }
      
      // Update plays that use this tag
      const plays = await this.getPlays()
      plays.forEach(play => {
        if (play.tags) {
          play.tags = play.tags.map(t => t === oldName ? newTag.name : t)
        }
      })
      await this.savePlays(plays)
      
      return newTag
    }
  },

  async deleteCustomTag(tagName) {
    if (isElectron) {
      return await window.electronAPI.deleteCustomTag(tagName)
    } else {
      const tags = await this.getCustomTags()
      const filtered = tags.filter(t => t.name !== tagName)
      await this.saveCustomTags(filtered)
      
      // Remove from plays
      const plays = await this.getPlays()
      plays.forEach(play => {
        if (play.tags) {
          play.tags = play.tags.filter(t => t !== tagName)
        }
      })
      await this.savePlays(plays)
      
      return true
    }
  },

  // Settings
  async getSetting(key) {
    if (isElectron) {
      return await window.electronAPI.getSetting(key)
    } else {
      return localStorage.getItem(key)
    }
  },

  async setSetting(key, value) {
    if (isElectron) {
      return await window.electronAPI.setSetting(key, value)
    } else {
      localStorage.setItem(key, value)
      return true
    }
  }
}
