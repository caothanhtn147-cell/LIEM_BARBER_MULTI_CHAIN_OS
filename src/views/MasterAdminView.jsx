import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ToggleLeft, 
  ToggleRight, 
  Inbox, 
  Download, 
  Upload, 
  RotateCcw, 
  Check, 
  Trash2, 
  KeyRound, 
  Sliders, 
  Sparkles,
  MessageSquare,
  Lock,
  Crown,
  Database,
  Coffee,
  Plus,
  Edit3,
  Layers,
  MapPin,
  CheckCircle2,
  Trophy,
  Palette,
  Image as ImageIcon,
  QrCode,
  Printer,
  Copy
} from 'lucide-react';
import { 
  INITIAL_BRANCHES, 
  INITIAL_USERS, 
  INITIAL_SERVICES, 
  INITIAL_CHAIRS, 
  INITIAL_AMENITIES_LIST, 
  INITIAL_CUSTOM_TABS,
  INITIAL_THEMES,
  INITIAL_HALL_OF_FAME,
  INITIAL_ART_SHOWCASE,
  BRAND_CONFIG
} from '../data/mockData';
import { t } from '../utils/security';
import { RealQRCode } from '../components/RealQRCode';

export function MasterAdminView({
  moduleConfig,
  setModuleConfig,
  feedbacks,
  setFeedbacks,
  branches,
  setBranches,
  users,
  setUsers,
  services,
  setServices,
  chairs,
  setChairs,
  cashierBills,
  setCashierBills,
  announcements,
  setAnnouncements,
  hallOfFame = INITIAL_HALL_OF_FAME,
  setHallOfFame,
  artShowcase = INITIAL_ART_SHOWCASE,
  setArtShowcase,
  lang = 'vi'
}) {
  const [adminTab, setAdminTab] = useState('modules'); // 'modules' | 'tabs_manager' | 'branch_amenities' | 'hall_of_fame' | 'themes' | 'inbox' | 'backup'
  
  // Custom Tabs Management State
  const customTabs = moduleConfig?.customTabs || INITIAL_CUSTOM_TABS;
  const [editingTabId, setEditingTabId] = useState(null);
  const [editNameVi, setEditNameVi] = useState('');
  const [editNameEn, setEditNameEn] = useState('');

  // Add New Custom Tab Form
  const [newTabId, setNewTabId] = useState('');
  const [newTabNameVi, setNewTabNameVi] = useState('');
  const [newTabNameEn, setNewTabNameEn] = useState('');
  const [newTabIcon, setNewTabIcon] = useState('Sparkles');

  // Branch-Specific Amenities State
  const [selectedBranchId, setSelectedBranchId] = useState(branches[0]?.id || 'b_q1');
  const [newAmenityNameVi, setNewAmenityNameVi] = useState('');
  const [newAmenityNameEn, setNewAmenityNameEn] = useState('');
  const [newAmenityIcon, setNewAmenityIcon] = useState('☕');
  const [applyToAllBranches, setApplyToAllBranches] = useState(false);

  // Art Showcase Add Form State
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtCategory, setNewArtCategory] = useState('haircut');
  const [newArtAuthor, setNewArtAuthor] = useState('');
  const [newArtImageUrl, setNewArtImageUrl] = useState('');
  const [newArtDesc, setNewArtDesc] = useState('');

  // Manual Hall of Fame Overrides
  const [editTopBranchName, setEditTopBranchName] = useState(hallOfFame?.topBranch?.branchName || '');
  const [editTopBarberName, setEditTopBarberName] = useState(hallOfFame?.topBarber?.stylistName || '');
  const [editTributeMsg, setEditTributeMsg] = useState(hallOfFame?.topBarber?.tributeMessage || '');

  // Standee QR Studio & Client Portal Controls
  const [qrBranch, setQrBranch] = useState(branches[0]);
  const [qrCampaign, setQrCampaign] = useState('mirror_qr');
  const [isCopied, setIsCopied] = useState(false);

  const currentBranchObj = branches.find(b => b.id === selectedBranchId) || branches[0];
  const branchAmenities = currentBranchObj?.customAmenities || INITIAL_AMENITIES_LIST;

  const toggleModule = (key) => {
    setModuleConfig(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Toggle Tab in Navigation
  const toggleCustomTab = (tabId) => {
    const updatedTabs = customTabs.map(t => t.id === tabId ? { ...t, isEnabled: !t.isEnabled } : t);
    setModuleConfig(prev => ({ ...prev, customTabs: updatedTabs }));
  };

  // Save Tab Name Edit
  const handleSaveTabEdit = (tabId) => {
    const updatedTabs = customTabs.map(t => t.id === tabId ? { 
      ...t, 
      nameVi: editNameVi || t.nameVi, 
      nameEn: editNameEn || t.nameEn 
    } : t);
    setModuleConfig(prev => ({ ...prev, customTabs: updatedTabs }));
    setEditingTabId(null);
  };

  // Add New Custom Tab
  const handleAddCustomTab = (e) => {
    e.preventDefault();
    if (!newTabNameVi.trim()) return alert("Vui lòng nhập tên Tab!");
    const generatedId = newTabId.trim() || 'tab_' + Date.now();
    const newTab = {
      id: generatedId,
      nameVi: newTabNameVi.trim(),
      nameEn: newTabNameEn.trim() || newTabNameVi.trim(),
      icon: newTabIcon,
      isEnabled: true,
      isSystem: false
    };
    setModuleConfig(prev => ({
      ...prev,
      customTabs: [...customTabs, newTab]
    }));
    setNewTabId('');
    setNewTabNameVi('');
    setNewTabNameEn('');
    alert(`🎉 Đã thêm Tab mới: ${newTab.nameVi} vào thanh điều hướng toàn hệ thống!`);
  };

  // Delete Custom Tab
  const handleDeleteCustomTab = (tabId) => {
    if (confirm("Bạn có chắc chắn muốn xóa Tab này khỏi thanh điều hướng?")) {
      const updatedTabs = customTabs.filter(t => t.id !== tabId);
      setModuleConfig(prev => ({ ...prev, customTabs: updatedTabs }));
    }
  };

  // Add Amenity to Selected Branch or All Branches
  const handleAddBranchAmenity = (e) => {
    e.preventDefault();
    if (!newAmenityNameVi.trim()) return alert("Vui lòng nhập tên tiện ích!");

    const newAm = {
      id: 'am_' + Date.now(),
      nameVi: newAmenityNameVi.trim(),
      nameEn: newAmenityNameEn.trim() || newAmenityNameVi.trim(),
      icon: newAmenityIcon || '✨'
    };

    setBranches(prev => prev.map(b => {
      if (applyToAllBranches || b.id === selectedBranchId) {
        const currentList = b.customAmenities || INITIAL_AMENITIES_LIST;
        return { ...b, customAmenities: [newAm, ...currentList] };
      }
      return b;
    }));

    setNewAmenityNameVi('');
    setNewAmenityNameEn('');
    alert(applyToAllBranches 
      ? `🎉 Đã thêm tiện ích [${newAm.icon} ${newAm.nameVi}] đồng bộ cho TẤT CẢ 20+ chi nhánh toàn chuỗi!` 
      : `🎉 Đã thêm tiện ích [${newAm.icon} ${newAm.nameVi}] riêng cho cơ sở ${currentBranchObj?.name}!`
    );
  };

  // Delete Amenity from Selected Branch
  const handleDeleteBranchAmenity = (amenityId) => {
    if (!confirm("Bạn có chắc muốn xóa tiện ích này khỏi chi nhánh?")) return;
    setBranches(prev => prev.map(b => {
      if (b.id === selectedBranchId) {
        const currentList = b.customAmenities || INITIAL_AMENITIES_LIST;
        return { ...b, customAmenities: currentList.filter(a => a.id !== amenityId) };
      }
      return b;
    }));
  };

  // Reset Branch Amenities to Default
  const handleResetBranchAmenities = () => {
    if (!confirm(`Khôi phục tiện ích cơ sở ${currentBranchObj?.name} về danh sách chuẩn mặc định?`)) return;
    setBranches(prev => prev.map(b => {
      if (b.id === selectedBranchId) {
        return { ...b, customAmenities: INITIAL_AMENITIES_LIST };
      }
      return b;
    }));
    alert("🔄 Đã khôi phục danh sách tiện ích đón tiếp chuẩn!");
  };

  // Add New Art Masterpiece / Memory
  const handleAddArt = (e) => {
    e.preventDefault();
    if (!newArtTitle.trim() || !newArtImageUrl.trim()) return alert("Vui lòng nhập tiêu đề và link ảnh!");

    const newArt = {
      id: 'art_' + Date.now(),
      title: newArtTitle.trim(),
      category: newArtCategory,
      author: newArtAuthor.trim() || 'Liêm Barber',
      date: 'Tháng ' + (new Date().getMonth() + 1) + '/' + new Date().getFullYear(),
      imageUrl: newArtImageUrl.trim(),
      description: newArtDesc.trim() || 'Tác phẩm nghệ thuật chuẩn phong cách Chicano.'
    };

    if (setArtShowcase) {
      setArtShowcase(prev => [newArt, ...prev]);
    }
    setNewArtTitle('');
    setNewArtAuthor('');
    setNewArtImageUrl('');
    setNewArtDesc('');
    alert(`🎉 Đã thêm tác phẩm [${newArt.title}] vào triển lãm toàn hệ thống!`);
  };

  const handleDeleteArt = (id) => {
    if (confirm("Xóa tác phẩm này khỏi triển lãm?")) {
      if (setArtShowcase) setArtShowcase(prev => prev.filter(a => a.id !== id));
    }
  };

  // Save Manual Hall of Fame Settings
  const handleSaveHallOfFame = (e) => {
    e.preventDefault();
    if (setHallOfFame) {
      setHallOfFame(prev => ({
        ...prev,
        topBranch: {
          ...prev.topBranch,
          branchName: editTopBranchName || prev.topBranch.branchName
        },
        topBarber: {
          ...prev.topBarber,
          stylistName: editTopBarberName || prev.topBarber.stylistName,
          tributeMessage: editTributeMsg || prev.topBarber.tributeMessage
        }
      }));
      alert("🏆 Đã lưu cài đặt Đài Danh Vọng & Tuyên Dương!");
    }
  };

  const handleUpdateFeedbackStatus = (id, newStatus) => {
    setFeedbacks(prev => prev.map(f => f.id === id ? { ...f, status: newStatus } : f));
  };

  const handleDeleteFeedback = (id) => {
    setFeedbacks(prev => prev.filter(f => f.id !== id));
  };

  // Export Full Database to JSON file
  const handleExportBackup = () => {
    const fullBackup = {
      exportDate: new Date().toISOString(),
      version: '3.0.0-SUPREME',
      moduleConfig,
      branches,
      users,
      services,
      chairs,
      cashierBills,
      announcements,
      feedbacks,
      hallOfFame,
      artShowcase
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullBackup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `LIEM_BARBER_OS_V3_BACKUP_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    alert("📥 Đã xuất và tải file sao lưu dữ liệu v3.0 toàn hệ thống về máy!");
  };

  // Import Database from JSON file
  const handleImportBackup = (e) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (parsed.branches) setBranches(parsed.branches);
          if (parsed.users) setUsers(parsed.users);
          if (parsed.services) setServices(parsed.services);
          if (parsed.moduleConfig) setModuleConfig(parsed.moduleConfig);
          if (parsed.announcements) setAnnouncements(parsed.announcements);
          if (parsed.feedbacks) setFeedbacks(parsed.feedbacks);
          if (parsed.hallOfFame && setHallOfFame) setHallOfFame(parsed.hallOfFame);
          if (parsed.artShowcase && setArtShowcase) setArtShowcase(parsed.artShowcase);
          alert("🎉 Đã khôi phục toàn bộ dữ liệu hệ thống v3.0 từ file sao lưu thành công!");
        } catch (err) {
          alert("❌ File sao lưu không hợp lệ hoặc bị lỗi cú pháp!");
        }
      };
    }
  };

  const handleResetToDefaults = () => {
    if (confirm("⚠️ CẢNH BÁO: Thao tác này sẽ đặt lại toàn bộ chi nhánh, nhân sự và bảng giá về mặc định gốc. Bạn có chắc chắn không?")) {
      setBranches(INITIAL_BRANCHES);
      setUsers(INITIAL_USERS);
      setServices(INITIAL_SERVICES);
      setChairs(INITIAL_CHAIRS);
      if (setHallOfFame) setHallOfFame(INITIAL_HALL_OF_FAME);
      if (setArtShowcase) setArtShowcase(INITIAL_ART_SHOWCASE);
      alert("🔄 Đã khôi phục toàn bộ dữ liệu về trạng thái ban đầu của Sư Phụ JCT!");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Master Header */}
      <div className="bg-gradient-to-r from-[#201507] via-[#16120c] to-[#0d0f14] border-2 border-amber-500/60 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-black font-black text-xs uppercase tracking-wider mb-2 shadow-md">
            <Crown className="w-4 h-4" /> {t('master_admin_badge', lang)} (v3.0 SUPREME)
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white">
            {t('master_admin_title', lang)}
          </h2>
          <p className="text-xs text-amber-300 font-medium mt-0.5">
            Quyền lực tối cao: Quản lý Module, Tùy biến Tab, Tiện ích cơ sở, Đài Danh Vọng AI & Triển lãm tác phẩm.
          </p>
        </div>

        {/* Sub-tab Pill Switcher */}
        <div className="flex flex-wrap bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold shadow-inner gap-1">
          <button
            onClick={() => setAdminTab('modules')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'modules' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            🧩 Bật/Tắt Module
          </button>
          <button
            onClick={() => setAdminTab('tabs_manager')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'tabs_manager' ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            🗂️ Tùy Biến Tab
          </button>
          <button
            onClick={() => setAdminTab('qr_marketing')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'qr_marketing' ? 'bg-amber-500 text-black shadow-md font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            🎯 Studio Standee & QR
          </button>
          <button
            onClick={() => setAdminTab('branch_amenities')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'branch_amenities' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            ☕ Tiện Ích Cơ Sở
          </button>
          <button
            onClick={() => setAdminTab('hall_of_fame')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'hall_of_fame' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            🏆 Danh Vọng & Tác Phẩm
          </button>
          <button
            onClick={() => setAdminTab('inbox')}
            className={`px-3 py-2 rounded-xl transition relative ${
              adminTab === 'inbox' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            📬 Hòm Thư
            {feedbacks.filter(f => f.status === 'pending').length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px]">
                {feedbacks.filter(f => f.status === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setAdminTab('backup')}
            className={`px-3 py-2 rounded-xl transition ${
              adminTab === 'backup' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            💾 Sao Lưu
          </button>
        </div>
      </div>

      {/* TAB 1: DYNAMIC MODULES ON/OFF TOGGLES */}
      {adminTab === 'modules' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-amber-400" />
              <span>{t('modules_heading', lang)}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Người quản trị tối cao có quyền ẩn bớt hoặc kích hoạt thêm các tính năng tùy theo nhu cầu từng chuỗi salon.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              { key: 'enableBossDashboard', name: '🏢 Phân Hệ Boss HQ & Quản Trị Chuỗi', desc: 'Bảng doanh thu, sơ đồ ghế 20+ cơ sở, quản lý nhân viên và cài đặt chuỗi' },
              { key: 'enableStylistWorkstation', name: '✂️ Phân Hệ Bàn Thợ Làm Việc & CRM', desc: 'Bàn ghế thợ, CRM ghi chú khách VIP/Tip, lưu ảnh tác phẩm sau cắt' },
              { key: 'enableCashierPos', name: '💵 Phân Hệ Thu Ngân & In Bill Nhiệt', desc: 'Tiếp nhận bill tự động, in hóa đơn nhiệt ESC/POS 58mm/80mm kèm VietQR' },
              { key: 'enableCapCutCreator', name: '🎬 Phân Hệ CapCut Video Reel Studio', desc: 'Mở template CapCut biến hình và trình dựng video Before/After trực tiếp' },
              { key: 'enableClientBooking', name: '📅 Phân Hệ Khách Đặt Lịch Online', desc: 'Cổng đặt lịch phân tầng tỉnh/thành, menu tiện ích miễn phí và QR Standee' },
              { key: 'enableClientQR', name: '📲 Mã QR Đặt Lịch Nhanh & Check-in Khách Hàng', desc: 'Hiển thị khối quét mã QR đặt lịch và lưu vào máy trên cổng khách hàng' },
              { key: 'enableHallOfFameTicker', name: '🏆 Dải Băng Rôn Vinh Danh Thành Tích (Hall of Fame Ticker)', desc: 'Chạy chữ vàng vinh danh chi nhánh vô địch và thợ bàn tay vàng trên đầu trang' },
              { key: 'enableParticles', name: '✨ Hiệu Ứng Khói & Tàn Lửa Chuyển Động (Living Particles)', desc: 'Chạy ngầm tàn lửa vàng Chicano và khói uốn lượn tăng tốc phần cứng GPU' },
              { key: 'enable5StarReviews', name: '⭐ Tính Năng Đánh Giá & Chấm Điểm 5 Sao', desc: 'Màn hình chấm điểm và để lại lời khen sau khi thợ hoàn tất dịch vụ' }
            ].map(mod => (
              <div
                key={mod.key}
                className={`p-4 rounded-2xl border transition flex justify-between items-center ${
                  moduleConfig[mod.key]
                    ? 'bg-slate-900/90 border-amber-500/40 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800/80 opacity-60'
                }`}
              >
                <div className="pr-4 space-y-1">
                  <div className="font-bold text-white text-sm">{mod.name}</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{mod.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleModule(mod.key)}
                  className={`p-2 rounded-xl transition ${
                    moduleConfig[mod.key] ? 'text-amber-400 hover:text-amber-300' : 'text-slate-600 hover:text-slate-400'
                  }`}
                >
                  {moduleConfig[mod.key] ? (
                    <ToggleRight className="w-8 h-8 stroke-[2.5]" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 stroke-[1.5]" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TAB & NAVIGATION MANAGER (THÊM, SỬA, ẨN/HIỆN TAB) */}
      {adminTab === 'tabs_manager' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-400" />
              <span>Quản Lý & Tùy Biến Toàn Bộ Các Tab Trong App</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Sư Phụ có quyền đổi tên Tab (Tiếng Việt / Tiếng Anh), ẩn/hiện hoặc thêm Tab mới tùy ý theo mô hình kinh doanh.
            </p>
          </div>

          {/* Current Tabs List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Danh Sách Tab Hiện Có:</h4>
            {customTabs.map(tab => (
              <div
                key={tab.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
              >
                {editingTabId === tab.id ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                    <input
                      type="text"
                      placeholder="Tên Tiếng Việt"
                      value={editNameVi}
                      onChange={e => setEditNameVi(e.target.value)}
                      className="bg-slate-950 border border-amber-500/50 rounded-xl p-2 text-xs text-white outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Tên English"
                      value={editNameEn}
                      onChange={e => setEditNameEn(e.target.value)}
                      className="bg-slate-950 border border-amber-500/50 rounded-xl p-2 text-xs text-white outline-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <div className="font-bold text-white text-sm flex items-center gap-2">
                      <span>{tab.nameVi}</span>
                      <span className="text-xs text-slate-400 font-mono">({tab.nameEn})</span>
                      {tab.isSystem && (
                        <span className="text-[9px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold uppercase">Hệ Thống</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">Mã Tab ID: {tab.id}</div>
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  {editingTabId === tab.id ? (
                    <button
                      onClick={() => handleSaveTabEdit(tab.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 text-black font-bold text-xs"
                    >
                      Lưu Tên
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingTabId(tab.id);
                        setEditNameVi(tab.nameVi);
                        setEditNameEn(tab.nameEn);
                      }}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                      title="Sửa tên Tab"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={() => toggleCustomTab(tab.id)}
                    className={`p-2 rounded-xl transition ${
                      tab.isEnabled !== false ? 'text-amber-400' : 'text-slate-600'
                    }`}
                    title="Bật/Tắt hiển thị"
                  >
                    {tab.isEnabled !== false ? (
                      <ToggleRight className="w-7 h-7 stroke-[2.5]" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 stroke-[1.5]" />
                    )}
                  </button>

                  {!tab.isSystem && (
                    <button
                      onClick={() => handleDeleteCustomTab(tab.id)}
                      className="p-2 rounded-xl bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition text-xs"
                      title="Xóa Tab"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add New Custom Tab Form */}
          <form onSubmit={handleAddCustomTab} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Thêm Tab Mới Vào Ứng Dụng:</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tên Tab Tiếng Việt:</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Học Viện Barber"
                  value={newTabNameVi}
                  onChange={e => setNewTabNameVi(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tên Tab Tiếng Anh:</label>
                <input
                  type="text"
                  placeholder="VD: Barber Academy"
                  value={newTabNameEn}
                  onChange={e => setNewTabNameEn(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Mã Định Danh (ID):</label>
                <input
                  type="text"
                  placeholder="VD: academy"
                  value={newTabId}
                  onChange={e => setNewTabId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo & Kích Hoạt Tab Mới</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB: QR STANDEE & CLIENT PORTAL CONTROLLER (FOR BOSS ONLY) */}
      {adminTab === 'qr_marketing' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl animate-in fade-in">
          
          <div className="border-b border-slate-800 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
                🎯 STUDIO TIẾP THỊ & ĐẶT LỊCH QUẦY
              </div>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <QrCode className="w-5 h-5 text-amber-400" />
                <span>Studio Tạo Standee QR & Kiểm Soát Cổng Đặt Lịch Khách</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Tạo mã QR ma trận in Standee để bàn quầy thu ngân, dán gương cắt tóc và điều chỉnh các tính năng hiển thị cho khách hàng.
              </p>
            </div>

            <button
              onClick={() => {
                const bookingUrl = `https://liembarbershop-os.netlify.app/?tab=booking&role=client&branch=${qrBranch?.id || 'b_q1'}&campaign=${qrCampaign}`;
                navigator.clipboard.writeText(bookingUrl);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2500);
              }}
              className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
            >
              {isCopied ? <Check className="w-4 h-4 stroke-[3]" /> : <Copy className="w-4 h-4" />}
              <span>{isCopied ? 'ĐÃ COPY LINK ĐẶT LỊCH!' : 'Copy Link Gắn Bio TikTok / Fanpage'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left: Configuration Controls */}
            <div className="lg:col-span-5 space-y-5 text-xs">
              
              {/* 1. Branch Selector */}
              <div>
                <label className="text-slate-300 font-bold uppercase tracking-wider block mb-1.5">
                  1. Chi Nhánh Áp Dụng:
                </label>
                <select
                  value={qrBranch?.id}
                  onChange={(e) => setQrBranch(branches.find(b => b.id === e.target.value) || branches[0])}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-amber-400"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.cityName})</option>
                  ))}
                </select>
              </div>

              {/* 2. Marketing Campaign Type */}
              <div>
                <label className="text-slate-300 font-bold uppercase tracking-wider block mb-1.5">
                  2. Mục Đích & Vị Trí Đặt Mã QR:
                </label>
                <div className="space-y-2">
                  {[
                    { id: 'mirror_qr', title: '🪞 Mã QR Dán Gương Cắt Tóc & Quầy Thu Ngân', desc: 'Khách đang cắt hoặc thanh toán quét mã lưu lịch lần sau' },
                    { id: 'discount10', title: '🎁 Chiến Dịch Giảm 10% Khi Đặt Lịch Trước', desc: 'Kích thích khách đặt trước để thợ chủ động đón khách' },
                    { id: 'bio_link', title: '🎬 Link Gắn Bio TikTok & Fanpage Facebook', desc: 'Khách xem clip triệu view bấm link đặt lịch giữ ghế ngay' }
                  ].map(camp => (
                    <div
                      key={camp.id}
                      onClick={() => setQrCampaign(camp.id)}
                      className={`p-3 rounded-2xl border cursor-pointer transition ${
                        qrCampaign === camp.id
                          ? 'bg-amber-500/20 border-amber-500 text-white shadow-md'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-white text-xs">{camp.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{camp.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Client Portal Controls for Boss */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px] pb-2 border-b border-slate-800 flex items-center justify-between">
                  <span>⚙️ Quyền Đóng/Mở Các Mục Cho Khách:</span>
                  <span className="text-[9px] text-slate-500">Chỉ Boss Thấy</span>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Bật Cổng Đặt Lịch Khách</div>
                    <div className="text-[10px] text-slate-400">Cho phép khách đặt lịch qua web</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enableClientBooking')}
                    className={moduleConfig?.enableClientBooking !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enableClientBooking !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Hiện Lookbook Kiểu Tóc 2026</div>
                    <div className="text-[10px] text-slate-400">Cho khách ngắm mẫu tóc Fade/Uốn nghệ thuật</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enableClientLookbook')}
                    className={moduleConfig?.enableClientLookbook !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enableClientLookbook !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Hiện Bảng Đặc Quyền Thẻ VIP</div>
                    <div className="text-[10px] text-slate-400">Giới thiệu 4 hạng thẻ Đồng, Bạc, Vàng, Kim Cương</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enableClientVipPerks')}
                    className={moduleConfig?.enableClientVipPerks !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enableClientVipPerks !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Hiện Di Sản & Cam Kết Vàng Since 2015</div>
                    <div className="text-[10px] text-slate-400">Tôn chỉ bảo hành 3 ngày, cắt đúng ý khách</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enableClientHeritage')}
                    className={moduleConfig?.enableClientHeritage !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enableClientHeritage !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Hiện Tiện Ích Đón Tiếp 0 Đồng</div>
                    <div className="text-[10px] text-slate-400">Nước suối, cafe, khăn lạnh thơm miễn phí</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enableAmenities')}
                    className={moduleConfig?.enableAmenities !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enableAmenities !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div>
                    <div className="font-bold text-white">Hiện Nút Đánh Giá 5 Sao</div>
                    <div className="text-[10px] text-slate-400">Màn hình đánh giá sau khi cắt xong</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleModule('enable5StarReviews')}
                    className={moduleConfig?.enable5StarReviews !== false ? 'text-amber-400' : 'text-slate-600'}
                  >
                    {moduleConfig?.enable5StarReviews !== false ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>
              </div>

              {/* Action: Print Standee */}
              <div className="pt-2">
                <button
                  onClick={() => window.print()}
                  className="w-full py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>In Standee Poster Để Bàn Quầy Thu Ngân (A5 / A4)</span>
                </button>
              </div>

            </div>

            {/* Right: Live Standee Preview */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center">
              <div className="w-full max-w-sm bg-gradient-to-b from-[#1c150c] via-[#121824] to-[#0a0d14] border-2 border-amber-500/60 rounded-3xl p-6 shadow-2xl text-center relative overflow-hidden">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <span className="text-xl">❤️‍🔥</span>
                  <span className="font-black text-white text-base tracking-tight font-sans">LIEM BARBER SHOP</span>
                </div>
                <div className="text-[10px] text-amber-400 uppercase font-semibold">{BRAND_CONFIG.tagline}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{qrBranch?.name}</div>

                {/* REAL DYNAMIC SCANNABLE QR CODE */}
                <div className="p-3.5 bg-white rounded-3xl inline-block my-3 shadow-2xl border-4 border-amber-400/80">
                  <RealQRCode 
                    value={`https://liembarbershop-os.netlify.app/?tab=booking&role=client&branch=${qrBranch?.id || 'b_q1'}&campaign=${qrCampaign}`}
                    size={170}
                    centerIcon="❤️‍🔥"
                  />
                </div>

                <div className="text-xs font-black text-white">QUÉT MÃ BẰNG CAMERA ĐIỆN THOẠI</div>
                <div className="text-[10px] text-amber-300 font-mono mt-0.5 break-all max-w-[280px] mx-auto">
                  https://liembarbershop-os.netlify.app
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Đặt lịch trong 15s • Giữ chỗ không cần chờ đợi</div>
                <div className="text-[10px] text-amber-400/90 font-mono mt-2 pt-2 border-t border-slate-800">
                  📞 Hotline: {qrBranch?.phone}
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 3: BRANCH-SPECIFIC AMENITIES CUSTOMIZATION */}
      {adminTab === 'branch_amenities' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Coffee className="w-5 h-5 text-amber-400" />
                <span>Tùy Biến Tiện Ích Đón Tiếp Theo Từng Chi Nhánh Riêng Biệt</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Mỗi chi nhánh có năng lực phục vụ khác nhau (Cơ sở VIP có quầy Bar/PS5, cơ sở nhỏ chỉ phục vụ Cafe/Trà).
              </p>
            </div>

            {/* Branch Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-bold shrink-0">Chọn Chi Nhánh:</span>
              <select
                value={selectedBranchId}
                onChange={e => setSelectedBranchId(e.target.value)}
                className="bg-slate-900 border border-amber-500/50 rounded-xl py-2 px-3 text-xs font-bold text-amber-300 outline-none"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Current Branch's Amenities */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                Tiện Ích Đang Áp Dụng Tại: <b className="text-white">{currentBranchObj?.name}</b> ({branchAmenities.length})
              </h4>

              <button
                type="button"
                onClick={handleResetBranchAmenities}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-bold transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Khôi Phục Danh Sách Mặc Định</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {branchAmenities.map(am => (
                <div
                  key={am.id}
                  className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex justify-between items-center hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl p-1.5 rounded-xl bg-black/50 border border-slate-800">{am.icon}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-white text-xs truncate">{am.nameVi}</div>
                      <div className="text-[10px] text-slate-400 truncate">{am.nameEn}</div>
                      <div className="text-[9.5px] text-emerald-400 font-mono mt-0.5">Miễn phí 0đ</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBranchAmenity(am.id)}
                    className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0 ml-2"
                    title="Xóa tiện ích này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add New Amenity to Branch Form */}
          <form onSubmit={handleAddBranchAmenity} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Thêm / Tùy Biến Tiện Ích Đón Tiếp:</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tên Tiện Ích (Tiếng Việt):</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Rượu Vang & Cocktail Chicano"
                  value={newAmenityNameVi}
                  onChange={e => setNewAmenityNameVi(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tên Tiện Ích (English):</label>
                <input
                  type="text"
                  placeholder="VD: Complimentary Wine & Cocktail"
                  value={newAmenityNameEn}
                  onChange={e => setNewAmenityNameEn(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Icon Biểu Tượng:</label>
                <select
                  value={newAmenityIcon}
                  onChange={e => setNewAmenityIcon(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 text-base"
                >
                  <option value="☕">☕ Cafe (Pha phin / Espresso)</option>
                  <option value="🍵">🍵 Trà Thảo Mộc / Trà Đá</option>
                  <option value="💧">💧 Nước Khoáng Lạnh</option>
                  <option value="🍪">🍪 Bánh Snack & Kẹo</option>
                  <option value="❄️">❄️ Khăn Lạnh Thơm</option>
                  <option value="⚡">⚡ Wifi 500Mbps & Sạc Nhanh</option>
                  <option value="🥃">🥃 Rượu Vang / Cocktail</option>
                  <option value="🎮">🎮 Máy Game PS5 / Bida</option>
                  <option value="💆">💆 Ghế Massage Thư Giãn</option>
                  <option value="🥐">🥐 Bánh Ngọt Điểm Tâm</option>
                  <option value="🍹">🍹 Nước Ép Trái Cây Tươi</option>
                  <option value="🍺">🍺 Bia Lạnh Chicano (18+)</option>
                </select>
              </div>
            </div>

            {/* Scope selection checkbox */}
            <div className="pt-1 flex items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-amber-300 font-bold bg-amber-500/10 border border-amber-500/30 px-3 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={applyToAllBranches}
                  onChange={e => setApplyToAllBranches(e.target.checked)}
                  className="rounded border-slate-700 text-amber-500 focus:ring-amber-400 w-4 h-4 accent-amber-500"
                />
                <span>🌐 Đồng bộ & Áp dụng tiện ích này cho TẤT CẢ 20+ chi nhánh toàn chuỗi</span>
              </label>
            </div>

            <button
              type="submit"
              className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{applyToAllBranches ? 'Lưu & Đồng Bộ Toàn Chuỗi (20+ Chi Nhánh)' : `Lưu Tiện Ích Cho ${currentBranchObj?.name}`}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: SMART AI HALL OF FAME & ART SHOWCASE STUDIO */}
      {adminTab === 'hall_of_fame' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-8 shadow-2xl">
          
          {/* Header */}
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Cấu Hình Đài Danh Vọng (Hall of Fame) & Triển Lãm Tác Phẩm</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Chủ tiệm có quyền chọn chế độ AI Tự Động tính toán theo dữ liệu thật hoặc Tự tay chỉ định vinh danh nhân sự & up ảnh tác phẩm.
            </p>
          </div>

          {/* Mode Switcher: Auto AI vs Manual Boss Override */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Chế Độ Vinh Danh:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  moduleConfig?.hallOfFameMode === 'manual' ? 'bg-amber-500 text-black' : 'bg-emerald-500 text-black'
                }`}>
                  {moduleConfig?.hallOfFameMode === 'manual' ? '👑 Chủ Tiệm Tự Chọn (Manual)' : '🤖 Trí Thông Minh AI Tự Động (Smart AI)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {moduleConfig?.hallOfFameMode === 'manual' 
                  ? 'Chủ tiệm tự nhập tên thợ & chi nhánh khen thưởng' 
                  : 'AI tự động tính % doanh thu, số đầu cắt và lượt 5 sao để xướng tên'}
              </p>
            </div>

            <button
              onClick={() => {
                const newMode = moduleConfig?.hallOfFameMode === 'manual' ? 'auto' : 'manual';
                setModuleConfig(prev => ({ ...prev, hallOfFameMode: newMode }));
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 border border-slate-700 transition"
            >
              Chuyển Sang Chế Độ {moduleConfig?.hallOfFameMode === 'manual' ? '🤖 Tự Động (AI)' : '👑 Thủ Công (Boss)'}
            </button>
          </div>

          {/* Manual Honor Edit Form */}
          {moduleConfig?.hallOfFameMode === 'manual' && (
            <form onSubmit={handleSaveHallOfFame} className="p-5 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-4">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span>Chỉnh Sửa Thông Tin Tuyên Dương Tháng Này:</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Chi Nhánh Vô Địch:</label>
                  <input
                    type="text"
                    value={editTopBranchName}
                    onChange={e => setEditTopBranchName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Thợ Bàn Tay Vàng:</label>
                  <input
                    type="text"
                    value={editTopBarberName}
                    onChange={e => setEditTopBarberName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold text-xs block mb-1">Lời Tuyên Dương / Lời Chúc Của Boss:</label>
                <input
                  type="text"
                  value={editTributeMsg}
                  onChange={e => setEditTributeMsg(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-xs outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="py-2 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-md transition"
              >
                Cập Nhật Bảng Vàng Vinh Danh
              </button>
            </form>
          )}

          {/* Add New Art Masterpiece / Memory Photo */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-amber-400" />
              <span>Thêm Tác Phẩm Tóc Mới Hoặc Ảnh Kỷ Niệm Vào Triển Lãm</span>
            </h4>

            <form onSubmit={handleAddArt} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Tiêu Đề Tác Phẩm / Sự Kiện:</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Fade Cạo Trắng Chicano"
                    value={newArtTitle}
                    onChange={e => setNewArtTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Nghệ Nhân / Tác Giả:</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Nam Chicano (Cơ sở Q.1)"
                    value={newArtAuthor}
                    onChange={e => setNewArtAuthor(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Phân Loại:</label>
                  <select
                    value={newArtCategory}
                    onChange={e => setNewArtCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  >
                    <option value="haircut">✂️ Tác Phẩm Tóc Nghệ Thuật</option>
                    <option value="memory">📸 Ảnh Kỷ Niệm Chuỗi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Đường Dẫn Ảnh (Link URL):</label>
                <input
                  type="url"
                  required
                  placeholder="VD: https://images.unsplash.com/..."
                  value={newArtImageUrl}
                  onChange={e => setNewArtImageUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Mô Tả Kiểu Tóc / Kỷ Niệm:</label>
                <input
                  type="text"
                  placeholder="VD: Kỹ thuật Fade xóa ngấn kết hợp tạo kiểu Pomade bóng mờ..."
                  value={newArtDesc}
                  onChange={e => setNewArtDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm Vào Triển Lãm Triệu Đô</span>
              </button>
            </form>
          </div>

          {/* Current Artworks List */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Danh Sách Tác Phẩm Đang Trình Chiếu ({artShowcase.length}):</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {artShowcase.map(art => (
                <div key={art.id} className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-2">
                  <div className="h-28 rounded-xl overflow-hidden bg-slate-950">
                    <img src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs truncate">{art.title}</div>
                    <div className="text-[11px] text-amber-300 font-mono">{art.author}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteArt(art.id)}
                    className="w-full py-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition text-xs flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa Tác Phẩm</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TAB 5: INBOX - FEEDBACK & MAINTENANCE REQUESTS */}
      {adminTab === 'inbox' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Inbox className="w-5 h-5 text-amber-400" />
                <span>{t('inbox_heading', lang)} ({feedbacks.length})</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tiếp nhận trực tiếp từ Thợ, Quản lý các cơ sở và Khách hàng để Sư Phụ cùng AI nâng cấp bảo trì.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {feedbacks.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                Chưa có ý kiến đóng góp nào trong hòm thư.
              </div>
            ) : (
              feedbacks.map(fb => (
                <div
                  key={fb.id}
                  className={`p-5 rounded-2xl border transition space-y-2.5 ${
                    fb.status === 'pending'
                      ? 'bg-slate-900/90 border-amber-500/40'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-black uppercase">
                        {fb.category}
                      </span>
                      <span className="font-bold text-white text-sm">{fb.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">{fb.date}</span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                    "{fb.content}"
                  </p>

                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-2 border-t border-slate-800 text-xs">
                    <div className="text-[11px] text-slate-400">
                      Người gửi: <b className="text-white">{fb.author}</b> ({fb.role})
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateFeedbackStatus(fb.id, 'resolved')}
                        className="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black font-bold text-[11px] border border-emerald-500/30 transition"
                      >
                        {t('btn_mark_resolved', lang)}
                      </button>

                      <button
                        onClick={() => handleDeleteFeedback(fb.id)}
                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: BACKUP & DATABASE RESTORE */}
      {adminTab === 'backup' && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-amber-400" />
              <span>{t('backup_heading', lang)}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Xuất file JSON lưu trữ an toàn về máy tính hoặc nạp lại dữ liệu khi chuyển giao cho chuỗi salon mới.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between space-y-4">
              <div>
                <div className="font-bold text-white text-sm mb-1">📥 {t('btn_export_backup', lang)}</div>
                <p className="text-slate-400 text-[11px]">
                  Tải toàn bộ danh sách 20+ chi nhánh, nhân sự, bảng giá và hóa đơn về tệp JSON máy tính.
                </p>
              </div>
              <button
                onClick={handleExportBackup}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>{t('btn_export_backup', lang)}</span>
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between space-y-4">
              <div>
                <div className="font-bold text-white text-sm mb-1">📤 {t('btn_import_backup', lang)}</div>
                <p className="text-slate-400 text-[11px]">
                  Nạp lại toàn bộ dữ liệu từ tệp JSON đã sao lưu trước đó lên app.
                </p>
              </div>
              <label className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 cursor-pointer text-center flex items-center justify-center gap-1.5 transition">
                <Upload className="w-4 h-4 text-amber-400" />
                <span>{t('btn_import_backup', lang)}</span>
                <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
              </label>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/90 border border-rose-500/30 flex flex-col justify-between space-y-4">
              <div>
                <div className="font-bold text-rose-400 text-sm mb-1">🔄 {t('btn_reset_defaults', lang)}</div>
                <p className="text-slate-400 text-[11px]">
                  Xóa các chỉnh sửa tạm và đặt lại toàn bộ về cấu hình chuẩn ban đầu của Sư Phụ JCT.
                </p>
              </div>
              <button
                onClick={handleResetToDefaults}
                className="w-full py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white font-bold text-xs border border-rose-500/40 transition flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t('btn_reset_defaults', lang)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
