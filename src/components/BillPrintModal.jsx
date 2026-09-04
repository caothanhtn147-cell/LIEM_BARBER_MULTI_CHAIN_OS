import React from 'react';
import { Printer, X, Check, QrCode, Scissors } from 'lucide-react';
import { formatVND } from '../utils/security';
import { RealQRCode } from './RealQRCode';
import { liemLogo } from '../data/mockData';

export function BillPrintModal({ bill, branch, onClose, onConfirmPayment }) {
  if (!bill) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl text-white relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
            <Printer className="w-3.5 h-3.5 text-amber-400" /> Hóa Đơn Thanh Toán & In Bill Nhiệt (ESC/POS)
          </div>
          <h3 className="text-xl font-black text-white">Xuất Hóa Đơn Khách Hàng</h3>
        </div>

        {/* 58mm / 80mm Thermal Receipt Simulation */}
        <div id="thermal-receipt" className="bg-white text-black p-5 rounded-2xl font-mono text-xs shadow-inner border border-slate-300 space-y-3">
          
          {/* Header */}
          <div className="text-center border-b border-dashed border-black pb-3 space-y-1">
            <div className="w-14 h-14 mx-auto mb-1">
              <img src={liemLogo} alt="Liem Barber Logo" className="w-full h-full object-contain filter grayscale contrast-200" />
            </div>
            <div className="font-black text-base tracking-tighter">LIEM BARBER SHOP</div>
            <div className="text-[10px] uppercase font-black text-black">TIÊU CHÍ: CẮT ĐÚNG Ý KHÁCH HÀNG ★ SINCE 2015</div>
            <div className="text-[9px] font-serif italic text-slate-700">✦ Không gian Vintage - Gangster Chicano Culture ✦</div>
            <div className="text-[10px] font-bold">{branch?.name}</div>
            <div className="text-[9px] text-slate-600">{branch?.address}</div>
            <div className="text-[10px] font-bold">Hotline: {branch?.phone}</div>
          </div>

          {/* Bill Info */}
          <div className="text-[11px] space-y-1 border-b border-dashed border-black pb-2">
            <div className="flex justify-between">
              <span>Mã HĐ:</span>
              <span className="font-bold">{bill.code || 'HD-' + Date.now().toString().slice(-6)}</span>
            </div>
            <div className="flex justify-between">
              <span>Thời gian:</span>
              <span>{new Date().toLocaleString('vi-VN')}</span>
            </div>
            <div className="flex justify-between">
              <span>Thợ phục vụ:</span>
              <span className="font-bold">{bill.stylistName} (Ghế {bill.chairNumber || 1})</span>
            </div>
            <div className="flex justify-between">
              <span>Khách hàng:</span>
              <span className="font-bold">{bill.clientName || 'Khách Vãng Lai'}</span>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-1.5 border-b border-dashed border-black pb-2 text-[11px]">
            <div className="flex justify-between font-bold border-b border-slate-300 pb-1">
              <span>Dịch vụ / Sản phẩm</span>
              <span>Thành tiền</span>
            </div>
            {bill.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="truncate pr-2">{item.name}</span>
                <span className="font-bold">{formatVND(item.price)}</span>
              </div>
            ))}
          </div>

          {/* Financial Totals */}
          <div className="space-y-1 text-right text-[11px]">
            <div className="flex justify-between">
              <span>Tổng tiền dịch vụ:</span>
              <span className="font-bold">{formatVND(bill.totalAmount || bill.amount)}</span>
            </div>
            {bill.tipAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Tiền Tip thợ:</span>
                <span className="font-bold">+{formatVND(bill.tipAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black border-t border-black pt-1">
              <span>TỔNG THANH TOÁN:</span>
              <span className="text-amber-700">{formatVND((bill.totalAmount || bill.amount) + (bill.tipAmount || 0))}</span>
            </div>
          </div>

          {/* VietQR Quick Payment */}
          <div className="text-center pt-2 border-t border-dashed border-black space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider">Quét Mã VietQR Chuyển Khoản:</div>
            <div className="p-1.5 bg-white rounded-2xl inline-block border border-slate-300 shadow-sm">
              <RealQRCode 
                value={`https://img.vietqr.io/image/MB-0986871271-compact.png?amount=${(bill.totalAmount || bill.amount) + (bill.tipAmount || 0)}&addInfo=${encodeURIComponent(bill.code || 'LIEMBARBER')}&accountName=NGUYEN%20HUYNH%20THANH%20LIEM`}
                size={110}
              />
            </div>
            <div className="text-[9.5px] text-slate-700 font-bold">STK: 0986871271 • MB Bank (Nguyễn Huỳnh Thanh Liêm)</div>
            <div className="text-[10px] italic font-bold text-slate-800 pt-1">
              "TIÊU CHÍ: CẮT ĐÚNG Ý KHÁCH HÀNG — RESPECT & LOYALTY!"
            </div>
            <div className="text-[9px] text-slate-500">Phục vụ nước & khăn lạnh thơm miễn phí. Hẹn gặp lại Quý Khách!</div>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <button
            onClick={handlePrint}
            className="py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>In Ra Máy In (ESC/POS)</span>
          </button>

          <button
            onClick={() => {
              if (onConfirmPayment) onConfirmPayment(bill);
              onClose();
            }}
            className="py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Xác Nhận Đã Thu Tiền</span>
          </button>
        </div>

      </div>
    </div>
  );
}
