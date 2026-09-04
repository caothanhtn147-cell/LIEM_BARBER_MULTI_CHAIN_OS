import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { PinModal } from './components/PinModal';
import { FeedbackModal } from './components/FeedbackModal';
import { BossDashboard } from './views/BossDashboard';
import { StylistWorkstation } from './views/StylistWorkstation';
import { CashierView } from './views/CashierView';
import { CreatorEngine } from './views/CreatorEngine';
import { ClientBookingView } from './views/ClientBookingView';
import { MasterAdminView } from './views/MasterAdminView';
import { LivingBackground } from './components/LivingBackground';
import { HallOfFameBanner } from './components/HallOfFameBanner';
import { HallOfFameView } from './views/HallOfFameView';
import { 
  INITIAL_BRANCHES, 
  INITIAL_USERS, 
  INITIAL_SERVICES, 
  INITIAL_CHAIRS, 
  INITIAL_BOOKINGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CASHIER_QUEUE,
  INITIAL_MODULE_CONFIG,
  INITIAL_FEEDBACKS,
  INITIAL_THEMES,
  INITIAL_HALL_OF_FAME,
  INITIAL_ART_SHOWCASE,
  BRAND_CONFIG
} from './data/mockData';
import { NotificationToast } from './components/NotificationToast';
import { safeGetStorage, safeSetStorage } from './utils/storage';
import { authenticatePin, verifyMasterPin } from './utils/security';
import { sendRealNotification, requestNotificationPermission } from './utils/notification';
import { initSyncEngine, broadcastSync } from './utils/syncEngine';

