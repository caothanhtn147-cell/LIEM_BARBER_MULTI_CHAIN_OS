import React, { useState } from 'react';
import { 
  Building2, 
  TrendingUp, 
  Users, 
  Scissors, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Plus, 
  Trash2, 
  MapPin, 
  Phone, 
  DollarSign, 
  Clock, 
  Sparkles,
  ExternalLink,
  Flame,
  Radio,
  Send,
  CheckCircle2,
  Image as ImageIcon,
  KeyRound
} from 'lucide-react';
import { formatVND, maskPhoneNumber, t } from '../utils/security';
import { STAFF_ROLES, BRAND_CONFIG } from '../data/mockData';
import { compressImageFile } from '../utils/imageCompactor';
import { broadcastSync, getSyncStatus } from '../utils/syncEngine';
import { soundFX } from '../utils/soundFX';
import { Volume2, VolumeX } from 'lucide-react';

export function BossDashboard({ 
  branches, 
  setBranches, 
  currentBranch, 
  setCurrentBranch, 
  users, 
  setUsers, 
  services, 
  setServices, 
  chairs, 
  unmaskPhone, 
  setUnmaskPhone,
  announcements,
  setAnnouncements,
  brandConfig = BRAND_CONFIG,
  setBrandConfig,
  lang = 'vi'
}) {
  const [bossSubTab, setBossSubTab] = useState('overview');
  const [soundActive, setSoundActive] = useState(soundFX.isSoundEnabled());

  React.useEffect(() => {
    soundFX.playWelcome();
  }, []); // 'overview' | 'settings' | 'broadcast'
  const [cityFilter, setCityFilter] = useState('all'); // 'all' | 'hcm' | 'hanoi' | 'bienhoa'
  const [showPinList, setShowPinList] = useState(false);
  const [showBrandEditModal, setShowBrandEditModal] = useState(false);
  const [tempBrandConfig, setTempBrandConfig] = useState(brandConfig);

  // New Branch Form
  const [bName, setBName] = useState('');
  const [bCity, setBCity] = useState('hcm');
  const [bAddr, setBAddr] = useState('');
  const [bPhone, setBPhone] = useState('0986 871 271');
  const [bMapUrl, setBMapUrl] = useState('');
  const [bImgUrl, setBImgUrl] = useState('https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800');

  // New Member / Staff Form (6 Roles & 5 Commission Rates)
  const [mName, setMName] = useState('');
  const [mPin, setMPin] = useState('');
  const [mRoleCategory, setMRoleCategory] = useState('senior_barber');
  const [mBranchId, setMBranchId] = useState(branches[0]?.id || 'b_q1');
  const [mBaseSalary, setMBaseSalary] = useState(6000000);
  const [mCommCut, setMCommCut] = useState(40);
  const [mCommChem, setMCommChem] = useState(30);
  const [mCommProd, setMCommProd] = useState(15);
  const [mCommRev, setMCommRev] = useState(0);
  const [mBio, setMBio] = useState('');
  const [mAvatar, setMAvatar] = useState('💈');

  // New Broadcast Form
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  const filteredBranches = cityFilter === 'all' 
    ? branches 
    : branches.filter(b => b.city === cityFilter);

  const totalRevenueAll = branches.reduce((acc, b) => acc + (b.todayRevenue || 0), 0);
  const totalTargetRevenue = branches.reduce((acc, b) => acc + (b.targetRevenue || 30000000), 0);

  // Handlers
  const handleAddBranch = (e) => {
    e.preventDefault();
    if (!bName || !bAddr) return alert("Vui lòng nhập tên và địa chỉ chi nhánh!");
    const newB = {
      id: 'b_' + Date.now(),
      city: bCity,
      cityName: bCity === 'hcm' ? 'TP. Hồ Chí Minh' : (bCity === 'hanoi' ? 'Hà Nội' : 'Biên Hòa'),
      name: bName,
      address: bAddr,
      phone: bPhone,
      googleMapUrl: bMapUrl || `https://maps.google.com/?q=${encodeURIComponent(bAddr)}`,
      imageUrl: bImgUrl,
      chairsCount: 5,
      todayRevenue: 0,
      targetRevenue: 25000000,
      status: 'open',
      openingHours: '08:30 - 20:30'
    };
    setBranches(prev => [...prev, newB]);
    alert(`🎉 Đã thêm chi nhánh "${bName}" thành công!`);
    setBName('');
    setBAddr('');
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!mName || !mPin) return alert("Vui lòng nhập họ tên và mã PIN thành viên!");
    const newMember = {
      id: 'u_' + Date.now(),
      name: mName,
      pin: mPin,
      role: mRoleCategory === 'boss' ? 'boss' : (mRoleCategory === 'cashier' ? 'cashier' : (mRoleCategory === 'security' ? 'security' : 'stylist')),
      roleCategory: mRoleCategory,
      branchId: mBranchId,
      avatar: mAvatar,
      level: STAFF_ROLES.find(r => r.id === mRoleCategory)?.nameVi || 'Thành Viên',
      experienceYears: 3,
      baseSalary: parseInt(mBaseSalary) || 0,
      commissionProduct: parseInt(mCommProd) || 0,
      commissionChemical: parseInt(mCommChem) || 0,
      commissionCut: parseInt(mCommCut) || 0,
      commissionRevenue: parseInt(mCommRev) || 0,
      todayRevenue: 0,
      cutsCount: 0,
      rating: 5.0,
      bio: mBio || 'Kỹ thuật tay nghề cao chuẩn Liem Barber Shop.',
      portfolioImages: [
        'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=500',
        'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=500'
      ]
    };
    setUsers(prev => [...prev, newMember]);
    alert(`🎉 Đã cấp tài khoản cho "${mName}" (PIN: ${mPin}) thành công!`);
    setMName('');
    setMPin('');
  };

  const handleSendBroadcast = (e) => {
    e.preventDefault();
    if (!annTitle || !annContent) return alert("Vui lòng nhập tiêu đề và nội dung thông báo!");
    const newAnn = {
      id: 'ann_' + Date.now(),
      date: new Date().toLocaleDateString('vi-VN'),
      author: 'Liêm Barber (Boss)',
      title: annTitle,
      content: annContent,
      isImportant: true
    };
    setAnnouncements(prev => [newAnn, ...(prev || [])]);
    alert("📢 Đã phát thông báo toàn chuỗi salon thành công!");
    setAnnTitle('');
    setAnnContent('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Sub-tab Navigation Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#121824] border border-amber-500/30 rounded-3xl p-4 md:p-6 shadow-2xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">❤️‍🔥</span>
            <h2 className="text-xl md:text-2xl font-black text-white">
              Tổng Tư Lệnh — Quản Trị Chuỗi 20+ Chi Nhánh
            </h2>
          </div>
          <p className="text-xs text-amber-400 font-semibold mt-1">
            Hệ Thống Doanh Nghiệp Liem Barber Shop — Vận Hành Tự Động & An Ninh Đa Tầng
          </p>
        </div>

        {/* Sub-tab Pill Switcher */}
        <div className="inline-flex bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold shadow-inner">
          <button
            onClick={() => setBossSubTab('overview')}
            className={`px-4 py-2 rounded-xl transition ${
              bossSubTab === 'overview'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            📊 Doanh Thu & Sơ Đồ Ghế
          </button>
          <button
            onClick={() => setBossSubTab('settings')}
            className={`px-4 py-2 rounded-xl transition ${
              bossSubTab === 'settings'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ⚙️ Cài Đặt Chi Nhánh & Thành Viên
          </button>
          <button
            onClick={() => setBossSubTab('broadcast')}
            className={`px-4 py-2 rounded-xl transition ${
              bossSubTab === 'broadcast'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            📢 Phát Lệnh Toàn Chuỗi
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: OVERVIEW & REAL-TIME CHAIRS */}
      {bossSubTab === 'overview' && (
        <div className="space-y-6">
          
          {/* OFFICIAL 20+ BRANCHES MASTER BANNER & BRAND HERITAGE */}
          <div className="relative w-full rounded-3xl overflow-hidden border-2 border-amber-500/60 shadow-2xl bg-black">
            <img 
              src={brandConfig?.bannerUrl || BRAND_CONFIG.bannerUrl} 
              alt="Liem Barber Shop 20+ Branches Official Banner" 
              className="w-full h-auto object-cover max-h-64 md:max-h-80" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-4 md:p-6">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-black border-2 border-amber-500 p-1 shadow-2xl shrink-0 overflow-hidden">
                  <img src={brandConfig?.logoUrl || BRAND_CONFIG.logoUrl} alt="Sacred Heart Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-500 text-black font-black text-[10px] uppercase">
                    SINCE 2015 ★ CHICANO VINTAGE CULTURE
                  </div>
                  <h1 className="text-lg md:text-2xl font-black text-white uppercase tracking-wider mt-1 drop-shadow-md">
                    {brandConfig?.name || 'HỆ THỐNG LIEM BARBER SHOP TOÀN QUỐC'}
                  </h1>
                  <p className="text-xs text-amber-300 font-bold drop-shadow">
                    {brandConfig?.tagline || BRAND_CONFIG.tagline} • HCM: {brandConfig?.hotlineHCM || BRAND_CONFIG.hotlineHCM} • HN: {brandConfig?.hotlineHN || BRAND_CONFIG.hotlineHN}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4 AUTHENTIC BRAND MASTERPIECES SHOWCASE WITH DIRECT EDIT BUTTON */}
          <div className="bg-[#121824] border border-amber-500/30 rounded-3xl p-5 md:p-6 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">📸</span>
                <div>
                  <h3 className="text-sm md:text-base font-black text-white uppercase tracking-wider">
                    Bộ Nhận Diện Di Sản Liêm Barber (Authentic Brand Visuals)
                  </h3>
                  <p className="text-[10px] text-slate-400">Hình ảnh nhà sáng lập, gia đình, biểu tượng Sacred Heart và mạng lưới 20+ chi nhánh</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setTempBrandConfig({ ...brandConfig });
                    setShowBrandEditModal(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 flex items-center gap-1.5 transition transform hover:scale-105"
                >
                  <span>✏️</span>
                  <span>Tự Đổi Ảnh & Sửa Thông Tin</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              
              {/* Card 1: Logo Sacred Heart */}
              <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-3 flex flex-col items-center text-center space-y-2 group hover:border-amber-400 transition shadow-lg">
                <div className="w-28 h-28 rounded-2xl bg-black p-2 border border-slate-800 flex items-center justify-center overflow-hidden">
                  <img src={brandConfig?.logoUrl || BRAND_CONFIG.logoUrl} alt="Sacred Heart Logo" className="w-full h-full object-contain group-hover:scale-105 transition duration-300" />
                </div>
                <div>
                  <div className="text-xs font-black text-white">Trái Tim Thánh Tâm</div>
                  <div className="text-[10px] text-amber-400 font-bold">Logo Độc Quyền Since 2015</div>
                  <div className="text-[9px] text-slate-400 mt-1">Dùng làm Logo Header, Favicon & In Bill POS</div>
                </div>
              </div>

              {/* Card 2: Founder Liem Barber Chicano */}
              <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-3 flex flex-col items-center text-center space-y-2 group hover:border-amber-400 transition shadow-lg">
                <div className="w-28 h-28 rounded-2xl bg-black border border-slate-800 flex items-center justify-center overflow-hidden">
                  <img src={brandConfig?.founder?.imageUrl || BRAND_CONFIG.founder.imageUrl} alt="Founder Liem Barber" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                </div>
                <div>
                  <div className="text-xs font-black text-white">Nghệ Nhân Sáng Lập</div>
                  <div className="text-[10px] text-amber-400 font-bold">{brandConfig?.founder?.name || BRAND_CONFIG.founder.name}</div>
                  <div className="text-[9px] text-slate-400 mt-1">Theme Chicano Tattoo Heritage & Lookbook</div>
                </div>
              </div>

              {/* Card 3: Family Tribute */}
              <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-3 flex flex-col items-center text-center space-y-2 group hover:border-amber-400 transition shadow-lg">
                <div className="w-28 h-28 rounded-2xl bg-black border border-slate-800 flex items-center justify-center overflow-hidden">
                  <img src={brandConfig?.founder?.familyImageUrl || BRAND_CONFIG.founder.familyImageUrl} alt="Liem Barber Family" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                </div>
                <div>
                  <div className="text-xs font-black text-white">Gia Đình Liêm Barber</div>
                  <div className="text-[10px] text-emerald-400 font-bold">Di Sản & Điểm Tựa Huynh Đệ</div>
                  <div className="text-[9px] text-slate-400 mt-1">Theme Liêm Barber Family & Khối Di Sản</div>
                </div>
              </div>

              {/* Card 4: 20+ Branches */}
              <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-3 flex flex-col items-center text-center space-y-2 group hover:border-amber-400 transition shadow-lg">
                <div className="w-28 h-28 rounded-2xl bg-black border border-slate-800 flex items-center justify-center overflow-hidden">
                  <img src={brandConfig?.bannerUrl || BRAND_CONFIG.bannerUrl} alt="20+ Branches Banner" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                </div>
                <div>
                  <div className="text-xs font-black text-white">Mạng Lưới 20+ Cơ Sở</div>
                  <div className="text-[10px] text-rose-400 font-bold">TP.HCM • Hà Nội • Biên Hòa</div>
                  <div className="text-[9px] text-slate-400 mt-1">Hero Banner Đặt Lịch & In Standee QR</div>
                </div>
              </div>

            </div>
          </div>

          {/* Revenue Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-5 shadow-xl relative overflow-hidden">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Doanh Thu Toàn Chuỗi (Hôm Nay)</div>
              <div className="text-2xl font-black text-amber-400 font-mono mt-2">{formatVND(totalRevenueAll)}</div>
              <div className="text-[11px] text-emerald-400 mt-1 font-semibold">
                🎯 Đạt {Math.round((totalRevenueAll / totalTargetRevenue) * 100)}% chỉ tiêu ngày
              </div>
            </div>

            <div className="bg-[#121824] border border-slate-800 rounded-3xl p-5 shadow-xl">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Chi Nhánh Đang Chọn</div>
              <div className="text-xl font-black text-white truncate mt-2">{currentBranch?.name}</div>
              <div className="text-[11px] text-amber-300 font-mono mt-1">
                Doanh thu: {formatVND(currentBranch?.todayRevenue || 0)}
              </div>
            </div>

            <div className="bg-[#121824] border border-slate-800 rounded-3xl p-5 shadow-xl">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Tổng Đội Ngũ Nhân Sự</div>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-2">{users.length} Thành Viên</div>
              <div className="text-[11px] text-slate-400 mt-1">6 Vị trí: Barber, Hóa chất, Thu ngân, Bảo vệ</div>
            </div>

            <div className="bg-[#121824] border border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-xs font-bold uppercase">Mã Hóa SĐT Khách</span>
                <ShieldCheck className="w-5 h-5 text-amber-400" />
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-slate-300">
                  {unmaskPhone ? '🔓 Đang mở Full SĐT' : '🛡️ Đang ẩn dạng 090****567'}
                </span>
                <button
                  onClick={() => setUnmaskPhone(!unmaskPhone)}
                  className={`p-2 rounded-xl border text-xs font-bold transition ${
                    unmaskPhone 
                      ? 'bg-amber-500 text-black border-amber-400' 
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {unmaskPhone ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

          </div>

          {/* City Filter & 20+ Real Branches Grid */}
          <div className="bg-[#121824] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-white text-base">Hệ Thống 20+ Cơ Sở Liem Barber Shop Toàn Quốc</h3>
              </div>

              {/* City Filter Tabs */}
              <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
                {[
                  { id: 'all', name: 'Tất Cả (20+ Cơ Sở)' },
                  { id: 'hcm', name: 'TP. Hồ Chí Minh' },
                  { id: 'hanoi', name: 'Hà Nội' },
                  { id: 'bienhoa', name: 'Biên Hòa' }
                ].map(city => (
                  <button
                    key={city.id}
                    onClick={() => setCityFilter(city.id)}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      cityFilter === city.id 
                        ? 'bg-amber-500 text-black font-extrabold shadow-sm' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Branches Card Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBranches.map(b => (
                <div
                  key={b.id}
                  onClick={() => setCurrentBranch(b)}
                  className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between ${
                    b.id === currentBranch?.id
                      ? 'bg-amber-500/15 border-amber-500 shadow-lg shadow-amber-500/10'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-xs text-white">{b.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {b.chairsCount} Ghế
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{b.address}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">📞 Hotline: {b.phone}</div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex justify-between items-center">
                    <div>
                      <div className="text-[9px] text-slate-500 uppercase">Doanh thu hôm nay:</div>
                      <div className="text-xs font-black text-amber-400 font-mono">{formatVND(b.todayRevenue || 0)}</div>
                    </div>
                    <a
                      href={b.googleMapUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-black text-slate-300 text-[10px] font-bold flex items-center gap-1 transition"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Google Map</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Chairs Grid for Current Branch */}
          <div className="bg-[#121824] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <div>
                <h3 className="font-extrabold text-white text-base">
                  Sơ Đồ Ghế Thời Gian Thực — {currentBranch?.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Trực tiếp trạng thái từng ghế cắt & thợ đang phục vụ</p>
              </div>
              <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                {chairs.filter(c => c.status === 'serving').length} / {chairs.length} Ghế Đang Phục Vụ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {chairs.map(c => (
                <div
                  key={c.id}
                  className={`p-5 rounded-2xl border transition relative ${
                    c.status === 'serving'
                      ? 'bg-gradient-to-b from-[#1c150c] to-[#121824] border-amber-500/60 shadow-lg'
                      : 'bg-slate-900/50 border-slate-800/80 text-slate-500'
                  }`}
                >
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-black text-sm text-white">GHẾ {c.chairNumber}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      c.status === 'serving' 
                        ? 'bg-amber-500 text-black animate-pulse' 
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {c.status === 'serving' ? 'ĐANG CẮT' : 'GHẾ TRỐNG'}
                    </span>
                  </div>

                  {c.status === 'serving' ? (
                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">Thợ phụ trách:</div>
                        <div className="font-bold text-white flex items-center gap-1">
                          <span>💈</span> {c.stylistName}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Khách hàng:</div>
                        <div className="font-bold text-amber-300">
                          {c.clientName} ({maskPhoneNumber(c.clientPhone, unmaskPhone ? 'boss' : 'stylist')})
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Dịch vụ:</div>
                        <div className="font-bold text-slate-200">{c.serviceName}</div>
                      </div>
                      <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                        <span className="text-cyan-400 font-mono text-[11px]">⏱ {c.elapsedMin} phút</span>
                        <span className="font-black text-amber-400 font-mono">{formatVND(c.amount)}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Sẵn sàng đón khách mới
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* SUB-TAB 2: SETTINGS (CHI NHÁNH, THÀNH VIÊN, DỊCH VỤ) */}
      {bossSubTab === 'settings' && (
        <div className="space-y-6">
          
          {/* Section 1: Thêm Chi Nhánh & Link Google Map */}
          <div className="bg-[#121824] border border-amber-500/30 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Building2 className="w-5 h-5 text-amber-400" />
              <h3 className="font-black text-white text-base">1. Quản Lý & Thêm Chi Nhánh Mới (Kèm Google Maps)</h3>
            </div>

            <form onSubmit={handleAddBranch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Tên Chi Nhánh:</label>
                <input
                  required
                  placeholder="VD: Liem Barber Shop — Quận 2"
                  value={bName}
                  onChange={e => setBName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Khu Vực / Tỉnh Thành:</label>
                <select
                  value={bCity}
                  onChange={e => setBCity(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                >
                  <option value="hcm">TP. Hồ Chí Minh</option>
                  <option value="hanoi">Hà Nội</option>
                  <option value="bienhoa">Biên Hòa — Đồng Nai</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Địa Chỉ Thực Tế:</label>
                <input
                  required
                  placeholder="VD: 88 Thảo Điền, Quận 2"
                  value={bAddr}
                  onChange={e => setBAddr(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Hotline CSKH:</label>
                <input
                  placeholder="0986 871 271"
                  value={bPhone}
                  onChange={e => setBPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Link Google Maps (Chỉ Đường 1 Chạm):</label>
                <input
                  placeholder="https://maps.google.com/?q=..."
                  value={bMapUrl}
                  onChange={e => setBMapUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Ảnh Mặt Tiền Chi Nhánh:</label>
                <input
                  placeholder="https://images.unsplash.com/..."
                  value={bImgUrl}
                  onChange={e => setBImgUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Lưu & Kích Hoạt Chi Nhánh Mới</span>
                </button>
              </div>
            </form>
          </div>

          {/* Section 2: Thêm Thành Viên (6 Chức Danh & 5 Loại Hoa Hồng) */}
          <div className="bg-[#121824] border border-amber-500/30 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Users className="w-5 h-5 text-amber-400" />
              <h3 className="font-black text-white text-base">2. Quản Lý Thành Viên: 6 Vị Trí & 5 Loại Hoa Hồng</h3>
            </div>

            <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Họ & Tên Thành Viên:</label>
                <input
                  required
                  placeholder="VD: Tuấn Barber (Chicano)"
                  value={mName}
                  onChange={e => setMName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Mã PIN Tự Do (4-6 số):</label>
                <input
                  required
                  placeholder="VD: 5555 hoặc 6868"
                  value={mPin}
                  onChange={e => setMPin(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Chức Danh / Vị Trí:</label>
                <select
                  value={mRoleCategory}
                  onChange={e => setMRoleCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                >
                  {STAFF_ROLES.map(r => (
                    <option key={r.id} value={r.id}>{r.icon} {r.nameVi}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Phân Bổ Chi Nhánh:</label>
                <select
                  value={mBranchId}
                  onChange={e => setMBranchId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* 5 Commission Rates & Base Salary */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Lương Cứng Cơ Bản (VNĐ):</label>
                <input
                  type="number"
                  value={mBaseSalary}
                  onChange={e => setMBaseSalary(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">% Hoa Hồng Cắt Tóc:</label>
                <input
                  type="number"
                  value={mCommCut}
                  onChange={e => setMCommCut(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">% Hoa Hồng Hóa Chất (Uốn/Nhuộm):</label>
                <input
                  type="number"
                  value={mCommChem}
                  onChange={e => setMCommChem(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">% Hoa Hồng Bán Sáp/Sản Phẩm:</label>
                <input
                  type="number"
                  value={mCommProd}
                  onChange={e => setMCommProd(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Cấp Tài Khoản & Lưu Cấu Hình Thành Viên</span>
                </button>
              </div>
            </form>

            {/* Staff List with Eye Show/Hide PIN */}
            <div className="pt-4 border-t border-slate-800">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold text-xs text-slate-300 uppercase">
                  Danh Sách Đội Ngũ Nhân Sự ({users.length} người)
                </span>
                <button
                  type="button"
                  onClick={() => setShowPinList(!showPinList)}
                  className="text-xs text-amber-400 hover:underline flex items-center gap-1"
                >
                  {showPinList ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPinList ? 'Ẩn Mã PIN' : 'Hiện Mã PIN Toàn Bộ Thợ'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {users.map(u => (
                  <div key={u.id} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{u.avatar}</span>
                      <div>
                        <div className="font-bold text-white">{u.name}</div>
                        <div className="text-[10px] text-slate-400">{u.level}</div>
                        <div className="text-[10px] text-amber-400 font-mono mt-0.5">
                          PIN: {showPinList ? u.pin : '••••'} • Cắt: {u.commissionCut}% • Hóa chất: {u.commissionChemical}%
                        </div>
                      </div>
                    </div>
                    {u.roleCategory !== 'boss' && (
                      <button
                        onClick={() => {
                          if (confirm(`Xác nhận xóa tài khoản "${u.name}"?`)) {
                            setUsers(prev => prev.filter(x => x.id !== u.id));
                          }
                        }}
                        className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* SUB-TAB 3: BROADCAST ANNOUNCEMENTS TO ALL 20+ BRANCHES */}
      {bossSubTab === 'broadcast' && (
        <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl animate-in zoom-in-95">
          <div className="border-b border-slate-800 pb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
              <Radio className="w-3.5 h-3.5 text-amber-400" /> Kênh Phát Lệnh & Chỉ Thị Toàn Hệ Thống
            </div>
            <h3 className="text-xl font-black text-white">Gửi Thông Báo Khẩn Tới 20+ Chi Nhánh & Toàn Thể Nhân Sự</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Mọi thông báo sẽ hiển thị trực tiếp trên màn hình của Quản lý, Barber, Thu ngân và Bảo vệ ngay khi mở app.
            </p>
          </div>

          <form onSubmit={handleSendBroadcast} className="space-y-4 max-w-2xl text-xs">
            <div>
              <label className="text-slate-300 font-bold block mb-1">Tiêu Đề Thông Báo:</label>
              <input
                required
                placeholder="VD: Họp Toàn Chuỗi Lúc 21h30 Thứ 2 / Thưởng Nóng Doanh Thu"
                value={annTitle}
                onChange={e => setAnnTitle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-amber-400 text-xs"
              />
            </div>

            <div>
              <label className="text-slate-300 font-bold block mb-1">Nội Dung Chỉ Thị:</label>
              <textarea
                required
                rows={4}
                placeholder="Nhập nội dung chi tiết gửi đến toàn bộ đội ngũ nhân sự..."
                value={annContent}
                onChange={e => setAnnContent(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400 text-xs leading-relaxed"
              />
            </div>

            <button
              type="submit"
              className="py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Phát Thông Báo Ngay Lập Tức</span>
            </button>
          </form>

          {/* Broadcast History */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <span className="font-bold text-xs text-slate-300 uppercase block">Lịch Sử Thông Báo Gần Đây:</span>
            <div className="space-y-2.5">
              {announcements?.map(ann => (
                <div key={ann.id} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex justify-between items-start text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                      <span>📢</span> {ann.title}
                    </div>
                    <p className="text-slate-300">{ann.content}</p>
                    <div className="text-[10px] text-slate-500">Người gửi: {ann.author} • Ngày: {ann.date}</div>
                  </div>
                  <button
                    onClick={() => setAnnouncements(prev => prev.filter(x => x.id !== ann.id))}
                    className="text-rose-400 hover:underline text-[11px]"
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ✏️ MODAL TỰ ĐỔI ẢNH & CHỈNH SỬA THÔNG TIN THƯƠNG HIỆU DÀNH CHO BOSS       */}
      {/* ========================================================================= */}
      {showBrandEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-[#121824] border-2 border-amber-500/60 rounded-3xl p-5 md:p-7 max-w-2xl w-full shadow-2xl text-white relative max-h-[90vh] overflow-y-auto space-y-5">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">📸</span>
                <div>
                  <h3 className="text-base md:text-lg font-black text-white uppercase tracking-wider">
                    Tự Đổi Ảnh & Chỉnh Sửa Thông Tin Thương Hiệu
                  </h3>
                  <p className="text-[11px] text-amber-300 font-medium">Toàn quyền tải ảnh từ điện thoại/máy tính hoặc sửa chữ theo ý muốn</p>
                </div>
              </div>

              <button
                onClick={() => setShowBrandEditModal(false)}
                className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Form Fields: 4 Image Uploaders */}
            <div className="space-y-4">
              
              <div className="font-bold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>🖼️</span> 1. ĐỔI 4 HÌNH ẢNH NHẬN DIỆN THƯƠNG HIỆU:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* 1. Logo Trái Tim Thánh Tâm */}
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-200">
                    <span>1. Logo Thương Hiệu:</span>
                    <span className="text-[10px] text-amber-400">Header & POS</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-black border border-amber-500/40 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src={tempBrandConfig.logoUrl} alt="Logo Preview" className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="block w-full text-center py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[10.5px] cursor-pointer transition shadow-sm">
                        📁 Tải Ảnh Từ Máy / Phone
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 800, 800, 0.85);
                                setTempBrandConfig(prev => ({ ...prev, logoUrl: compressed }));
                              } catch(err) {
                                console.error("Compression error:", err);
                              }
                            }
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Hoặc dán URL ảnh..."
                        value={typeof tempBrandConfig.logoUrl === 'string' && tempBrandConfig.logoUrl.startsWith('data:') ? 'Ảnh Đã Nén Nhẹ <80KB' : tempBrandConfig.logoUrl}
                        onChange={e => setTempBrandConfig(prev => ({ ...prev, logoUrl: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-[10px] text-slate-300 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Banner 20+ Chi Nhánh */}
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-200">
                    <span>2. Banner 20+ Chi Nhánh:</span>
                    <span className="text-[10px] text-amber-400">Đầu Trang</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-black border border-amber-500/40 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src={tempBrandConfig.bannerUrl} alt="Banner Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="block w-full text-center py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[10.5px] cursor-pointer transition shadow-sm">
                        📁 Tải Ảnh Từ Máy / Phone
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 1280, 800, 0.82);
                                setTempBrandConfig(prev => ({ ...prev, bannerUrl: compressed }));
                              } catch(err) {
                                console.error("Compression error:", err);
                              }
                            }
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Hoặc dán URL banner..."
                        value={typeof tempBrandConfig.bannerUrl === 'string' && tempBrandConfig.bannerUrl.startsWith('data:') ? 'Ảnh Đã Nén Nhẹ <80KB' : tempBrandConfig.bannerUrl}
                        onChange={e => setTempBrandConfig(prev => ({ ...prev, bannerUrl: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-[10px] text-slate-300 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Ảnh Nhà Sáng Lập */}
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-200">
                    <span>3. Ảnh Nhà Sáng Lập:</span>
                    <span className="text-[10px] text-amber-400">Anh Liêm</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-black border border-amber-500/40 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src={tempBrandConfig.founder?.imageUrl} alt="Founder Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="block w-full text-center py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[10.5px] cursor-pointer transition shadow-sm">
                        📁 Tải Ảnh Từ Máy / Phone
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 1000, 1000, 0.82);
                                setTempBrandConfig(prev => ({
                                  ...prev,
                                  founder: { ...prev.founder, imageUrl: compressed }
                                }));
                              } catch(err) {
                                console.error("Compression error:", err);
                              }
                            }
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Hoặc dán URL ảnh..."
                        value={typeof tempBrandConfig.founder?.imageUrl === 'string' && tempBrandConfig.founder?.imageUrl.startsWith('data:') ? 'Ảnh Đã Nén Nhẹ <80KB' : tempBrandConfig.founder?.imageUrl}
                        onChange={e => setTempBrandConfig(prev => ({
                          ...prev,
                          founder: { ...prev.founder, imageUrl: e.target.value }
                        }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-[10px] text-slate-300 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Ảnh Gia Đình / Di Sản */}
                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-200">
                    <span>4. Ảnh Gia Đình / Di Sản:</span>
                    <span className="text-[10px] text-amber-400">Since 2015</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-black border border-amber-500/40 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src={tempBrandConfig.founder?.familyImageUrl} alt="Family Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="block w-full text-center py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[10.5px] cursor-pointer transition shadow-sm">
                        📁 Tải Ảnh Từ Máy / Phone
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const compressed = await compressImageFile(file, 1000, 1000, 0.82);
                                setTempBrandConfig(prev => ({
                                  ...prev,
                                  founder: { ...prev.founder, familyImageUrl: compressed }
                                }));
                              } catch(err) {
                                console.error("Compression error:", err);
                              }
                            }
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Hoặc dán URL ảnh..."
                        value={typeof tempBrandConfig.founder?.familyImageUrl === 'string' && tempBrandConfig.founder?.familyImageUrl.startsWith('data:') ? 'Ảnh Đã Nén Nhẹ <80KB' : tempBrandConfig.founder?.familyImageUrl}
                        onChange={e => setTempBrandConfig(prev => ({
                          ...prev,
                          founder: { ...prev.founder, familyImageUrl: e.target.value }
                        }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-[10px] text-slate-300 outline-none"
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Text Info Customizer */}
              <div className="font-bold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-1.5 pt-2">
                <span>📝</span> 2. CHỈNH SỬA THÔNG TIN & LIÊN HỆ:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 text-[11px] font-bold mb-1">Tên Thương Hiệu:</label>
                  <input
                    type="text"
                    value={tempBrandConfig.name}
                    onChange={e => setTempBrandConfig(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] font-bold mb-1">Tên Nhà Sáng Lập:</label>
                  <input
                    type="text"
                    value={tempBrandConfig.founder?.name}
                    onChange={e => setTempBrandConfig(prev => ({ ...prev, founder: { ...prev.founder, name: e.target.value } }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-400 text-[11px] font-bold mb-1">Tiêu Chí / Slogan:</label>
                  <input
                    type="text"
                    value={tempBrandConfig.tagline}
                    onChange={e => setTempBrandConfig(prev => ({ ...prev, tagline: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] font-bold mb-1">Hotline TP.HCM:</label>
                  <input
                    type="text"
                    value={tempBrandConfig.hotlineHCM}
                    onChange={e => setTempBrandConfig(prev => ({ ...prev, hotlineHCM: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-[11px] font-bold mb-1">Hotline Hà Nội:</label>
                  <input
                    type="text"
                    value={tempBrandConfig.hotlineHN}
                    onChange={e => setTempBrandConfig(prev => ({ ...prev, hotlineHN: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Khôi phục toàn bộ 4 ảnh và thông tin gốc ban đầu của Liêm Barber Since 2015?")) {
                    setTempBrandConfig(BRAND_CONFIG);
                    setBrandConfig(BRAND_CONFIG);
                    setShowBrandEditModal(false);
                    alert("🔄 Đã khôi phục bộ nhận diện gốc thành công!");
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-bold transition border border-slate-800"
              >
                🔄 Khôi Phục Ảnh Gốc
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBrandEditModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold hover:bg-slate-800"
                >
                  Hủy
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBrandConfig(tempBrandConfig);
                    setShowBrandEditModal(false);
                    alert("🎉 ĐÃ LƯU THAY ĐỔI ẢNH VÀ THÔNG TIN THƯƠNG HIỆU THÀNH CÔNG!\nToàn bộ app đã cập nhật dữ liệu mới tức thì.");
                  }}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 transition transform hover:scale-105"
                >
                  💾 Lưu Thay Đổi Ngay
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
