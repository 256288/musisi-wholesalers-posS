'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, LogOut, ShieldCheck, UserCheck, UserX, ShoppingCart } from 'lucide-react';

interface StaffMember {
  id: string;
  fullName: string;
  username: string;
  role: 'ADMIN' | 'CASHIER';
  isActive: boolean;
}

export default function AdminCashiersPage() {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadStaff() {
    const res = await fetch('/api/admin/cashiers');
    if (res.ok) {
      setStaff(await res.json());
    }
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    const res = await fetch('/api/admin/cashiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, username, password }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Could not register cashier');
      return;
    }

    setMessage(`Cashier "${data.fullName}" registered!`);
    setFullName('');
    setUsername('');
    setPassword('');
    loadStaff();
  }

  async function toggleStatus(id: string, currentStatus: boolean) {
    await fetch('/api/admin/cashiers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive: !currentStatus }),
    });
    loadStaff();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">Musisi Wholesalers — Admin</h1>
          <p className="text-xs text-slate-400">Staff & Cashier Management</p>
        </div>
        <div className="flex flex-wrap items-center gap-2"><button onClick={() => router.push("/admin/inventory")} className="bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg text-sm font-medium">Inventory</button><button onClick={() => router.push("/admin/reports")} className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded-lg text-sm font-medium">Reports</button>
          <button
            onClick={() => router.push('/pos')}
            className="bg-emerald-600 hover:bg-emerald-700 px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Open POS</span>
          </button>
          <button
            onClick={handleLogout}
            className="bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg text-sm flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 sm:p-6 grid gap-6 md:grid-cols-2">
        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 h-fit">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <UserPlus className="w-5 h-5 text-blue-600" />
            Register New Cashier
          </h2>

          {message && (
            <div className="mb-3 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">
              {message}
            </div>
          )}
          {error && (
            <div className="mb-3 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sarah Namukasa"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Login Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. sarah"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cashier PIN / Password</label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="e.g. 2580"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition disabled:opacity-60"
            >
              {loading ? 'Registering...' : 'Register Cashier'}
            </button>
          </form>
        </section>

        <section className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Registered Staff ({staff.length})</h2>

          <div className="space-y-3">
            {staff.map((member) => (
              <div
                key={member.id}
                className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2"><button onClick={() => router.push("/admin/inventory")} className="bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg text-sm font-medium">Inventory</button><button onClick={() => router.push("/admin/reports")} className="bg-purple-600 hover:bg-purple-700 px-3 py-2 rounded-lg text-sm font-medium">Reports</button>
                    <span className="font-semibold text-slate-900">{member.fullName}</span>
                    {member.role === 'ADMIN' && (
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">@{member.username}</p>
                </div>

                {member.role === 'CASHIER' && (
                  <button
                    onClick={() => toggleStatus(member.id, member.isActive)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      member.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {member.isActive ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" /> Active
                      </>
                    ) : (
                      <>
                        <UserX className="w-3.5 h-3.5" /> Disabled
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
