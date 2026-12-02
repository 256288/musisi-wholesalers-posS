'use client';

import { useEffect, useState } from 'react';
import AdminNav from '@/components/AdminNav';
import { PackagePlus, Plus, Boxes, Edit3, Trash2, AlertTriangle } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  barcode: string | null;
  buyingPrice: number;
  sellingPrice: number;
  wholesalePrice: number | null;
  unitType: string;
  bulkUnitName: string | null;
  unitsPerBulk: number;
  stockQuantity: number;
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [buyingPrice, setBuyingPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [unitType, setUnitType] = useState('PIECE');
  const [bulkUnitName, setBulkUnitName] = useState('Sack');
  const [unitsPerBulk, setUnitsPerBulk] = useState('50');
  const [stockQuantity, setStockQuantity] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadProducts() {
    const res = await fetch('/api/products');
    if (res.ok) setProducts(await res.json());
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, barcode, buyingPrice, sellingPrice, wholesalePrice, unitType, bulkUnitName, unitsPerBulk, stockQuantity }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Error adding product');
      return;
    }

    setMsg(`Added "${data.name}" to inventory!`);
    setName('');
    setBarcode('');
    setBuyingPrice('');
    setSellingPrice('');
    setWholesalePrice('');
    setStockQuantity('');
    loadProducts();
  }

  async function handleRestock(id: string, productName: string) {
    const qty = prompt(`How many units of "${productName}" are you adding?`);
    if (!qty || isNaN(Number(qty)) || Number(qty) <= 0) return;

    await fetch('/api/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, addStock: Number(qty), isBulk: true }),
    });
    loadProducts();
  }

  async function handleEditPrice(p: Product) {
    const newBuy = prompt(`New Buying Price (UGX) for ${p.name}:`, String(p.buyingPrice));
    if (!newBuy || isNaN(Number(newBuy))) return;
    const newRetail = prompt(`New Retail Price (UGX) for ${p.name}:`, String(p.sellingPrice));
    if (!newRetail || isNaN(Number(newRetail))) return;
    const newWholesale = prompt(`New Wholesale Price (UGX) for ${p.name} (leave blank if none):`, p.wholesalePrice ? String(p.wholesalePrice) : '');

    await fetch('/api/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: p.id,
        buyingPrice: Number(newBuy),
        sellingPrice: Number(newRetail),
        wholesalePrice: newWholesale ? Number(newWholesale) : null,
      }),
    });
    loadProducts();
  }

  async function handleDelete(id: string, productName: string) {
    if (!confirm(`Delete "${productName}" from inventory?`)) return;
    const res = await fetch(`/api/products?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Could not delete');
      return;
    }
    loadProducts();
  }

  const lowCount = products.filter((p) => p.stockQuantity <= 5).length;
  const displayed = lowStockOnly ? products.filter((p) => p.stockQuantity <= 5) : products;

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminNav />
      <main className="max-w-6xl mx-auto p-4 sm:p-6 grid gap-6 md:grid-cols-3">
        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
            <PackagePlus className="w-5 h-5 text-blue-600" /> Add Wholesale Item
          </h2>

          {msg && <div className="mb-3 p-2.5 bg-emerald-50 text-emerald-700 text-sm rounded-lg">{msg}</div>}
          {err && <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-sm rounded-lg">{err}</div>}

          <form onSubmit={handleAdd} className="space-y-3">
            <input type="text" required placeholder="Item Name (e.g. Kakira Sugar 50kg)" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
            <input type="text" placeholder="Barcode (Optional)" value={barcode} onChange={(e) => setBarcode(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
            <select value={unitType} onChange={(e) => setUnitType(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm bg-white"><option value="PIECE">Sold by Piece / Unit</option><option value="WEIGHT">Sold by Weight / Loose (kg)</option></select>{unitType === "WEIGHT" && (<div className="grid grid-cols-2 gap-2"><input type="text" required placeholder="Bulk Name (Sack)" value={bulkUnitName} onChange={(e) => setBulkUnitName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" /><input type="number" step="any" required placeholder="Kg per Sack (50)" value={unitsPerBulk} onChange={(e) => setUnitsPerBulk(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" /></div>)}
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required placeholder={unitType === "WEIGHT" ? "Buying / 1 kg (UGX)" : "Buying (UGX)"} value={buyingPrice} onChange={(e) => setBuyingPrice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
              <input type="number" required placeholder={unitType === "WEIGHT" ? "Retail / 1 kg (UGX)" : "Retail (UGX)"} value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" placeholder={unitType === "WEIGHT" ? "Wholesale / 1 kg" : "Wholesale (UGX)"} value={wholesalePrice} onChange={(e) => setWholesalePrice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
              <input type="number" required placeholder={unitType === "WEIGHT" ? "No. of Sacks (e.g. 2)" : "Opening Stock"} value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 text-sm" />
            </div>
            {unitType === "WEIGHT" && Number(stockQuantity) > 0 && Number(unitsPerBulk) > 0 && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">
                Total Stock: {Number(stockQuantity)} {bulkUnitName || 'Sack'}(s) × {Number(unitsPerBulk)} kg = {(Number(stockQuantity) * Number(unitsPerBulk)).toLocaleString()} kg
              </div>
            )}
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm">
              Save Product
            </button>
          </form>
        </section>

        <section className="md:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Boxes className="w-5 h-5 text-slate-700" /> Current Stock ({displayed.length})
            </h2>
            <button
              onClick={() => setLowStockOnly(!lowStockOnly)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${
                lowStockOnly ? 'bg-red-600 text-white border-red-600' : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Low Stock ({lowCount})
            </button>
          </div>

          <div className="space-y-2.5">
            {displayed.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">No matching items found.</p>}
            {displayed.map((p) => (
              <div key={p.id} className="p-3.5 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Buy: UGX {p.buyingPrice.toLocaleString()} • Retail: <b className="text-slate-700">UGX {p.sellingPrice.toLocaleString()}</b>
                    {p.wholesalePrice ? ` • Wholesale: UGX ${p.wholesalePrice.toLocaleString()}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${p.stockQuantity <= 5 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-800'}`}>
                    {p.unitType === 'WEIGHT' && p.unitsPerBulk > 1 ? ` (s),  kg left` : ` left`}
                  </span>
                  <button onClick={() => handleRestock(p.id, p.name)} className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg border border-emerald-200" title="Restock">
                    <Plus className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleEditPrice(p)} className="p-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg border border-blue-200" title="Edit Prices">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(p.id, p.name)} className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg border border-red-200" title="Delete Item">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}



