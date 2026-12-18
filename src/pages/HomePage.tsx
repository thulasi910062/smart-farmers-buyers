import { Link } from 'react-router-dom';
import { ArrowRight, Mic, ScanLine, ShieldCheck, ShoppingBag, Sprout, TestTube2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SafeImage } from '../components/SafeImage';
import { CULTIVATION_STAGES, MEDIA } from '../data/staticData';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { t } = useLanguage();
  const { user, role } = useAuth();

  const dashboardHref =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'buyer'
        ? '/buyer/dashboard'
        : '/farmer/dashboard';
  const dashboardLabel =
    role === 'admin'
      ? 'Open Admin Dashboard'
      : role === 'buyer'
        ? 'Open Buyer Dashboard'
        : 'Open Farmer Dashboard';

  const capabilities = [
    {
      num: '01',
      title: t('cap1Title'),
      desc: t('cap1Desc'),
      to: '/ai/soil-analysis',
      cta: t('cap1Cta'),
      icon: TestTube2,
    },
    {
      num: '02',
      title: t('cap2Title'),
      desc: t('cap2Desc'),
      to: '/ai/disease-detection',
      cta: t('cap2Cta'),
      icon: ScanLine,
    },
    {
      num: '03',
      title: t('cap3Title'),
      desc: t('cap3Desc'),
      to: '/voice-assistant',
      cta: t('cap3Cta'),
      icon: Mic,
    },
    {
      num: '04',
      title: t('cap4Title'),
      desc: t('cap4Desc'),
      to: '/marketplace',
      cta: t('cap4Cta'),
      icon: ShoppingBag,
    },
  ];

  const featuredCrops = [
    {
      title: t('cropCard1'),
      meta: t('cropCard1Meta'),
      img: MEDIA.paddy,
      to: '/marketplace?category=grains',
    },
    {
      title: t('cropCard2'),
      meta: t('cropCard2Meta'),
      img: MEDIA.spices,
      to: '/marketplace?category=spices',
    },
    {
      title: t('cropCard3'),
      meta: t('cropCard3Meta'),
      img: MEDIA.vegetables,
      to: '/marketplace?category=vegetables',
    },
  ];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#6EAA45] mb-3 tracking-wide">
              {t('tagline')}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#174D32] leading-[1.1] mb-5">
              {t('heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-[#45574C] leading-relaxed max-w-xl mb-8">
              {t('heroSubtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {user && role ? (
                <>
                  <Link
                    to={dashboardHref}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824] transition-colors"
                  >
                    {dashboardLabel}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#174D32] bg-white border border-[#174D32]/20 rounded-lg hover:bg-[#174D32]/5 transition-colors"
                  >
                    {t('exploreMarket')}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/register/farmer"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824] transition-colors"
                  >
                    {t('getStartedFarmer')}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/register/buyer"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#174D32] bg-white border border-[#174D32]/20 rounded-lg hover:bg-[#174D32]/5 transition-colors"
                  >
                    {t('getStartedBuyer')}
                  </Link>
                </>
              )}
            </div>
            <div className="mt-8 pt-6 border-t border-[#174D32]/12 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#55665B]">
              <span>{t('heroChip1')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('heroChip2')}</span>
              <span aria-hidden="true">·</span>
              <span>{t('heroChip3')}</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden bg-[#174D32]/10">
              <SafeImage
                src={MEDIA.hero}
                alt="Farmer inspecting healthy green terraced farmland with a tablet"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#103824]/75 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-xs font-medium text-[#E9A23B] mb-1">
                  {t('heroOverlayKicker')}
                </p>
                <p className="font-display text-lg font-bold leading-snug">
                  {t('heroOverlayText')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="bg-white border-y border-[#174D32]/10 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-[#174D32] tracking-tight mb-3">
              {t('sectionAiTitle')}
            </h2>
            <p className="text-base text-[#55665B]">
              {t('heroSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.num}
                  className="bg-[#F5F4EC]/70 border border-[#174D32]/10 rounded-xl p-7 flex flex-col justify-between hover:border-[#6EAA45] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono text-xs font-semibold text-[#6EAA45]">
                        {cap.num}
                      </span>
                      <Icon className="w-5 h-5 text-[#174D32]" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#174D32] mb-2">
                      {cap.title}
                    </h3>
                    <p className="text-sm text-[#45574C] leading-relaxed mb-6">{cap.desc}</p>
                  </div>
                  <Link
                    to={cap.to}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D32] hover:text-[#6EAA45] transition-colors"
                  >
                    {cap.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Marketplace Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#174D32] tracking-tight mb-2">
              {t('sectionMarketTitle')}
            </h2>
            <p className="text-sm text-[#55665B]">
              Compare local mandi vs nationwide direct offers with transport estimates before you sell.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D32] hover:text-[#6EAA45] whitespace-nowrap"
          >
            {t('exploreMarket')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredCrops.map((crop) => (
            <Link
              key={crop.title}
              to={crop.to}
              className="group bg-white border border-[#174D32]/12 rounded-xl overflow-hidden hover:border-[#174D32]/35 transition-colors"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#174D32]/5">
                <SafeImage
                  src={crop.img}
                  alt={crop.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-[#55665B] mb-1">{crop.meta}</p>
                <h3 className="font-display text-lg font-bold text-[#174D32] group-hover:text-[#6EAA45] transition-colors">
                  {crop.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Split Editorial: Soil + Direct Trust */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="bg-white border border-[#174D32]/12 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] overflow-hidden">
              <SafeImage
                src={MEDIA.soil}
                alt="Farmer holding rich fertile dark soil with sprouting green seedling"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#174D32] mb-2">
                  {t('sectionHowTitle')}
                </h3>
                <p className="text-sm text-[#55665B] leading-relaxed mb-5">
                  Walk through all {CULTIVATION_STAGES.length} essential stages from land preparation and soil testing to grading, packaging, and selling with Gemini guidance on every step.
                </p>
              </div>
              <Link
                to="/ai/guide"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D32] hover:text-[#6EAA45]"
              >
                Read the 18-stage guide <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="bg-[#174D32] text-white rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] overflow-hidden">
              <SafeImage
                src={MEDIA.trust}
                alt="Farmer and buyer shaking hands beside fresh harvest crates"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#E9A23B] text-xs font-semibold mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Protected Trade Workflow</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-white mb-2">
                  Video inspection, digital agreements, and clear order milestones
                </h3>
                <p className="text-sm text-[#F5F4EC]/80 leading-relaxed mb-5">
                  Personal phone numbers and addresses remain isolated in private Firebase storage. Only verified mutual acceptance turns an offer into an active harvest order.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/agreements"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#E9A23B] text-[#17281E] rounded-lg hover:bg-[#d8932d] transition-colors"
                >
                  Digital Agreements
                </Link>
                <Link
                  to="/price-comparison"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white border border-white/25 rounded-lg hover:bg-white/10 transition-colors"
                >
                  Price Calculator
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white border border-[#174D32]/15 rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <Sprout className="w-8 h-8 text-[#6EAA45] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#174D32] mb-1">
                {t('ctaReadyTitle')}
              </h2>
              <p className="text-sm text-[#55665B]">
                {t('ctaReadySub')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/voice-assistant"
              className="px-5 py-2.5 text-sm font-semibold text-[#174D32] border border-[#174D32]/20 rounded-lg hover:bg-[#174D32]/5"
            >
              {t('askVoice')}
            </Link>
            <Link
              to={user && role ? dashboardHref : '/register/farmer'}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824]"
            >
              {user && role ? dashboardLabel : t('createAccount')}
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
