import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';
import { Phone, Mail, LogIn, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { auth } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { formatReadableError } from '../firebase/errors';
import { inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';

export function LoginPage() {
  const { user, role, authReady, signInWithGoogle, signInWithEmail, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'google' | 'phone' | 'email'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [confirmResult, setConfirmResult] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  // If a returning user is already signed in with a role, send them straight to their dashboard
  useEffect(() => {
    if (!authReady || !user || !role) return;
    if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    else if (role === 'buyer') navigate('/buyer/dashboard', { replace: true });
    else navigate('/farmer/dashboard', { replace: true });
  }, [authReady, user, role, navigate]);

  const routeAfterSignIn = async () => {
    const resolved = await refreshProfile();
    if (resolved.loadFailed) {
      setError('Signed in, but could not load your saved profile right now. Please tap Continue again or refresh the page.');
      return;
    }
    if (resolved.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (resolved.role === 'buyer') {
      navigate('/buyer/dashboard', { replace: true });
    } else if (resolved.role === 'farmer') {
      navigate('/farmer/dashboard', { replace: true });
    } else {
      navigate('/register/farmer');
    }
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      await routeAfterSignIn();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInWithEmail(email.trim(), password);
      await routeAfterSignIn();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
        });
      }
      const formatted = phone.startsWith('+') ? phone.trim() : `+91${phone.replace(/\D/g, '')}`;
      const result = await signInWithPhoneNumber(auth, formatted, recaptchaRef.current);
      setConfirmResult(result);
      setInfo(`OTP sent to ${formatted}. Enter the 6-digit code below.`);
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmResult) return;
    setBusy(true);
    setError('');
    try {
      await confirmResult.confirm(otp.trim());
      await routeAfterSignIn();
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-12 lg:py-16">
        <div className="bg-white border border-[#174D32]/15 rounded-2xl p-7 sm:p-9">
          <h1 className="font-display text-2xl font-extrabold text-[#174D32] mb-1">
            Sign in to SMART FARMER
          </h1>
          <p className="text-sm text-[#55665B] mb-6">
            Access your farmer or buyer workspace, saved soil reports, and active trade orders.
          </p>

          <div className="flex items-center gap-1 p-1 bg-[#F5F4EC] rounded-lg mb-6">
            {(['google', 'phone', 'email'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTab(mode);
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer capitalize ${
                  tab === mode ? 'bg-white text-[#174D32] shadow-sm' : 'text-[#55665B] hover:text-[#174D32]'
                }`}
              >
                {mode === 'phone' ? 'Phone OTP' : mode === 'email' ? 'Email' : 'Google'}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3.5 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3.5 text-sm text-[#174D32] bg-[#6EAA45]/10 border border-[#6EAA45]/30 rounded-lg">
              {info}
            </div>
          )}

          {tab === 'google' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={busy}
                className={`${primaryBtnCls} w-full`}
              >
                <LogIn className="w-4 h-4" />
                {busy ? 'Signing in...' : 'Continue with Google'}
              </button>
              <div className="flex items-start gap-2.5 text-xs text-[#55665B] pt-2">
                <ShieldCheck className="w-4 h-4 text-[#6EAA45] shrink-0 mt-0.5" />
                <span>
                  Google Sign-In is ready immediately. New accounts will be guided to complete their Farmer or Buyer profile.
                </span>
              </div>
            </div>
          )}

          {tab === 'phone' && (
            <div className="space-y-4">
              {!confirmResult ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className={labelCls} htmlFor="login-phone">Mobile Number (with country code)</label>
                    <input
                      id="login-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+919876543210"
                      required
                      className={inputCls}
                    />
                  </div>
                  <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
                    <Phone className="w-4 h-4" />
                    {busy ? 'Sending OTP...' : 'Send Verification OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className={labelCls} htmlFor="login-otp">6-Digit OTP Code</label>
                    <input
                      id="login-otp"
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      required
                      className={`${inputCls} font-mono tracking-widest`}
                    />
                  </div>
                  <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
                    {busy ? 'Verifying...' : 'Verify OTP & Sign In'}
                  </button>
                </form>
              )}
              <div id="recaptcha-container" />
              <p className="text-xs text-[#55665B] leading-relaxed">
                Note: For Phone OTP SMS delivery, enable <strong>Phone</strong> in Firebase Console → Authentication → Sign-in method.
              </p>
            </div>
          )}

          {tab === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className={labelCls} htmlFor="login-email">Email Address</label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="login-pass">Password</label>
                <input
                  id="login-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={busy} className={`${primaryBtnCls} w-full`}>
                <Mail className="w-4 h-4" />
                {busy ? 'Signing in...' : 'Sign In with Email'}
              </button>
              <p className="text-xs text-[#55665B]">
                Note: Enable <strong>Email/Password</strong> in Firebase Console → Authentication → Sign-in method if using email login.
              </p>
            </form>
          )}

          <div className="mt-7 pt-6 border-t border-[#174D32]/10 text-sm text-[#55665B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>New to SMART FARMER?</span>
            <div className="flex items-center gap-4 font-semibold text-[#174D32]">
              <Link to="/register/farmer" className="hover:text-[#6EAA45]">Farmer Registration</Link>
              <Link to="/register/buyer" className="hover:text-[#6EAA45]">Buyer Registration</Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
