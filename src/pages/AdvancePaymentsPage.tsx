import React, { useEffect, useState } from 'react';
import { CreditCard, Info } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { AuthNotice, cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { createPaymentIntent, listMyAgreements, listMyPayments } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { AdvancePayment, DigitalAgreement } from '../types';

export function AdvancePaymentsPage() {
  const { user, role, authReady } = useAuth();
  const [payments, setPayments] = useState<AdvancePayment[]>([]);
  const [agreements, setAgreements] = useState<DigitalAgreement[]>([]);
  const [agreementId, setAgreementId] = useState('');
  const [method, setMethod] = useState<'upi' | 'neft' | 'bank_escrow'>('upi');
  const [referenceNote, setReferenceNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    const partyRole = role || 'buyer';
    const [p, a] = await Promise.all([
      listMyPayments(user.uid, partyRole).catch(() => []),
      listMyAgreements(user.uid, partyRole).catch(() => []),
    ]);
    setPayments(p);
    setAgreements(a);
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid, role]);

  const handleRecordIntent = async (e: React.FormEvent) => {
    e.preventDefault();
    const ag = agreements.find((x) => x.id === agreementId);
    if (!ag?.id || !user) return;
    setBusy(true);
    setError('');
    try {
      await createPaymentIntent(user.uid, {
        agreementId: ag.id,
        farmerId: ag.farmerId,
        cropName: ag.cropName,
        amount: ag.advanceAmount,
        method,
        referenceNote,
        status: referenceNote ? 'pending_verification' : 'awaiting_gateway',
      });
      setReferenceNote('');
      setAgreementId('');
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Advance Payments"
      subtitle="Track advance payment intents linked to digital agreements."
    >
      <AuthNotice />

      <div className="mb-6 p-4 bg-white border border-[#E9A23B]/50 rounded-xl flex items-start gap-3">
        <Info className="w-5 h-5 text-[#E9A23B] shrink-0 mt-0.5" />
        <p className="text-xs text-[#45574C] leading-relaxed">
          <strong className="text-[#174D32]">Payment Transparency Notice:</strong> Live payment gateway processing (such as Razorpay or UPI escrow) is <strong>not connected or simulated</strong> here. Records created below are strictly saved as <code className="font-mono">awaiting_gateway</code> or <code className="font-mono">pending_verification</code> until verified server-side via Cloud Functions webhook.
        </p>
      </div>

      {agreements.filter((a) => a.buyerId === user?.uid).length > 0 && (
        <form onSubmit={handleRecordIntent} className={`${cardCls} p-6 mb-8 space-y-4 max-w-2xl`}>
          <h2 className="font-display text-base font-bold text-[#174D32]">Record Advance Payment Intent</h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Agreement</label>
              <select required value={agreementId} onChange={(e) => setAgreementId(e.target.value)} className={inputCls}>
                <option value="">Select agreement</option>
                {agreements
                  .filter((a) => a.buyerId === user?.uid)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.cropName} · Advance ₹{a.advanceAmount.toLocaleString('en-IN')}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Intended Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className={inputCls}>
                <option value="upi">UPI</option>
                <option value="neft">NEFT / RTGS</option>
                <option value="bank_escrow">Bank Escrow</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Bank / UTR Reference Note (Optional)</label>
            <input value={referenceNote} onChange={(e) => setReferenceNote(e.target.value)} placeholder="Pending transfer reference..." className={inputCls} />
          </div>
          <button type="submit" disabled={busy} className={primaryBtnCls}>
            {busy ? 'Saving Record...' : 'Save Payment Intent'}
          </button>
        </form>
      )}

      {payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-8 h-8" />}
          title="No advance payment records"
          description="Payment intent records linked to active digital agreements will appear here."
        />
      ) : (
        <div className={`${cardCls} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F4EC] text-xs text-[#55665B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Crop</th>
                <th className="px-4 py-3 font-semibold">Method</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174D32]/10">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-[#174D32]">{p.cropName}</td>
                  <td className="px-4 py-3 uppercase text-xs">{p.method.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">₹{p.amount.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-xs text-[#55665B]">{p.referenceNote || '—'}</td>
                  <td className="px-4 py-3">
                    <StatusText label={p.status.replace('_', ' ').toUpperCase()} tone="gold" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
