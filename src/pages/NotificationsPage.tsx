import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { AuthNotice, cardCls, EmptyState } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import { listNotifications, markNotificationRead } from '../firebase/firestoreService';
import type { AppNotification } from '../types';

export function NotificationsPage() {
  const { user, authReady } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);

  const load = async () => {
    if (!user) return;
    setItems(await listNotifications(user.uid).catch(() => []));
  };

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user?.uid]);

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Real-time trade alerts, new buyer offers, agreement updates, and order reminders."
    >
      <AuthNotice />
      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-8 h-8" />}
          title="You're all caught up"
          description="Alerts for buyer offers, video inspection requests, digital agreements, and deliveries will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`${cardCls} p-5 flex items-start justify-between gap-4 ${
                n.read ? 'opacity-70' : 'border-[#6EAA45]/50'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-[#6EAA45] capitalize mb-0.5">{n.category}</p>
                <h3 className="font-display text-sm font-bold text-[#174D32]">{n.title}</h3>
                <p className="text-xs text-[#55665B] mt-1">{n.message}</p>
                {n.linkPath && (
                  <Link to={n.linkPath} className="inline-block text-xs font-semibold text-[#174D32] hover:underline mt-2">
                    Open details →
                  </Link>
                )}
              </div>
              {!n.read && n.id && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id!).then(load)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#174D32] hover:text-[#6EAA45] cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" /> Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
