import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Calendar,
  CloudSun,
  CreditCard,
  FileSignature,
  Home,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Mic,
  Package,
  Scale,
  ScanLine,
  Search,
  Shield,
  ShoppingBag,
  Sprout,
  TestTube2,
  User,
  Users,
  Video,
  Wallet,
  Wheat,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

interface NavGroup {
  title: string;
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export function DashboardLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, role, isAdmin, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const groups: NavGroup[] = [
    {
      title: t('grpWorkspace'),
      items: [
        ...(role === 'farmer'
          ? [
              { to: '/farmer/dashboard', label: t('sbFarmerDash'), icon: LayoutDashboard },
              { to: '/farmer/profile', label: t('sbFarmerProfile'), icon: User },
            ]
          : []),
        ...(role === 'buyer'
          ? [
              { to: '/buyer/dashboard', label: t('sbBuyerDash'), icon: LayoutDashboard },
              { to: '/buyer/profile', label: t('sbBuyerProfile'), icon: User },
            ]
          : []),
        ...(isAdmin
          ? [{ to: '/admin/dashboard', label: t('sbAdminDash'), icon: Shield }]
          : []),
        ...(user
          ? [{ to: '/notifications', label: t('sbNotifications'), icon: Bell }]
          : []),
      ],
    },
    ...(role === 'farmer'
      ? [
          {
            title: t('grpFarmOps'),
            items: [
              { to: '/farmer/land', label: t('sbLand'), icon: MapPin },
              { to: '/farmer/crops', label: t('sbCrops'), icon: Sprout },
              { to: '/farmer/expenses', label: t('sbExpenses'), icon: Wallet },
              { to: '/farmer/calendar', label: t('sbCalendar'), icon: Calendar },
              { to: '/farmer/harvest-planning', label: t('sbHarvest'), icon: Wheat },
            ],
          },
        ]
      : []),
    {
      title: t('grpAiSuite'),
      items: [
        { to: '/ai/guide', label: t('sbGuide'), icon: BookOpen },
        { to: '/ai/soil-analysis', label: t('sbSoil'), icon: TestTube2 },
        { to: '/ai/crop-recommendation', label: t('sbCropRec'), icon: Leaf },
        { to: '/ai/seed-recommendation', label: t('sbSeedRec'), icon: Sprout },
        { to: '/ai/disease-detection', label: t('sbDisease'), icon: ScanLine },
        { to: '/ai/weather-advisory', label: t('sbWeather'), icon: CloudSun },
        { to: '/voice-assistant', label: t('sbVoice'), icon: Mic },
      ],
    },
    {
      title: t('grpTrade'),
      items: [
        { to: '/marketplace', label: t('sbMarket'), icon: ShoppingBag },
        { to: '/find-farmers', label: t('sbFindFarmers'), icon: Users },
        { to: '/find-buyers', label: t('sbFindBuyers'), icon: Search },
        { to: '/buyer-requirements', label: t('sbRequirements'), icon: Package },
        { to: '/price-comparison', label: t('sbPrices'), icon: Scale },
        { to: '/video-calls', label: t('sbVideo'), icon: Video },
        { to: '/agreements', label: t('sbAgreements'), icon: FileSignature },
        { to: '/payments', label: t('sbPayments'), icon: CreditCard },
        { to: '/orders', label: t('sbOrders'), icon: Package },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#174D32] text-[#F5F4EC]">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" className="font-display font-extrabold tracking-tight text-white whitespace-nowrap">
          SMART FARMER
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-white/80 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-[#F5F4EC]/50 uppercase">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#6EAA45] text-white'
                          : 'text-[#F5F4EC]/80 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#F5F4EC]/80 hover:bg-white/10 hover:text-white"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>{t('backHome')}</span>
        </Link>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#E9A23B] hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t('logout')}</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="flex items-center justify-center px-3 py-2 rounded-lg text-sm font-semibold bg-[#E9A23B] text-[#17281E]"
          >
            {t('signIn')}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F4EC] text-[#17281E]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-68 max-w-[85vw] h-full shadow-xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#174D32]/10 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#174D32] hover:bg-[#174D32]/5 rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-[#174D32] truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageSelector compact />
            {user && (
              <span className="hidden sm:inline text-xs font-medium text-[#55665B] truncate max-w-[160px]">
                {user.displayName || user.email || user.phoneNumber}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {(subtitle || actions) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-5 border-b border-[#174D32]/10">
              {subtitle && <p className="text-sm text-[#55665B] max-w-2xl">{subtitle}</p>}
              {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
