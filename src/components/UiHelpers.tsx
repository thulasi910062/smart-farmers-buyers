import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthNotice({
  title = 'Sign in to manage your farm records',
  message = 'Connect your Google account or verified mobile number to save records securely in Cloud Firestore.',
}: {
  title?: string;
  message?: string;
}) {
  const { user, authReady } = useAuth();
  if (!authReady || user) return null;

  return (
    <div className="bg-white border border-[#174D32]/15 rounded-xl p-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <Lock className="w-5 h-5 text-[#E9A23B] shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display text-sm font-bold text-[#174D32]">{title}</h3>
          <p className="text-sm text-[#55665B] mt-0.5">{message}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          to="/login"
          className="px-4 py-2 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824] whitespace-nowrap"
        >
          Sign In
        </Link>
        <Link
          to="/register/farmer"
          className="px-4 py-2 text-sm font-semibold text-[#174D32] border border-[#174D32]/25 rounded-lg hover:bg-[#174D32]/5 whitespace-nowrap"
        >
          Register
        </Link>
      </div>
    </div>
  );
}

export function StatusText({ label, tone = 'neutral' }: { label: string; tone?: 'green' | 'gold' | 'red' | 'neutral' }) {
  const toneClass =
    tone === 'green'
      ? 'text-[#174D32]'
      : tone === 'gold'
        ? 'text-[#9A630E]'
        : tone === 'red'
          ? 'text-[#B42318]'
          : 'text-[#55665B]';
  return <span className={`text-xs font-semibold ${toneClass}`}>{label}</span>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#174D32]/12 rounded-xl p-10 text-center">
      <div className="w-10 h-10 mx-auto text-[#174D32]/50 mb-3 flex items-center justify-center">
        {icon}
      </div>
      <h3 className="font-display text-base font-bold text-[#174D32] mb-1">{title}</h3>
      <p className="text-sm text-[#55665B] max-w-md mx-auto mb-5">{description}</p>
      {action}
    </div>
  );
}

export const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-white border border-[#174D32]/20 rounded-lg text-[#17281E] placeholder:text-[#55665B]/60 focus:border-[#174D32] focus:ring-2 focus:ring-[#6EAA45]/25 outline-none transition';

export const labelCls = 'block text-xs font-semibold text-[#174D32] mb-1.5';
export const primaryBtnCls =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#174D32] rounded-lg hover:bg-[#103824] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap';
export const secondaryBtnCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#174D32] bg-white border border-[#174D32]/20 rounded-lg hover:bg-[#174D32]/5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap';
export const cardCls = 'bg-white border border-[#174D32]/12 rounded-xl';
