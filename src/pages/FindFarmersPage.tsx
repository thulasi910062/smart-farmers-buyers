import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSignature, MapPin, Phone, Search, Sprout, Star, Users, Video } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { OrderAgreementModal, type OrderAgreementTarget } from '../components/OrderAgreementModal';
import { cardCls, EmptyState, inputCls, primaryBtnCls, secondaryBtnCls } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { listFarmerProfiles, listReviews, requestVideoCall } from '../firebase/firestoreService';
import type { FarmerProfile, FarmerReview } from '../types';

export function FindFarmersPage() {
  const { user, buyerProfile } = useAuth();
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [reviews, setReviews] = useState<FarmerReview[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [orderTarget, setOrderTarget] = useState<OrderAgreementTarget | null>(null);

  const startLiveCall = async (f: FarmerProfile) => {
    const code = `SF-${f.ownerId.slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    if (user && user.uid !== f.ownerId) {
      await requestVideoCall({
        farmerId: f.ownerId,
        buyerId: user.uid,
        requesterName: buyerProfile?.businessName || user.displayName || 'Buyer',
        cropName: (f.primaryCrops || '').split(',')[0]?.trim() || 'Crop Inspection',
        scheduledFor: new Date().toISOString().slice(0, 16),
        roomCode: code,
        notes: 'Instant live crop inspection started from Find Farmers.',
      }).catch(() => {});
    }
    navigate(`/video-calls?room=${encodeURIComponent(code)}&autojoin=1`);
  };

  useEffect(() => {
    Promise.all([
      listFarmerProfiles(60).catch(() => []),
      listReviews(100).catch(() => []),
    ])
      .then(([f, r]) => {
        setFarmers(f);
        setReviews(r);
      })
      .finally(() => setLoading(false));
  }, []);

  const ratingFor = (farmerId: string) => {
    const list = reviews.filter((r) => r.farmerId === farmerId);
    if (!list.length) return null;
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    return { avg: avg.toFixed(1), count: list.length };
  };

  const filtered = farmers.filter((f) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      f.farmName.toLowerCase().includes(q) ||
      f.displayName.toLowerCase().includes(q) ||
      f.district.toLowerCase().includes(q) ||
      f.state.toLowerCase().includes(q) ||
      (f.village || '').toLowerCase().includes(q) ||
      (f.primaryCrops || '').toLowerCase().includes(q) ||
      (f.publicAddress || '').toLowerCase().includes(q)
    );
  });

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 pb-6 border-b border-[#174D32]/12">
          <h1 className="font-display text-3xl font-extrabold text-[#174D32] mb-2">Find Farmers</h1>
          <p className="text-sm text-[#55665B]">
            Visible to all users: farmer crops, total land size, full address, and phone number. Buyers can place direct orders with a digital legal agreement and advance payment intent.
          </p>
        </div>

        <div className="relative max-w-md mb-8">
          <Search className="w-4 h-4 text-[#55665B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop, district, village, farmer, or farm name..."
            className={`${inputCls} pl-10`}
          />
        </div>

        {loading ? (
          <p className="text-sm text-[#55665B]">Loading farmer directory...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title="No farmer profiles found"
            description="Registered farmers appear here automatically once they complete Farmer Registration."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((f) => {
              const r = ratingFor(f.ownerId);
              const fullAddr = [f.publicAddress, f.village, f.district, f.state].filter(Boolean).join(', ');
              return (
                <div key={f.ownerId} className={`${cardCls} p-6 flex flex-col justify-between gap-4`}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#6EAA45] font-semibold capitalize">{f.farmingMethod} farming</p>
                        <h2 className="font-display text-lg font-bold text-[#174D32]">{f.farmName}</h2>
                        <p className="text-xs text-[#55665B] font-medium">{f.displayName}</p>
                      </div>
                      {r && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E9A23B] shrink-0">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {r.avg} ({r.count})
                        </span>
                      )}
                    </div>

                    <div className="bg-[#F5F4EC] rounded-xl p-3.5 space-y-2 text-xs text-[#17281E]">
                      <div className="flex items-start gap-2">
                        <Sprout className="w-3.5 h-3.5 text-[#174D32] shrink-0 mt-0.5" />
                        <span>
                          <strong>Crops:</strong> {f.primaryCrops || 'Seasonal produce'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-[#174D32] shrink-0" />
                        <span>
                          <strong>Total Land:</strong> <span className="tabular-nums font-semibold">{f.totalAcres}</span> acres
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#174D32] shrink-0 mt-0.5" />
                        <span>
                          <strong>Address:</strong> {fullAddr || `${f.district}, ${f.state}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#174D32] shrink-0" />
                        <span>
                          <strong>Phone:</strong>{' '}
                          {f.publicPhone ? (
                            <a
                              href={`tel:${f.publicPhone.replace(/\s+/g, '')}`}
                              className="font-mono font-semibold text-[#174D32] hover:underline"
                            >
                              {f.publicPhone}
                            </a>
                          ) : (
                            <span className="text-[#55665B]">Not added yet</span>
                          )}
                        </span>
                      </div>
                    </div>

                    {f.bio && <p className="text-xs text-[#55665B] leading-relaxed">{f.bio}</p>}
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOrderTarget({
                          farmerId: f.ownerId,
                          farmerName: f.displayName,
                          farmName: f.farmName,
                          publicPhone: f.publicPhone,
                          publicAddress: fullAddr,
                          district: f.district,
                          state: f.state,
                          defaultCrop: f.primaryCrops,
                        })
                      }
                      className={`${primaryBtnCls} w-full`}
                    >
                      <FileSignature className="w-4 h-4" />
                      Order with Agreement &amp; Advance Pay
                    </button>
                    <button
                      type="button"
                      onClick={() => void startLiveCall(f)}
                      className={`${secondaryBtnCls} w-full`}
                    >
                      <Video className="w-4 h-4" />
                      Live Video Call
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {orderTarget && (
        <OrderAgreementModal target={orderTarget} onClose={() => setOrderTarget(null)} />
      )}
    </PublicLayout>
  );
}
