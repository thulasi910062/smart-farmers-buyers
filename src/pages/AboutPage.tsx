import { Link } from 'react-router-dom';
import { ShieldCheck, Sprout, Users } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SafeImage } from '../components/SafeImage';
import { MEDIA } from '../data/staticData';

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
          <div className="lg:col-span-6">
            <p className="text-sm font-semibold text-[#6EAA45] mb-2">About SMART FARMER</p>
            <h1 className="font-display text-4xl font-extrabold text-[#174D32] tracking-tight mb-5">
              Building trust between Indian farms and nationwide buyers.
            </h1>
            <p className="text-base text-[#45574C] leading-relaxed mb-4">
              SMART FARMER was designed for real agricultural workflows across India—supporting English, Telugu, Hindi, Tamil, Kannada, and Malayalam with voice control and practical AI tools from soil preparation all the way to harvest sale.
            </p>
            <p className="text-base text-[#45574C] leading-relaxed">
              Instead of guessing fertilizer doses or losing margins to opaque middlemen, farmers track every plot, expense, and soil report in one secure workspace and trade directly through documented digital agreements.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#174D32]/10">
              <SafeImage
                src={MEDIA.trust}
                alt="Direct trust between Indian farmer and produce buyer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="bg-white border border-[#174D32]/12 rounded-xl p-7">
            <Sprout className="w-6 h-6 text-[#6EAA45] mb-4" />
            <h2 className="font-display text-lg font-bold text-[#174D32] mb-2">Farm Smart</h2>
            <p className="text-sm text-[#55665B] leading-relaxed">
              18-stage cultivation playbook, soil lab explainer, crop and seed advisor, leaf disease vision analysis, and weather-aware daily tips.
            </p>
          </div>
          <div className="bg-white border border-[#174D32]/12 rounded-xl p-7">
            <Users className="w-6 h-6 text-[#6EAA45] mb-4" />
            <h2 className="font-display text-lg font-bold text-[#174D32] mb-2">Trade Direct</h2>
            <p className="text-sm text-[#55665B] leading-relaxed">
              Publish harvest quantities, compare local vs nationwide offers with freight math, connect with verified buyers, and track delivery steps.
            </p>
          </div>
          <div className="bg-white border border-[#174D32]/12 rounded-xl p-7">
            <ShieldCheck className="w-6 h-6 text-[#6EAA45] mb-4" />
            <h2 className="font-display text-lg font-bold text-[#174D32] mb-2">Build Trust</h2>
            <p className="text-sm text-[#55665B] leading-relaxed">
              One mobile number per account, isolated private contact records, mutual digital agreement acceptance, and honest status indicators with zero fake claims.
            </p>
          </div>
        </div>

        <div className="bg-[#174D32] text-white rounded-2xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold mb-1">Have questions or partnership inquiries?</h2>
            <p className="text-sm text-[#F5F4EC]/75">Reach out to the SMART FARMER team anytime.</p>
          </div>
          <Link
            to="/contact"
            className="px-5 py-2.5 bg-[#E9A23B] text-[#17281E] text-sm font-semibold rounded-lg hover:bg-[#d8932d] whitespace-nowrap"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
