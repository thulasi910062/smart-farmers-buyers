import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { AuthNotice, cardCls, EmptyState, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { listMyOrders, updateOrderStep } from '../firebase/firestoreService';
import type { OrderTrackingStep, TradeOrder } from '../types';

const STEPS: { value: OrderTrackingStep; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'harvesting', label: 'Harvesting' },
  { value: 'packed', label: 'Sorted & Packed' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
];

export function OrdersPage() {
  const { user, role, authReady } = useAuth();
  const [orders, setOrders] = useState<TradeOrder[]>([]);

  const load = async () => {
    if (!user) return;
    setOrders(await listMyOrders(user.uid, role || 'farmer').catch(() => []));
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid, role]);

  return (
    <DashboardLayout
      title="Orders & Delivery Tracking"
      subtitle="Track confirmed harvest orders across harvesting, sorting, dispatch, and buyer delivery."
    >
      <AuthNotice />

      {orders.length === 0 ? (
        <EmptyState
          icon={<Package className="w-8 h-8" />}
          title="No orders yet"
          description="Activate a Digital Agreement accepted by both farmer and buyer to create a tracked order."
        />
      ) : (
        <div className="space-y-5">
          {orders.map((ord) => {
            const currentIdx = STEPS.findIndex((s) => s.value === ord.trackingStep);
            return (
              <div key={ord.id} className={`${cardCls} p-6 space-y-5`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#174D32]">{ord.cropName}</h3>
                    <p className="text-xs text-[#55665B]">
                      {ord.farmerName} → {ord.buyerName} · {ord.quantityKg.toLocaleString('en-IN')} kg · ₹{ord.totalAmount.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-[#55665B] mt-0.5">
                      Delivery: {ord.deliveryLocation || 'Agreed location'} by {ord.deliveryDate}
                    </p>
                  </div>
                  <StatusText label={ord.trackingStep.replace('_', ' ').toUpperCase()} tone="green" />
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {STEPS.map((s, idx) => (
                    <div
                      key={s.value}
                      className={`p-2.5 rounded-lg text-center text-[11px] font-semibold ${
                        idx <= currentIdx
                          ? 'bg-[#174D32] text-white'
                          : 'bg-[#F5F4EC] text-[#55665B]'
                      }`}
                    >
                      {s.label}
                    </div>
                  ))}
                </div>

                {ord.trackingStep !== 'delivered' && (
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#174D32]/10">
                    <label className="text-xs font-semibold text-[#55665B]">Update delivery step:</label>
                    <select
                      value={ord.trackingStep}
                      onChange={(e) => ord.id && updateOrderStep(ord.id, e.target.value as OrderTrackingStep).then(load)}
                      className="text-xs px-3 py-1.5 border border-[#174D32]/20 rounded-md bg-white"
                    >
                      {STEPS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
