import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileSignature, Package, Search, ShoppingBag, Star, Users, Video } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import {
  addFarmerReview,
  listBuyerRequirements,
  listCropListings,
  listFarmerProfiles,
  listMyAgreements,
  listMyOffers,
  listMyOrders,
  listMyVideoCalls,
  listReviews,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type {
  BuyerRequirement,
  CropListing,
  DigitalAgreement,
  FarmerProfile,
  FarmerReview,
  TradeOffer,
  TradeOrder,
  VideoCallRequest,
} from '../types';

export function BuyerDashboardPage() {
  const { user, buyerProfile, authReady } = useAuth();
  const [offers, setOffers] = useState<TradeOffer[]>([]);
  const [agreements, setAgreements] = useState<DigitalAgreement[]>([]);
  const [orders, setOrders] = useState<TradeOrder[]>([]);
  const [calls, setCalls] = useState<VideoCallRequest[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [upcomingListings, setUpcomingListings] = useState<CropListing[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [reviews, setReviews] = useState<FarmerReview[]>([]);

  const [reviewForm, setReviewForm] = useState({
    farmerId: '',
    cropName: '',
    rating: '5',
    comment: '',
  });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');

  const loadBuyerData = () => {
    listCropListings(12)
      .then((list) => {
        const today = new Date().toISOString().slice(0, 10);
        const upcoming = list
          .filter((l) => l.status === 'active' && l.expectedHarvestDate >= today)
          .sort((a, b) => a.expectedHarvestDate.localeCompare(b.expectedHarvestDate))
          .slice(0, 4);
        setUpcomingListings(upcoming.length ? upcoming : list.slice(0, 4));
      })
      .catch(() => {});
    listFarmerProfiles(30).then(setFarmers).catch(() => {});
    listReviews(20).then(setReviews).catch(() => {});

    if (!authReady || !user) return;
    Promise.all([
      listMyOffers(user.uid, 'buyer').catch(() => []),
      listMyAgreements(user.uid, 'buyer').catch(() => []),
      listMyOrders(user.uid, 'buyer').catch(() => []),
      listMyVideoCalls(user.uid, 'buyer').catch(() => []),
      listBuyerRequirements(30).catch(() => []),
    ]).then(([o, ag, ord, c, reqs]) => {
      setOffers(o);
      setAgreements(ag);
      setOrders(ord);
      setCalls(c);
      setRequirements(reqs.filter((r) => r.buyerId === user.uid));
    });
  };

  useEffect(() => {
    loadBuyerData();
  }, [authReady, user?.uid]);

  const purchaseHistory = orders.filter((o) => o.trackingStep === 'delivered');

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const targetFarmer = farmers.find((f) => f.ownerId === reviewForm.farmerId);
    if (!targetFarmer) {
      setReviewErr('Please choose a farmer to review.');
      return;
    }
    setReviewBusy(true);
    setReviewErr('');
    setReviewMsg('');
    try {
      await addFarmerReview(user.uid, {
        farmerId: targetFarmer.ownerId,
        farmerName: targetFarmer.farmName || targetFarmer.displayName,
        buyerName: buyerProfile?.businessName || user.displayName || 'Buyer',
        rating: Number(reviewForm.rating),
        cropName: reviewForm.cropName,
        comment: reviewForm.comment,
      });
      setReviewMsg('Review saved to Cloud Firestore.');
      setReviewForm({ farmerId: '', cropName: '', rating: '5', comment: '' });
      setReviews(await listReviews(20));
    } catch (err) {
      setReviewErr(formatReadableError(err));
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <DashboardLayout
      title="Buyer Dashboard"
      subtitle={
        buyerProfile
          ? `${buyerProfile.businessName} · ${buyerProfile.buyerType} · ${buyerProfile.district}, ${buyerProfile.state}`
          : 'Browse verified farm harvests, manage purchase requirements, negotiate offers, track purchase history, and review farmers.'
      }
      actions={
        <>
          <Link to="/buyer-requirements" className={secondaryBtnCls}>
            Post Requirement
          </Link>
          <Link to="/marketplace" className={primaryBtnCls}>
            <Search className="w-4 h-4" /> Browse Crops
          </Link>
        </>
      }
    >
      <RoleGuard allowed={['buyer']} sectionName="Buyer Dashboard">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Active Requirements</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{requirements.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Offers Sent</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{offers.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Digital Agreements</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{agreements.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Orders / Calls</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">
            {orders.length} / {calls.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Link to="/find-farmers" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <Users className="w-5 h-5 text-[#6EAA45] mb-2" />
          <div className="font-display text-sm font-bold text-[#174D32]">Find Farmers</div>
          <p className="text-xs text-[#55665B] mt-1">Search by district & crop</p>
        </Link>
        <Link to="/video-calls" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <Video className="w-5 h-5 text-[#6EAA45] mb-2" />
          <div className="font-display text-sm font-bold text-[#174D32]">Video Inspections</div>
          <p className="text-xs text-[#55665B] mt-1">Schedule live checks</p>
        </Link>
        <Link to="/agreements" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <FileSignature className="w-5 h-5 text-[#6EAA45] mb-2" />
          <div className="font-display text-sm font-bold text-[#174D32]">Agreements</div>
          <p className="text-xs text-[#55665B] mt-1">Sign & lock pricing</p>
        </Link>
        <Link to="/orders" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <Package className="w-5 h-5 text-[#6EAA45] mb-2" />
          <div className="font-display text-sm font-bold text-[#174D32]">Orders & Delivery</div>
          <p className="text-xs text-[#55665B] mt-1">Track shipment stages</p>
        </Link>
      </div>

      {/* Upcoming Harvest Listings */}
      <div className={`${cardCls} p-6 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-[#174D32] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#6EAA45]" /> Upcoming Harvest Listings
          </h2>
          <Link to="/marketplace?upcoming=1" className="text-xs font-semibold text-[#174D32] hover:underline">
            View all →
          </Link>
        </div>
        {upcomingListings.length === 0 ? (
          <p className="text-sm text-[#55665B]">No upcoming harvests listed yet. Check the Marketplace or post a requirement.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingListings.map((l) => (
              <Link
                key={l.id}
                to={`/marketplace/${l.id}`}
                className="p-4 rounded-xl bg-[#F5F4EC] border border-[#174D32]/10 hover:border-[#6EAA45] transition-colors"
              >
                <p className="text-xs text-[#6EAA45] font-semibold mb-1">Harvest {l.expectedHarvestDate}</p>
                <p className="font-display text-sm font-bold text-[#174D32]">{l.cropName}</p>
                <p className="text-xs text-[#55665B] mt-0.5">{l.district}, {l.state}</p>
                <p className="font-mono text-sm font-bold text-[#174D32] mt-2 tabular-nums">
                  ₹{l.pricePerKg}/kg · {l.quantityKg.toLocaleString('en-IN')} kg
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className={`${cardCls} p-6`}>
          <h2 className="font-display text-lg font-bold text-[#174D32] mb-4">Your Sent Offers</h2>
          {offers.length === 0 ? (
            <div className="text-sm text-[#55665B]">
              <ShoppingBag className="w-5 h-5 text-[#6EAA45] mb-2" />
              No offers sent yet. Open the Marketplace to send direct price offers to farmers.
            </div>
          ) : (
            <div className="divide-y divide-[#174D32]/10">
              {offers.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#174D32]">
                      {o.cropName} · <span className="font-mono">₹{o.pricePerKg}/kg</span>
                    </p>
                    <p className="text-xs text-[#55665B]">
                      Farmer: {o.farmerName} · {o.quantityKg} kg
                    </p>
                  </div>
                  <StatusText
                    label={o.status.toUpperCase()}
                    tone={o.status === 'accepted' ? 'green' : o.status === 'rejected' ? 'red' : 'gold'}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardCls} p-6`}>
          <h2 className="font-display text-lg font-bold text-[#174D32] mb-4">Purchase History</h2>
          {purchaseHistory.length === 0 ? (
            <p className="text-sm text-[#55665B]">
              Completed and delivered orders will appear here as your verified purchase history.
            </p>
          ) : (
            <div className="divide-y divide-[#174D32]/10">
              {purchaseHistory.map((ord) => (
                <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#174D32]">{ord.cropName}</p>
                    <p className="text-xs text-[#55665B]">
                      {ord.farmerName} · {ord.quantityKg} kg · ₹{ord.totalAmount.toLocaleString('en-IN')} · {ord.deliveryDate}
                    </p>
                  </div>
                  <StatusText label="DELIVERED" tone="green" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Farmer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmitReview} className={`lg:col-span-5 ${cardCls} p-6 space-y-4`}>
          <h2 className="font-display text-lg font-bold text-[#174D32] flex items-center gap-2">
            <Star className="w-5 h-5 text-[#E9A23B]" /> Write a Farmer Review
          </h2>
          {reviewErr && <div className="p-3 text-xs text-[#B42318] bg-[#FEF3F2] rounded-lg">{reviewErr}</div>}
          {reviewMsg && <div className="p-3 text-xs text-[#174D32] bg-[#6EAA45]/10 rounded-lg">{reviewMsg}</div>}
          <div>
            <label className={labelCls}>Select Farmer</label>
            <select
              required
              value={reviewForm.farmerId}
              onChange={(e) => setReviewForm({ ...reviewForm, farmerId: e.target.value })}
              className={inputCls}
            >
              <option value="">Choose a farmer...</option>
              {farmers.map((f) => (
                <option key={f.ownerId} value={f.ownerId}>
                  {f.farmName} ({f.district})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Crop Purchased</label>
              <input
                value={reviewForm.cropName}
                onChange={(e) => setReviewForm({ ...reviewForm, cropName: e.target.value })}
                placeholder="Red Chilli"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Rating (1 to 5)</label>
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                className={inputCls}
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Good</option>
                <option value="3">3 - Average</option>
                <option value="2">2 - Below Average</option>
                <option value="1">1 - Poor</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Your Review</label>
            <textarea
              required
              rows={2}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              placeholder="Share feedback on crop quality, packing, and timeliness..."
              className={inputCls}
            />
          </div>
          <button type="submit" disabled={reviewBusy || !user} className={primaryBtnCls}>
            {reviewBusy ? 'Saving...' : 'Post Review'}
          </button>
        </form>

        <div className={`lg:col-span-7 ${cardCls} p-6`}>
          <h2 className="font-display text-lg font-bold text-[#174D32] mb-4">Community Farmer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#55665B]">No reviews submitted yet. Share honest feedback after your harvest delivery.</p>
          ) : (
            <div className="divide-y divide-[#174D32]/10">
              {reviews.map((r) => (
                <div key={r.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-bold text-[#174D32]">
                      {r.farmerName} {r.cropName ? `· ${r.cropName}` : ''}
                    </p>
                    <span className="font-mono text-xs font-bold text-[#E9A23B]">
                      {r.rating}/5 ★
                    </span>
                  </div>
                  <p className="text-xs text-[#3B4E42] leading-relaxed">{r.comment}</p>
                  <p className="text-[11px] text-[#55665B] mt-1">By {r.buyerName}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
}
