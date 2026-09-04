import React, { useState } from 'react';
import { 
  CreditCard, 
  Printer, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  QrCode, 
  Search,
  Check,
  AlertCircle
} from 'lucide-react';
import { formatVND, t } from '../utils/security';
import { BillPrintModal } from '../components/BillPrintModal';

export function CashierView({ 
  currentBranch, 
  cashierBills, 
  setCashierBills,
  branches,
  setBranches,
  users,
  setUsers,
  lang = 'vi'
}) {
  const [activePrintBill, setActivePrintBill] = useState(null);
  const [paymentFilter, setPaymentFilter] = useState('all'); // 'all' | 'pending' | 'paid'

  const filteredBills = cashierBills.filter(b => {
    if (paymentFilter === 'pending') return b.status === 'pending_cashier';
    if (paymentFilter === 'paid') return b.status === 'paid';
    return true;
  });

  const totalPaidToday = cashierBills
    .filter(b => b.status === 'paid')
    .reduce((acc, b) => acc + (b.totalAmount || 0) + (b.tipAmount || 0), 0);

  const handleMarkPaid = (billId) => {
    const targetBill = cashierBills.find(b => b.id === billId);
    if (!targetBill || targetBill.status === 'paid') return;

    // 1. Mark bill as paid
    setCashierBills(prev => prev.map(b => {
      if (b.id === billId) {
        return { ...b, status: 'paid' };
      }
      return b;
    }));

    const billRevenue = (targetBill.totalAmount || 0);

    // 2. Increment Branch Today Revenue
    if (setBranches && currentBranch) {
      setBranches(prev => prev.map(branch => {
        if (branch.id === currentBranch.id) {
          return { ...branch, todayRevenue: (branch.todayRevenue || 0) + billRevenue };
        }
        return branch;
      }));
    }

    // 3. Increment Stylist Today Revenue & Cuts Count
    if (setUsers && targetBill.stylistName) {
      setUsers(prev => prev.map(u => {
        if (u.name === targetBill.stylistName || u.name.includes(targetBill.stylistName)) {
          return {
            ...u,
            todayRevenue: (u.todayRevenue || 0) + billRevenue,
            cutsCount: (u.cutsCount || 0) + 1
          };
        }
        return u;
      }));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
            <CreditCard className="w-3.5 h-3.5 text-amber-400" /> Bàn Thu Ngân & Xuất Hóa Đơn Chuỗi
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white">
            Quản Lý Hóa Đơn & Doanh Thu Chi Nhánh — {currentBranch?.name}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tiếp nhận bill tự động từ các ghế cắt, quét mã VietQR và in hóa đơn nhiệt ESC/POS khổ 58mm/80mm.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-right">
          <div className="text-[10px] uppercase font-bold text-slate-400">Đã Thu Trong Ngày:</div>
          <div className="text-xl font-black text-emerald-400 font-mono mt-0.5">
            {formatVND(totalPaidToday)}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex justify-between items-center bg-[#121824] border border-slate-800 rounded-2xl p-3">
        <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setPaymentFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition ${
              paymentFilter === 'all' ? 'bg-amber-500 text-black font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Tất Cả ({cashierBills.length})
          </button>
          <button
            onClick={() => setPaymentFilter('pending')}
            className={`px-3 py-1.5 rounded-lg transition ${
              paymentFilter === 'pending' ? 'bg-amber-500 text-black font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Chờ Thanh Toán ({cashierBills.filter(b => b.status === 'pending_cashier').length})
          </button>
          <button
            onClick={() => setPaymentFilter('paid')}
            className={`px-3 py-1.5 rounded-lg transition ${
              paymentFilter === 'paid' ? 'bg-amber-500 text-black font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Đã Thu Tiền ({cashierBills.filter(b => b.status === 'paid').length})
          </button>
        </div>
      </div>

      {/* Cashier Bills Table */}
      <div className="bg-[#121824] border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 font-bold uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-4">Mã Hóa Đơn</th>
                <th className="p-4">Khách Hàng</th>
                <th className="p-4">Thợ Phụ Trách</th>
                <th className="p-4">Dịch Vụ / Sản Phẩm</th>
                <th className="p-4">Tổng Tiền (+Tip)</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredBills.map(bill => (
                <tr key={bill.id} className="hover:bg-slate-900/50 transition">
                  <td className="p-4 font-mono font-bold text-amber-400">{bill.code}</td>
                  <td className="p-4 font-bold text-white">{bill.clientName}</td>
                  <td className="p-4 text-slate-300 flex items-center gap-1">
                    <span>💈</span> {bill.stylistName} (Ghế {bill.chairNumber || 1})
                  </td>
                  <td className="p-4 text-slate-300">
                    {bill.items?.map(i => i.name).join(', ') || 'Cắt Tóc'}
                  </td>
                  <td className="p-4 font-mono font-bold text-emerald-400 text-sm">
                    {formatVND((bill.totalAmount || bill.amount) + (bill.tipAmount || 0))}
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                      bill.status === 'paid'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                    }`}>
                      {bill.status === 'paid' ? 'ĐÃ THU TIỀN' : 'CHỜ THANH TOÁN'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => setActivePrintBill(bill)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] border border-slate-700 inline-flex items-center gap-1 transition"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>In Bill</span>
                    </button>

                    {bill.status !== 'paid' && (
                      <button
                        onClick={() => handleMarkPaid(bill.id)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[11px] inline-flex items-center gap-1 shadow-md transition"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Xác Nhận Đã Thu</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Thermal Bill Receipt Modal */}
      {activePrintBill && (
        <BillPrintModal
          bill={activePrintBill}
          branch={currentBranch}
          onClose={() => setActivePrintBill(null)}
          onConfirmPayment={(b) => handleMarkPaid(b.id)}
        />
      )}

    </div>
  );
}
