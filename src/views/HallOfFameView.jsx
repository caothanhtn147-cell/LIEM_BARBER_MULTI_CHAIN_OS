import React, { useState } from 'react';
import { 
  Trophy, 
  Award, 
  Sparkles, 
  Crown, 
  Scissors, 
  Star, 
  TrendingUp, 
  Image as ImageIcon, 
  Flame, 
  Building2, 
  Heart,
  ChevronRight,
  Filter,
  Plus,
  Trash2,
  Edit3,
  Check,
  X
} from 'lucide-react';
import { INITIAL_HALL_OF_FAME, INITIAL_ART_SHOWCASE } from '../data/mockData';
import { compressImageFile } from '../utils/imageCompactor';

export function HallOfFameView({ 
  hallOfFame = INITIAL_HALL_OF_FAME, 
  setHallOfFame,
  artShowcase = INITIAL_ART_SHOWCASE, 
  setArtShowcase,
  currentUser,
  lang = 'vi' 
}) {
  const isBoss = currentUser?.role === 'boss' || currentUser?.pin === '999999' || currentUser?.id === 'u_boss';

  const [filterCategory, setFilterCategory] = useState('all'); // 'all' | 'haircut' | 'memory'
  const [selectedImage, setSelectedImage] = useState(null);

  // Modals for Boss Management
  const [showAddArtModal, setShowAddArtModal] = useState(false);
  const [showEditFameModal, setShowEditFameModal] = useState(false);

  // New Artwork Form State
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtAuthor, setNewArtAuthor] = useState(currentUser?.name || 'Liêm Barber');
  const [newArtCategory, setNewArtCategory] = useState('haircut');
  const [newArtDate, setNewArtDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newArtDescription, setNewArtDescription] = useState('');
  const [newArtImageUrl, setNewArtImageUrl] = useState('');

  // Edit Hall of Fame Form State
  const [tempFame, setTempFame] = useState(hallOfFame);

  const filteredArt = filterCategory === 'all' 
    ? artShowcase 
    : artShowcase.filter(a => a.category === filterCategory);

  const topBranch = hallOfFame.topBranch;
  const topBarber = hallOfFame.topBarber;
  const clientChoice = hallOfFame.clientChoice;
  const breakthrough = hallOfFame.breakthrough;

  const handleCreateArtwork = () => {
    if (!newArtTitle.trim() || !newArtImageUrl.trim()) {
      return alert("Vui lòng điền Tên tác phẩm và chọn Ảnh tác phẩm!");
    }

    const newArt = {
      id: 'art_' + Date.now(),
      title: newArtTitle.trim(),
      author: newArtAuthor.trim() || 'Liêm Barber',
      category: newArtCategory,
      date: newArtDate,
      description: newArtDescription.trim() || 'Tác phẩm nghệ thuật đỉnh cao mang đậm dấu ấn phong cách Chicano.',
      imageUrl: newArtImageUrl
    };

    if (setArtShowcase) {
      setArtShowcase(prev => [newArt, ...prev]);
    }

    setShowAddArtModal(false);
    setNewArtTitle('');
    setNewArtDescription('');
    setNewArtImageUrl('');
    alert("🎉 ĐÃ THÊM TÁC PHẨM VÀO TRIỂN LÃM THÀNH CÔNG!\nToàn bộ hệ thống và điện thoại của khách/thợ đã được đồng bộ tức thì.");
  };

  const handleDeleteArtwork = (artId, title) => {
    if (confirm(`Sư Phụ/Boss có chắc muốn gỡ bỏ tác phẩm "${title}" khỏi Triển Lãm?`)) {
      if (setArtShowcase) {
        setArtShowcase(prev => prev.filter(a => a.id !== artId));
      }
    }
  };

  const handleSaveHallOfFame = () => {
    if (setHallOfFame) {
      setHallOfFame(tempFame);
    }
    setShowEditFameModal(false);
    alert("🏆 ĐÃ CẬP NHẬT ĐÀI DANH VỌNG THÁNG THÀNH CÔNG!\nToàn bộ chuỗi 20+ chi nhánh đã nhận bảng vinh danh mới.");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Header Banner with Boss Control Actions */}
      <div className="bg-gradient-to-r from-[#2a1705] via-[#1a1208] to-[#0c0d12] border-2 border-amber-500/60 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-black text-xs uppercase tracking-wider mb-2 shadow-lg">
              <Trophy className="w-4 h-4" /> ĐÀI DANH VỌNG & NGHỆ THUẬT CHICANO
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Bảng Vàng Vinh Danh & Triển Lãm Tác Phẩm Liêm Barber
            </h2>
            <p className="text-xs md:text-sm text-amber-300/90 font-medium mt-1">
              Tôn vinh những bàn tay vàng xuất sắc nhất, chi nhánh dẫn đầu và lưu giữ từng khoảnh khắc lịch sử của chuỗi.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <div className="bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-amber-500/40 text-center shrink-0">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Kỳ Tuyên Dương:</span>
              <span className="text-sm font-black text-amber-400">{hallOfFame.period || 'THÁNG 08/2026'}</span>
            </div>

            {isBoss && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setTempFame(hallOfFame);
                    setShowEditFameModal(true);
                  }}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/40 font-bold text-xs flex items-center gap-1.5 transition shadow-lg"
                  title="Chỉnh sửa bảng vàng danh vọng tháng"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Sửa Danh Vọng</span>
                </button>

                <button
                  onClick={() => setShowAddArtModal(true)}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition shadow-xl transform hover:scale-105"
                  title="Đăng tải thêm tác phẩm tóc hoặc ảnh kỷ niệm mới"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Tác Phẩm</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 HALL OF FAME CUPS & AWARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 1. Top Branch Champion */}
        <div className="bg-gradient-to-b from-[#221607] to-[#10131a] border-2 border-amber-500/70 rounded-3xl p-5 shadow-xl flex flex-col justify-between relative group hover:border-amber-400 transition">
          <div className="absolute top-3 right-3 text-3xl">🏆</div>
          <div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-black uppercase">
              VÔ ĐỊCH TOÀN CHUỖI
            </span>
            <h3 className="text-base font-black text-white mt-2 leading-tight">
              {topBranch?.branchName}
            </h3>
            <p className="text-xs text-amber-400 font-bold mt-0.5">{topBranch?.cityName}</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Đạt KPI:</span>
              <b className="text-emerald-400 font-mono font-black">{topBranch?.achievementRate}</b>
            </div>
            <p className="text-[11px] text-slate-400 italic mt-1 leading-relaxed">
              "{topBranch?.tributeMessage}"
            </p>
          </div>
        </div>

        {/* 2. Top Barber - Golden Scissors */}
        <div className="bg-gradient-to-b from-[#221607] to-[#10131a] border-2 border-amber-500/70 rounded-3xl p-5 shadow-xl flex flex-col justify-between relative group hover:border-amber-400 transition">
          <div className="absolute top-3 right-3 text-3xl">✂️</div>
          <div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black uppercase">
              BÀN TAY VÀNG
            </span>
            <h3 className="text-base font-black text-white mt-2 leading-tight">
              {topBarber?.stylistName}
            </h3>
            <p className="text-xs text-amber-400 font-bold mt-0.5">Cơ sở {topBarber?.branchName}</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Sản lượng:</span>
              <b className="text-amber-300 font-mono font-black">{topBarber?.haircutsCount} đầu cắt</b>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Đánh giá:</span>
              <b className="text-amber-400 font-black">{topBarber?.ratingScore}</b>
            </div>
            <p className="text-[11px] text-slate-400 italic mt-1 leading-relaxed">
              "{topBarber?.tributeMessage}"
            </p>
          </div>
        </div>

        {/* 3. Client Choice Award */}
        <div className="bg-gradient-to-b from-[#181a24] to-[#10131a] border border-amber-500/40 rounded-3xl p-5 shadow-xl flex flex-col justify-between relative group hover:border-amber-400 transition">
          <div className="absolute top-3 right-3 text-3xl">⭐</div>
          <div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-slate-800 text-amber-300 uppercase border border-amber-500/30">
              KHÁCH YÊU THÍCH NHẤT
            </span>
            <h3 className="text-base font-black text-white mt-2 leading-tight">
              {clientChoice?.stylistName}
            </h3>
            <p className="text-xs text-slate-400 font-bold mt-0.5">Cơ sở {clientChoice?.branchName}</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Lượt khen ngợi:</span>
              <b className="text-amber-400 font-mono font-black">{clientChoice?.reviewsCount}+ lượt</b>
            </div>
            <p className="text-[11px] text-slate-400 italic mt-1 leading-relaxed">
              "{clientChoice?.tributeMessage}"
            </p>
          </div>
        </div>

        {/* 4. Breakthrough Branch */}
        <div className="bg-gradient-to-b from-[#181a24] to-[#10131a] border border-amber-500/40 rounded-3xl p-5 shadow-xl flex flex-col justify-between relative group hover:border-amber-400 transition">
          <div className="absolute top-3 right-3 text-3xl">🚀</div>
          <div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-slate-800 text-cyan-300 uppercase border border-cyan-500/30">
              TĂNG TRƯỞNG ĐỘT PHÁ
            </span>
            <h3 className="text-base font-black text-white mt-2 leading-tight">
              {breakthrough?.branchName}
            </h3>
            <p className="text-xs text-cyan-400 font-bold mt-0.5">{breakthrough?.cityName}</p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Tỷ lệ tăng trưởng:</span>
              <b className="text-cyan-400 font-mono font-black">{breakthrough?.growthRate}</b>
            </div>
            <p className="text-[11px] text-slate-400 italic mt-1 leading-relaxed">
              "{breakthrough?.tributeMessage}"
            </p>
          </div>
        </div>

      </div>

      {/* ART MASTERPIECE & BRAND MEMORY SHOWCASE GALLERY */}
      <div className="bg-[#121824]/90 border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-amber-400" />
              <span>Triển Lãm Tác Phẩm Tóc Nghệ Thuật & Kỷ Niệm Chuỗi</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Bộ sưu tập những kiểu tóc Fade, uốn nhuộm nghệ thuật và các cột mốc lịch sử của đại gia đình Liêm Barber.
            </p>
          </div>

          {/* Filter Pills & Add Button */}
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold gap-1">
              <button
                onClick={() => setFilterCategory('all')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  filterCategory === 'all' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Tất Cả ({artShowcase.length})
              </button>
              <button
                onClick={() => setFilterCategory('haircut')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  filterCategory === 'haircut' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                ✂️ Tác Phẩm Tóc
              </button>
              <button
                onClick={() => setFilterCategory('memory')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  filterCategory === 'memory' ? 'bg-amber-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                📸 Ảnh Kỷ Niệm
              </button>
            </div>

            {isBoss && (
              <button
                onClick={() => setShowAddArtModal(true)}
                className="p-2 rounded-2xl bg-amber-500 text-black font-black text-xs hover:bg-amber-400 transition"
                title="Thêm ảnh mới"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredArt.map(art => (
            <div
              key={art.id}
              onClick={() => setSelectedImage(art)}
              className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden group hover:border-amber-500/50 cursor-pointer transition shadow-lg flex flex-col justify-between relative"
            >
              {isBoss && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteArtwork(art.id, art.title);
                  }}
                  className="absolute top-2 right-2 z-20 p-1.5 rounded-xl bg-black/80 hover:bg-rose-600 text-slate-400 hover:text-white border border-slate-700 transition"
                  title="Xóa tác phẩm này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="relative h-48 overflow-hidden bg-slate-950">
                <img 
                  src={art.imageUrl} 
                  alt={art.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <span className="absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md text-amber-300 border border-amber-500/40 uppercase">
                  {art.category === 'haircut' ? '✂️ TÁC PHẨM' : '📸 KỶ NIỆM'}
                </span>
                <span className="absolute bottom-2 right-2 text-[10px] text-slate-300 bg-black/70 px-2 py-0.5 rounded font-mono">
                  {art.date}
                </span>
              </div>

              <div className="p-4 space-y-1.5">
                <h4 className="font-black text-white text-xs leading-snug line-clamp-1 group-hover:text-amber-400 transition">
                  {art.title}
                </h4>
                <div className="text-[11px] text-amber-300/80 font-bold">
                  Bởi: {art.author}
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {art.description}
                </p>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Image Lightbox Modal */}
      {selectedImage && (
        <div 
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="bg-[#121824] border-2 border-amber-500/80 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl space-y-4 p-5"
          >
            <div className="relative rounded-2xl overflow-hidden bg-black max-h-[60vh] flex items-center justify-center">
              <img src={selectedImage.imageUrl} alt={selectedImage.title} className="max-h-[60vh] w-auto object-contain" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-black text-white">{selectedImage.title}</h3>
                <span className="text-xs text-amber-400 font-mono font-bold">{selectedImage.date}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
                {selectedImage.description}
              </p>
              <div className="text-xs text-slate-400">
                Nghệ nhân thực hiện / Lưu giữ: <b className="text-amber-300">{selectedImage.author}</b>
              </div>
            </div>

            <button
              onClick={() => setSelectedImage(null)}
              className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-xs shadow-md hover:bg-amber-400 transition"
            >
              Đóng Xem Chi Tiết
            </button>
          </div>
        </div>
      )}

      {/* BOSS MODAL: THÊM TÁC PHẨM / ẢNH KỶ NIỆM MỚI */}
      {showAddArtModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121824] border-2 border-amber-500/80 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>🎨</span> THÊM TÁC PHẨM / ẢNH VÀO TRIỂN LÃM
              </h3>
              <button onClick={() => setShowAddArtModal(false)} className="p-1 rounded-full bg-slate-900 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Tên Tác Phẩm / Sự Kiện:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Taper Fade Chicano Classic..."
                  value={newArtTitle}
                  onChange={e => setNewArtTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Nghệ Nhân / Tác Giả:</label>
                  <input
                    type="text"
                    value={newArtAuthor}
                    onChange={e => setNewArtAuthor(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Phân Loại:</label>
                  <select
                    value={newArtCategory}
                    onChange={e => setNewArtCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-amber-300 outline-none"
                  >
                    <option value="haircut">✂️ Tác Phẩm Mẫu Tóc</option>
                    <option value="memory">📸 Ảnh Kỷ Niệm / Di Sản</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Ảnh Tác Phẩm (Tự nén nhẹ WebP &lt;80KB):</label>
                <div className="space-y-2">
                  <label className="block w-full text-center py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs cursor-pointer transition shadow-md">
                    📁 Chọn Ảnh Từ Máy / Phone
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImageFile(file, 1000, 1000, 0.82);
                            setNewArtImageUrl(compressed);
                          } catch (err) {
                            console.error(err);
                          }
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Hoặc dán link URL ảnh online..."
                    value={newArtImageUrl.startsWith('data:') ? 'Ảnh Đã Chọn Từ Máy (Đã Nén Sắc Nét <80KB)' : newArtImageUrl}
                    onChange={e => setNewArtImageUrl(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-[11px] text-slate-300 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Mô Tả Kiểu Tóc / Kỷ Niệm:</label>
                <textarea
                  rows="2"
                  placeholder="Mô tả kỹ thuật fade, sản phẩm pomade dùng hoặc câu chuyện kỷ niệm..."
                  value={newArtDescription}
                  onChange={e => setNewArtDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-white outline-none focus:border-amber-400 text-[11px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddArtModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleCreateArtwork}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs uppercase shadow-lg hover:from-amber-400 transition"
              >
                💾 Đăng Tải Ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOSS MODAL: CHỈNH SỬA ĐÀI DANH VỌNG THÁNG */}
      {showEditFameModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121824] border-2 border-amber-500/80 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>🏆</span> CHỈNH SỬA BẢNG VÀNG DANH VỌNG
              </h3>
              <button onClick={() => setShowEditFameModal(false)} className="p-1 rounded-full bg-slate-900 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Kỳ Tuyên Dương:</label>
                <input
                  type="text"
                  value={tempFame.period}
                  onChange={e => setTempFame(prev => ({ ...prev, period: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-amber-400 font-black"
                />
              </div>

              {/* Top Branch */}
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                <span className="font-bold text-amber-400">1. Vô Địch Toàn Chuỗi (Top Branch):</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Tên cơ sở"
                    value={tempFame.topBranch?.branchName}
                    onChange={e => setTempFame(prev => ({ ...prev, topBranch: { ...prev.topBranch, branchName: e.target.value } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                  />
                  <input
                    placeholder="Tỷ lệ KPI (VD: 128%)"
                    value={tempFame.topBranch?.achievementRate}
                    onChange={e => setTempFame(prev => ({ ...prev, topBranch: { ...prev.topBranch, achievementRate: e.target.value } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-emerald-400 font-mono font-bold"
                  />
                </div>
              </div>

              {/* Top Barber */}
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                <span className="font-bold text-amber-400">2. Bàn Tay Vàng (Top Barber):</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Tên thợ"
                    value={tempFame.topBarber?.stylistName}
                    onChange={e => setTempFame(prev => ({ ...prev, topBarber: { ...prev.topBarber, stylistName: e.target.value } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                  />
                  <input
                    placeholder="Số đầu cắt (VD: 245)"
                    type="number"
                    value={tempFame.topBarber?.haircutsCount}
                    onChange={e => setTempFame(prev => ({ ...prev, topBarber: { ...prev.topBarber, haircutsCount: parseInt(e.target.value) || 0 } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-amber-300 font-mono font-bold"
                  />
                </div>
              </div>

              {/* Client Choice */}
              <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                <span className="font-bold text-amber-400">3. Khách Yêu Thích Nhất:</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Tên thợ"
                    value={tempFame.clientChoice?.stylistName}
                    onChange={e => setTempFame(prev => ({ ...prev, clientChoice: { ...prev.clientChoice, stylistName: e.target.value } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                  />
                  <input
                    placeholder="Số lượt khen ngợi"
                    type="number"
                    value={tempFame.clientChoice?.reviewsCount}
                    onChange={e => setTempFame(prev => ({ ...prev, clientChoice: { ...prev.clientChoice, reviewsCount: parseInt(e.target.value) || 0 } }))}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-amber-300 font-mono font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowEditFameModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveHallOfFame}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black text-xs uppercase shadow-lg hover:from-amber-400 transition"
              >
                💾 Lưu Bảng Vàng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
