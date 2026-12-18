import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, role } = useAuth();
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const dashboardHref =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'buyer'
        ? '/buyer/dashboard'
        : '/farmer/dashboard';

  const navLinks = [
    { to: '/marketplace', label: t('navMarketplace') },
    { to: '/ai/guide', label: t('navGuide') },
    { to: '/price-comparison', label: t('navPrices') },
    { to: '/voice-assistant', label: t('navVoice') },
    { to: '/about', label: t('navAbout') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F4EC] text-[#17281E]">
      <header className="sticky top-0 z-40 bg-[#F5F4EC]/95 backdrop-blur-sm border-b border-[#174D32]/10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#174D32] whitespace-nowrap shrink-0"
          >
            SMART FARMER
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#3B4E42]">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#174D32] border-[#6EAA45]'
                      : 'border-transparent hover:text-[#174D32]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: 6-language selector + 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block">
              <LanguageSelector compact />
            </div>
            <Link
              to={user ? dashboardHref : '/login'}
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? t('dashboard') : t('signIn')}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 text-[#174D32] rounded-lg hover:bg-[#174D32]/5 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#174D32]/10 bg-white px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#17281E] border-b border-[#174D32]/5"
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/contact"
              onClick={() => setMenuOpen(false)}
              className="block py-2.5 text-sm font-medium text-[#17281E] border-b border-[#174D32]/5"
            >
              {t('navContact')}
            </Link>
            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <LanguageSelector />
              <Link
                to={user ? dashboardHref : '/login'}
                onClick={() => setMenuOpen(false)}
                className="text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#174D32] rounded-lg"
              >
                {user ? t('dashboard') : t('signIn')}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#174D32] text-[#F5F4EC] no-print mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <div className="font-display text-xl font-extrabold tracking-tight text-white mb-2">
              SMART FARMER
            </div>
            <p className="text-sm text-[#F5F4EC]/75 leading-relaxed mb-4">
              {t('tagline')}
            </p>
            <div className="bg-white/95 inline-block px-2 py-1 rounded-lg">
              <LanguageSelector compact />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t('footerCultivation')}</h3>
            <ul className="space-y-2 text-sm text-[#F5F4EC]/75">
              <li><Link to="/ai/guide" className="hover:text-white">{t('sbGuide')}</Link></li>
              <li><Link to="/ai/soil-analysis" className="hover:text-white">{t('sbSoil')}</Link></li>
              <li><Link to="/ai/crop-recommendation" className="hover:text-white">{t('sbCropRec')}</Link></li>
              <li><Link to="/ai/seed-recommendation" className="hover:text-white">{t('sbSeedRec')}</Link></li>
              <li><Link to="/ai/disease-detection" className="hover:text-white">{t('sbDisease')}</Link></li>
              <li><Link to="/ai/weather-advisory" className="hover:text-white">{t('sbWeather')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t('footerTrade')}</h3>
            <ul className="space-y-2 text-sm text-[#F5F4EC]/75">
              <li><Link to="/marketplace" className="hover:text-white">{t('sbMarket')}</Link></li>
              <li><Link to="/find-farmers" className="hover:text-white">{t('sbFindFarmers')}</Link></li>
              <li><Link to="/find-buyers" className="hover:text-white">{t('sbFindBuyers')}</Link></li>
              <li><Link to="/buyer-requirements" className="hover:text-white">{t('sbRequirements')}</Link></li>
              <li><Link to="/price-comparison" className="hover:text-white">{t('sbPrices')}</Link></li>
              <li><Link to="/agreements" className="hover:text-white">{t('sbAgreements')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t('footerAccount')}</h3>
            <ul className="space-y-2 text-sm text-[#F5F4EC]/75">
              <li><Link to="/register/farmer" className="hover:text-white">{t('getStartedFarmer')}</Link></li>
              <li><Link to="/register/buyer" className="hover:text-white">{t('getStartedBuyer')}</Link></li>
              <li><Link to="/voice-assistant" className="hover:text-white">{t('sbVoice')}</Link></li>
              <li><Link to="/about" className="hover:text-white">{t('navAbout')}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{t('navContact')}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#F5F4EC]/60">
            <span>© {new Date().getFullYear()} SMART FARMER.</span>
            <span>{t('tagline')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
