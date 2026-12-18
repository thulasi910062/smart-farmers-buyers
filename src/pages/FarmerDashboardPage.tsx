import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Mic, ScanLine, ShoppingBag, Sprout, Wallet } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import {
  listCrops,
  listExpenses,
  listLands,
  listMyAgreements,
  listMyOffers,
  listMyOrders,
  listSoilReports,
  respondToOffer,
} from '../firebase/firestoreService';
import type { CropRecord, DigitalAgreement, FarmExpense, LandParcel, SoilReport, TradeOffer, TradeOrder } from '../types';

export function FarmerDashboardPage() {
  const { user, farmerProfile, authReady } = useAuth();
  const [lands, setLands] = useState<LandParcel[]>([]);
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [expenses, setExpenses] = useState<FarmExpense[]>([]);
  const [soilReports, setSoilReports] = useState<SoilReport[]>([]);
  const [offers, setOffers] = useState<TradeOffer[]>([]);
  const [orders, setOrders] = useState<TradeOrder[]>([]);
  const [agreements, setAgreements] = useState<DigitalAgreement[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [l, c, e, s, o, ord, ag] = await Promise.all([
        listLands(user.uid).catch(() => []),
        listCrops(user.uid).catch(() => []),
        listExpenses(user.uid).catch(() => []),
        listSoilReports(user.uid).catch(() => []),
        listMyOffers(user.uid, 'farmer').catch(() => []),
        listMyOrders(user.uid, 'farmer').catch(() => []),
        listMyAgreements(user.uid, 'farmer').catch(() => []),
      ]);
      setLands(l);
      setCrops(c);
      setExpenses(e);
      setSoilReports(s);
      setOffers(o);
      setOrders(ord);
      setAgreements(ag);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady && user) void loadAll();
  }, [authReady, user?.uid]);

  const totalAcres = lands.reduce((sum, l) => sum + (Number(l.acres) || 0), 0);
  const totalExpenses = expenses.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);
  const pendingOffers = offers.filter((o) => o.status === 'pending');

  const handleOfferAction = async (offer: TradeOffer, status: 'accepted' | 'rejected') => {
    if (!offer.id) return;
    await respondToOffer(offer.id, status);
    await loadAll();
  };

  return (
    <DashboardLayout
      title="Farmer Dashboard"
      subtitle={
        farmerProfile
          ? `${farmerProfile.farmName} · ${farmerProfile.district}, ${farmerProfile.state}`
          : 'Manage your land, crops, soil reports, expenses, and direct buyer offers.'
      }
      actions={
        <>
          <Link to="/voice-assistant" className={secondaryBtnCls}>
            <Mic className="w-4 h-4" /> Voice AI
          </Link>
          <Link to="/marketplace" className={primaryBtnCls}>
            <ShoppingBag className="w-4 h-4" /> Post Crop Listing
          </Link>
        </>
      }
    >
      <RoleGuard allowed={['farmer']} sectionName="Farmer Dashboard">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Registered Land</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">
            {totalAcres.toFixed(1)} <span className="text-sm font-sans font-medium text-[#55665B]">acres</span>
          </p>
          <p className="text-xs text-[#55665B] mt-1">{lands.length} plots</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Active Crops</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{crops.length}</p>
          <p className="text-xs text-[#55665B] mt-1">{soilReports.length} soil reports</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Season Expenses</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">
            ₹{totalExpenses.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#55665B] mt-1">{expenses.length} entries</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-[#55665B] mb-1">Trade Activity</p>
          <p className="font-mono text-2xl font-bold text-[#174D32] tabular-nums">{offers.length}</p>
          <p className="text-xs text-[#55665B] mt-1">
            {pendingOffers.length} pending · {agreements.length} agreements · {orders.length} orders
          </p>
        </div>
      </div>

      {/* Quick Action Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Link to="/ai/disease-detection" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <ScanLine className="w-5 h-5 text-[#6EAA45] mb-3" />
          <h3 className="font-display text-base font-bold text-[#174D32] mb-1">Check Crop Health</h3>
          <p className="text-xs text-[#55665B] mb-3">Upload a leaf photo for AI disease detection and organic remedies.</p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#174D32]">
            Open Scanner <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
        <Link to="/farmer/land" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <MapPin className="w-5 h-5 text-[#6EAA45] mb-3" />
          <h3 className="font-display text-base font-bold text-[#174D32] mb-1">Land & Crops</h3>
          <p className="text-xs text-[#55665B] mb-3">Add land parcels, irrigation sources, and weekly crop stages.</p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#174D32]">
            Manage Farm <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
        <Link to="/farmer/expenses" className={`${cardCls} p-5 hover:border-[#6EAA45] transition-colors`}>
          <Wallet className="w-5 h-5 text-[#6EAA45] mb-3" />
          <h3 className="font-display text-base font-bold text-[#174D32] mb-1">Track Expenses</h3>
          <p className="text-xs text-[#55665B] mb-3">Record seeds, fertilizers, labor, and irrigation to plan profit.</p>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#174D32]">
            Open Ledger <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      {/* Buyer Offers & Active Crops */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${cardCls} p-6`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#174D32]">Incoming Buyer Offers</h2>
            <Link to="/agreements" className="text-xs font-semibold text-[#174D32] hover:underline">
              Agreements →
            </Link>
          </div>
          {loading ? (
            <p className="text-sm text-[#55665B]">Loading offers...</p>
          ) : offers.length === 0 ? (
            <p className="text-sm text-[#55665B]">
              No buyer offers yet. Publish a harvest lot on the Marketplace to receive direct inquiries.
            </p>
          ) : (
            <div className="divide-y divide-[#174D32]/10">
              {offers.slice(0, 6).map((offer) => (
                <div key={offer.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#174D32]">
                      {offer.cropName} · <span className="font-mono">₹{offer.pricePerKg}/kg</span>
                    </p>
                    <p className="text-xs text-[#55665B]">
                      {offer.buyerName} · {offer.quantityKg} kg · Total ₹{offer.totalAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {offer.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => handleOfferAction(offer, 'accepted')}
                          className="px-3 py-1.5 text-xs font-semibold bg-[#174D32] text-white rounded-md cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleOfferAction(offer, 'rejected')}
                          className="px-3 py-1.5 text-xs font-semibold border border-[#174D32]/20 text-[#55665B] rounded-md cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <StatusText
                        label={offer.status.toUpperCase()}
                        tone={offer.status === 'accepted' ? 'green' : 'neutral'}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${cardCls} p-6`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#174D32]">Current Crops</h2>
            <Link to="/farmer/crops" className="text-xs font-semibold text-[#174D32] hover:underline">
              Manage all →
            </Link>
          </div>
          {loading ? (
            <p className="text-sm text-[#55665B]">Loading crops...</p>
          ) : crops.length === 0 ? (
            <div className="text-sm text-[#55665B]">
              <Sprout className="w-5 h-5 text-[#6EAA45] mb-2" />
              No active crops recorded yet. Add your first crop to unlock reminders and harvest planning.
            </div>
          ) : (
            <div className="divide-y divide-[#174D32]/10">
              {crops.slice(0, 6).map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#174D32]">{c.cropName}</p>
                    <p className="text-xs text-[#55665B]">
                      {c.areaAcres} acres · Harvest {c.expectedHarvestDate}
                    </p>
                  </div>
                  <StatusText
                    label={c.healthStatus.replace('_', ' ')}
                    tone={c.healthStatus === 'healthy' ? 'green' : c.healthStatus === 'watch' ? 'gold' : 'red'}
                  />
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
