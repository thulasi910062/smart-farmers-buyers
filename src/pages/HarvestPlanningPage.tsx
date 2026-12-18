import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Wheat } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import { listCrops, listExpenses } from '../firebase/firestoreService';
import type { CropRecord, FarmExpense } from '../types';

export function HarvestPlanningPage() {
  const { user, authReady } = useAuth();
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [expenses, setExpenses] = useState<FarmExpense[]>([]);
  const [pricePerKg, setPricePerKg] = useState('32');
  const [transportCost, setTransportCost] = useState('3500');

  useEffect(() => {
    if (!authReady || !user) return;
    Promise.all([
      listCrops(user.uid).catch(() => []),
      listExpenses(user.uid).catch(() => []),
    ]).then(([c, e]) => {
      setCrops(c);
      setExpenses(e);
    });
  }, [authReady, user?.uid]);

  const totalYieldKg = crops.reduce((s, c) => s + (Number(c.expectedYieldKg) || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const estGross = totalYieldKg * (Number(pricePerKg) || 0);
  const estNet = estGross - totalExpenses - (Number(transportCost) || 0);

  return (
    <DashboardLayout
      title="Harvest Planning"
      subtitle="Estimate expected harvest revenue against your real logged cultivation costs and transport fees."
      actions={
        <Link to="/marketplace" className={primaryBtnCls}>
          <ShoppingBag className="w-4 h-4" /> List Harvest on Market
        </Link>
      }
    >
      <RoleGuard allowed={['farmer']} sectionName="Harvest Planning">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Expected Yield</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">
            {totalYieldKg.toLocaleString('en-IN')} <span className="text-xs font-sans font-normal">kg</span>
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Gross Estimate</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">
            ₹{estGross.toLocaleString('en-IN')}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Logged Farm Costs</p>
          <p className="font-mono text-2xl font-bold text-[#9A630E] tabular-nums">
            ₹{totalExpenses.toLocaleString('en-IN')}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Projected Net Earnings</p>
          <p className={`font-mono text-2xl font-bold tabular-nums ${estNet >= 0 ? 'text-[#174D32]' : 'text-[#B42318]'}`}>
            ₹{estNet.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className={`${cardCls} p-6 mb-6 max-w-2xl`}>
        <h2 className="font-display text-base font-bold text-[#174D32] mb-4">Quick Profit Assumptions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Target Selling Price (₹ / kg)</label>
            <input type="number" value={pricePerKg} onChange={(e) => setPricePerKg(e.target.value)} className={`${inputCls} tabular-nums`} />
          </div>
          <div>
            <label className={labelCls}>Estimated Transport / Grading (₹)</label>
            <input type="number" value={transportCost} onChange={(e) => setTransportCost(e.target.value)} className={`${inputCls} tabular-nums`} />
          </div>
        </div>
      </div>

      {crops.length === 0 ? (
        <EmptyState
          icon={<Wheat className="w-8 h-8" />}
          title="No upcoming harvests yet"
          description="Add crops with expected yield quantities in Crop Management to plan your harvest sale."
        />
      ) : (
        <div className={`${cardCls} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F4EC] text-xs text-[#55665B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Crop</th>
                <th className="px-4 py-3 font-semibold">Area</th>
                <th className="px-4 py-3 font-semibold">Expected Harvest</th>
                <th className="px-4 py-3 font-semibold text-right">Est. Yield</th>
                <th className="px-4 py-3 font-semibold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174D32]/10">
              {crops.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-[#174D32]">{c.cropName}</td>
                  <td className="px-4 py-3 tabular-nums">{c.areaAcres} ac</td>
                  <td className="px-4 py-3 font-mono text-xs">{c.expectedHarvestDate}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{(c.expectedYieldKg || 0).toLocaleString('en-IN')} kg</td>
                  <td className="px-4 py-3 capitalize text-[#55665B]">{c.stage.replace('_', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </RoleGuard>
    </DashboardLayout>
  );
}
