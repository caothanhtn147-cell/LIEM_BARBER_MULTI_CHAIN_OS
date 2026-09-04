import React from 'react';
import { Bell, X, Sparkles, MessageSquare, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function NotificationToast({ notification, onClose, onClick }) {
  if (!notification) return null;

  return (
    <div className="fixed top-20 right-4 z-50 max-w-sm w-full animate-in slide-in-from-top-4 duration-300">
      <div 
        onClick={onClick}
        className="bg-[#121824]/95 backdrop-blur-xl border-2 border-amber-500/80 rounded-2xl p-4 shadow-2xl text-white cursor-pointer hover:border-amber-400 transition flex items-start gap-3 relative overflow-hidden group"
      >
        {/* Animated Glow Border */}
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/10 to-transparent pointer-events-none" />

        <div className="w-10 h-10 rounded-xl bg-amber-500 text-black flex items-center justify-center shrink-0 font-black shadow-lg shadow-amber-500/30 group-hover:scale-110 transition">
          {notification.type === 'booking' && '🔔'}
          {notification.type === 'feedback' && '📬'}
          {notification.type === 'broadcast' && '📢'}
          {!['booking', 'feedback', 'broadcast'].includes(notification.type) && '⚡'}
        </div>

        <div className="flex-1 pr-6">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
              {notification.badge || 'THÔNG BÁO MỚI'}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Vừa xong</span>
          </div>

          <h4 className="text-xs font-black text-white leading-snug">
            {notification.title}
          </h4>
          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2 leading-relaxed">
            {notification.body}
          </p>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-800/80 text-slate-400 hover:text-white transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
