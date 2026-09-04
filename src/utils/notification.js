// Real System Notification & Synthesized Audio Chime Engine
// Liem Barber Shop OS - 100% Offline & Native OS Push

// Web Audio API Synthesized Professional Salon Chime (Zero MP3 dependencies)
export function playNotificationSound(type = 'booking') {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'booking') {
      // Pleasant Ascending Dual Chime (Ting-Ting 🔔)
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.setValueAtTime(880, now + 0.15); // A5
      osc2.frequency.setValueAtTime(1174.66, now + 0.15); // D6
      
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.15);
      osc1.stop(now + 0.8);
      osc2.stop(now + 0.8);
    } else if (type === 'feedback' || type === 'complaint') {
      // Alert Tri-Tone Chime (Ding-Dong-Dang 📬)
      osc1.frequency.setValueAtTime(523.25, now); // C5
      osc1.frequency.setValueAtTime(659.25, now + 0.12); // E5
      osc1.frequency.setValueAtTime(783.99, now + 0.24); // G5

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

      osc1.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.9);
    } else {
      // Urgent Broadcast Chime (Boom-Ring 📢)
      osc1.frequency.setValueAtTime(440, now);
      osc1.frequency.setValueAtTime(880, now + 0.2);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      osc1.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 1.0);
    }
  } catch (e) {
    console.warn('Audio Context notification failed:', e);
  }
}

// 🔊 Micro-Haptic Click Engine (Swiss Watch Mechanical Tick & Golden Accent)
export function playHapticClick(type = 'tick') {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'tick') {
      // Crisp subtle mechanical tick (Swiss Watch / Luxury Button)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.02);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    } else if (type === 'success') {
      // Golden Harmonic Micro-Chord (Booking / Payment Success)
      const osc2 = ctx.createOscillator();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc2.frequency.setValueAtTime(659.25, now + 0.04); // E5
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc2.start(now + 0.04);
      osc.stop(now + 0.15);
      osc2.stop(now + 0.15);
    } else if (type === 'tap') {
      // Soft tactile pad tap (Mobile touch)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.03);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    }
  } catch (e) {
    // Graceful silent fallback if browser audio context is blocked
  }
}

// Request Native OS Notification Permission
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    return 'denied';
  }
}

// Notification Throttle & Anti-Loop De-duplication Cache (Prevents Spam Flooding)
const lastNotificationMap = new Map();
const NOTIFICATION_COOLDOWN_MS = 6000; // 6 seconds debounce per notification type

// Trigger Real System Push Notification + Sound + Haptic Vibration with Smart Throttle
export function sendRealNotification({ title, body, type = 'booking', onClickUrl = null, force = false }) {
  const cacheKey = `${type}_${title}_${body}`;
  const now = Date.now();
  const lastTime = lastNotificationMap.get(cacheKey) || 0;

  // Suppress duplicate notifications within cooldown window
  if (!force && now - lastTime < NOTIFICATION_COOLDOWN_MS) {
    return;
  }
  lastNotificationMap.set(cacheKey, now);

  // 1. Play Synthesized Sound
  playNotificationSound(type);

  // 2. Mobile Haptic Vibration (if supported)
  if ('vibrate' in navigator) {
    try {
      navigator.vibrate([200, 100, 200, 100, 300]);
    } catch (e) {}
  }

  // 3. Native OS Notification (Windows Center / Android Drawer / macOS Notification)
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const notification = new Notification(title, {
        body: body,
        icon: '/apple-touch-icon.png',
        badge: '/apple-touch-icon.png',
        tag: `liem-barber-${type}`, // Reuses tag per category to prevent 20 popup stacks
        renotify: false
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch (err) {
      console.warn("Native notification trigger failed:", err);
    }
  }
}
