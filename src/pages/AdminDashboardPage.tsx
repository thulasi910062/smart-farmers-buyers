import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { adminListCollection, adminUpdateContactStatus } from '../firebase/firestoreService';
import type { BuyerProfile, ContactMessage, CropListing, FarmerProfile, TradeOrder } from '../types';

export function AdminDashboardPage() {
  const { isAdmin, authReady } = useAuth();
  const [farmers, setFarmers] = useState<(FarmerProfile & { id: string })[]>([]);
  const [buyers, setBuyers] = useState<(BuyerProfile & { id: string })[]>([]);
  const [listings, setListings] = useState<(CropListing & { id: string })[]>([]);
  const [orders, setOrders] = useState<(TradeOrder & { id: string })[]>([]);
  const [messages, setMessages] = useState<(ContactMessage & { id: string })[]>([]);
  const [tab, setTab] = useState<'overview' | 'messages' | 'listings' | 'orders'>('overview');

  const loadData = async () => {
    if (!isAdmin) return;
    const [f, b, l, o, m] = await Promise.all([
      adminListCollection<FarmerProfile>('farmerProfiles', 50).catch(() => []),
      adminListCollection<BuyerProfile>('buyerProfiles', 50).catch(() => []),
      adminListCollection<CropListing>('listings', 50).catch(() => []),
      adminListCollection<TradeOrder>('orders', 50).catch(() => []),
      adminListCollection<ContactMessage>('contactMessages', 50).catch(() => []),
    ]);
    setFarmers(f);
    setBuyers(b);
    setListings(l);
    setOrders(o);
    setMessages(m);
  };

  useEffect(() => {
    if (authReady && isAdmin) void loadData();
  }, [authReady, isAdmin]);

  if (!authReady) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <p className="text-sm text-[#55665B]">Checking permissions...</p>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <div className={`${cardCls} p-8 max-w-lg`}>
          <ShieldAlert className="w-8 h-8 text-[#E9A23B] mb-3" />
          <h2 className="font-display text-lg font-bold text-[#174D32] mb-1">Admin access required</h2>
          <p className="text-sm text-[#55665B]">
            This console is restricted strictly to verified administrator accounts in Firestore rules.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Platform moderation overview for registered farmers, buyers, marketplace listings, orders, and contact messages."
    >
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B]">Farmers</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{farmers.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B]">Buyers</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{buyers.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B]">Listings</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{listings.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B]">Orders</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{orders.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B]">Inquiries</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{messages.length}</p>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-white border border-[#174D32]/12 rounded-lg w-fit mb-6">
        {(['overview', 'messages', 'listings', 'orders'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer ${
              tab === t ? 'bg-[#174D32] text-white' : 'text-[#55665B] hover:text-[#174D32]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`${cardCls} p-6`}>
            <h2 className="font-display text-base font-bold text-[#174D32] mb-3">Registered Farmers</h2>
            <div className="divide-y divide-[#174D32]/10 text-sm">
              {farmers.length === 0 && <p className="text-[#55665B] py-2">No farmer profiles yet.</p>}
              {farmers.map((f) => (
                <div key={f.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#174D32]">{f.farmName}</div>
                    <div className="text-xs text-[#55665B]">{f.displayName} · {f.district}, {f.state}</div>
                  </div>
                  <span className="font-mono text-xs text-[#55665B]">{f.totalAcres} ac</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`${cardCls} p-6`}>
            <h2 className="font-display text-base font-bold text-[#174D32] mb-3">Registered Buyers</h2>
            <div className="divide-y divide-[#174D32]/10 text-sm">
              {buyers.length === 0 && <p className="text-[#55665B] py-2">No buyer profiles yet.</p>}
              {buyers.map((b) => (
                <div key={b.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#174D32]">{b.businessName}</div>
                    <div className="text-xs text-[#55665B]">{b.displayName} · {b.district}, {b.state}</div>
                  </div>
                  <span className="text-xs text-[#55665B] capitalize">{b.buyerType}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'messages' && (
        <div className={`${cardCls} p-6 space-y-4`}>
          {messages.length === 0 && <p className="text-sm text-[#55665B]">No support messages yet.</p>}
          {messages.map((m) => (
            <div key={m.id} className="border-b border-[#174D32]/10 pb-4 last:border-b-0">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                <div>
                  <h3 className="font-semibold text-sm text-[#174D32]">{m.subject}</h3>
                  <p className="text-xs text-[#55665B]">
                    {m.name} {m.email ? `· ${m.email}` : ''} {m.phone ? `· ${m.phone}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusText label={m.status.toUpperCase()} tone={m.status === 'resolved' ? 'green' : 'gold'} />
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateContactStatus(m.id, m.status === 'resolved' ? 'reviewed' : 'resolved');
                      await loadData();
                    }}
                    className="text-xs font-semibold text-[#174D32] hover:underline cursor-pointer"
                  >
                    {m.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#3B4E42]">{m.message}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'listings' && (
        <div className={`${cardCls} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F4EC] text-xs text-[#55665B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Crop</th>
                <th className="px-4 py-3 font-semibold">Farmer</th>
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold text-right">Qty (kg)</th>
                <th className="px-4 py-3 font-semibold text-right">Price/kg</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174D32]/10">
              {listings.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-medium text-[#174D32]">{l.cropName}</td>
                  <td className="px-4 py-3">{l.farmerName}</td>
                  <td className="px-4 py-3 text-[#55665B]">{l.district}, {l.state}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{l.quantityKg}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">₹{l.pricePerKg}</td>
                  <td className="px-4 py-3"><StatusText label={l.status} tone={l.status === 'active' ? 'green' : 'neutral'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className={`${cardCls} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F4EC] text-xs text-[#55665B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Crop</th>
                <th className="px-4 py-3 font-semibold">Farmer</th>
                <th className="px-4 py-3 font-semibold">Buyer</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Step</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174D32]/10">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-medium text-[#174D32]">{o.cropName}</td>
                  <td className="px-4 py-3">{o.farmerName}</td>
                  <td className="px-4 py-3">{o.buyerName}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">₹{o.totalAmount.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3"><StatusText label={o.trackingStep.replace('_', ' ')} tone="green" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
