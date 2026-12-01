'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Users, Boxes, Wallet, BarChart3, ShoppingCart, LogOut } from 'lucide-react';

export default function AdminNav() {
  const router = useRouter();
  const pathname = usePathname();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const links = [
    { href: '/admin/cashiers', label: 'Staff', icon: Users },
    { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
    { href: '/admin/finance', label: 'Credits & Expenses', icon: Wallet },
    { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  ];

  return (
    <header className="bg-slate-900 text-white px-4 py-3 shadow-sm">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg leading-tight">Musisi Wholesalers</h1>
            <p className="text-xs text-slate-400">Admin Control Panel</p>
          </div>
          <div className="flex items-center gap-2 sm:hidden">
            <button
              onClick={() => router.push('/pos')}
              className="bg-emerald-600 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
            >
              <ShoppingCart className="w-3.5 h-3.5" /> POS
            </button>
            <button
              onClick={handleLogout}
              className="bg-slate-800 px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5">
          {links.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
                  active ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
          <button
            onClick={() => router.push('/pos')}
            className="hidden sm:flex bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg text-sm font-medium items-center gap-1.5 ml-1"
          >
            <ShoppingCart className="w-4 h-4" /> Open POS
          </button>
          <button
            onClick={handleLogout}
            className="hidden sm:flex bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </nav>
      </div>
    </header>
  );
}