'use client'

import { useState, useEffect } from 'react'

export function useClientStorage() {
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const setItem = (key: string, value: any): boolean => {
    if (!isClient) return false

    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (error) {
      console.error('Failed to save to localStorage:', error)
      return false
    }
  }

  const getItem = <T>(key: string, defaultValue?: T): T | null => {
    if (!isClient) return defaultValue || null

    try {
      const item = localStorage.getItem(key)
      if (item === null) {
        return defaultValue || null
      }
      return JSON.parse(item) as T
    } catch (error) {
      console.error('Failed to read from localStorage:', error)
      return defaultValue || null
    }
  }

  const removeItem = (key: string): boolean => {
    if (!isClient) return false

    try {
      localStorage.removeItem(key)
      return true
    } catch (error) {
      console.error('Failed to remove from localStorage:', error)
      return false
    }
  }

  return {
    isClient,
    setItem,
    getItem,
    removeItem
  }
}