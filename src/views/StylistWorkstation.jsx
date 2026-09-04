import React, { useState } from 'react';
import { 
  Scissors, 
  Plus, 
  CheckCircle2, 
  Sparkles, 
  Star, 
  DollarSign, 
  Video, 
  Camera, 
  Printer, 
  Clock, 
  ShieldCheck,
  UserCheck,
  Flame,
  Image as ImageIcon
} from 'lucide-react';
import { formatVND, maskPhoneNumber, t } from '../utils/security';
import { BillPrintModal } from '../components/BillPrintModal';
import { compressImageFile } from '../utils/imageCompactor';
import { soundFX } from '../utils/soundFX';
import { Upload } from 'lucide-react';

export function StylistWorkstation({ 
  currentUser, 
  currentBranch, 
  chairs, 
  setChairs, 
  services, 
  onOpenCreator,
  onAddCashierBill,
  lang = 'vi'
}) {
  const [selectedChair, setSelectedChair] = useState(chairs[0] || null);
  const [selectedUpsellService, setSelectedUpsellService] = useState('');
  const [tipInput, setTipInput] = useState(20000);
  const [clientPhotoInput, setClientPhotoInput] = useState('');
  const [isVipClient, setIsVipClient] = useState(selectedChair?.isVip || false);
  const [isTipClient, setIsTipClient] = useState(selectedChair?.isTip || true);
  const [notesInput, setNotesInput] = useState(selectedChair?.notes || '');
  const [activePrintBill, setActivePrintBill] = useState(null);

  // Extra upsell items (Products & Services)
  const upsellOptions = [
    { id: 'up_pomade', name: 'Sáp Pomade Suavecito USA', price: 320000 },
    { id: 'up_spray', name: 'Gôm Xịt Giữ Nếp Butterfly', price: 150000 },
    { id: 'up_shave', name: 'Cạo Râu Khăn Nóng Tinh Dầu', price: 80000 },
    { id: 'up_scalp', name: 'Tẩy Tế Bào Chết Da Đầu', price: 100000 },
    { id: 'up_color', name: 'Phủ Đen / Nhuộm Nhanh 10 Phút', price: 180000 }
  ];

  const handleAddExtraService = (item) => {
    if (!selectedChair || selectedChair.status !== 'serving') {
      return alert("Vui lòng chọn ghế đang phục vụ khách!");
    }
    const updatedChairs = chairs.map(c => {
      if (c.id === selectedChair.id) {
        return {
          ...c,
          amount: (c.amount || 0) + item.price,
          notes: (c.notes ? c.notes + ' + ' : '') + item.name
        };
      }
      return c;
    });
    setChairs(updatedChairs);
    setSelectedChair(updatedChairs.find(c => c.id === selectedChair.id));
    alert(`✨ Đã thêm "${item.name}" (+${formatVND(item.price)}) vào bill ghế ${selectedChair.chairNumber}!`);
  };

  const handleUploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webpBase64 = await compressImageFile(file, 600, 800, 0.72);
      setClientPhotoInput(webpBase64);
      if (selectedChair) {
        const updatedChairs = chairs.map(c => {
          if (c.id === selectedChair.id) {
            return { ...c, photoUrl: webpBase64 };
          }
          return c;
        });
        setChairs(updatedChairs);
        setSelectedChair(updatedChairs.find(c => c.id === selectedChair.id));
      }
      alert("✨ Đã chụp & nén ảnh WebP (<50KB) lưu vào hồ sơ khách thành công!");
    } catch (err) {
      alert("Lỗi tải ảnh: " + err.message);
    }
  };

  const handleSaveClientProfile = () => {
    if (!selectedChair) return;
    const updatedChairs = chairs.map(c => {
      if (c.id === selectedChair.id) {
        return {
          ...c,
          isVip: isVipClient,
          isTip: isTipClient,
          notes: notesInput,
          photoUrl: clientPhotoInput || c.photoUrl
        };
      }
      return c;
    });
    setChairs(updatedChairs);
    setSelectedChair(updatedChairs.find(c => c.id === selectedChair.id));
    alert("💾 Đã cập nhật hồ sơ khách hàng (VIP / Tip / Ảnh tác phẩm) thành công!");
  };

  const handleCheckoutBill = () => {
    if (!selectedChair || selectedChair.status !== 'serving') return;

    const newBill = {
      id: 'bill_' + Date.now(),
      code: 'HD-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + selectedChair.chairNumber,
      branchId: currentBranch.id,
      chairNumber: selectedChair.chairNumber,
      clientName: selectedChair.clientName || 'Khách Vãng Lai',
      clientPhone: selectedChair.clientPhone || '0900000000',
      stylistName: selectedChair.stylistName || currentUser.name,
      items: [
        { name: selectedChair.serviceName || 'Cắt Tóc Chuẩn Liem Barber', price: selectedChair.amount || 150000 }
      ],
      totalAmount: selectedChair.amount || 150000,
      tipAmount: parseInt(tipInput) || 0,
      status: 'pending_cashier',
      paymentMethod: 'Tiền Mặt / QR',
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    // Push to cashier queue
    if (onAddCashierBill) {
      onAddCashierBill(newBill);
    }

    // Open Thermal Receipt Print Modal
    setActivePrintBill(newBill);

    // Free the chair
    const updatedChairs = chairs.map(c => {
      if (c.id === selectedChair.id) {
        return {
          ...c,
          status: 'idle',
          clientName: null,
          clientPhone: null,
          serviceName: null,
          amount: 0,
          elapsedMin: 0,
          photoUrl: null,
          notes: ''
        };
      }
      return c;
    });
    setChairs(updatedChairs);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Stylist Workstation Banner */}
      <div className="bg-gradient-to-r from-[#1c150c] via-[#121824] to-[#0a0d14] border border-amber-500/40 rounded-3xl p-5 md:p-6 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{currentUser?.avatar || '💈'}</span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{currentUser?.name}</h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-500 text-black">
                {currentUser?.level || 'Senior Barber'}
              </span>
            </div>
            <p className="text-xs text-amber-400 font-semibold mt-0.5">
              Cơ sở: {currentBranch?.name} • Hoa hồng cắt: {currentUser?.commissionCut || 40}% • Hóa chất: {currentUser?.commissionChemical || 30}%
            </p>
          </div>
        </div>

        {/* Workstation Status Badge */}
        <div className="flex items-center gap-2">
          <div className="px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-extrabold text-xs flex items-center gap-2 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Đang Trực Ghế Cắt Sẵn Sàng</span>
          </div>
        </div>
      </div>

      {/* 🎮 BẢNG PHONG THẦN & BỘ ĐẾM HOA HỒNG REAL-TIME CHO BÀN THỢ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Card 1: Tiền tươi tích lũy hôm nay */}
        <div className="bg-gradient-to-br from-black via-stone-950 to-neutral-900 border border-amber-500/40 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-500 tracking-wider">Hoa Hồng & Tiền Tip Hôm Nay</span>
            <div className="text-xl font-black text-amber-300 mt-1">480.000 ₫</div>
            <span className="text-[10px] text-stone-400">Đã hoàn thành 5 lượt cắt</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shadow-inner">
            💰
          </div>
        </div>

        {/* Card 2: Cấp Bậc Tay Nghề (EXP Bar) */}
        <div className="bg-gradient-to-br from-black via-stone-950 to-neutral-900 border border-amber-500/40 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] uppercase font-bold text-amber-500 tracking-wider">Cấp Bậc: Master Kéo Vàng</span>
            <span className="text-[10px] bg-amber-500 text-black font-extrabold px-2 py-0.5 rounded-full">CẤP 3</span>
          </div>
          <div className="my-2">
            <div className="w-full bg-stone-800 rounded-full h-2.5 overflow-hidden border border-stone-700">
              <div className="bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 h-full rounded-full transition-all duration-500" style={{ width: '85%' }}></div>
            </div>
          </div>
          <div className="flex justify-between text-[10px] text-stone-400">
            <span>EXP: 850 / 1000</span>
            <span className="text-amber-400 font-semibold">Còn 3 khách để lên Thượng Đỉnh</span>
          </div>
        </div>

        {/* Card 3: Xếp hạng thi đua trong ngày */}
        <div className="bg-gradient-to-br from-black via-stone-950 to-neutral-900 border border-amber-500/40 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-500 tracking-wider">Bảng Phong Thần Cơ Sở</span>
            <div className="text-lg font-black text-amber-300 mt-1 flex items-center gap-1.5">
              <span>🥇 TOP 1 NGÀY</span>
              <span className="text-xs text-emerald-400 font-bold">(Dẫn đầu)</span>
            </div>
            <span className="text-[10px] text-stone-400">Thưởng nóng cuối ngày: +100.000₫</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shadow-inner">
            🏆
          </div>
        </div>
      </div>

      {/* Main Grid: Chair Selector & Customer CRM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Chairs List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="font-extrabold text-xs text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>Chọn Ghế Làm Việc Tại Cơ Sở:</span>
            <span className="text-amber-400 font-mono text-[11px]">{chairs.length} Ghế</span>
          </div>

          <div className="space-y-3">
            {chairs.map(c => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedChair(c);
                  setIsVipClient(c.isVip || false);
                  setIsTipClient(c.isTip || true);
                  setNotesInput(c.notes || '');
                  setClientPhotoInput(c.photoUrl || '');
                }}
                className={`p-4 rounded-2xl border transition cursor-pointer ${
                  selectedChair?.id === c.id
                    ? 'bg-amber-500/15 border-amber-500 shadow-lg shadow-amber-500/10'
                    : 'bg-[#121824] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-black text-sm text-white">GHẾ {c.chairNumber}</span>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    c.status === 'serving' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {c.status === 'serving' ? 'ĐANG PHỤC VỤ' : 'GHẾ TRỐNG'}
                  </span>
                </div>

                {c.status === 'serving' ? (
                  <div className="mt-2 text-xs space-y-1">
                    <div className="font-bold text-amber-300 flex items-center justify-between">
                      <span>{c.clientName}</span>
                      <span className="font-mono text-emerald-400">{formatVND(c.amount)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{c.serviceName}</div>
                    <div className="flex items-center gap-2 mt-2">
                      {c.isVip && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          ⭐ VIP
                        </span>
                      )}
                      {c.isTip && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          💵 Có Tip
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 mt-2">Ghế đang trống, sẵn sàng nhận lượt khách mới.</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Customer CRM, Photo Portfolio & Checkout POS (7 Cols) */}
        <div className="lg:col-span-7 bg-[#121824] border border-amber-500/30 rounded-3xl p-6 space-y-5 shadow-2xl">
          
          <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
            <div>
              <h3 className="font-black text-white text-base">
                Bàn Điều Phối Ghế {selectedChair?.chairNumber} — {selectedChair?.clientName || 'Khách Ghế'}
              </h3>
              <p className="text-xs text-slate-400">Ghi chú VIP, lưu ảnh tác phẩm và kết nối Thu Ngân</p>
            </div>
            <span className="text-sm font-black text-amber-400 font-mono">
              {formatVND(selectedChair?.amount || 0)}
            </span>
          </div>

          {selectedChair?.status === 'serving' ? (
            <div className="space-y-4 text-xs">
              
              {/* CRM Customer Tagging & Notes */}
              <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-300 uppercase text-[11px]">Hồ Sơ & Tiếp Đãi Khách Hàng:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsVipClient(!isVipClient)}
                      className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                        isVipClient 
                          ? 'bg-purple-500 text-white border-purple-400 shadow-md' 
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      ⭐ Khách VIP
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsTipClient(!isTipClient)}
                      className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                        isTipClient 
                          ? 'bg-emerald-500 text-black border-emerald-400 shadow-md' 
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      💵 Có Tip
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Ghi Chú Gu Tóc & Sở Thích Khách:</label>
                  <input
                    placeholder="VD: Khách thích Fade cao 0.0mm, cạo mặt êm, cafe ít đường..."
                    value={notesInput}
                    onChange={e => setNotesInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 text-xs"
                  />
                </div>

                {/* Haircut Photo Portfolio per Client */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-slate-400">📸 Ảnh Tác Phẩm (Nhớ form tóc & gu cạo khách):</label>
                    <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[10.5px] flex items-center gap-1.5 shadow-sm transition">
                      <Camera className="w-3.5 h-3.5" />
                      <span>📸 Chụp / Tải Ảnh Phone</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleUploadPhoto}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      placeholder="Hoặc dán link ảnh mẫu tại đây..."
                      value={clientPhotoInput}
                      onChange={e => setClientPhotoInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleSaveClientProfile}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold shrink-0 border border-slate-700"
                    >
                      Lưu Hồ Sơ
                    </button>
                  </div>
                </div>

                {selectedChair?.photoUrl && (
                  <div className="pt-2 flex items-center gap-3">
                    <img
                      src={selectedChair.photoUrl}
                      alt="Tác phẩm"
                      className="w-14 h-14 rounded-xl object-cover border border-amber-500/50"
                    />
                    <span className="text-[11px] text-slate-400 italic">
                      Đã lưu tác phẩm vào lịch sử khách. Lần sau đến sẽ hiển thị lại ngay!
                    </span>
                  </div>
                )}
              </div>

              {/* Upsell Extra Services / Products */}
              <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-2">
                <span className="font-bold text-amber-400 uppercase text-[11px] block">
                  ✨ Upsell Dịch Vụ Phụ & Sáp Vuốt Tóc (Tăng Hoa Hồng Thợ):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {upsellOptions.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => handleAddExtraService(opt)}
                      className="p-2.5 rounded-xl bg-slate-950 hover:bg-amber-500/20 border border-slate-800 hover:border-amber-500/40 text-left transition group"
                    >
                      <div className="font-bold text-white text-[11px] group-hover:text-amber-300 truncate">
                        {opt.name}
                      </div>
                      <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                        +{formatVND(opt.price)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tip Input & Checkout Action */}
              <div className="bg-gradient-to-r from-slate-900 to-[#1c150c] rounded-2xl p-4 border border-amber-500/40 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 font-bold">Tiền Tip Khách Cho Thợ:</span>
                  <div className="flex items-center gap-1.5">
                    {[20000, 50000, 100000].map(tip => (
                      <button
                        key={tip}
                        type="button"
                        onClick={() => setTipInput(tip)}
                        className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] border transition ${
                          tipInput === tip 
                            ? 'bg-amber-500 text-black border-amber-400' 
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        +{tip / 1000}k
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={handleCheckoutBill}
                    className="py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Hoàn Tất & In Bill ({formatVND((selectedChair?.amount || 0) + tipInput)})</span>
                  </button>

                  <button
                    onClick={() => {
                      alert("💸 Đã gửi thông báo thanh toán sang màn hình Thu Ngân thành công!");
                    }}
                    className="py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center justify-center gap-2 transition"
                  >
                    <span>Chuyển Sang Thu Ngân</span>
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="py-16 text-center text-xs text-slate-500 space-y-2">
              <Scissors className="w-8 h-8 mx-auto text-slate-600 animate-pulse" />
              <div>Ghế {selectedChair?.chairNumber} hiện đang trống.</div>
              <div className="text-[11px]">Bấm vào để đón khách mới hoặc chọn ghế khác đang phục vụ.</div>
            </div>
          )}

        </div>

      </div>

      {/* Bill Receipt Modal */}
      {activePrintBill && (
        <BillPrintModal
          bill={activePrintBill}
          branch={currentBranch}
          onClose={() => setActivePrintBill(null)}
          onConfirmPayment={(b) => alert(`✅ Đã thu tiền thành công hóa đơn ${b.code}!`)}
        />
      )}

    </div>
  );
}
