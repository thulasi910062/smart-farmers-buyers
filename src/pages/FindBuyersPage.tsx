import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Phone, Search, ShoppingBag, User, Video } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { cardCls, EmptyState, inputCls, secondaryBtnCls } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { listBuyerProfiles, requestVideoCall } from '../firebase/firestoreService';
import type { BuyerProfile } from '../types';

const BUYER_TYPES = ['all', 'wholesaler', 'retailer', 'processor', 'exporter', 'fpo', 'household'] as const;

export function FindBuyersPage() {
  const { user, farmerProfile } = useAuth();
  const navigate = useNavigate();
  const [buyers, setBuyers] = useState<BuyerProfile[]>([]);
  const [search, setSearch] = useState('');
  const [buyerType, setBuyerType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const startLiveCall = async (b: BuyerProfile) => {
    const code = `SF-${b.ownerId.slice(0, 4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    if (user && user.uid !== b.ownerId) {
      await requestVideoCall({
        farmerId: user.uid,
        buyerId: b.ownerId,
        requesterName: farmerProfile?.farmName || user.displayName || 'Farmer',
        cropName: (b.preferredCrops || '').split(',')[0]?.trim() || 'Harvest Discussion',
        scheduledFor: new Date().toISOString().slice(0, 16),
        roomCode: code,
        notes: 'Instant live video call started from Find Buyers.',
      }).catch(() => {});
    }
    navigate(`/video-calls?room=${encodeURIComponent(code)}&autojoin=1`);
  };

  useEffect(() => {
    listBuyerProfiles(60)
      .then(setBuyers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = buyers.filter((b) => {
    const typeOk = buyerType === 'all' || b.buyerType === buyerType;
    const q = search.trim().toLowerCase();
    const qOk =
      !q ||
      b.businessName.toLowerCase().includes(q) ||
      b.displayName.toLowerCase().includes(q) ||
      b.district.toLowerCase().includes(q) ||
      b.state.toLowerCase().includes(q) ||
      (b.preferredCrops || '').toLowerCase().includes(q) ||
      (b.publicAddress || '').toLowerCase().includes(q);
    return typeOk && qOk;
  });

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 pb-6 border-b border-[#174D32]/12">
          <h1 className="font-display text-3xl font-extrabold text-[#174D32] mb-2">Find Buyers</h1>
          <p className="text-sm text-[#55665B]">
            Visible to all users: buyer name, business, full address, and phone number. Connect directly with wholesalers, processors, FPOs, retailers, and exporters.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between mb-8">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-[#55665B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search buyer name, business, crop, or city..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {BUYER_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBuyerType(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  buyerType === t
                    ? 'bg-[#174D32] text-white'
                    : 'bg-white text-[#174D32] border border-[#174D32]/15 hover:bg-[#F5F4EC]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#55665B]">Loading buyer directory...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-8 h-8" />}
            title="No buyer profiles found"
            description="Registered buyers appear here automatically once they complete Buyer Registration."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((b) => {
              const fullAddr = [b.publicAddress, b.district, b.state].filter(Boolean).join(', ');
              return (
                <div key={b.ownerId} className={`${cardCls} p-6 space-y-3`}>
                  <div>
                    <p className="text-xs text-[#E9A23B] font-semibold capitalize">{b.buyerType}</p>
                    <h2 className="font-display text-lg font-bold text-[#174D32]">{b.businessName}</h2>
                    <p className="text-xs text-[#55665B] inline-flex items-center gap-1 mt-0.5 font-medium">
                      <User className="w-3.5 h-3.5 text-[#174D32]" />
                      {b.displayName}
                    </p>
                  </div>

                  <div className="bg-[#F5F4EC] rounded-xl p-3.5 space-y-2 text-xs text-[#17281E]">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#174D32] shrink-0 mt-0.5" />
                      <span>
                        <strong>Address:</strong> {fullAddr || `${b.district}, ${b.state}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#174D32] shrink-0" />
                      <span>
                        <strong>Phone:</strong>{' '}
                        {b.publicPhone ? (
                          <a
                            href={`tel:${b.publicPhone.replace(/\s+/g, '')}`}
                            className="font-mono font-semibold text-[#174D32] hover:underline"
                          >
                            {b.publicPhone}
                          </a>
                        ) : (
                          <span className="text-[#55665B]">Not added yet</span>
                        )}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-[#174D32]/10">
                      <strong>Buying:</strong> {b.preferredCrops || 'Multiple crops'}
                    </div>
                  </div>

                  {b.purchasePurpose && <p className="text-xs text-[#55665B]">{b.purchasePurpose}</p>}
                  {b.bio && <p className="text-xs text-[#55665B] leading-relaxed">{b.bio}</p>}
                  <button
                    type="button"
                    onClick={() => void startLiveCall(b)}
                    className={`${secondaryBtnCls} w-full`}
                  >
                    <Video className="w-4 h-4" />
                    Live Video Call
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
