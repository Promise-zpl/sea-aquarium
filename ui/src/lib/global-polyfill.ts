// Global polyfill initialization for crypto.randomUUID
import { generateUUID, cryptoCompat } from './crypto-polyfill'

// Ensure crypto.randomUUID is available globally
if (typeof globalThis !== 'undefined') {
  if (!globalThis.crypto) {
    globalThis.crypto = {} as Crypto
  }

  if (!globalThis.crypto.randomUUID) {
    globalThis.crypto.randomUUID = generateUUID as () => `${string}-${string}-${string}-${string}-${string}`
  }
}

// Also export for direct import
export { generateUUID, cryptoCompat }