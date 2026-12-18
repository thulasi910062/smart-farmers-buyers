import React, { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import { addExpense, listExpenses, removeExpense } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { ExpenseCategory, FarmExpense } from '../types';

const CATEGORIES: ExpenseCategory[] = [
  'seeds',
  'fertilizer',
  'pesticides',
  'labor',
  'irrigation',
  'machinery',
  'transport',
  'other',
];

export function ExpensesPage() {
  const { user, authReady } = useAuth();
  const [expenses, setExpenses] = useState<FarmExpense[]>([]);
  const [form, setForm] = useState({
    cropName: '',
    category: 'seeds' as ExpenseCategory,
    description: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    setExpenses(await listExpenses(user.uid).catch(() => []));
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, x) => sum + (Number(x.amount) || 0), 0),
    [expenses],
  );

  const chartData = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).map(([name, amount]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      amount,
    }));
  }, [expenses]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await addExpense(user.uid, {
        cropName: form.cropName,
        category: form.category,
        description: form.description,
        amount: Number(form.amount),
        date: form.date,
      });
      setForm({ ...form, cropName: '', description: '', amount: '' });
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Farm Expense Tracking"
      subtitle="Log every input cost across seeds, fertilizers, labor, irrigation, and transport to measure real net profit."
    >
      <RoleGuard allowed={['farmer']} sectionName="Farm Expense Tracking">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAdd} className={`lg:col-span-4 ${cardCls} p-6 space-y-4 h-fit`}>
          <h2 className="font-display text-base font-bold text-[#174D32] flex items-center gap-2">
            <Plus className="w-4 h-4" /> Log Expense
          </h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div>
            <label className={labelCls}>Crop Name *</label>
            <input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} placeholder="Red Chilli" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })} className={inputCls}>
              {CATEGORIES.map((cat) => <option key={cat} value={cat} className="capitalize">{cat}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Amount (₹) *</label>
              <input required type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Date *</label>
              <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Notes</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="2 bags DAP / labour wages" className={inputCls} />
          </div>
          <button type="submit" disabled={busy || !user} className={`${primaryBtnCls} w-full`}>
            {busy ? 'Saving...' : 'Add Expense'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          <div className={`${cardCls} p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div>
              <p className="text-xs text-[#55665B]">Total Recorded Cultivation Cost</p>
              <p className="font-mono text-3xl font-bold text-[#174D32] tabular-nums">
                ₹{totalSpent.toLocaleString('en-IN')}
              </p>
            </div>
            <p className="text-xs text-[#55665B]">{expenses.length} ledger entries saved</p>
          </div>

          {chartData.length > 0 && (
            <div className={`${cardCls} p-6`}>
              <h3 className="font-display text-sm font-bold text-[#174D32] mb-4">Spending by Category</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString('en-IN')}`} />
                    <Bar dataKey="amount" fill="#174D32" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {expenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-8 h-8" />}
              title="No expenses logged yet"
              description="Track your season spending to compare total cultivation costs against buyer offers."
            />
          ) : (
            <div className={`${cardCls} overflow-x-auto`}>
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F4EC] text-xs text-[#55665B]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Crop</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Notes</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#174D32]/10">
                  {expenses.map((x) => (
                    <tr key={x.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[#55665B]">{x.date}</td>
                      <td className="px-4 py-3 font-medium text-[#174D32]">{x.cropName}</td>
                      <td className="px-4 py-3 capitalize">{x.category}</td>
                      <td className="px-4 py-3 text-[#55665B]">{x.description || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                        ₹{Number(x.amount).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => x.id && removeExpense(x.id).then(load)}
                          className="text-[#55665B] hover:text-[#B42318] cursor-pointer"
                          aria-label="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
}
