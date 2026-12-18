import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { cardCls, EmptyState, primaryBtnCls } from '../components/UiHelpers';
import { RoleGuard } from '../components/RoleGuard';
import { useAuth } from '../context/AuthContext';
import { listCrops } from '../firebase/firestoreService';
import type { CropRecord } from '../types';

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function CropCalendarPage() {
  const { user, authReady } = useAuth();
  const [crops, setCrops] = useState<CropRecord[]>([]);

  useEffect(() => {
    if (authReady && user) {
      listCrops(user.uid).then(setCrops).catch(() => {});
    }
  }, [authReady, user?.uid]);

  return (
    <DashboardLayout
      title="Crop Calendar"
      subtitle="Automatic schedule milestones calculated from your crop sowing dates and expected harvest windows."
      actions={
        <Link to="/farmer/crops" className={primaryBtnCls}>
          Add Crop
        </Link>
      }
    >
      <RoleGuard allowed={['farmer']} sectionName="Crop Calendar">
      {crops.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-8 h-8" />}
          title="Your crop calendar is empty"
          description="Add active crops under Crop Management to generate irrigation, fertilizer, scouting, and harvest reminders."
          action={<Link to="/farmer/crops" className={primaryBtnCls}>Go to Crop Management</Link>}
        />
      ) : (
        <div className="space-y-6">
          {crops.map((c) => {
            const milestones = [
              { label: 'Sowing & Basal Dose', date: c.sowingDate, note: 'Confirm soil moisture and seed treatment.' },
              { label: 'First Weeding & Top-Dressing', date: addDays(c.sowingDate, 25), note: 'Apply split Nitrogen dose after weeding.' },
              { label: 'Pest & Disease Scouting', date: addDays(c.sowingDate, 45), note: 'Inspect leaf undersides; install sticky traps.' },
              { label: 'Flowering / Critical Irrigation', date: addDays(c.sowingDate, 65), note: 'Ensure steady root moisture during flowering.' },
              { label: 'Expected Harvest Window', date: c.expectedHarvestDate, note: 'Publish listing on Marketplace 10–14 days prior.' },
            ];
            return (
              <div key={c.id} className={`${cardCls} p-6`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                  <h2 className="font-display text-lg font-bold text-[#174D32]">
                    {c.cropName} {c.variety ? `· ${c.variety}` : ''}
                  </h2>
                  <span className="text-xs text-[#55665B]">{c.areaAcres} acres</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  {milestones.map((m) => (
                    <div key={m.label} className="bg-[#F5F4EC] rounded-lg p-3.5">
                      <p className="font-mono text-xs font-semibold text-[#6EAA45] mb-1 tabular-nums">{m.date}</p>
                      <p className="text-xs font-bold text-[#174D32] mb-1">{m.label}</p>
                      <p className="text-[11px] text-[#55665B] leading-snug">{m.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </RoleGuard>
    </DashboardLayout>
  );
}
