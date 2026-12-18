import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PublicLayout } from '../components/PublicLayout';
import { cardCls, inputCls, labelCls } from '../components/UiHelpers';
import { REFERENCE_MARKET_BENCHMARKS } from '../data/staticData';

export function PriceComparisonPage() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantityKg, setQuantityKg] = useState('2000');
  const [ratePerKm, setRatePerKm] = useState('14');
  const [customDistance, setCustomDistance] = useState(String(REFERENCE_MARKET_BENCHMARKS[0].distanceKm));

  const item = REFERENCE_MARKET_BENCHMARKS[selectedIndex];
  const qty = Math.max(1, Number(quantityKg) || 0);
  const dist = Math.max(0, Number(customDistance) || 0);
  const freight = Math.round(dist * (Number(ratePerKm) || 0));

  const localNet = qty * item.localMandi;
  const regionalNet = qty * item.directRegional - Math.round(freight * 0.45);
  const nationalNet = qty * item.nationalBuyer - freight;

  const chartData = [
    { name: 'Local Mandi', gross: qty * item.localMandi, net: localNet },
    { name: 'Direct Regional', gross: qty * item.directRegional, net: regionalNet },
    { name: 'Nationwide Buyer', gross: qty * item.nationalBuyer, net: nationalNet },
  ];

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 pb-6 border-b border-[#174D32]/12">
          <p className="text-xs font-semibold text-[#6EAA45] mb-1">Illustrative Reference Planning Tool</p>
          <h1 className="font-display text-3xl font-extrabold text-[#174D32] mb-2">Price Comparison & Net Earnings</h1>
          <p className="text-sm text-[#55665B] max-w-2xl">
            Compare estimated net profit after freight costs across local mandi, regional direct buyers, and nationwide buyers. Note: sample benchmark prices below are reference planning estimates—not live government mandi feeds.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          <div className={`lg:col-span-4 ${cardCls} p-6 space-y-4`}>
            <div>
              <label className={labelCls}>Select Crop (Reference)</label>
              <select
                value={selectedIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setSelectedIndex(idx);
                  setCustomDistance(String(REFERENCE_MARKET_BENCHMARKS[idx].distanceKm));
                }}
                className={inputCls}
              >
                {REFERENCE_MARKET_BENCHMARKS.map((b, i) => (
                  <option key={b.crop} value={i}>{b.crop}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Harvest Quantity (kg)</label>
              <input type="number" min="50" value={quantityKg} onChange={(e) => setQuantityKg(e.target.value)} className={`${inputCls} tabular-nums`} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Distance (km)</label>
                <input type="number" min="0" value={customDistance} onChange={(e) => setCustomDistance(e.target.value)} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Freight ₹ / km</label>
                <input type="number" min="1" value={ratePerKm} onChange={(e) => setRatePerKm(e.target.value)} className={`${inputCls} tabular-nums`} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`${cardCls} p-6`}>
              <p className="text-xs text-[#55665B] mb-1">Local Mandi</p>
              <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">₹{item.localMandi}/kg</p>
              <p className="text-xs text-[#55665B] mt-3">Est. Net Earnings</p>
              <p className="font-mono text-lg font-bold text-[#17281E] tabular-nums">₹{localNet.toLocaleString('en-IN')}</p>
            </div>
            <div className={`${cardCls} p-6`}>
              <p className="text-xs text-[#55665B] mb-1">Direct Regional</p>
              <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">₹{item.directRegional}/kg</p>
              <p className="text-xs text-[#55665B] mt-3">Net After Regional Freight</p>
              <p className="font-mono text-lg font-bold text-[#174D32] tabular-nums">₹{regionalNet.toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-[#174D32] text-white rounded-xl p-6">
              <p className="text-xs text-[#E9A23B] mb-1">Nationwide Direct Buyer</p>
              <p className="font-mono text-2xl font-bold tabular-nums">₹{item.nationalBuyer}/kg</p>
              <p className="text-xs text-white/75 mt-3">Net After Full Freight (₹{freight.toLocaleString('en-IN')})</p>
              <p className="font-mono text-lg font-bold tabular-nums">₹{nationalNet.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        <div className={`${cardCls} p-6`}>
          <h2 className="font-display text-base font-bold text-[#174D32] mb-4">Gross vs Net Earnings Comparison (₹)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="gross" name="Gross Value" fill="#E9A23B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="net" name="Net After Freight" fill="#174D32" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
