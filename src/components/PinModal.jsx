import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, ShieldCheck, RefreshCw, X } from 'lucide-react';
import { STAFF_ROLES } from '../data/mockData';

export function PinModal({ isOpen, onClose, onLogin, users, onResetPin, currentUser }) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleKeyPress = (num) => {
    if (pin.length < 6) {
      const newPin = pin + num;
      setPin(newPin);
      setError(false);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
  };

  const handleClear = () => {
    setPin('');
    setError(false);
  };

  const handleConfirm = () => {
    const success = onLogin(pin);
    if (!success) {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-white relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2 border border-amber-500/40">
            <KeyRound className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-black text-white">Chuyển Ca / Đăng Nhập Mã PIN</h3>
          <p className="text-xs text-slate-400 mt-0.5">Nhập mã PIN cá nhân để mở bàn làm việc</p>
        </div>

        {/* PIN Display with Show/Hide Toggle */}
        <div className="bg-slate-900/90 rounded-2xl p-3.5 mb-4 border border-slate-800 flex items-center justify-between">
          <div className="font-mono text-xl font-bold tracking-widest text-amber-400 pl-2">
            {pin ? (showPin ? pin : '•'.repeat(pin.length)) : <span className="text-slate-600 text-sm font-sans">Nhập mã PIN...</span>}
          </div>
          <button
            type="button"
            onClick={() => setShowPin(!showPin)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-amber-400 transition"
          >
            {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {error && (
          <div className="text-rose-400 text-xs text-center font-bold mb-3 animate-bounce">
            ⚠️ Mã PIN không chính xác! Vui lòng thử lại.
          </div>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num.toString())}
              className="py-3 rounded-2xl bg-slate-900/80 hover:bg-amber-500/20 active:bg-amber-500 active:text-black border border-slate-800 text-white font-bold text-lg transition"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 font-bold text-xs"
          >
            XÓA HẾT
          </button>
          <button
            onClick={() => handleKeyPress('0')}
            className="py-3 rounded-2xl bg-slate-900/80 hover:bg-amber-500/20 active:bg-amber-500 active:text-black border border-slate-800 text-white font-bold text-lg transition"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-400 font-bold text-sm"
          >
            ⌫
          </button>
        </div>

        <button
          onClick={handleConfirm}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 transition active:scale-95 mb-4"
        >
          Xác Nhận Đăng Nhập
        </button>

        {/* Quick Demo Switcher for All 6 Roles */}
        <div className="border-t border-slate-800/80 pt-3">
          <div className="text-[10px] uppercase font-bold text-slate-500 mb-2 flex items-center justify-between">
            <span>⚡ Chọn nhanh thành viên:</span>
            {currentUser?.role === 'boss' && (
              <span className="text-amber-400 text-[10px]">👑 Quyền Boss</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  onLogin(u.pin);
                }}
                className="p-2 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 text-left transition flex items-center gap-1.5"
              >
                <span className="text-base">{u.avatar}</span>
                <div className="truncate">
                  <div className="font-bold text-[11px] text-slate-200 truncate">{u.name}</div>
                  <div className="text-[9px] text-amber-400 font-mono">PIN: {u.pin}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
