// Re-export all types
export * from './provider'
export * from './chat'
export * from './comparison'
export * from './evaluation'
export * from './api'
export * from './text-to-image'

// Common utility types
export interface Settings {
  theme: 'light' | 'dark' | 'system'
  language: string
  defaultProvider?: string
  defaultModel?: string
  streamEnabled: boolean
  showTokenCount: boolean
}

export interface UserPreferences {
  settings: Settings
  favoriteMessages: string[]
  recentProviders: string[]
  customPrompts: Array<{
    id: string
    name: string
    content: string
  }>
}