import React, { useState } from 'react';
import { 
  Building2, 
  Scissors, 
  Video, 
  Calendar, 
  Lock, 
  MapPin, 
  Flame, 
  Globe, 
  Bell, 
  CreditCard, 
  ChevronDown, 
  ShieldAlert, 
  Sparkles, 
  MessageSquarePlus, 
  Crown,
  Trophy,
  Palette,
  Menu,
  X,
  Zap,
  Wifi
} from 'lucide-react';
import { t } from '../utils/security';
import { requestNotificationPermission, playNotificationSound, playHapticClick } from '../utils/notification';
import { INITIAL_THEMES, liemLogo, BRAND_CONFIG } from '../data/mockData';
import { ChicanoRadio } from './ChicanoRadio';
import { broadcastSync } from '../utils/syncEngine';

export function Navbar({ 
  currentUser, 
  currentBranch, 
  branches, 
  onSelectBranch, 
  activeTab, 
  setActiveTab, 
  onOpenPinModal, 
  lang, 
  setLang, 
  announcements, 
  smartLockEnabled, 
  setSmartLockEnabled, 
  onOpenFeedback, 
  moduleConfig,
  currentTheme = 'chicano_gold',
  setCurrentTheme,
  brandConfig = BRAND_CONFIG,
  themeScaleMode = 'contain',
  setThemeScaleMode
}) {
  // Smart Single Active Dropdown Controller (Auto-closes previous when opening another)
  const [activeDropdown, setActiveDropdown] = useState(null); // null | 'notifications' | 'theme' | 'drawer'
  const unreadCount = announcements?.length || 0;

  const toggleDropdown = (name) => {
    playHapticClick('tap');
    setActiveDropdown(prev => prev === name ? null : name);
  };

  const closeDropdown = () => {
    setActiveDropdown(null);
  };

  const switchTab = (tabId) => {
    playHapticClick('tick');
    setActiveTab(tabId);
    closeDropdown();
  };

  const defaultTabs = [
    { id: 'boss', nameVi: 'Tổng Tư Lệnh Boss', nameEn: 'Boss HQ Dashboard', icon: 'Building2', isEnabled: true },
    { id: 'stylist', nameVi: 'Bàn Thợ Làm Việc', nameEn: 'Barber Workstation', icon: 'Scissors', isEnabled: true },
    { id: 'cashier', nameVi: 'Thu Ngân & In Bill', nameEn: 'Cashier & POS Print', icon: 'CreditCard', isEnabled: true },
    { id: 'booking', nameVi: 'Khách Đặt Lịch Online', nameEn: 'Book Appointment', icon: 'Calendar', isEnabled: true }
  ];

  const activeTabsList = (moduleConfig?.customTabs || defaultTabs).filter(t => {
    if (t.id === 'creator' && moduleConfig?.enableCapCutCreator === false) return false;
    return t.isEnabled !== false;
  });

  return (
    <>
      {/* ========================================================================= */}
      {/* 🖥️ DESKTOP PC & TABLET 2-TIER ENTERPRISE MASTER HEADER (lg: 1024px+)       */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 bg-[#0a0d13]/95 backdrop-blur-xl border-b border-amber-500/30 shadow-2xl">
        
        {/* TIER 1: BRAND IDENTITY & GLOBAL SYSTEM TOOLS */}
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4 border-b border-slate-800/80">
          
          {/* Brand Logo & Since 2015 */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setActiveTab('boss')}>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center group-hover:scale-105 transition">
              <div className="w-full h-full bg-black rounded-[14px] flex items-center justify-center overflow-hidden p-0.5">
                <img src={brandConfig?.logoUrl || liemLogo} alt="Liem Barber Sacred Heart Logo" className="w-full h-full object-contain filter drop-shadow" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-lg md:text-xl text-white tracking-wider font-mono">LIEM BARBER</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500 text-black uppercase shadow-sm">SINCE 2015</span>
              </div>
              <p className="text-[10px] text-amber-400 font-semibold tracking-tight">
                {t('brand_tagline', lang)} — CHICANO VINTAGE
              </p>
            </div>
          </div>

          {/* Right Tools (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5">
            
            {/* Branch Selector (20+ Branches) */}
            <div className="relative">
              <select
                value={currentBranch?.id}
                onChange={(e) => {
                  const b = branches.find(x => x.id === e.target.value);
                  if (b) onSelectBranch(b);
                }}
                className="appearance-none bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-xl py-2 pl-7 pr-8 text-xs font-bold text-slate-200 outline-none cursor-pointer max-w-[200px] truncate shadow-inner"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <MapPin className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* ⚡ Real-Time Cross-Device Sync Status Button */}
            <button
              onClick={() => {
                broadcastSync('LIEM_PING_SYNC', { timestamp: Date.now() });
                alert("⚡ ĐÃ KẾT NỐI ĐỒNG BỘ ĐA THIẾT BỊ (ONLINE)!\nMọi thay đổi (sửa ảnh, đổi giá, hóa đơn) giữa Máy tính và Điện thoại sẽ tự động truyền sóng trong 0.1 giây.");
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-black font-bold text-xs border border-emerald-500/30 transition shadow-sm group"
              title="Kênh Đồng Bộ Thời Gian Thực Đa Thiết Bị 0Đ"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>⚡ Đồng Bộ</span>
            </button>

            {/* Universal Feedback Hub Button */}
            <button
              onClick={onOpenFeedback}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-black font-bold text-xs border border-amber-500/30 transition shadow-sm"
              title="Đóng góp ý kiến & báo lỗi nâng cấp"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Góp Ý</span>
            </button>

            {/* Universal Notification Hub Dropdown (Desktop) */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('notifications')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition relative shadow-sm ${
                  activeDropdown === 'notifications' 
                    ? 'bg-amber-500 text-black border-amber-400 font-black' 
                    : 'bg-slate-900 border-slate-800 hover:border-amber-500/50 text-xs font-bold text-amber-300'
                }`}
                title="Trung Tâm Thông Báo & Bảng Tin Chuỗi"
              >
                <Bell className="w-3.5 h-3.5 text-amber-400" />
                <span>Thông Báo</span>
                {unreadCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {activeDropdown === 'notifications' && (
                <>
                  {/* Invisible Backdrop to close on click outside */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={closeDropdown} 
                  />

                  {/* Notification Center Dropdown */}
                  <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-[#101522] border-2 border-amber-500/60 rounded-3xl p-4 shadow-2xl z-50 text-xs animate-in zoom-in-95 space-y-3">
                    <div className="font-black text-white text-xs pb-2 border-b border-slate-800 flex justify-between items-center">
                      <span className="flex items-center gap-1.5 text-amber-300 font-extrabold text-sm">
                        <Bell className="w-4 h-4 text-amber-400" /> Trung Tâm Thông Báo
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            const res = await requestNotificationPermission();
                            playNotificationSound('booking');
                            alert("🔔 Đã phát thử chuông Ting-Ting thành công!");
                          }}
                          className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[10px] text-amber-300 font-bold border border-amber-500/30 transition"
                        >
                          🔔 Thử Chuông
                        </button>
                        <button 
                          onClick={closeDropdown}
                          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {announcements && announcements.length > 0 ? (
                        announcements.map(ann => (
                          <div key={ann.id} className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1 hover:border-amber-500/40 transition">
                            <div className="flex justify-between items-center gap-2">
                              <span className="font-bold text-amber-300 text-xs flex items-center gap-1">
                                📢 {ann.title}
                              </span>
                              <span className="text-[9px] text-slate-500 font-mono shrink-0">{ann.date}</span>
                            </div>
                            <p className="text-[10.5px] text-slate-300 leading-relaxed pt-0.5">{ann.content}</p>
                            {ann.author && (
                              <div className="text-[9px] text-amber-400/80 font-bold text-right pt-0.5">
                                — {ann.author}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-slate-400 text-xs italic">
                          Không có thông báo mới nào
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Living Theme Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('theme')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border transition shadow-sm ${
                  activeDropdown === 'theme'
                    ? 'bg-amber-500 text-black border-amber-400 font-black'
                    : 'bg-slate-900 border-slate-800 hover:border-amber-500/50 text-xs font-bold text-amber-300'
                }`}
                title="Đổi Giao Diện Sống Động (Living Themes)"
              >
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>Theme</span>
              </button>

              {activeDropdown === 'theme' && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={closeDropdown} 
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-[#121824] border-2 border-amber-500/60 rounded-3xl p-4 shadow-2xl z-50 text-xs animate-in zoom-in-95 space-y-2">
                    <div className="font-black text-white text-xs pb-2 border-b border-slate-800 flex justify-between items-center">
                      <span>🎨 Chọn Giao Diện Chuyển Động:</span>
                      <button onClick={closeDropdown} className="text-slate-400 hover:text-white">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {INITIAL_THEMES.map(th => (
                        <button
                          key={th.id}
                          onClick={() => {
                            if (setCurrentTheme) setCurrentTheme(th.id);
                            closeDropdown();
                          }}
                          className={`w-full text-left p-2.5 rounded-2xl border transition flex flex-col gap-0.5 ${
                            currentTheme === th.id
                              ? 'bg-amber-500/20 border-amber-500 text-white font-bold shadow-md'
                              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                          }`}
                        >
                          <div className="font-bold text-xs flex items-center justify-between">
                            <span>{th.nameVi}</span>
                            {currentTheme === th.id && <span className="text-[10px] text-amber-400 font-mono">Đang dùng</span>}
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-1">{th.descriptionVi}</p>
                        </button>
                      ))}
                    </div>

                    {/* 📐 Scale Mode Switcher (Thu Trọn Ảnh vs Tràn Viền) */}
                    <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
                      <div className="text-[10.5px] font-bold text-amber-300 flex items-center justify-between">
                        <span>📐 Khung Ảnh Nền:</span>
                        <span className="text-[9.5px] text-slate-400 font-normal">
                          {themeScaleMode === 'contain' ? 'Trọn vẹn 100%' : 'Tràn màn hình'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setThemeScaleMode && setThemeScaleMode('contain')}
                          className={`py-1.5 px-2 rounded-xl text-[10px] font-extrabold border transition ${
                            themeScaleMode === 'contain'
                              ? 'bg-amber-500 text-black border-amber-400 shadow-sm'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          🖼️ Thu Đủ Ảnh (100%)
                        </button>
                        <button
                          type="button"
                          onClick={() => setThemeScaleMode && setThemeScaleMode('cover')}
                          className={`py-1.5 px-2 rounded-xl text-[10px] font-extrabold border transition ${
                            themeScaleMode === 'cover'
                              ? 'bg-amber-500 text-black border-amber-400 shadow-sm'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          📺 Tràn Viền (Cover)
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 📻 Chicano Barber Oldies Radio */}
            <ChicanoRadio 
              isOpen={activeDropdown === 'radio'} 
              onToggle={() => toggleDropdown('radio')} 
              onClose={closeDropdown} 
            />

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
              className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-bold text-amber-300 transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? '🇻🇳 VN' : '🇬🇧 EN'}</span>
            </button>

            {/* User PIN Chip */}
            <button
              onClick={onOpenPinModal}
              className="flex items-center gap-2 pl-3 pr-4 py-1.5 rounded-2xl bg-gradient-to-r from-slate-900 to-[#121824] border border-amber-500/40 hover:border-amber-400 text-left transition shadow-md group"
            >
              <span className="text-xl group-hover:scale-110 transition">{currentUser?.avatar || '🧔‍♂️'}</span>
              <div>
                <div className="font-extrabold text-xs text-white leading-none truncate max-w-[110px]">
                  {currentUser?.name || 'Liêm Barber'}
                </div>
                <div className="text-[9px] font-bold text-amber-400 uppercase mt-0.5">
                  {currentUser?.role === 'boss' ? '👑 BOSS TỔNG' : 'PIN: ' + currentUser?.pin}
                </div>
              </div>
            </button>

          </div>

          {/* Mobile Top Controls (< 1024px) — STREAMLINED LUXURY ERGONOMICS */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:hidden">
            
            {/* Branch Selector on Mobile */}
            <div className="relative">
              <select
                value={currentBranch?.id}
                onChange={(e) => {
                  const b = branches.find(x => x.id === e.target.value);
                  if (b) onSelectBranch(b);
                }}
                className="appearance-none bg-slate-900 border border-amber-500/30 rounded-xl py-1.5 pl-5 pr-5 text-[10.5px] font-bold text-amber-300 outline-none max-w-[115px] sm:max-w-[140px] truncate shadow-inner"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name.replace('Liem Barber Shop — ', '')}</option>
                ))}
              </select>
              <MapPin className="w-3 h-3 text-amber-400 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <ChevronDown className="w-2.5 h-2.5 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* 📻 Chicano Radio on Mobile */}
            <ChicanoRadio 
              isOpen={activeDropdown === 'radio'} 
              onToggle={() => toggleDropdown('radio')} 
              onClose={closeDropdown} 
              isMobile={true} 
            />

            {/* Notifications Bell on Mobile */}
            <div className="relative">
              <button
                onClick={() => toggleDropdown('notifications')}
                className={`p-2 rounded-xl border transition relative ${
                  activeDropdown === 'notifications'
                    ? 'bg-amber-500 text-black border-amber-400 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-amber-400'
                }`}
                title="Bảng Tin Toàn Chuỗi"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center animate-pulse shadow-md">
                    {unreadCount}
                  </span>
                )}
              </button>

              {activeDropdown === 'notifications' && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={closeDropdown} 
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-[#121824] border border-amber-500/50 rounded-2xl p-3 shadow-2xl z-50 text-xs animate-in zoom-in-95 space-y-2">
                    <div className="font-bold text-white text-xs pb-1.5 border-b border-slate-800 flex justify-between items-center">
                      <span className="text-amber-300 flex items-center gap-1 font-black">
                        <Bell className="w-3.5 h-3.5" /> Bảng Tin Chuỗi
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] text-amber-400">{announcements?.length} tin</span>
                        <button onClick={closeDropdown} className="text-slate-400 hover:text-white">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {announcements && announcements.length > 0 ? (
                        announcements.map(ann => (
                          <div key={ann.id} className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-amber-300 text-[10px]">{ann.title}</span>
                              <span className="text-[8px] text-slate-500">{ann.date}</span>
                            </div>
                            <p className="text-[9.5px] text-slate-300 leading-relaxed">{ann.content}</p>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-4 text-slate-400 text-xs italic">
                          Không có thông báo mới
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* PIN Login & User Chip on Mobile */}
            <button
              onClick={() => { closeDropdown(); onOpenPinModal(); }}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 text-black font-extrabold text-[11px] shadow-md flex items-center gap-1 hover:scale-105 transition"
            >
              <span>{currentUser?.avatar || '🧔‍♂️'}</span>
              <span className="font-mono text-[9.5px]">{currentUser?.role === 'boss' ? 'BOSS' : (currentUser?.pin ? 'P:' + currentUser?.pin : 'PIN')}</span>
            </button>

            {/* Menu Drawer Toggle */}
            <button
              onClick={() => toggleDropdown('drawer')}
              className={`p-2 rounded-xl border transition ${
                activeDropdown === 'drawer'
                  ? 'bg-amber-500 text-black border-amber-400'
                  : 'bg-slate-900 border-amber-500/40 text-amber-400 hover:border-amber-400'
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* TIER 2: FULL-WIDTH UNIVERSAL NAVIGATION RAIL (100% IDENTICAL ON BOTH PC & MOBILE) */}
        <div className="max-w-7xl mx-auto px-3 lg:px-6 py-2 border-t lg:border-t-0 border-slate-800/60 overflow-x-auto no-scrollbar">
          <nav className="flex items-center justify-between gap-2 min-w-max lg:min-w-0 w-full">
            
            {currentUser?.role === 'client' ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => switchTab('booking')}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl font-black text-xs whitespace-nowrap transition duration-200 ${
                      activeTab === 'booking'
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                        : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800/80'
                    }`}
                  >
                    <span className="text-sm">📅</span>
                    <span>{lang === 'en' ? 'Book Appointment' : 'Đặt Lịch Cắt Tóc Online'}</span>
                  </button>

                  <button
                    onClick={() => switchTab('hall_of_fame_view')}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl font-black text-xs whitespace-nowrap transition duration-200 ${
                      activeTab === 'hall_of_fame_view'
                        ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                        : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 fill-current" />
                    <span>🏆 Đài Danh Vọng & Triển Lãm Tác Phẩm</span>
                  </button>
                </div>

                <button
                  onClick={() => { closeDropdown(); onOpenPinModal(); }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-slate-900 to-[#141b2b] border border-amber-500/50 hover:border-amber-400 text-amber-300 text-xs font-bold transition shadow-sm hover:scale-105"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Đăng Nhập Nhân Viên (PIN)</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap lg:flex-wrap">
                  {activeTabsList.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => switchTab(tab.id)}
                      className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl font-black text-[11px] sm:text-xs whitespace-nowrap transition duration-200 shrink-0 ${
                        activeTab === tab.id
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                          : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800/80 hover:border-amber-500/30'
                      }`}
                    >
                      <span className="text-sm">
                        {tab.id === 'boss' && '👑'}
                        {tab.id === 'stylist' && '✂️'}
                        {tab.id === 'cashier' && '💳'}
                        {tab.id === 'booking' && '📅'}
                        {tab.id === 'creator' && '🎬'}
                      </span>
                      <span>{lang === 'en' ? tab.nameEn || tab.nameVi : tab.nameVi}</span>
                    </button>
                  ))}

                  {/* Hall of Fame & Art Showcase Tab */}
                  <button
                    onClick={() => switchTab('hall_of_fame_view')}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl font-black text-[11px] sm:text-xs whitespace-nowrap transition duration-200 shrink-0 ${
                      activeTab === 'hall_of_fame_view'
                        ? 'bg-gradient-to-r from-yellow-400 via-amber-400 to-amber-500 text-black shadow-lg shadow-amber-500/25 scale-[1.02]'
                        : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                    title="Đài Danh Vọng & Triển Lãm Tác Phẩm"
                  >
                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                    <span>🏆 Đài Danh Vọng & Tác Phẩm</span>
                  </button>
                </div>

                {/* Master Super Admin Button (Supreme Boss Only) */}
                {currentUser?.role === 'boss' && (
                  <button
                    onClick={() => switchTab('master_admin')}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-2xl font-black text-[11px] sm:text-xs whitespace-nowrap transition duration-200 shrink-0 ml-1 ${
                      activeTab === 'master_admin'
                        ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 text-black shadow-xl shadow-amber-500/30 scale-[1.02]'
                        : 'bg-gradient-to-r from-yellow-500/20 to-amber-500/10 text-amber-300 hover:text-white border border-amber-500/40 hover:border-amber-400'
                    }`}
                    title="Quản Trị Tối Cao Sư Phụ JCT"
                  >
                    <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400" />
                    <span>{t('tab_master_admin', lang)} (PIN 999999)</span>
                  </button>
                )}
              </>
            )}

          </nav>
        </div>

      </header>

      {/* ========================================================================= */}
      {/* 📱 MOBILE BOTTOM NAVIGATION DOCK (THUMB-ZONE FOR IPHONE / ANDROID) (< 1024px) */}
      {/* ========================================================================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0a0d13]/98 backdrop-blur-xl border-t border-amber-500/40 px-2 py-2 shadow-2xl flex items-center justify-around select-none">
        
        {currentUser?.role === 'client' ? (
          <>
            <button
              onClick={() => switchTab('booking')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
                activeTab === 'booking' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Calendar className="w-5 h-5" />
              <span className="text-[10px]">Đặt Lịch</span>
            </button>

            <button
              onClick={() => switchTab('hall_of_fame_view')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
                activeTab === 'hall_of_fame_view' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Trophy className="w-5 h-5" />
              <span className="text-[10px]">Bảng Vàng</span>
            </button>

            <button
              onClick={onOpenFeedback}
              className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-slate-400 hover:text-amber-400 transition"
            >
              <MessageSquarePlus className="w-5 h-5" />
              <span className="text-[10px]">Góp Ý</span>
            </button>

            <button
              onClick={onOpenPinModal}
              className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-amber-400 font-bold transition hover:scale-105"
            >
              <Lock className="w-5 h-5" />
              <span className="text-[10px]">Nhân Viên</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => switchTab('boss')}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                activeTab === 'boss' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Building2 className="w-5 h-5" />
              <span className="text-[9.5px]">Boss HQ</span>
            </button>

            <button
              onClick={() => switchTab('stylist')}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                activeTab === 'stylist' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Scissors className="w-5 h-5" />
              <span className="text-[9.5px]">Bàn Thợ</span>
            </button>

            <button
              onClick={() => switchTab('cashier')}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                activeTab === 'cashier' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <CreditCard className="w-5 h-5" />
              <span className="text-[9.5px]">Thu Ngân</span>
            </button>

            <button
              onClick={() => switchTab('booking')}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                activeTab === 'booking' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Calendar className="w-5 h-5" />
              <span className="text-[9.5px]">Đặt Lịch</span>
            </button>

            <button
              onClick={() => switchTab('hall_of_fame_view')}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                activeTab === 'hall_of_fame_view' ? 'text-amber-400 font-extrabold scale-105' : 'text-slate-400'
              }`}
            >
              <Trophy className="w-5 h-5" />
              <span className="text-[9.5px]">Vinh Danh</span>
            </button>

            {currentUser?.role === 'boss' && (
              <button
                onClick={() => switchTab('master_admin')}
                className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition ${
                  activeTab === 'master_admin' ? 'text-yellow-400 font-black scale-105' : 'text-amber-500/70'
                }`}
              >
                <Crown className="w-5 h-5" />
                <span className="text-[9.5px]">PIN 999k</span>
              </button>
            )}
          </>
        )}

      </div>

      {/* ========================================================================= */}
      {/* 📱 MOBILE SIDE DRAWER (ALL ROLES & SYSTEM SETTINGS)                       */}
      {/* ========================================================================= */}
      {activeDropdown === 'drawer' && (
        <div 
          onClick={closeDropdown}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-end lg:hidden animate-in fade-in"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="w-72 bg-[#10141d] h-full p-5 space-y-5 border-l border-amber-500/40 shadow-2xl flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div className="font-black text-white text-sm">❤️‍🔥 MENU HỆ THỐNG</div>
                <button onClick={closeDropdown} className="p-1 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Identity Chip in Mobile Drawer */}
              {currentUser?.role === 'client' ? (
                <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">🧔‍♂️</span>
                    <div>
                      <div className="font-bold text-white text-xs">Khách Hàng Quý Ông</div>
                      <div className="text-[10px] text-amber-400 font-bold">Cổng Đặt Lịch & Triển Lãm</div>
                    </div>
                  </div>
                  <button 
                    onClick={() => { onOpenPinModal(); closeDropdown(); }} 
                    className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black shadow-sm flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Nhập PIN</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 to-slate-900 border border-amber-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{currentUser?.avatar || '🧔‍♂️'}</span>
                    <div>
                      <div className="font-bold text-white text-xs">{currentUser?.name}</div>
                      <div className="text-[10px] text-amber-400 font-mono font-bold">
                        {currentUser?.role === 'boss' ? '👑 BOSS TỔNG QUYỀN LỰC' : `PIN: ${currentUser?.pin || '---'} • ${currentUser?.role}`}
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => { onOpenPinModal(); closeDropdown(); }} 
                    className="px-2 py-1 rounded-lg bg-amber-500 text-black text-[10px] font-black shadow-sm"
                  >
                    Đổi PIN
                  </button>
                </div>
              )}

              {/* Branch Selector */}
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">Chi Nhánh Đang Chọn:</label>
                <select
                  value={currentBranch?.id}
                  onChange={(e) => {
                    const b = branches.find(x => x.id === e.target.value);
                    if (b) onSelectBranch(b);
                  }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white outline-none"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Extra & Custom Tabs List */}
              <div className="space-y-1.5 pt-1">
                {activeTabsList.filter(t => !['boss', 'stylist', 'cashier', 'booking'].includes(t.id)).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id); closeDropdown(); }}
                    className="w-full text-left p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2 hover:border-amber-500/50 transition"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>{lang === 'en' ? tab.nameEn || tab.nameVi : tab.nameVi}</span>
                  </button>
                ))}

                {moduleConfig?.enableCapCutCreator !== false && (
                  <button
                    onClick={() => { setActiveTab('creator'); closeDropdown(); }}
                    className="w-full text-left p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center gap-2"
                  >
                    <Video className="w-4 h-4 text-amber-400" />
                    <span>CapCut Video Studio</span>
                  </button>
                )}

                {currentUser?.role === 'boss' && (
                  <button
                    onClick={() => { setActiveTab('master_admin'); closeDropdown(); }}
                    className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-amber-500/30 to-amber-500/10 border border-amber-500/60 text-xs font-black text-amber-300 flex items-center gap-2 shadow-md"
                  >
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span>👑 Quản Trị Tối Cao (PIN 999999)</span>
                  </button>
                )}
              </div>

              {/* Theme Switcher */}
              <div className="pt-2 space-y-2">
                <label className="text-[11px] text-slate-400 font-bold block">Đổi Giao Diện Sống Động:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {INITIAL_THEMES.map(th => (
                    <button
                      key={th.id}
                      onClick={() => { setCurrentTheme && setCurrentTheme(th.id); closeDropdown(); }}
                      className={`p-2 rounded-xl text-[10px] font-bold border text-left truncate ${
                        currentTheme === th.id ? 'bg-amber-500 text-black border-amber-400' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}
                    >
                      {th.nameVi.slice(0, 15)}...
                    </button>
                  ))}
                </div>

                {/* Mobile Scale Switcher */}
                <div className="pt-2 border-t border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-amber-300 flex justify-between">
                    <span>📐 Khung Ảnh Nền:</span>
                    <span className="text-[9px] text-slate-400">{themeScaleMode === 'contain' ? 'Trọn vẹn 100%' : 'Tràn màn hình'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => { setThemeScaleMode && setThemeScaleMode('contain'); closeDropdown(); }}
                      className={`py-1.5 px-2 rounded-xl text-[9.5px] font-black border ${
                        themeScaleMode === 'contain' ? 'bg-amber-500 text-black border-amber-400' : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      🖼️ Thu Đủ Ảnh (100%)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setThemeScaleMode && setThemeScaleMode('cover'); closeDropdown(); }}
                      className={`py-1.5 px-2 rounded-xl text-[9.5px] font-black border ${
                        themeScaleMode === 'cover' ? 'bg-amber-500 text-black border-amber-400' : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      📺 Tràn Viền (Cover)
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom Actions in Drawer */}
            <div className="space-y-2 pt-4 border-t border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { onOpenFeedback(); closeDropdown(); }}
                  className="py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5 hover:border-amber-500/50 transition"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Góp Ý Nâng Cấp</span>
                </button>

                <button
                  onClick={() => {
                    broadcastSync('LIEM_PING_SYNC', { timestamp: Date.now() });
                    closeDropdown();
                    alert("⚡ ĐÃ BẮN TÍN HIỆU ĐỒNG BỘ ĐA THIẾT BỊ THÀNH CÔNG!\nĐiện thoại và Máy tính đang kết nối trực tiếp trong 0.1 giây.");
                  }}
                  className="py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-500/30 transition"
                >
                  <Zap className="w-4 h-4 fill-current animate-pulse" />
                  <span>Đồng Bộ Sóng</span>
                </button>
              </div>

              <button
                onClick={() => { setLang(lang === 'vi' ? 'en' : 'vi'); closeDropdown(); }}
                className="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white flex items-center justify-center gap-1.5 hover:border-amber-500/40 transition"
              >
                <Globe className="w-4 h-4 text-amber-400" />
                <span>{lang === 'vi' ? '🇻🇳 Tiếng Việt (VN)' : '🇬🇧 English (EN)'}</span>
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