export default function App() {
  // State with LocalStorage Auto-Hydration & Fail-Safe Guardians
  const [lang, setLang] = useState(() => safeGetStorage('LIEM_LANG', 'vi'));
  const [smartLockEnabled, setSmartLockEnabled] = useState(false);

  // Living Theme State with Strict Whitelisting (5 Bespoke Luxury Themes)
  const [currentTheme, setCurrentTheme] = useState(() => {
    const saved = safeGetStorage('LIEM_CURRENT_THEME_V3', 'chicano_gold');
    const validIds = ['chicano_gold', 'chicano_founder', 'liem_family', 'chicano_network', 'midnight_titanium', 'burgundy_velvet', 'smoky_sandalwood', 'chicano_bandana'];
    return validIds.includes(saved) ? saved : 'chicano_gold';
  });

  // Theme Image Scale Mode: 'contain' (Xem trọn vẹn 100% không cắt) | 'cover' (Tràn viền)
  const [themeScaleMode, setThemeScaleMode] = useState(() => safeGetStorage('LIEM_THEME_SCALE_MODE', 'contain'));

  useEffect(() => {
    safeSetStorage('LIEM_THEME_SCALE_MODE', themeScaleMode);
  }, [themeScaleMode]);

  // Hall of Fame Honor State
  const [hallOfFame, setHallOfFame] = useState(() => safeGetStorage('LIEM_HALL_OF_FAME_V3', INITIAL_HALL_OF_FAME));

  // Art Masterpieces & Brand Memories Showcase State (Auto-Sanitized & Dynamic)
  const [artShowcase, setArtShowcase] = useState(() => {
    const saved = safeGetStorage('LIEM_ART_SHOWCASE_V5_PERFECT', null);
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved.map(item => ({
        ...item,
        author: item.author?.replace(/Nguyễn Hoài Liêm/g, 'Nguyễn Huỳnh Thanh Liêm (Liêm Barber)') || item.author
      }));
    }
    return INITIAL_ART_SHOWCASE;
  });

  // Brand Visuals & Contact Configuration (Customizable by Boss)
  const [brandConfig, setBrandConfig] = useState(() => safeGetStorage('LIEM_BRAND_CONFIG_CUSTOM_V4', BRAND_CONFIG));

  // Master Module Config
  const [moduleConfig, setModuleConfig] = useState(() => safeGetStorage('LIEM_MODULE_CONFIG_V2', INITIAL_MODULE_CONFIG));

  // Universal Feedback Inbox
  const [feedbacks, setFeedbacks] = useState(() => safeGetStorage('LIEM_FEEDBACKS_V2', INITIAL_FEEDBACKS));

  const [branches, setBranches] = useState(() => safeGetStorage('LIEM_BRANCHES_V2', INITIAL_BRANCHES));

  const [currentBranch, setCurrentBranch] = useState(() => safeGetStorage('LIEM_CURRENT_BRANCH_V2', INITIAL_BRANCHES[0]));

  const [users, setUsers] = useState(() => safeGetStorage('LIEM_USERS_V2', INITIAL_USERS));

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('role') === 'boss' && sessionStorage.getItem('LIEM_LOGGED_ROLE') === 'boss') {
          return INITIAL_USERS[0];
        }
      }
    } catch (e) {}
    return {
      id: 'u_client_guest',
      name: 'Khách Hàng Quý Ông',
      role: 'client',
      avatar: '🧔‍♂️',
      pin: ''
    };
  });

  const [services, setServices] = useState(() => safeGetStorage('LIEM_SERVICES_V2', INITIAL_SERVICES));

  const [chairs, setChairs] = useState(() => safeGetStorage('LIEM_CHAIRS_V2', INITIAL_CHAIRS));

  const [bookings, setBookings] = useState(() => safeGetStorage('LIEM_BOOKINGS_V2', INITIAL_BOOKINGS));

  const [announcements, setAnnouncements] = useState(() => safeGetStorage('LIEM_ANNOUNCEMENTS_V2', INITIAL_ANNOUNCEMENTS));

  const [cashierBills, setCashierBills] = useState(() => safeGetStorage('LIEM_CASHIER_BILLS_V2', INITIAL_CASHIER_QUEUE));

  const [activeTab, setActiveTab] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const tab = urlParams.get('tab');
        if (tab) return tab;
      }
    } catch (e) {}
    return 'booking'; // Safe default for all QR scans and clients
  });
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [unmaskPhone, setUnmaskPhone] = useState(false);
  const [creatorClientContext, setCreatorClientContext] = useState(null);

  // ⚡ REAL-TIME MULTI-DEVICE MESH LISTENER (PC <-> Phone <-> Tablet in 0.1s)
  useEffect(() => {
    const cleanup = initSyncEngine((payload) => {
      if (!payload || !payload.key) return;

      switch (payload.key) {
        case 'LIEM_BRAND_CONFIG_CUSTOM_V4':
          if (payload.data) setBrandConfig(payload.data);
          break;
        case 'LIEM_BRANCHES_V2':
          if (payload.data) setBranches(payload.data);
          break;
        case 'LIEM_USERS_V2':
          if (payload.data) setUsers(payload.data);
          break;
        case 'LIEM_SERVICES_V2':
          if (payload.data) setServices(payload.data);
          break;
        case 'LIEM_CHAIRS_V2':
          if (payload.data) setChairs(payload.data);
          break;
        case 'LIEM_BOOKINGS_V2':
          if (payload.data) {
            setBookings(payload.data);
            if (!payload.isHistorical && (currentUser?.role === 'boss' || currentUser?.role === 'stylist')) {
              sendRealNotification({
                title: '🔔 Khách Đặt Lịch Đồng Bộ',
                body: 'Có lịch hẹn khách mới vừa được đồng bộ qua hệ thống.',
                type: 'booking'
              });
            }
          }
          break;
        case 'LIEM_FEEDBACKS_V2':
          if (payload.data) {
            setFeedbacks(payload.data);
            if (!payload.isHistorical && currentUser?.role === 'boss') {
              sendRealNotification({
                title: '📬 Góp Ý Mới Đồng Bộ',
                body: 'Hệ thống vừa nhận phản hồi mới từ chi nhánh khác.',
                type: 'feedback'
              });
            }
          }
          break;
        case 'LIEM_CASHIER_BILLS_V2':
          if (payload.data) {
            setCashierBills(payload.data);
            if (!payload.isHistorical && (currentUser?.role === 'boss' || currentUser?.role === 'cashier')) {
              sendRealNotification({
                title: "💳 Hóa Đơn Mới Đồng Bộ", 
                body: "Đã nhận cập nhật hóa đơn từ thiết bị khác trong chuỗi.",
                type: "cashier"
              });
            }
          }
          break;
        case 'LIEM_ANNOUNCEMENTS_V2':
          if (payload.data) setAnnouncements(payload.data);
          break;
        case 'LIEM_CURRENT_THEME_V3':
          if (payload.data) setCurrentTheme(payload.data);
          break;
        case 'LIEM_THEME_SCALE_MODE':
          if (payload.data) setThemeScaleMode(payload.data);
          break;
        case 'LIEM_HALL_OF_FAME_V3':
          if (payload.data) setHallOfFame(payload.data);
          break;
        case 'LIEM_ART_SHOWCASE_V5_PERFECT':
          if (payload.data) setArtShowcase(payload.data);
          break;
        default:
          break;
      }
    });

    return cleanup;
  }, []);

  // Sync to Storage on changes with safeSetStorage AND broadcast to other devices
  useEffect(() => { safeSetStorage('LIEM_LANG', lang); }, [lang]);
  useEffect(() => { safeSetStorage('LIEM_MODULE_CONFIG_V2', moduleConfig); }, [moduleConfig]);
  useEffect(() => { 
    safeSetStorage('LIEM_FEEDBACKS_V2', feedbacks); 
    broadcastSync('LIEM_FEEDBACKS_V2', feedbacks);
  }, [feedbacks]);
  useEffect(() => { 
    safeSetStorage('LIEM_BRANCHES_V2', branches); 
    broadcastSync('LIEM_BRANCHES_V2', branches);
  }, [branches]);
  useEffect(() => { safeSetStorage('LIEM_CURRENT_BRANCH_V2', currentBranch); }, [currentBranch]);
  useEffect(() => { 
    safeSetStorage('LIEM_USERS_V2', users); 
    broadcastSync('LIEM_USERS_V2', users);
  }, [users]);
  useEffect(() => { 
    safeSetStorage('LIEM_SERVICES_V2', services); 
    broadcastSync('LIEM_SERVICES_V2', services);
  }, [services]);
  useEffect(() => { 
    safeSetStorage('LIEM_CHAIRS_V2', chairs); 
    broadcastSync('LIEM_CHAIRS_V2', chairs);
  }, [chairs]);
  useEffect(() => { 
    safeSetStorage('LIEM_BOOKINGS_V2', bookings); 
    broadcastSync('LIEM_BOOKINGS_V2', bookings);
  }, [bookings]);
  useEffect(() => { 
    safeSetStorage('LIEM_CURRENT_THEME_V3', currentTheme); 
    broadcastSync('LIEM_CURRENT_THEME_V3', currentTheme);
  }, [currentTheme]);
  useEffect(() => { 
    safeSetStorage('LIEM_HALL_OF_FAME_V3', hallOfFame); 
    broadcastSync('LIEM_HALL_OF_FAME_V3', hallOfFame);
  }, [hallOfFame]);
  useEffect(() => { 
    safeSetStorage('LIEM_ART_SHOWCASE_V5_PERFECT', artShowcase); 
    broadcastSync('LIEM_ART_SHOWCASE_V5_PERFECT', artShowcase);
  }, [artShowcase]);
  useEffect(() => { 
    safeSetStorage('LIEM_BRAND_CONFIG_CUSTOM_V4', brandConfig);
    broadcastSync('LIEM_BRAND_CONFIG_CUSTOM_V4', brandConfig);
  }, [brandConfig]);
  useEffect(() => { 
    safeSetStorage('LIEM_CASHIER_BILLS_V2', cashierBills);
    broadcastSync('LIEM_CASHIER_BILLS_V2', cashierBills);
  }, [cashierBills]);
  useEffect(() => { 
    safeSetStorage('LIEM_ANNOUNCEMENTS_V2', announcements);
    broadcastSync('LIEM_ANNOUNCEMENTS_V2', announcements);
  }, [announcements]);

  // Smart URL Parameter Router & QR Scanner Link Detection
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.location?.search) {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        const roleParam = params.get('role');
        const branchParam = params.get('branch');

        // If opened via QR Scan, Standee or booking link
        if (tabParam === 'booking' || roleParam === 'client' || params.has('campaign')) {
          setActiveTab('booking');
          setCurrentUser({
            id: 'u_client_guest',
            name: 'Khách Hàng Đặt Lịch',
            role: 'client',
            avatar: '💇‍♂️',
            pin: ''
          });
        } else if (tabParam) {
          setActiveTab(tabParam);
        }

        if (branchParam) {
          const targetBranch = branches.find(b => b.id === branchParam);
          if (targetBranch) setCurrentBranch(targetBranch);
        }
      }
    } catch (e) {
      console.warn('URL param parse error:', e);
    }
  }, [branches]);

  // Handle PIN Login & Shift Switch
  const handlePinLogin = (pin) => {
    // Salted Hash Verification for Super Root Master PIN Sư Phụ JCT
    if (verifyMasterPin(pin, moduleConfig?.masterPinHash)) {
      setCurrentUser(INITIAL_USERS[0]);
      setActiveTab('master_admin');
      setIsPinModalOpen(false);
      alert("👑 CHÀO MỪNG SƯ PHỤ JCT — ĐÃ XÁC THỰC MÃ BĂM MUỐI THÀNH CÔNG & KÍCH HOẠT QUYỀN TRUY CẬP TỐI CAO!");
      return true;
    }

    const matchedUser = authenticatePin(pin, users);
    if (matchedUser) {
      setCurrentUser(matchedUser);
      if (matchedUser.role === 'boss') {
        setActiveTab('boss');
      } else if (matchedUser.role === 'cashier') {
        setActiveTab('cashier');
      } else {
        setActiveTab('stylist');
      }
      setIsPinModalOpen(false);
      return true;
    }
    return false;
  };

  const [activeToast, setActiveToast] = useState(null);

  // Auto request browser notification permission on first mount
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  const handleResetPin = (userId, newPin) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, pin: newPin } : u));
    alert(`🔑 Đã reset mã PIN của thành viên thành: ${newPin}`);
  };

  const handleAddBooking = (newBooking) => {
    setBookings(prev => [newBooking, ...prev]);

    // 🔔 Real System Notification + Ting-Ting Sound
    sendRealNotification({
      title: '🔔 Có Khách Đặt Lịch Mới!',
      body: `${newBooking.clientName} vừa đặt [${newBooking.serviceName}] tại cơ sở ${currentBranch.name}.`,
      type: 'booking'
    });

    setActiveToast({
      badge: 'ĐẶT LỊCH MỚI',
      title: `🔔 ${newBooking.clientName} vừa đặt lịch!`,
      body: `Dịch vụ: ${newBooking.serviceName} (${newBooking.timeSlot})`,
      type: 'booking'
    });

    setTimeout(() => setActiveToast(null), 6000);
  };

  const handleAddCashierBill = (newBill) => {
    setCashierBills(prev => [newBill, ...prev]);
  };

  const handleAddFeedback = (newFeedback) => {
    // FIFO Queue: Limit to max 50 items
    setFeedbacks(prev => [newFeedback, ...prev].slice(0, 50));

    // 📬 Real System Notification + Ding-Dong Sound
    sendRealNotification({
      title: '📬 Có Góp Ý / Phàn Nàn Mới Từ Khách/Thợ!',
      body: `${newFeedback.author} (${newFeedback.category}): "${newFeedback.title}"`,
      type: 'feedback'
    });

    setActiveToast({
      badge: 'GÓP Ý / PHÀN NÀN',
      title: `📬 ${newFeedback.category}`,
      body: `"${newFeedback.title}" — Từ ${newFeedback.author}`,
      type: 'feedback'
    });

    setTimeout(() => setActiveToast(null), 7000);
  };

  const handleOpenCreator = (chairContext) => {
    setCreatorClientContext(chairContext);
    setActiveTab('creator');
  };

  return (
    <div className="min-h-screen bg-[#07090d] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-black relative">
      
      {/* Living Ambient Background (GPU Accelerated 60fps & Dynamic Photo Stream) */}
      <LivingBackground
        currentThemeId={currentTheme}
        enableParticles={moduleConfig?.enableParticles !== false}
        enableSpotlight={moduleConfig?.enableSpotlight !== false}
        branches={branches}
        artShowcase={artShowcase}
        hallOfFame={hallOfFame}
        enablePhotoStream={moduleConfig?.enablePhotoStream !== false}
        themeScaleMode={themeScaleMode}
      />

      {/* Universal Liem Barber Shop Navbar (Dual-Beast PC & Mobile) */}
      <Navbar
        currentUser={currentUser}
        currentBranch={currentBranch}
        branches={branches}
        onSelectBranch={setCurrentBranch}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenPinModal={() => setIsPinModalOpen(true)}
        lang={lang}
        setLang={setLang}
        announcements={announcements}
        smartLockEnabled={smartLockEnabled}
        setSmartLockEnabled={setSmartLockEnabled}
        onOpenFeedback={() => setIsFeedbackModalOpen(true)}
        moduleConfig={moduleConfig}
        currentTheme={currentTheme}
        setCurrentTheme={setCurrentTheme}
        brandConfig={brandConfig}
        themeScaleMode={themeScaleMode}
        setThemeScaleMode={setThemeScaleMode}
      />

      {/* Golden Marquee Ticker: Smart AI KPI & Hall of Fame (24/7 Stream) */}
      {moduleConfig?.enableHallOfFameTicker !== false && (
        <HallOfFameBanner
          hallOfFame={hallOfFame}
          onOpenShowcase={() => setActiveTab('hall_of_fame_view')}
        />
      )}

      {/* Main Workspace View Switcher (Safe padding for Mobile Bottom Dock) */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 md:p-6 pb-28 lg:pb-12 relative z-10">
        
        <div key={activeTab} className="fluid-view-enter">
          {activeTab === 'boss' && moduleConfig?.enableBossDashboard !== false && (
            <BossDashboard
              branches={branches}
              setBranches={setBranches}
              currentBranch={currentBranch}
              setCurrentBranch={setCurrentBranch}
              users={users}
              setUsers={setUsers}
              services={services}
              setServices={setServices}
              chairs={chairs}
              unmaskPhone={unmaskPhone}
              setUnmaskPhone={setUnmaskPhone}
              announcements={announcements}
              setAnnouncements={setAnnouncements}
              brandConfig={brandConfig}
              setBrandConfig={setBrandConfig}
              lang={lang}
            />
          )}

          {activeTab === 'stylist' && moduleConfig?.enableStylistWorkstation !== false && (
            <StylistWorkstation
              currentUser={currentUser}
              currentBranch={currentBranch}
              chairs={chairs}
              setChairs={setChairs}
              services={services}
              onOpenCreator={handleOpenCreator}
              onAddCashierBill={handleAddCashierBill}
              lang={lang}
            />
          )}

          {activeTab === 'cashier' && moduleConfig?.enableCashierPos !== false && (
            <CashierView
              currentBranch={currentBranch}
              cashierBills={cashierBills}
              setCashierBills={setCashierBills}
              branches={branches}
              setBranches={setBranches}
              users={users}
              setUsers={setUsers}
              lang={lang}
            />
          )}

          {activeTab === 'creator' && moduleConfig?.enableCapCutCreator !== false && (
            <CreatorEngine
              clientContext={creatorClientContext}
              brandConfig={brandConfig}
              lang={lang}
            />
          )}

          {activeTab === 'booking' && moduleConfig?.enableClientBooking !== false && (
            <ClientBookingView
              branches={branches}
              currentBranch={currentBranch}
              onSelectBranch={setCurrentBranch}
              services={services}
              users={users}
              onAddBooking={handleAddBooking}
              currentUser={currentUser}
              moduleConfig={moduleConfig}
              artShowcase={artShowcase}
              brandConfig={brandConfig}
              lang={lang}
            />
          )}

          {/* Hall of Fame & Art Showcase View */}
          {activeTab === 'hall_of_fame_view' && (
            <HallOfFameView
              hallOfFame={hallOfFame}
              setHallOfFame={setHallOfFame}
              artShowcase={artShowcase}
              setArtShowcase={setArtShowcase}
              currentUser={currentUser}
              lang={lang}
            />
          )}

          {/* Master Super Admin View */}
          {activeTab === 'master_admin' && (
            <MasterAdminView
              moduleConfig={moduleConfig}
              setModuleConfig={setModuleConfig}
              feedbacks={feedbacks}
              setFeedbacks={setFeedbacks}
              branches={branches}
              setBranches={setBranches}
              users={users}
              setUsers={setUsers}
              services={services}
              setServices={setServices}
              chairs={chairs}
              setChairs={setChairs}
              cashierBills={cashierBills}
              setCashierBills={setCashierBills}
              announcements={announcements}
              setAnnouncements={setAnnouncements}
              hallOfFame={hallOfFame}
              setHallOfFame={setHallOfFame}
              artShowcase={artShowcase}
              setArtShowcase={setArtShowcase}
              lang={lang}
            />
          )}
        </div>

      </main>

      {/* Global PIN Authentication Modal */}
      <PinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onLogin={handlePinLogin}
        users={users}
        onResetPin={handleResetPin}
        currentUser={currentUser}
      />

      {/* Universal Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        onAddFeedback={handleAddFeedback}
        currentUser={currentUser}
      />

      {/* Real Floating Notification Toast */}
      <NotificationToast
        notification={activeToast}
        onClose={() => setActiveToast(null)}
        onClick={() => {
          if (activeToast?.type === 'booking') setActiveTab('stylist');
          if (activeToast?.type === 'feedback') setActiveTab('master_admin');
          setActiveToast(null);
        }}
      />

    </div>
  );
}
