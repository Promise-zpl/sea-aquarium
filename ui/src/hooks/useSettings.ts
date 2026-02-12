'use client'

import { useState, useEffect, useCallback } from 'react'
import { Settings, UserPreferences } from '@/types'
import { settingsStorage } from '@/lib/storage'
import { generateUUID } from '@/lib/crypto-polyfill'

export function useSettings() {
  const [settings, setSettings] = useState<Settings>({
    theme: 'system',
    language: 'en',
    streamEnabled: true,
    showTokenCount: true,
  })
  const [preferences, setPreferences] = useState<UserPreferences>({
    settings,
    favoriteMessages: [],
    recentProviders: [],
    customPrompts: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load settings and preferences
  const loadSettings = useCallback(() => {
    try {
      setLoading(true)
      setError(null)

      const loadedSettings = settingsStorage.getSettings()
      const loadedPreferences = settingsStorage.getUserPreferences()

      setSettings(loadedSettings)
      setPreferences(loadedPreferences)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  // Save settings
  const saveSettings = useCallback((newSettings: Settings) => {
    try {
      setError(null)
      settingsStorage.saveSettings(newSettings)
      setSettings(newSettings)
      setPreferences(prev => ({ ...prev, settings: newSettings }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    }
  }, [])

  // Update a single setting
  const updateSetting = useCallback((key: keyof Settings, value: Settings[typeof key]) => {
    const newSettings = { ...settings, [key]: value }
    saveSettings(newSettings)
  }, [settings, saveSettings])

  // Theme management
  const setTheme = useCallback((theme: Settings['theme']) => {
    updateSetting('theme', theme)
  }, [updateSetting])

  const getEffectiveTheme = useCallback((): 'light' | 'dark' => {
    if (settings.theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return settings.theme
  }, [settings.theme])

  // Language management
  const setLanguage = useCallback((language: string) => {
    updateSetting('language', language)
  }, [updateSetting])

  // Stream settings
  const setStreamEnabled = useCallback((enabled: boolean) => {
    updateSetting('streamEnabled', enabled)
  }, [updateSetting])

  const setShowTokenCount = useCallback((show: boolean) => {
    updateSetting('showTokenCount', show)
  }, [updateSetting])

  // Default provider/model
  const setDefaultProvider = useCallback((providerId?: string) => {
    updateSetting('defaultProvider', providerId)
  }, [updateSetting])

  const setDefaultModel = useCallback((model?: string) => {
    updateSetting('defaultModel', model)
  }, [updateSetting])

  // Recent providers
  const addRecentProvider = useCallback((providerId: string) => {
    try {
      settingsStorage.addRecentProvider(providerId)
      setPreferences(prev => {
        const recentProviders = prev.recentProviders.filter(id => id !== providerId)
        recentProviders.unshift(providerId)
        return {
          ...prev,
          recentProviders: recentProviders.slice(0, 5),
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add recent provider')
    }
  }, [])

  // Custom prompts
  const addCustomPrompt = useCallback((name: string, content: string) => {
    try {
      setError(null)
      settingsStorage.addCustomPrompt(name, content)
      setPreferences(prev => ({
        ...prev,
        customPrompts: [
          ...prev.customPrompts,
          {
            id: generateUUID(),
            name,
            content,
          },
        ],
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add custom prompt')
    }
  }, [])

  const updateCustomPrompt = useCallback((id: string, name: string, content: string): boolean => {
    try {
      setError(null)
      const success = settingsStorage.updateCustomPrompt(id, name, content)
      if (success) {
        setPreferences(prev => ({
          ...prev,
          customPrompts: prev.customPrompts.map(p =>
            p.id === id ? { ...p, name, content } : p
          ),
        }))
      }
      return success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update custom prompt')
      return false
    }
  }, [])

  const deleteCustomPrompt = useCallback((id: string): boolean => {
    try {
      setError(null)
      const success = settingsStorage.deleteCustomPrompt(id)
      if (success) {
        setPreferences(prev => ({
          ...prev,
          customPrompts: prev.customPrompts.filter(p => p.id !== id),
        }))
      }
      return success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete custom prompt')
      return false
    }
  }, [])

  // Reset to defaults
  const resetToDefaults = useCallback(() => {
    const defaultSettings: Settings = {
      theme: 'system',
      language: 'en',
      streamEnabled: true,
      showTokenCount: true,
    }
    saveSettings(defaultSettings)
  }, [saveSettings])

  // Export settings
  const exportSettings = useCallback(() => {
    const data = {
      settings,
      preferences,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ai-playground-settings.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [settings, preferences])

  // Import settings
  const importSettings = useCallback((file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)
          if (data.settings) {
            saveSettings(data.settings)
          }
          if (data.preferences) {
            settingsStorage.saveUserPreferences(data.preferences)
            setPreferences(data.preferences)
          }
          resolve(true)
        } catch (err) {
          setError('Failed to import settings: Invalid file format')
          resolve(false)
        }
      }
      reader.onerror = () => {
        setError('Failed to read settings file')
        resolve(false)
      }
      reader.readAsText(file)
    })
  }, [saveSettings])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    settings,
    preferences,
    loading,
    error,
    saveSettings,
    updateSetting,
    setTheme,
    getEffectiveTheme,
    setLanguage,
    setStreamEnabled,
    setShowTokenCount,
    setDefaultProvider,
    setDefaultModel,
    addRecentProvider,
    addCustomPrompt,
    updateCustomPrompt,
    deleteCustomPrompt,
    resetToDefaults,
    exportSettings,
    importSettings,
    clearError,
    refresh: loadSettings,
  }
}