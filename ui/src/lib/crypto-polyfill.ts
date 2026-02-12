// Crypto polyfill for environments where crypto.randomUUID is not available
export const generateUUID = (): string => {
  // Check if crypto.randomUUID is available and not this polyfill itself
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function' &&
    crypto.randomUUID !== generateUUID
  ) {
    return crypto.randomUUID()
  }

  // Fallback implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Export a compatibility layer
export const cryptoCompat = {
  randomUUID: generateUUID,
};