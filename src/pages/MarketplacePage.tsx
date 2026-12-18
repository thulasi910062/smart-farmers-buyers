import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SafeImage } from '../components/SafeImage';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { addCropListing, listCropListings, removeListing } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { getCropImage, INDIAN_STATES } from '../data/staticData';
import type { CropListing, ListingCategory } from '../types';

const CATEGORIES: ListingCategory[] = [
  'grains',
  'vegetables',
  'spices',
  'fruits',
  'pulses',
  'oilseeds',
  'commercial',
];

export function MarketplacePage() {
  const { user, farmerProfile } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [listings, setListings] = useState<CropListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState<string>(() => searchParams.get('category') || 'all');
  const [upcomingOnly, setUpcomingOnly] = useState<boolean>(() => searchParams.get('upcoming') === '1');
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    const cat = searchParams.get('category');
    const up = searchParams.get('upcoming');
    if (q !== null) setSearch(q);
    if (cat !== null) setCategory(cat || 'all');
    if (up !== null) setUpcomingOnly(up === '1');
  }, [searchParams]);

  const [form, setForm] = useState({
    cropName: '',
    variety: '',
    category: 'grains' as ListingCategory,
    quantityKg: '1000',
    pricePerKg: '28',
    district: farmerProfile?.district || 'Guntur',
    state: farmerProfile?.state || 'Andhra Pradesh',
    expectedHarvestDate: new Date().toISOString().slice(0, 10),
    qualityGrade: 'A' as 'A+' | 'A' | 'B',
    organic: false,
    imageKey: 'paddy',
    description: '',
  });

  const loadListings = async () => {
    setLoading(true);
    try {
      setListings(await listCropListings(60));
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadListings();
  }, []);

  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const items = listings.filter((l) => {
      const catOk = category === 'all' || l.category === category;
      const upOk = !upcomingOnly || l.expectedHarvestDate >= today;
      const q = search.trim().toLowerCase();
      const qOk =
        !q ||
        l.cropName.toLowerCase().includes(q) ||
        l.district.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.farmerName.toLowerCase().includes(q);
      return catOk && upOk && qOk;
    });
    return upcomingOnly
      ? [...items].sort((a, b) => a.expectedHarvestDate.localeCompare(b.expectedHarvestDate))
      : items;
  }, [listings, category, search, upcomingOnly]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await addCropListing(user.uid, {
        farmerName: farmerProfile?.farmName || farmerProfile?.displayName || user.displayName || 'SMART FARMER Member',
        cropName: form.cropName,
        variety: form.variety,
        category: form.category,
        quantityKg: Number(form.quantityKg),
        pricePerKg: Number(form.pricePerKg),
        district: form.district,
        state: form.state,
        expectedHarvestDate: form.expectedHarvestDate,
        qualityGrade: form.qualityGrade,
        organic: form.organic,
        imageKey: form.imageKey,
        description: form.description,
        status: 'active',
      });
      setShowCreate(false);
      setForm({ ...form, cropName: '', variety: '', description: '' });
      await loadListings();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#174D32]/12">
          <div>
            <p className="text-xs font-semibold text-[#6EAA45] mb-1">Direct Farm-to-Buyer Marketplace</p>
            <h1 className="font-display text-3xl font-extrabold text-[#174D32]">{t('sbMarket')}</h1>
            <p className="text-sm text-[#55665B] mt-1">
              {t('sectionMarketTitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/buyer-requirements" className={secondaryBtnCls}>
              {t('sbRequirements')}
            </Link>
            {user ? (
              <button type="button" onClick={() => setShowCreate((p) => !p)} className={primaryBtnCls}>
                <Plus className="w-4 h-4" /> {t('postListing')}
              </button>
            ) : (
              <Link to="/login" className={primaryBtnCls}>
                {t('signIn')}
              </Link>
            )}
          </div>
        </div>

        {error && <div className="mb-5 p-3.5 text-sm text-[#B42318] bg-[#FEF3F2] rounded-lg">{error}</div>}

        {showCreate && user && (
          <form onSubmit={handleCreate} className={`${cardCls} p-6 mb-8 space-y-4`}>
            <h2 className="font-display text-lg font-bold text-[#174D32]">Publish Harvest Listing</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>Crop Name *</label>
                <input required value={form.cropName} onChange={(e) => setForm({ ...form, cropName: e.target.value })} placeholder="Red Chilli" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Variety</label>
                <input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} placeholder="Teja" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ListingCategory, imageKey: e.target.value })} className={inputCls}>
                  {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Photo Theme</label>
                <select value={form.imageKey} onChange={(e) => setForm({ ...form, imageKey: e.target.value })} className={inputCls}>
                  <option value="paddy">Paddy / Grains</option>
                  <option value="spices">Chillies / Turmeric</option>
                  <option value="vegetables">Tomato / Vegetables</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Quantity (kg) *</label>
                <input required type="number" min="1" value={form.quantityKg} onChange={(e) => setForm({ ...form, quantityKg: e.target.value })} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Price (₹ / kg) *</label>
                <input required type="number" step="0.5" min="1" value={form.pricePerKg} onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>District *</label>
                <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>State *</label>
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls}>
                  {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Expected Harvest Date *</label>
                <input required type="date" value={form.expectedHarvestDate} onChange={(e) => setForm({ ...form, expectedHarvestDate: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Quality Grade</label>
                <select value={form.qualityGrade} onChange={(e) => setForm({ ...form, qualityGrade: e.target.value as 'A+' | 'A' | 'B' })} className={inputCls}>
                  <option value="A+">Grade A+</option>
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-[#174D32] font-medium cursor-pointer">
                  <input type="checkbox" checked={form.organic} onChange={(e) => setForm({ ...form, organic: e.target.checked })} className="w-4 h-4 accent-[#174D32]" />
                  Organic / Natural Grown
                </label>
              </div>
            </div>
            <div>
              <label className={labelCls}>Lot Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Moisture level, packaging (crates/gunny bags), pickup availability..." className={inputCls} />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? 'Publishing...' : 'Publish Listing'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className={secondaryBtnCls}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8 items-stretch md:items-center justify-between">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-[#55665B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className={`${inputCls} pl-10`}
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-white border border-[#174D32]/12 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                category === 'all' ? 'bg-[#174D32] text-white' : 'text-[#55665B]'
              }`}
            >
              {t('all')}
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize whitespace-nowrap cursor-pointer ${
                  category === c ? 'bg-[#174D32] text-white' : 'text-[#55665B]'
                }`}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setUpcomingOnly((v) => !v)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                upcomingOnly ? 'bg-[#E9A23B] text-[#17281E]' : 'text-[#55665B]'
              }`}
            >
              Upcoming Harvests
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#55665B] py-12 text-center">Loading marketplace listings...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-8 h-8" />}
            title="No crop listings published yet"
            description="Sign in as a farmer and click 'Post Crop Listing' to publish your real harvest lot directly to Cloud Firestore."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <div key={item.id} className={`${cardCls} overflow-hidden flex flex-col`}>
                <Link to={`/marketplace/${item.id}`} className="aspect-[4/3] overflow-hidden block bg-[#174D32]/5">
                  <SafeImage
                    src={getCropImage(item.imageKey || item.category)}
                    alt={item.cropName}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                  />
                </Link>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#55665B] mb-1">
                      <span>{item.district}, {item.state}</span>
                      <StatusText label={`Grade ${item.qualityGrade}${item.organic ? ' · Organic' : ''}`} tone="green" />
                    </div>
                    <Link to={`/marketplace/${item.id}`} className="font-display text-lg font-bold text-[#174D32] hover:text-[#6EAA45]">
                      {item.cropName} {item.variety ? `· ${item.variety}` : ''}
                    </Link>
                    <p className="text-xs text-[#55665B] mt-1">
                      Farm: {item.farmerName} · Harvest {item.expectedHarvestDate}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#174D32]/10 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-lg font-bold text-[#174D32] tabular-nums">
                        ₹{item.pricePerKg}
                      </span>
                      <span className="text-xs text-[#55665B]"> / kg · {item.quantityKg.toLocaleString('en-IN')} kg</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {user && user.uid === item.farmerId && item.id && (
                        <button
                          type="button"
                          onClick={() => removeListing(item.id!).then(loadListings)}
                          className="p-1.5 text-[#55665B] hover:text-[#B42318] cursor-pointer"
                          aria-label="Delete listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <Link
                        to={`/marketplace/${item.id}`}
                        className="text-xs font-semibold text-[#174D32] hover:text-[#6EAA45]"
                      >
                        Details →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
