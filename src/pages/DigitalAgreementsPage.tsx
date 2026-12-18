import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileSignature, Printer } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { AuthNotice, cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import {
  acceptAgreement,
  createAgreement,
  createOrderFromAgreement,
  listMyAgreements,
  listMyOffers,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { DigitalAgreement, TradeOffer } from '../types';

export function DigitalAgreementsPage() {
  const { user, role, authReady } = useAuth();
  const [agreements, setAgreements] = useState<DigitalAgreement[]>([]);
  const [acceptedOffers, setAcceptedOffers] = useState<TradeOffer[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [advancePercent, setAdvancePercent] = useState('25');
  const [deliveryDate, setDeliveryDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [terms, setTerms] = useState(
    'Grade and moisture verified at dispatch. Final balance payable upon delivery inspection and digital weighbridge slip.',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    const partyRole = role || 'farmer';
    const [ag, offers] = await Promise.all([
      listMyAgreements(user.uid, partyRole).catch(() => []),
      listMyOffers(user.uid, partyRole).catch(() => []),
    ]);
    setAgreements(ag);
    setAcceptedOffers(offers.filter((o) => o.status === 'accepted'));
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid, role]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const offer = acceptedOffers.find((o) => o.id === selectedOfferId);
    if (!offer || !user) return;
    setBusy(true);
    setError('');
    try {
      const adv = Math.round((offer.totalAmount * (Number(advancePercent) || 0)) / 100);
      await createAgreement({
        offerId: offer.id,
        cropName: offer.cropName,
        farmerId: offer.farmerId,
        farmerName: offer.farmerName,
        buyerId: offer.buyerId,
        buyerName: offer.buyerName,
        quantityKg: offer.quantityKg,
        pricePerKg: offer.pricePerKg,
        totalAmount: offer.totalAmount,
        advanceAmount: adv,
        deliveryDate,
        deliveryLocation,
        terms,
        farmerAccepted: user.uid === offer.farmerId,
        buyerAccepted: user.uid === offer.buyerId,
        status: 'awaiting_signatures',
      });
      setSelectedOfferId('');
      setDeliveryLocation('');
      await load();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Digital Agreements"
      subtitle="Generate structured harvest trade agreements from accepted offers. Both parties must accept to activate an order."
      actions={
        <button type="button" onClick={() => window.print()} className={`${secondaryBtnCls} no-print`}>
          <Printer className="w-4 h-4" /> Print Copy
        </button>
      }
    >
      <AuthNotice />

      {acceptedOffers.length > 0 && (
        <form onSubmit={handleGenerate} className={`${cardCls} p-6 mb-8 space-y-4 no-print`}>
          <h2 className="font-display text-base font-bold text-[#174D32]">Create Agreement from Accepted Offer</h2>
          {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Accepted Offer *</label>
              <select required value={selectedOfferId} onChange={(e) => setSelectedOfferId(e.target.value)} className={inputCls}>
                <option value="">Choose offer</option>
                {acceptedOffers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.cropName} · ₹{o.pricePerKg}/kg ({o.quantityKg} kg)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Advance (%)</label>
              <input type="number" min="0" max="100" value={advancePercent} onChange={(e) => setAdvancePercent(e.target.value)} className={`${inputCls} tabular-nums`} />
            </div>
            <div>
              <label className={labelCls}>Delivery Date *</label>
              <input required type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Delivery Location *</label>
              <input required value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)} placeholder="Farm gate / Warehouse city" className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Agreement Terms</label>
            <textarea rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} className={inputCls} />
          </div>
          <button type="submit" disabled={busy} className={primaryBtnCls}>
            {busy ? 'Generating...' : 'Generate Digital Agreement'}
          </button>
        </form>
      )}

      {agreements.length === 0 ? (
        <EmptyState
          icon={<FileSignature className="w-8 h-8" />}
          title="No digital agreements yet"
          description="Accept a buyer offer on the Farmer Dashboard to generate a mutual digital harvest agreement here."
        />
      ) : (
        <div className="space-y-5">
          {agreements.map((ag) => {
            const isFarmer = user?.uid === ag.farmerId;
            const isBuyer = user?.uid === ag.buyerId;
            return (
              <div key={ag.id} className={`${cardCls} p-6 space-y-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#174D32]/10 pb-3">
                  <div>
                    <p className="font-mono text-xs text-[#55665B]">Agreement ID: {ag.id}</p>
                    <h3 className="font-display text-xl font-bold text-[#174D32]">{ag.cropName}</h3>
                    <p className="text-xs text-[#55665B]">
                      Farmer: <strong>{ag.farmerName}</strong> · Buyer: <strong>{ag.buyerName}</strong>
                    </p>
                  </div>
                  <StatusText
                    label={ag.status.replace('_', ' ').toUpperCase()}
                    tone={ag.status === 'active' ? 'green' : 'gold'}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div><span className="text-[#55665B] block">Quantity</span><strong className="font-mono tabular-nums">{ag.quantityKg.toLocaleString('en-IN')} kg</strong></div>
                  <div><span className="text-[#55665B] block">Rate</span><strong className="font-mono tabular-nums">₹{ag.pricePerKg}/kg</strong></div>
                  <div><span className="text-[#55665B] block">Total Value</span><strong className="font-mono tabular-nums">₹{ag.totalAmount.toLocaleString('en-IN')}</strong></div>
                  <div><span className="text-[#55665B] block">Advance Target</span><strong className="font-mono tabular-nums">₹{ag.advanceAmount.toLocaleString('en-IN')}</strong></div>
                </div>
                <p className="text-xs text-[#3B4E42] bg-[#F5F4EC] p-3 rounded-lg">
                  <strong>Delivery:</strong> {ag.deliveryLocation} by {ag.deliveryDate}. {ag.terms}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4 no-print">
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <span className={ag.farmerAccepted ? 'text-[#174D32]' : 'text-[#55665B]'}>
                      {ag.farmerAccepted ? '✓ Farmer Accepted' : '○ Awaiting Farmer'}
                    </span>
                    <span className={ag.buyerAccepted ? 'text-[#174D32]' : 'text-[#55665B]'}>
                      {ag.buyerAccepted ? '✓ Buyer Accepted' : '○ Awaiting Buyer'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isFarmer && !ag.farmerAccepted && (
                      <button type="button" onClick={() => acceptAgreement(ag, 'farmer').then(load)} className={primaryBtnCls}>
                        <CheckCircle2 className="w-4 h-4" /> Accept as Farmer
                      </button>
                    )}
                    {isBuyer && !ag.buyerAccepted && (
                      <button type="button" onClick={() => acceptAgreement(ag, 'buyer').then(load)} className={primaryBtnCls}>
                        <CheckCircle2 className="w-4 h-4" /> Accept as Buyer
                      </button>
                    )}
                    {ag.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => createOrderFromAgreement(ag).then(load)}
                        className={secondaryBtnCls}
                      >
                        Create Confirmed Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
