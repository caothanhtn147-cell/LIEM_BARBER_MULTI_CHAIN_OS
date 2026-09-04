// Safe Storage Helper to Prevent QuotaExceededError & Black Screen Crashes

export function safeGetStorage(key, defaultValue) {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return defaultValue;
    return JSON.parse(saved);
  } catch (e) {
    console.warn(`[SafeStorage] get error for ${key}:`, e);
    return defaultValue;
  }
}

export function safeSetStorage(key, value) {
  try {
    const str = JSON.stringify(value);
    // If payload exceeds 1.5MB, avoid storing in localStorage to protect 5MB browser quota
    if (str.length > 1.5 * 1024 * 1024) {
      console.warn(`[SafeStorage] Payload for "${key}" is ${str.length} bytes (skipping localStorage to prevent quota overflow)`);
      return;
    }
    localStorage.setItem(key, str);
  } catch (e) {
    console.warn(`[SafeStorage] set error for ${key}:`, e);
    // If quota exceeded, clean up old keys safely
    try {
      localStorage.removeItem('LIEM_ART_SHOWCASE_V3');
      localStorage.removeItem('LIEM_ART_SHOWCASE_V2');
      localStorage.removeItem('LIEM_THEMES_CUSTOM');
    } catch(err) {}
  }
}
