import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileSignature, Video } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SafeImage } from '../components/SafeImage';
import { OrderAgreementModal } from '../components/OrderAgreementModal';
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { createOffer, getCropListing, requestVideoCall } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { getCropImage } from '../data/staticData';
import type { CropListing } from '../types';

export function CropDetailsPage() {
  const { listingId } = useParams();
  const { user, buyerProfile } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState<CropListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState('500');
  const [price, setPrice] = useState('');
  const [distanceKm, setDistanceKm] = useState('180');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [showAgreementModal, setShowAgreementModal] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    getCropListing(listingId)
      .then((item) => {
        setListing(item);
        if (item) {
          setQty(String(Math.min(item.quantityKg, 500)));
          setPrice(String(item.pricePerKg));
        }
      })
      .finally(() => setLoading(false));
  }, [listingId]);

  const transportEst = Math.round((Number(distanceKm) || 0) * 14);
  const grossTotal = (Number(qty) || 0) * (Number(price) || 0);
  const netToFarmer = grossTotal - transportEst;

  const handleOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !listing?.id) {
      navigate('/login');
      return;
    }
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await createOffer(user.uid, {
        listingId: listing.id,
        cropName: listing.cropName,
        farmerId: listing.farmerId,
        farmerName: listing.farmerName,
        buyerName: buyerProfile?.businessName || user.displayName || 'Buyer',
        quantityKg: Number(qty),
        pricePerKg: Number(price),
        transportEstimate: transportEst,
        totalAmount: grossTotal,
        message,
      });
      setFeedback('Direct offer sent to the farmer and saved in Firestore.');
      setMessage('');
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVideoRequest = async () => {
    if (!user || !listing?.id) {
      navigate('/login');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const code = `SF-${listing.id.slice(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      await requestVideoCall({
        farmerId: listing.farmerId,
        buyerId: user.uid,
        requesterName: buyerProfile?.businessName || user.displayName || 'Buyer',
        cropName: listing.cropName,
        scheduledFor: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        roomCode: code,
        notes: 'Crop quality inspection requested from listing details.',
      });
      setFeedback(`Video inspection request saved (Room ${code}). Opening live video room...`);
      navigate(`/video-calls?room=${encodeURIComponent(code)}&autojoin=1`);
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-[#55665B]">Loading crop listing...</div>
      </PublicLayout>
    );
  }

  if (!listing) {
    return (
      <PublicLayout>
        <div className="max-w-5xl mx-auto px-4 py-16">
          <h1 className="font-display text-2xl font-bold text-[#174D32] mb-2">Listing not found</h1>
          <Link to="/marketplace" className="text-sm font-semibold text-[#174D32] hover:underline">
            ← Back to Marketplace
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#174D32] mb-6 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#174D32]/10">
              <SafeImage
                src={getCropImage(listing.imageKey || listing.category)}
                alt={listing.cropName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className={`${cardCls} p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs text-[#55665B] capitalize">{listing.category} · {listing.district}, {listing.state}</span>
                <StatusText label={`Grade ${listing.qualityGrade}${listing.organic ? ' · Organic' : ''}`} tone="green" />
              </div>
              <h1 className="font-display text-3xl font-extrabold text-[#174D32] mb-2">
                {listing.cropName} {listing.variety ? `· ${listing.variety}` : ''}
              </h1>
              <p className="text-sm text-[#55665B] mb-4">
                Sold by <strong className="text-[#17281E]">{listing.farmerName}</strong> · Expected harvest: <span className="font-mono">{listing.expectedHarvestDate}</span>
              </p>
              <p className="text-sm text-[#3B4E42] leading-relaxed">
                {listing.description || 'Direct harvest lot available for farm-gate pickup or coordinated transport.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <form onSubmit={handleOffer} className={`${cardCls} p-6 space-y-4`}>
              <div className="pb-4 border-b border-[#174D32]/10">
                <span className="text-xs text-[#55665B]">Asking Price</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-bold text-[#174D32] tabular-nums">₹{listing.pricePerKg}</span>
                  <span className="text-sm text-[#55665B]">/ kg · {listing.quantityKg.toLocaleString('en-IN')} kg available</span>
                </div>
              </div>

              {error && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}
              {feedback && <div className="p-3 text-xs text-[#174D32] bg-[#6EAA45]/10 rounded-lg">{feedback}</div>}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Quantity (kg)</label>
                  <input required type="number" min="1" max={listing.quantityKg} value={qty} onChange={(e) => setQty(e.target.value)} className={`${inputCls} tabular-nums`} />
                </div>
                <div>
                  <label className={labelCls}>Offer Price (₹/kg)</label>
                  <input required type="number" step="0.5" min="1" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputCls} tabular-nums`} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Estimated Distance (km) for Transport</label>
                <input type="number" min="0" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} className={`${inputCls} tabular-nums`} />
              </div>

              <div className="bg-[#F5F4EC] rounded-lg p-4 text-xs space-y-1.5">
                <div className="flex justify-between"><span>Gross Lot Value</span><strong className="font-mono tabular-nums">₹{grossTotal.toLocaleString('en-IN')}</strong></div>
                <div className="flex justify-between"><span>Est. Freight (~₹14/km)</span><strong className="font-mono tabular-nums">₹{transportEst.toLocaleString('en-IN')}</strong></div>
                <div className="flex justify-between pt-1.5 border-t border-[#174D32]/10 text-[#174D32]"><span>Est. Net After Freight</span><strong className="font-mono tabular-nums">₹{netToFarmer.toLocaleString('en-IN')}</strong></div>
              </div>

              <div>
                <label className={labelCls}>Message / Pickup Notes</label>
                <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Preferred pickup date, grading notes..." className={inputCls} />
              </div>

              <button type="submit" disabled={busy || user?.uid === listing.farmerId} className={`${primaryBtnCls} w-full`}>
                {user?.uid === listing.farmerId ? 'Your Own Listing' : busy ? 'Sending...' : 'Send Direct Offer'}
              </button>
              <button
                type="button"
                onClick={() => setShowAgreementModal(true)}
                disabled={user?.uid === listing.farmerId}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#E9A23B] text-[#17281E] hover:bg-[#d8932f] disabled:opacity-50 cursor-pointer transition-colors"
              >
                <FileSignature className="w-4 h-4" /> Order with Legal Agreement &amp; Advance Pay
              </button>
              <button type="button" onClick={handleVideoRequest} disabled={busy || user?.uid === listing.farmerId} className={`${secondaryBtnCls} w-full`}>
                <Video className="w-4 h-4" /> Request Video Inspection
              </button>
            </form>
          </div>
        </div>
      </div>

      {showAgreementModal && (
        <OrderAgreementModal
          target={{
            farmerId: listing.farmerId,
            farmerName: listing.farmerName,
            farmName: listing.farmerName,
            district: listing.district,
            state: listing.state,
            defaultCrop: listing.cropName,
            defaultQty: Number(qty) || Math.min(listing.quantityKg, 500),
            defaultPrice: Number(price) || listing.pricePerKg,
            defaultDeliveryDate: listing.expectedHarvestDate,
          }}
          onClose={() => setShowAgreementModal(false)}
        />
      )}
    </PublicLayout>
  );
}
