import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, FileSignature, IndianRupee, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createAgreement,
  createNotification,
  createOrderFromAgreement,
  createPaymentIntent,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from './UiHelpers';
import type { DigitalAgreement } from '../types';

export interface OrderAgreementTarget {
  farmerId: string;
  farmerName: string;
  farmName?: string;
  publicPhone?: string;
  publicAddress?: string;
  district?: string;
  state?: string;
  defaultCrop?: string;
  defaultQty?: number;
  defaultPrice?: number;
  defaultDeliveryDate?: string;
}

interface OrderAgreementModalProps {
  target: OrderAgreementTarget;
  onClose: () => void;
}

export function OrderAgreementModal({ target, onClose }: OrderAgreementModalProps) {
  const { user, role, buyerProfile } = useAuth();
  const navigate = useNavigate();

  const defaultDate = useMemo(() => {
    if (target.defaultDeliveryDate) return target.defaultDeliveryDate;
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().slice(0, 10);
  }, [target.defaultDeliveryDate]);

  const [cropName, setCropName] = useState(
    (target.defaultCrop || '').split(',')[0]?.trim() || 'Fresh Produce',
  );
  const [quantityKg, setQuantityKg] = useState(String(target.defaultQty || 500));
  const [pricePerKg, setPricePerKg] = useState(String(target.defaultPrice || 32));
  const [deliveryDate, setDeliveryDate] = useState(defaultDate);
  const [deliveryLocation, setDeliveryLocation] = useState(
    buyerProfile?.district
      ? `${buyerProfile.district}, ${buyerProfile.state}`
      : [target.district, target.state].filter(Boolean).join(', ') || 'Farm-gate pickup',
  );
  const [advancePercent, setAdvancePercent] = useState('20');
  const [customAdvance, setCustomAdvance] = useState('');
  const [method, setMethod] = useState<'upi' | 'neft' | 'bank_escrow'>('upi');
  const [referenceNote, setReferenceNote] = useState('');
  const [terms, setTerms] = useState(
    'Buyer agrees to inspect produce quality upon pickup/delivery. Balance amount is payable within 48 hours of verified delivery weight. Any dispute will be resolved amicably in accordance with applicable Indian agricultural trade laws.',
  );
  const [accepted, setAccepted] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneIds, setDoneIds] = useState<{
    agreementId: string;
    paymentId: string;
    orderId: string;
  } | null>(null);

  const totalAmount = Math.max(0, (Number(quantityKg) || 0) * (Number(pricePerKg) || 0));
  const computedAdvance =
    customAdvance.trim() !== ''
      ? Math.max(0, Math.round(Number(customAdvance) || 0))
      : Math.round((totalAmount * (Number(advancePercent) || 0)) / 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.uid === target.farmerId) {
      setError('You cannot place an order with your own farm account.');
      return;
    }
    if (!accepted) {
      setError('Please tick the legal agreement acceptance box before submitting.');
      return;
    }
    if (totalAmount <= 0 || computedAdvance <= 0) {
      setError('Please enter valid quantity, price per kg, and advance payment amount.');
      return;
    }
    if (computedAdvance > totalAmount) {
      setError('Advance payment cannot exceed total order value.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const buyerDisplay = buyerProfile?.businessName || buyerProfile?.displayName || user.displayName || 'Buyer';
      const agreementData: Omit<DigitalAgreement, 'id' | 'createdAt' | 'updatedAt'> = {
        offerId: '',
        cropName: cropName.trim(),
        farmerId: target.farmerId,
        farmerName: target.farmName || target.farmerName,
        buyerId: user.uid,
        buyerName: buyerDisplay,
        quantityKg: Number(quantityKg),
        pricePerKg: Number(pricePerKg),
        totalAmount,
        advanceAmount: computedAdvance,
        deliveryDate,
        deliveryLocation: deliveryLocation.trim(),
        terms: terms.trim(),
        farmerAccepted: false,
        buyerAccepted: true,
        status: 'awaiting_signatures',
      };

      const agreementId = await createAgreement(agreementData);

      const paymentId = await createPaymentIntent(user.uid, {
        agreementId,
        farmerId: target.farmerId,
        cropName: cropName.trim(),
        amount: computedAdvance,
        method,
        referenceNote: referenceNote.trim(),
        status: referenceNote.trim() ? 'pending_verification' : 'awaiting_gateway',
      });

      const orderId = await createOrderFromAgreement({
        ...agreementData,
        id: agreementId,
      });

      await createNotification({
        recipientId: target.farmerId,
        title: `New Order & Agreement: ${cropName.trim()}`,
        message: `${buyerDisplay} placed an order for ${quantityKg} kg (₹${totalAmount.toLocaleString('en-IN')}) with ₹${computedAdvance.toLocaleString('en-IN')} advance payment intent. Please review and sign.`,
        category: 'agreement',
        linkPath: '/agreements',
      });

      setDoneIds({ agreementId, paymentId, orderId });
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-agreement-title"
    >
      <div className="bg-white rounded-2xl border border-[#174D32]/20 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-[#174D32] text-white px-6 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileSignature className="w-5 h-5 text-[#E9A23B]" />
              <h2 id="order-agreement-title" className="font-display text-lg font-bold">
                Direct Order, Legal Agreement &amp; Advance Pay
              </h2>
            </div>
            <p className="text-xs text-white/80 mt-0.5">
              Ordering from {target.farmName || target.farmerName} ({target.farmerName})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Farmer visible summary */}
          <div className="bg-[#F5F4EC] border border-[#174D32]/12 rounded-xl p-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#3B4E42]">
            {target.publicAddress && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#174D32]" />
                {target.publicAddress}
              </span>
            )}
            {target.publicPhone && (
              <a
                href={`tel:${target.publicPhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#174D32] hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                {target.publicPhone}
              </a>
            )}
            {!target.publicAddress && (target.district || target.state) && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#174D32]" />
                {[target.district, target.state].filter(Boolean).join(', ')}
              </span>
            )}
          </div>

          {!user ? (
            <div className="p-5 bg-[#F5F4EC] rounded-xl text-center space-y-3">
              <ShieldCheck className="w-8 h-8 text-[#174D32] mx-auto" />
              <h3 className="font-display text-base font-bold text-[#174D32]">Sign in to Place Order</h3>
              <p className="text-xs text-[#55665B]">
                Please sign in with a Buyer account to sign a digital legal agreement and record an advance payment intent.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <Link to="/login" className={primaryBtnCls} onClick={onClose}>
                  Sign In
                </Link>
                <Link to="/register/buyer" className={secondaryBtnCls} onClick={onClose}>
                  Register as Buyer
                </Link>
              </div>
            </div>
          ) : doneIds ? (
            <div className="p-5 bg-[#6EAA45]/10 border border-[#6EAA45]/30 rounded-xl space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#174D32] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#174D32]">
                    Order, Legal Agreement &amp; Advance Intent Created
                  </h3>
                  <p className="text-xs text-[#3B4E42] mt-1 leading-relaxed">
                    Your digital agreement is signed by you and sent to <strong>{target.farmName || target.farmerName}</strong> for counter-signature.
                    Your advance payment of <strong>₹{computedAdvance.toLocaleString('en-IN')}</strong> is recorded honestly as{' '}
                    <strong>{referenceNote.trim() ? 'pending verification' : 'awaiting payment gateway'}</strong> — no money has been charged automatically.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono text-[#3B4E42] bg-white rounded-lg p-3 border border-[#174D32]/10">
                <div>Agreement: {doneIds.agreementId.slice(0, 10)}…</div>
                <div>Payment: {doneIds.paymentId.slice(0, 10)}…</div>
                <div>Order: {doneIds.orderId.slice(0, 10)}…</div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link to="/agreements" className={primaryBtnCls} onClick={onClose}>
                  View Legal Agreements
                </Link>
                <Link to="/payments" className={secondaryBtnCls} onClick={onClose}>
                  View Advance Payment
                </Link>
                <Link to="/orders" className={secondaryBtnCls} onClick={onClose}>
                  Track Order
                </Link>
              </div>
            </div>
          ) : role === 'farmer' ? (
            <div className="p-5 bg-[#E9A23B]/15 border border-[#E9A23B]/40 rounded-xl space-y-3 text-center">
              <h3 className="font-display text-base font-bold text-[#17281E]">Buyer Account Needed</h3>
              <p className="text-xs text-[#3B4E42]">
                You are currently signed in as a Farmer. Only Buyer accounts can place purchase orders with advance payment agreements.
              </p>
              <button type="button" onClick={onClose} className={secondaryBtnCls}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className={labelCls}>Crop Name *</label>
                  <input
                    required
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    placeholder="Red Chilli / Paddy"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Quantity (kg) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(e.target.value)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Price (₹ / kg) *</label>
                  <input
                    required
                    type="number"
                    step="0.5"
                    min="1"
                    value={pricePerKg}
                    onChange={(e) => setPricePerKg(e.target.value)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Expected Delivery / Pickup Date *</label>
                  <input
                    required
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Delivery / Pickup Location *</label>
                  <input
                    required
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Guntur Mandi / Warehouse"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Totals & Advance Payment */}
              <div className="bg-[#F5F4EC] border border-[#174D32]/15 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#174D32] inline-flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4" /> Total Order Value
                  </span>
                  <span className="font-mono text-xl font-bold text-[#174D32] tabular-nums">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#174D32]/10">
                  <div>
                    <label className={labelCls}>Advance % Preset</label>
                    <select
                      value={advancePercent}
                      onChange={(e) => {
                        setAdvancePercent(e.target.value);
                        setCustomAdvance('');
                      }}
                      className={inputCls}
                    >
                      <option value="10">10% Advance</option>
                      <option value="20">20% Advance</option>
                      <option value="30">30% Advance</option>
                      <option value="50">50% Advance</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Advance Amount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      max={totalAmount || undefined}
                      value={customAdvance !== '' ? customAdvance : String(computedAdvance)}
                      onChange={(e) => setCustomAdvance(e.target.value)}
                      className={`${inputCls} tabular-nums font-semibold`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Payment Method</label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value as 'upi' | 'neft' | 'bank_escrow')}
                      className={inputCls}
                    >
                      <option value="upi">UPI</option>
                      <option value="neft">NEFT / RTGS</option>
                      <option value="bank_escrow">Bank Escrow</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>UTR / Payment Reference Note (Optional)</label>
                  <input
                    value={referenceNote}
                    onChange={(e) => setReferenceNote(e.target.value)}
                    placeholder="Leave blank if paying later via gateway/bank transfer"
                    className={inputCls}
                  />
                  <p className="text-[11px] text-[#55665B] mt-1">
                    Note: SMART FARMER records your advance payment intent honestly as &ldquo;Awaiting Gateway&rdquo; or &ldquo;Pending Verification&rdquo; until real bank confirmation.
                  </p>
                </div>
              </div>

              {/* Legal Agreement Terms */}
              <div>
                <label className={labelCls}>Digital Legal Agreement Terms</label>
                <textarea
                  rows={3}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className={inputCls}
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#17281E] cursor-pointer bg-[#174D32]/5 p-3 rounded-lg border border-[#174D32]/15">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#174D32]"
                />
                <span>
                  I accept and digitally sign this legal purchase agreement as the <strong>Buyer</strong>, agreeing to pay{' '}
                  <strong>₹{computedAdvance.toLocaleString('en-IN')}</strong> advance (balance ₹
                  {Math.max(0, totalAmount - computedAdvance).toLocaleString('en-IN')} on delivery).
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button type="button" onClick={onClose} className={secondaryBtnCls}>
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={primaryBtnCls}>
                  {busy ? 'Creating Order & Agreement...' : 'Sign Agreement & Place Order'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
