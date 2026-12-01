'use client';

import { useEffect, useState } from 'react';
import AdminNav from '@/components/AdminNav';
import { TrendingUp, Banknote, BarChart3, ClipboardCheck } from 'lucide-react';

interface SaleRecord {
  id: string;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  cashier: { fullName: string };
  creditRecord?: { customerName: string; customerPhone: string } | null;
  items: { quantity: number; price: number; product: { name: string; buyingPrice: number } }[];
}

interface ShiftRecord {
  id: string;
  expectedCash: number;
  countedCash: number;
  difference: number;
  momoTotal: number;
  creditTotal: number;
  note: string | null;
  createdAt: string;
  cashier: { fullName: string };
}

export default function ReportsPage() {
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [expenses, setExpenses] = useState<{ amount: number }[]>([]);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/sales').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/expenses').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/shifts').then((r) => (r.ok ? r.json() : { recentShifts: [] })),
    ]).then(([sData, eData, shData]) => {
      setSales(sData);
      setExpenses(eData);
      setShifts(shData.recentShifts || []);
    });
  }, []);

  const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const cashSales = sales.filter((s) => s.paymentMethod === 'CASH').reduce((sum, s) => sum + s.totalAmount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netCashInDrawer = cashSales - totalExpenses;
  const totalProfit = sales.reduce(
    (sum, s) =>
      sum + s.items.reduce((iSum, item) => iSum + (item.price - item.product.buyingPrice) * item.quantity, 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 uppercase font-bold flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-blue-600" /> Total Sales
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">UGX {totalRevenue.toLocaleString()}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs text-emerald-600 uppercase font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Gross Profit
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">UGX {totalProfit.toLocaleString()}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs text-blue-700 uppercase font-bold flex items-center gap-1">
              <Banknote className="w-3.5 h-3.5" /> Net Cash in Drawer
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">UGX {netCashInDrawer.toLocaleString()}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Cash Sales minus UGX {totalExpenses.toLocaleString()} expenses</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-purple-600" /> Cashier Shift Closings (Z-Reports)
          </h2>
          {shifts.length === 0 && <p className="text-sm text-slate-500 py-2">No shift closings submitted yet.</p>}
          {shifts.map((sh) => (
            <div key={sh.id} className="p-3.5 border border-slate-200 rounded-xl flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="font-semibold text-slate-900">{sh.cashier.fullName}</p>
                <p className="text-xs text-slate-500">{new Date(sh.createdAt).toLocaleString()}</p>
                <p className="text-xs text-slate-700 mt-1">
                  Expected Cash: <b>UGX {sh.expectedCash.toLocaleString()}</b> • Counted: <b>UGX {sh.countedCash.toLocaleString()}</b>
                  {sh.momoTotal > 0 ? ` • MoMo: UGX ${sh.momoTotal.toLocaleString()}` : ''}
                </p>
                {sh.note && <p className="text-xs text-slate-500 italic mt-0.5">Note: {sh.note}</p>}
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  sh.difference === 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : sh.difference < 0
                    ? 'bg-red-100 text-red-700'
                    : 'bg-blue-50 text-blue-700'
                }`}
              >
                {sh.difference === 0
                  ? 'BALANCED'
                  : sh.difference < 0
                  ? `SHORT: UGX ${Math.abs(sh.difference).toLocaleString()}`
                  : `OVER: +UGX ${sh.difference.toLocaleString()}`}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-slate-900">Recent Transactions</h2>
          {sales.length === 0 && <p className="text-sm text-slate-500 py-4">No sales recorded yet.</p>}
          {sales.map((s) => (
            <div key={s.id} className="p-3.5 border border-slate-200 rounded-xl">
              <p className="font-semibold text-slate-900">
                UGX {s.totalAmount.toLocaleString()}{' '}
                <span className="text-xs font-medium px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md ml-1">{s.paymentMethod}</span>
              </p>
              {s.creditRecord && (
                <p className="text-xs font-semibold text-amber-700 mt-0.5">
                  Credit Customer: {s.creditRecord.customerName} ({s.creditRecord.customerPhone})
                </p>
              )}
              <p className="text-xs text-slate-500 mt-1">
                Cashier: <b className="text-slate-700">{s.cashier.fullName}</b> • {new Date(s.createdAt).toLocaleString()}
              </p>
              <p className="text-xs text-slate-600 mt-1">{s.items.map((i) => `${i.quantity}x ${i.product.name}`).join(', ')}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}