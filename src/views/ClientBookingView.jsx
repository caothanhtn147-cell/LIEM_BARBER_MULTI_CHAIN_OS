import React, { useState } from 'react';
import { 
  CalendarClock, 
  MapPin, 
  Scissors, 
  User, 
  Clock, 
  Phone, 
  CheckCircle2, 
  Sparkles, 
  ExternalLink,
  Star,
  Coffee,
  Heart,
  Check,
  ShieldCheck,
  Award,
  Image as ImageIcon,
  X,
  CreditCard,
  Flame,
  QrCode,
  Copy
} from 'lucide-react';
import { formatVND, t } from '../utils/security';
import { AMENITIES_LIST, BRAND_CONFIG, INITIAL_ART_SHOWCASE } from '../data/mockData';
import { RealQRCode } from '../components/RealQRCode';
import DailyFortuneCard from '../components/DailyFortuneCard';
import { soundFX } from '../utils/soundFX';

export function ClientBookingView({ 
  branches = [], 
  currentBranch, 
  onSelectBranch, 
  services = [], 
  users = [], 
  onAddBooking,
  currentUser,
  moduleConfig = {},
  artShowcase = INITIAL_ART_SHOWCASE,
  brandConfig = BRAND_CONFIG,
  lang = 'vi'
}) {
  const [selectedCity, setSelectedCity] = useState('hcm'); // 'hcm' | 'hanoi' | 'bienhoa'
  const [selectedService, setSelectedService] = useState(services[0]);
  const [selectedStylist, setSelectedStylist] = useState(users.find(u => u.role === 'stylist') || users[1]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('10:00');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState(['am_water', 'am_towel', 'am_wifi']);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [activeLightboxImage, setActiveLightboxImage] = useState(null);

  // Filter branches by city
  const cityBranches = branches.filter(b => b.city === selectedCity);

  // Available Time Slots (30 mins interval from 08:30 to 20:00)
  const timeSlots = [
    '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
    '11:30', '13:00', '13:30', '14:00', '14:30', '15:00',
    '15:30', '16:00', '16:30', '17:00', '17:30', '18:00',
    '18:30', '19:00', '19:30', '20:00'
  ];

  // Available Barbers (Exclude Boss role from client booking)
  const availableBarbers = users.filter(u => u.role === 'stylist');

  const toggleAmenity = (id) => {
    if (selectedAmenities.includes(id)) {
      setSelectedAmenities(selectedAmenities.filter(a => a !== id));
    } else {
      setSelectedAmenities([...selectedAmenities, id]);
    }
  };

  const handleSubmitBooking = (e) => {
    e.preventDefault();
    if (!clientName || !clientPhone) {
      alert("Vui lòng nhập Tên và Số điện thoại của bạn!");
      return;
    }

    const newBooking = {
      id: `bk_${Date.now()}`,
      clientName,
      clientPhone,
      branchId: currentBranch?.id || 'b_q1',
      branchName: currentBranch?.name || 'Liem Barber Shop — Q.1',
      serviceId: selectedService?.id,
      serviceName: selectedService?.name,
      stylistId: selectedStylist?.id,
      stylistName: selectedStylist?.name,
      date: selectedDate,
      timeSlot: selectedTime,
      status: 'confirmed',
      amount: selectedService?.price || 150000,
      notes: clientNotes + (selectedAmenities.length > 0 ? ` (Tiện ích: ${selectedAmenities.join(', ')})` : '')
    };

    onAddBooking(newBooking);
    soundFX.playTingTing();
    setIsSuccess(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* 100% PURE CLIENT-FACING HEADER WITH OFFICIAL 20+ BRANCHES BANNER */}
      <div className="space-y-4 mb-6">
        
        {/* Master Official Banner */}
        <div className="relative w-full rounded-3xl overflow-hidden border-2 border-amber-500/50 shadow-2xl bg-black">
          <img 
            src={brandConfig?.bannerUrl || BRAND_CONFIG.bannerUrl} 
            alt="Liem Barber Shop 20+ Branches Official Banner" 
            className="w-full h-auto object-cover max-h-56 md:max-h-72" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4 md:p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-black/90 border-2 border-amber-500 p-1 shadow-2xl shrink-0 overflow-hidden">
                <img src={brandConfig?.logoUrl || BRAND_CONFIG.logoUrl} alt="Sacred Heart Logo" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-base md:text-xl font-black text-white uppercase tracking-wider drop-shadow-md">
                  {brandConfig?.name || 'LIEM BARBER SHOP — SINCE 2015'}
                </h1>
                <p className="text-[11px] md:text-xs text-amber-300 font-bold drop-shadow">
                  {brandConfig?.tagline || BRAND_CONFIG.tagline} ★ Hotline: {brandConfig?.hotlineHCM || BRAND_CONFIG.hotlineHCM}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Chicano Lettering Slogan Box */}
        <div className="max-w-3xl mx-auto p-3.5 rounded-2xl bg-gradient-to-r from-black/85 via-[#10141e]/90 to-black/85 border border-amber-500/40 backdrop-blur-md shadow-2xl text-center">
          <p className="text-xs md:text-[13px] font-sans font-bold text-amber-300 leading-relaxed">
            <span className="uppercase text-amber-400 font-extrabold">TIÊU CHÍ: CẮT ĐÚNG Ý KHÁCH HÀNG</span> 
            <span className="text-amber-500 mx-1.5 font-bold">★</span> 
            <span>Không gian đậm chất Vintage - gangster chicano culture</span> 
            <span className="text-amber-500 mx-1.5 font-bold">★</span> 
            <span>Phục vụ nước & khăn lạnh thơm miễn phí.</span>
          </p>
        </div>

        {/* 🎴 THẺ BÀI BỐC QUẺ VẬN MAY ĐẦU NGÀY */}
        <DailyFortuneCard onApplyVoucher={(v) => setAppliedVoucher(v)} role="customer" />
      </div>

      {/* SHOWCASE 1: LOOKBOOK KIỂU TÓC NGHỆ THUẬT CHICANO 2026 (Controlled by Boss) */}
      {moduleConfig?.enableClientLookbook !== false && artShowcase && artShowcase.length > 0 && (
        <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-5 md:p-6 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">💈</span>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Lookbook Tác Phẩm Kiểu Tóc Chicano 2026
                </h3>
                <p className="text-[10px] text-slate-400">Bấm vào ảnh để phóng to chi tiết tác phẩm của các Master Barber</p>
              </div>
            </div>
            <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
              {artShowcase.length} Mẫu Hot
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {artShowcase.slice(0, 4).map(art => (
              <div
                key={art.id}
                onClick={() => setActiveLightboxImage(art)}
                className="group relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 cursor-pointer hover:border-amber-500/60 transition transform hover:-translate-y-0.5 shadow-md"
              >
                <div className="aspect-square w-full overflow-hidden">
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    loading="lazy"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-2.5 text-left">
                  <div className="text-[11px] font-bold text-white leading-tight line-clamp-1 group-hover:text-amber-300">
                    {art.title}
                  </div>
                  <div className="text-[9px] text-amber-400/90 font-mono truncate mt-0.5">
                    {art.author}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isSuccess ? (
        <div className="bg-[#121824] border border-emerald-500/40 rounded-3xl p-8 text-center space-y-4 shadow-2xl animate-in zoom-in-95">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40 shadow-lg shadow-emerald-500/20 text-3xl">
            ❤️‍🔥
          </div>
          <h3 className="text-2xl font-black text-white">Đặt Lịch Giữ Ghế Thành Công! 🎉</h3>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Hẹn gặp <b className="text-white">{clientName}</b> tại <b className="text-amber-400">{currentBranch?.name}</b> vào lúc <b className="text-amber-300">{selectedTime}</b> ngày <b className="text-amber-300">{selectedDate}</b>.
          </p>

          <div className="bg-slate-900/90 rounded-2xl p-4 max-w-sm mx-auto border border-slate-800 text-xs space-y-2 text-left">
            <div className="flex justify-between">
              <span className="text-slate-400">Cơ sở:</span>
              <span className="font-bold text-white">{currentBranch?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Địa chỉ:</span>
              <span className="font-bold text-slate-300">{currentBranch?.address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Gói dịch vụ:</span>
              <span className="font-bold text-amber-300">{selectedService?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Barber phụ trách:</span>
              <span className="font-bold text-cyan-300">{selectedStylist?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Giá dịch vụ:</span>
              <span className="font-bold text-emerald-400 font-mono">{formatVND(selectedService?.price)}</span>
            </div>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <a
              href={currentBranch?.googleMapUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition flex items-center gap-1.5 shadow-md"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Mở Google Maps Chỉ Đường</span>
            </a>

            {moduleConfig?.enable5StarReviews !== false && (
              <button
                onClick={() => setShowReviewModal(true)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
              >
                ⭐ Đánh Giá 5 Sao
              </button>
            )}
          </div>

          <button
            onClick={() => {
              setIsSuccess(false);
              setClientName('');
              setClientPhone('');
              setClientNotes('');
            }}
            className="text-xs text-slate-500 hover:underline pt-2 block mx-auto"
          >
            + Đặt Thêm Lịch Mới
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmitBooking} className="bg-[#121824] border border-amber-500/30 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
          
          {/* Step 1: Hierarchical City & Branch Selector */}
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <MapPin className="w-4 h-4 text-amber-400" />
              <span>1. Chọn Khu Vực & Cơ Sở Liem Barber Shop:</span>
            </label>

            {/* City Tabs */}
            <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold mb-3">
              {[
                { id: 'hcm', name: 'TP. Hồ Chí Minh (15 Cơ Sở)' },
                { id: 'hanoi', name: 'Hà Nội (5 Cơ Sở)' },
                { id: 'bienhoa', name: 'Biên Hòa — Đồng Nai' }
              ].map(c => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => {
                    setSelectedCity(c.id);
                    const firstInCity = branches.find(b => b.city === c.id);
                    if (firstInCity) onSelectBranch(firstInCity);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    selectedCity === c.id 
                      ? 'bg-amber-500 text-black font-extrabold shadow-sm' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Branch Dropdown Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {cityBranches.map(b => (
                <div
                  key={b.id}
                  onClick={() => onSelectBranch(b)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                    b.id === currentBranch?.id
                      ? 'bg-amber-500/20 border-amber-500 text-white shadow-md shadow-amber-500/10'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-400'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-white">{b.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{b.address}</div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex justify-between items-center text-[10px]">
                    <span className="text-emerald-400">⏱ {b.openingHours}</span>
                    <a
                      href={b.googleMapUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-amber-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>Bản đồ</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Service Selection */}
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <Scissors className="w-4 h-4 text-amber-400" />
              <span>2. Chọn Gói Dịch Vụ Chuẩn Chicano:</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.map(s => (
                <div
                  key={s.id}
                  onClick={() => setSelectedService(s)}
                  className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                    s.id === selectedService?.id
                      ? 'bg-amber-500/20 border-amber-500 text-white shadow-md shadow-amber-500/10'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">{s.name}</span>
                      <span className="font-bold font-mono text-amber-400 text-xs">{formatVND(s.price)}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{s.description}</p>
                  </div>
                  <div className="text-[10px] text-cyan-400 font-mono mt-2">⏱ Thời lượng: ~{s.durationMin} phút</div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Stylist Selection */}
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <User className="w-4 h-4 text-amber-400" />
              <span>3. Chọn Barber Phụ Trách:</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availableBarbers.map(u => (
                <div
                  key={u.id}
                  onClick={() => setSelectedStylist(u)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition text-center ${
                    u.id === selectedStylist?.id
                      ? 'bg-amber-500/20 border-amber-500 text-white shadow-md shadow-amber-500/10'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{u.avatar}</div>
                  <div className="font-bold text-xs truncate">{u.name}</div>
                  <div className="text-[10px] text-amber-400 mt-0.5">{u.level}</div>
                  <div className="text-[9px] text-slate-400 mt-0.5">{u.experienceYears} năm kinh nghiệm</div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4: Time Slot & Date */}
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>4. Chọn Ngày & Khung Giờ Cắt:</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3">
              <div>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400 font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {timeSlots.map(t => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setSelectedTime(t)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition ${
                    selectedTime === t
                      ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-black'
                      : 'bg-slate-900/80 border border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Step 5: Client Information & Free Amenities */}
          <div className="space-y-4 pt-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>5. Thông Tin Khách Hàng & Tiện Ích Đón Tiếp Miễn Phí:</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Tên của bạn *</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Anh Tuấn Chicano"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Số điện thoại *</label>
                <input
                  type="tel"
                  placeholder="0986 xxx xxx"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400 font-mono"
                />
              </div>
            </div>

            {/* Free Amenities Selection (Controlled by Boss toggle) */}
            {moduleConfig?.enableAmenities !== false && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-amber-300 font-bold flex items-center gap-1.5">
                    <span>🎁 Đặc quyền đón tiếp miễn phí 0đ (Bấm chọn dịch vụ phục vụ bạn):</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Đã chọn: {selectedAmenities.length} tiện ích</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                  {(currentBranch?.customAmenities || AMENITIES_LIST).map(amenity => {
                    const isSelected = selectedAmenities.includes(amenity.id);
                    const amenityName = lang === 'en' ? (amenity.nameEn || amenity.nameVi) : amenity.nameVi;
                    return (
                      <div
                        key={amenity.id}
                        onClick={() => toggleAmenity(amenity.id)}
                        className={`p-2.5 rounded-2xl border cursor-pointer transition flex items-center justify-between gap-2 select-none ${
                          isSelected
                            ? 'bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border-amber-500 text-white font-bold shadow-md scale-[1.01]'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl shrink-0 p-1.5 rounded-xl bg-black/50 border border-slate-800 flex items-center justify-center">
                            {amenity.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold leading-tight line-clamp-2">{amenityName}</div>
                            <div className="text-[9.5px] text-emerald-400 font-medium mt-0.5">Miễn phí 0đ</div>
                          </div>
                        </div>
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition ${
                          isSelected ? 'bg-amber-500 border-amber-400 text-black' : 'border-slate-700 bg-slate-950 text-transparent'
                        }`}>
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Ghi chú riêng cho Barber (tùy chọn):</label>
              <textarea
                rows={2}
                placeholder="Ví dụ: Cắt Fade cao sát chân tóc, uốn xoăn lọn nhẹ..."
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-400 text-center sm:text-left">
              <div>Tổng chi phí: <b className="text-emerald-400 font-mono text-base font-bold">{formatVND(selectedService?.price)}</b></div>
              <div className="text-[10px] text-slate-500 mt-0.5">Thanh toán tiền mặt hoặc VietQR tại quầy sau khi cắt xong</div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-amber-500 to-amber-600 hover:from-yellow-300 hover:to-amber-500 text-black font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 transition transform hover:scale-[1.02]"
            >
              Xác Nhận Giữ Ghế Chuẩn Chicano 🔥
            </button>
          </div>

        </form>
      )}

      {/* SHOWCASE: MÃ QR ĐẶT LỊCH NHANH & CHECK-IN (Boss toàn quyền Ẩn/Hiện & Đổi mã) */}
      {moduleConfig?.enableClientQR !== false && (
        <div className="bg-gradient-to-b from-[#141822] via-[#0d111a] to-[#080b10] border border-amber-500/40 rounded-3xl p-6 shadow-2xl text-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-400" />
              <div>
                <h4 className="font-black text-xs uppercase tracking-wider">Mã QR Đặt Lịch Nhanh & Check-in</h4>
                <p className="text-[10px] text-slate-400">Quét mã bằng camera điện thoại để lưu trang đặt lịch</p>
              </div>
            </div>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
              ⚡ Quét 1 Chạm
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
            <div className="p-3 bg-white rounded-2xl shadow-xl border-2 border-amber-400">
              <RealQRCode 
                value={brandConfig?.clientQRLink || (typeof window !== 'undefined' ? `${window.location.origin}/?role=client` : 'https://liembarbershop-os.pages.dev/?role=client')} 
                size={160} 
              />
            </div>

            <div className="text-left space-y-2 max-w-xs">
              <div className="text-xs text-amber-300 font-bold">📲 Lưu mã vào điện thoại:</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Lưu ảnh mã QR về máy để lần sau chỉ cần quét camera là vào thẳng tiệm đặt ghế cắt ngay không cần tìm kiếm!
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const link = brandConfig?.clientQRLink || (typeof window !== 'undefined' ? `${window.location.origin}/?role=client` : 'https://liembarbershop-os.pages.dev/?role=client');
                    navigator.clipboard.writeText(link);
                    alert("📋 Đã sao chép đường link đặt lịch khách hàng (?role=client) thành công!");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1.5 transition shadow-sm"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao Chép Link Đặt Lịch</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHOWCASE 2: ĐẶC QUYỀN THẺ VIP VẬT LÝ (Controlled by Boss) */}
      {moduleConfig?.enableClientVipPerks !== false && (
        <div className="bg-gradient-to-b from-[#141822] via-[#0d111a] to-[#080b10] border border-amber-500/40 rounded-3xl p-6 shadow-2xl text-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-400" />
              <div>
                <h4 className="font-black text-xs uppercase tracking-wider">Hệ Thống Thẻ VIP Vật Lý & Tích Điểm Nâng Hạng</h4>
                <p className="text-[10px] text-slate-400">Chạm thẻ từ NFC hoặc quét mã QR sau mỗi lần cắt</p>
              </div>
            </div>
            <span className="text-[10px] text-amber-400 font-mono font-bold">Carnal Loyalty</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
              <div className="text-xl">🥉</div>
              <div className="font-bold text-amber-200">Thẻ Đồng</div>
              <div className="text-[10px] text-slate-400">Tích 5% điểm thưởng</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-700 space-y-1">
              <div className="text-xl">🥈</div>
              <div className="font-bold text-slate-200">Thẻ Bạc</div>
              <div className="text-[10px] text-slate-400">Giảm 10% trọn đời</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-b from-amber-500/20 to-slate-900/80 border border-amber-500/50 space-y-1 shadow-md">
              <div className="text-xl">🥇</div>
              <div className="font-bold text-amber-400">Thẻ Vàng Hoàng Kim</div>
              <div className="text-[10px] text-slate-300">Giảm 15% + Quà sinh nhật</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-b from-cyan-500/20 to-slate-900/80 border border-cyan-500/50 space-y-1 shadow-md">
              <div className="text-xl">💎</div>
              <div className="font-bold text-cyan-300">Thẻ Kim Cương</div>
              <div className="text-[10px] text-slate-300">Giảm 20% + Ưu tiên giữ ghế</div>
            </div>
          </div>
        </div>
      )}

      {/* SHOWCASE 3: DI SẢN SINCE 2015 & CAM KẾT VÀNG (Controlled by Boss) */}
      {moduleConfig?.enableClientHeritage !== false && (
        <div className="p-4 rounded-2xl bg-black/60 border border-slate-800 text-center text-xs text-slate-400 space-y-1.5">
          <div className="font-bold text-white flex items-center justify-center gap-1.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>CAM KẾT VÀNG TỪ LIEM BARBER SHOP — SINCE 2015</span>
          </div>
          <p className="text-[11px] text-slate-300 max-w-xl mx-auto leading-relaxed">
            Phục vụ bằng cái tâm người làm nghề • Không chèo kéo dịch vụ • Bảo hành chỉnh sửa form tóc miễn phí trong 3 ngày nếu chưa vừa ý!
          </p>
        </div>
      )}

      {/* Lightbox Modal for Art Photos */}
      {activeLightboxImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in">
          <div className="bg-[#121824] border border-amber-500/50 rounded-3xl p-4 max-w-lg w-full text-white space-y-3 relative shadow-2xl">
            <button
              onClick={() => setActiveLightboxImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-900 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="rounded-2xl overflow-hidden border border-slate-800 aspect-square">
              <img
                src={activeLightboxImage.imageUrl}
                alt={activeLightboxImage.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1 pt-1">
              <div className="font-bold text-base text-amber-300">{activeLightboxImage.title}</div>
              <div className="text-xs text-slate-400 flex justify-between">
                <span>Nghệ nhân: <b className="text-white">{activeLightboxImage.author}</b></span>
                <span>{activeLightboxImage.date}</span>
              </div>
              <p className="text-xs text-slate-300 pt-1 leading-relaxed">{activeLightboxImage.description}</p>
            </div>
            <button
              onClick={() => setActiveLightboxImage(null)}
              className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-xs"
            >
              Đóng Xem Ảnh
            </button>
          </div>
        </div>
      )}

      {/* 5-Star Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-white text-center space-y-4">
            <div className="text-3xl">⭐</div>
            <h3 className="text-xl font-bold">Đánh Giá Trải Nghiệm</h3>
            <p className="text-xs text-slate-400">Bạn thấy tay nghề và thái độ phục vụ thế nào?</p>

            <div className="flex justify-center gap-2 text-2xl cursor-pointer">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={star <= reviewRating ? 'text-amber-400' : 'text-slate-600'}
                >
                  ★
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              placeholder="Để lại lời khen hoặc góp ý cho Barber..."
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400"
            />

            <div className="flex gap-2">
              <button
                onClick={() => setShowReviewModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  alert("💖 Cảm ơn bạn đã gửi đánh giá 5 sao!");
                  setShowReviewModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-xs shadow-md"
              >
                Gửi Đánh Giá
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
