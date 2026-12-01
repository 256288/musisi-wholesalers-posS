'use client';

import { useEffect, useState } from 'react';
import AdminNav from '@/components/AdminNav';
import { Wallet, Receipt, CheckCircle2, Phone } from 'lucide-react';

interface CreditRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  totalOwed: number;
  amountPaid: number;
  status: string;
  createdAt: string;
}

interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: string;
  createdAt: string;
  recordedBy: { fullName: string };
}

export default function FinancePage() {
  const [credits, setCredits] = useState<CreditRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('OFFLOADING');
  const [msg, setMsg] = useState('');

  async function loadAll() {
    const [cRes, eRes] = await Promise.all([fetch('/api/credits'), fetch('/api/expenses')]);
    if (cRes.ok) setCredits(await cRes.json());
    if (eRes.ok) setExpenses(await eRes.json());
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleRepay(record: CreditRecord) {
    const balance = record.totalOwed - record.amountPaid;
    const input = prompt(`Enter payment received from ${record.customerName} (Balance: UGX ${balance.toLocaleString()}):`);
    if (!input || isNaN(Number(input)) || Number(input) <= 0) return;

    const res = await fetch('/api/credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creditRecordId: record.id, amount: Number(input) }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Error recording payment');
      return;
    }
    loadAll();
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, amount, category }),
    });
    if (res.ok) {
      setTitle('');
      setAmount('');
      setMsg('Expense recorded!');
      loadAll();
    }
  }

  const totalUnpaid = credits.reduce((sum, c) => sum + (c.totalOwed - c.amountPaid), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav />
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs text-amber-600 uppercase font-bold">Total Customer Debts</p>
            <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">UGX {totalUnpaid.toLocaleString()}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs text-red-600 uppercase font-bold">Total Shop Expenses</p>
            <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">UGX {totalExpenses.toLocaleString()}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-amber-600" /> Customer Credit Ledger
            </h2>
            {credits.length === 0 && <p className="text-sm text-slate-500 py-4">No credit sales recorded.</p>}
            <div className="space-y-3">
              {credits.map((c) => {
                const balance = c.totalOwed - c.amountPaid;
                return (
                  <div key={c.id} className="p-3.5 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{c.customerName}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {c.customerPhone} • {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                      <p className="text-xs mt-1 text-slate-700">
                        Owed: <b>UGX {c.totalOwed.toLocaleString()}</b> • Paid: <b>UGX {c.amountPaid.toLocaleString()}</b>
                      </p>
                    </div>
                    {balance > 0 ? (
                      <button
                        onClick={() => handleRepay(c)}
                        className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Pay (UGX {balance.toLocaleString()})
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> CLEARED
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 h-fit">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-red-600" /> Daily Shop Expenses
            </h2>
            {msg && <div className="p-2.5 bg-emerald-50 text-emerald-700 text-sm rounded-lg">{msg}</div>}
            <form onSubmit={handleAddExpense} className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="e.g. Offloading truck"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
              <input
                type="number"
                required
                placeholder="Amount (UGX)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
              <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 rounded-xl text-sm">
                Add Expense
              </button>
            </form>
            <div className="space-y-2 pt-2">
              {expenses.map((ex) => (
                <div key={ex.id} className="p-3 border border-slate-200 rounded-xl flex justify-between items-center text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{ex.title}</p>
                    <p className="text-xs text-slate-500">By {ex.recordedBy.fullName} • {new Date(ex.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="font-bold text-red-600">- UGX {ex.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}