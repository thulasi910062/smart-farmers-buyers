import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { cardCls, primaryBtnCls, secondaryBtnCls } from './UiHelpers';

export function RoleGuard({
  allowed,
  sectionName,
  children,
}: {
  allowed: UserRole[];
  sectionName: string;
  children: React.ReactNode;
}) {
  const { user, role, isAdmin, authReady, profileLoadError, refreshProfile } = useAuth();

  if (!authReady) {
    return (
      <div className={`${cardCls} p-8 max-w-xl text-sm text-[#55665B]`}>
        Verifying account access...
      </div>
    );
  }

  if (user && !role && profileLoadError) {
    return (
      <div className={`${cardCls} p-8 max-w-xl space-y-4`}>
        <Lock className="w-8 h-8 text-[#E9A23B]" />
        <h2 className="font-display text-xl font-bold text-[#174D32]">
          Reconnecting Your Account
        </h2>
        <p className="text-sm text-[#55665B] leading-relaxed">
          You are signed in as <strong>{user.email || 'your account'}</strong>, but we could not fetch your saved role from the database just now.
        </p>
        <button
          type="button"
          onClick={() => void refreshProfile()}
          className={primaryBtnCls}
        >
          Retry Loading Profile
        </button>
      </div>
    );
  }

  if (!user) {
    const isBuyerOnly = allowed.includes('buyer') && !allowed.includes('farmer');
    return (
      <div className={`${cardCls} p-8 max-w-xl space-y-4`}>
        <Lock className="w-8 h-8 text-[#E9A23B]" />
        <h2 className="font-display text-xl font-bold text-[#174D32]">
          {sectionName} is Private
        </h2>
        <p className="text-sm text-[#55665B] leading-relaxed">
          {isBuyerOnly
            ? 'Only registered Buyers can view and use the Buyer Dashboard.'
            : 'Only registered Farmers can view and use the Farmer Dashboard.'}
          {' '}Please sign in with your registered account to continue.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link to="/login" className={primaryBtnCls}>
            Sign In
          </Link>
          <Link
            to={isBuyerOnly ? '/register/buyer' : '/register/farmer'}
            className={secondaryBtnCls}
          >
            {isBuyerOnly ? 'Register as Buyer' : 'Register as Farmer'}
          </Link>
        </div>
      </div>
    );
  }

  const effectiveRole: UserRole | null = isAdmin ? 'admin' : role;
  if (!effectiveRole || !allowed.includes(effectiveRole)) {
    const myDash =
      effectiveRole === 'buyer'
        ? '/buyer/dashboard'
        : effectiveRole === 'admin'
          ? '/admin/dashboard'
          : '/farmer/dashboard';
    const myLabel =
      effectiveRole === 'buyer'
        ? 'Go to Buyer Dashboard'
        : effectiveRole === 'admin'
          ? 'Go to Admin Dashboard'
          : 'Go to Farmer Dashboard';

    return (
      <div className={`${cardCls} p-8 max-w-xl space-y-4`}>
        <ShieldAlert className="w-8 h-8 text-[#B42318]" />
        <h2 className="font-display text-xl font-bold text-[#174D32]">
          Access Restricted to {allowed.map((r) => r.charAt(0).toUpperCase() + r.slice(1)).join(' / ')} Accounts
        </h2>
        <p className="text-sm text-[#55665B] leading-relaxed">
          Your account is signed in as <strong>{effectiveRole || 'unassigned'}</strong>. For privacy and security, the {sectionName} is strictly visible only to its own account role.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link to={myDash} className={primaryBtnCls}>
            {myLabel}
          </Link>
          <Link to="/find-farmers" className={secondaryBtnCls}>
            Browse Public Farmers
          </Link>
          <Link to="/find-buyers" className={secondaryBtnCls}>
            Browse Public Buyers
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
