'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Search, ShoppingCart, Trash2, Printer, Shield, ClipboardCheck } from 'lucide-react';

interface Product { id: string; name: string; barcode: string | null; sellingPrice: number; wholesalePrice: number | null; stockQuantity: number; }
interface CartItem { productId: string; name: string; price: number; quantity: number; maxStock: number; }
interface ReceiptData { id: string; cashierName: string; date: string; totalAmount: number; paymentMethod: string; customerName?: string; customerPhone?: string; items: CartItem[]; }

export default function PosPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isWholesale, setIsWholesale] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [shiftSummary, setShiftSummary] = useState({ expectedCash: 0, momoTotal: 0, creditTotal: 0 });
  const [countedCash, setCountedCash] = useState('');
  const [shiftNote, setShiftNote] = useState('');

  async function loadProducts() { const res = await fetch('/api/products'); if (res.ok) setProducts(await res.json()); }
  useEffect(() => { loadProducts(); }, []);
  async function openShiftModal() {
    const res = await fetch('/api/shifts');
    if (res.ok) setShiftSummary(await res.json());
    setShowShiftModal(true);
  }

  async function submitShiftClose(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ countedCash: Number(countedCash), note: shiftNote }),
    });
    if (res.ok) {
      alert('Shift closed and Z-Report sent to Admin!');
      setShowShiftModal(false);
      setCountedCash('');
      setShiftNote('');
    }
  }

  function addToCart(p: Product) {
    if (p.stockQuantity <= 0) return;
    const unitPrice = isWholesale && p.wholesalePrice ? p.wholesalePrice : p.sellingPrice;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === p.id);
      if (existing) {
        if (existing.quantity >= p.stockQuantity) return prev;
        return prev.map((i) => (i.productId === p.id ? { ...i, quantity: i.quantity + 1, price: unitPrice } : i));
      }
      return [...prev, { productId: p.id, name: p.name, price: unitPrice, quantity: 1, maxStock: p.stockQuantity }];
    });
  }

  function updateQty(productId: string, qty: number) {
    if (qty <= 0) { setCart((prev) => prev.filter((i) => i.productId !== productId)); return; }
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(qty, i.maxStock) } : i)));
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (paymentMethod === 'CREDIT' && (!customerName.trim() || !customerPhone.trim())) {
      alert('Please enter Customer Name and Phone Number for Credit sales.');
      return;
    }
    setLoading(true);
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart, paymentMethod, customerName, customerPhone }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { alert(data.error || 'Checkout failed'); return; }

    setReceipt({
      id: data.id.slice(-6).toUpperCase(),
      cashierName: data.cashier?.fullName || 'Staff',
      date: new Date(data.createdAt).toLocaleString(),
      totalAmount: total,
      paymentMethod,
      customerName: paymentMethod === 'CREDIT' ? customerName.trim() : undefined,
      customerPhone: paymentMethod === 'CREDIT' ? customerPhone.trim() : undefined,
      items: [...cart],
    });
    setCart([]); setCustomerName(''); setCustomerPhone('');
    loadProducts();
    setTimeout(() => window.print(), 300);
  }

  async function handleLogout() { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/login'); }
  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode && p.barcode.toLowerCase().includes(search.toLowerCase())));
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-blue-700 text-white px-4 py-3 flex items-center justify-between no-print">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5" />
          <h1 className="font-bold">Musisi Wholesalers â€” POS</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openShiftModal} className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
            <ClipboardCheck className="w-3.5 h-3.5" /> Close Shift
          </button>
          <button onClick={() => router.push('/admin/cashiers')} className="bg-blue-800 hover:bg-blue-900 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" /> Admin
          </button>
          <button onClick={handleLogout} className="bg-blue-900 hover:bg-slate-900 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      {showShiftModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 no-print">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">End-of-Day Shift Closing (Z-Report)</h2>
            <div className="p-3.5 bg-slate-50 rounded-xl border text-sm space-y-1 text-slate-700">
              <p>System Cash Sales Today: <b>UGX {shiftSummary.expectedCash.toLocaleString()}</b></p>
              <p>MoMo / Airtel Sales: <b>UGX {shiftSummary.momoTotal.toLocaleString()}</b></p>
              <p>Credit Sales: <b>UGX {shiftSummary.creditTotal.toLocaleString()}</b></p>
            </div>
            <form onSubmit={submitShiftClose} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Actual Physical Cash Counted (UGX)</label>
                <input type="number" required value={countedCash} onChange={(e) => setCountedCash(e.target.value)} placeholder="Enter total cash in drawer" className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900" />
              </div>
              <input type="text" placeholder="Shift Note (Optional)" value={shiftNote} onChange={(e) => setShiftNote(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900" />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowShiftModal(false)} className="flex-1 py-2.5 rounded-xl border text-slate-700 font-semibold">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold">Submit Z-Report</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto p-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4 no-print">
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input type="text" placeholder="Search item or scan barcode..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm text-slate-900" />
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button onClick={() => setIsWholesale(true)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${isWholesale ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Wholesale Price</button>
              <button onClick={() => setIsWholesale(false)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${!isWholesale ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Retail Price</button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((p) => {
              const displayPrice = isWholesale && p.wholesalePrice ? p.wholesalePrice : p.sellingPrice;
              return (
                <button key={p.id} onClick={() => addToCart(p)} disabled={p.stockQuantity <= 0} className="bg-white p-4 rounded-2xl border border-slate-200 text-left hover:border-blue-500 transition disabled:opacity-50">
                  <p className="font-semibold text-slate-900 text-sm line-clamp-2">{p.name}</p>
                  <p className="text-blue-700 font-bold text-base mt-2">UGX {displayPrice.toLocaleString()}</p>
                  <p className={`text-xs mt-1 font-medium ${p.stockQuantity <= 5 ? 'text-red-600' : 'text-slate-500'}`}>Stock: {p.stockQuantity}</p>
                </button>
              );
            })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 h-fit space-y-4">
          <h2 className="font-bold text-slate-900 no-print">Current Sale ({cart.length})</h2>

          {receipt && (
            <div id="printable-receipt" className="p-4 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 space-y-2 text-xs font-mono">
              <div className="text-center border-b border-dashed border-slate-400 pb-2">
                <p className="font-bold text-sm">MUSISI WHOLESALERS</p>
                <p>Kiwenda, Gayaza - Zirobwe Rd</p>
                <p className="mt-1">Receipt #{receipt.id}</p>
                <p>{receipt.date}</p>
                <p className="font-semibold mt-0.5">Served by: {receipt.cashierName}</p>
                {receipt.customerName && <p className="font-bold mt-0.5">Customer: {receipt.customerName} ({receipt.customerPhone})</p>}
              </div>
              <div className="border-b border-dashed border-slate-400 py-2 space-y-1">
                {receipt.items.map((item) => (
                  <div key={item.productId} className="flex justify-between">
                    <span>{item.quantity}x {item.name}</span>
                    <span>{(item.price * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1 space-y-1">
                <div className="flex justify-between font-bold text-sm">
                  <span>TOTAL (UGX)</span>
                  <span>{receipt.totalAmount.toLocaleString()}</span>
                </div>
                <p>Payment: {receipt.paymentMethod}</p>
                <p className="text-center pt-2 text-slate-600">Thank you for shopping with us!</p>
                <p className="text-center pt-1 text-[10px] font-bold text-slate-500 border-t border-dashed border-slate-300 mt-2">
                  All rights reserved by CHAX CODERS UG
                </p>
              </div>
              <button onClick={() => window.print()} className="w-full mt-2 bg-slate-800 text-white py-2 rounded-lg font-sans font-semibold flex items-center justify-center gap-1.5 no-print">
                <Printer className="w-4 h-4" /> Reprint Receipt
              </button>
            </div>
          )}

          <div className="space-y-2.5 max-h-72 overflow-y-auto no-print">
            {cart.length === 0 && <p className="text-sm text-slate-400 text-center py-6">Tap items to add to cart</p>}
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center justify-between gap-2 border-b pb-2">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">UGX {item.price.toLocaleString()} each</p>
                </div>
                <input type="number" min={0.1} step="any" max={item.maxStock} value={item.quantity} onChange={(e) => updateQty(item.productId, Number(e.target.value))} className="w-14 px-2 py-1 border rounded-lg text-center text-sm text-slate-900" />
                <button onClick={() => updateQty(item.productId, 0)} className="text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <div className="border-t pt-3 space-y-3 no-print">
            <div className="flex justify-between font-bold text-lg text-slate-900">
              <span>Total</span>
              <span>UGX {total.toLocaleString()}</span>
            </div>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900">
              <option value="CASH">Cash (UGX)</option>
              <option value="MTN_MOMO">MTN MoMo</option>
              <option value="AIRTEL_MONEY">Airtel Money</option>
              <option value="CREDIT">Customer Credit</option>
            </select>
            {paymentMethod === 'CREDIT' && (
              <div className="space-y-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-xs font-bold text-amber-800">Credit Customer Details (Required)</p>
                <input type="text" required placeholder="Customer Full Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm text-slate-900 bg-white" />
                <input type="tel" required placeholder="Phone Number (e.g. 077...)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm text-slate-900 bg-white" />
              </div>
            )}
            <button onClick={handleCheckout} disabled={loading || cart.length === 0} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50">
              {loading ? 'Processing...' : `Complete Sale â€¢ UGX ${total.toLocaleString()}`}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
