import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { submitContactMessage } from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import { inputCls, labelCls, primaryBtnCls } from '../components/UiHelpers';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await submitContactMessage(form);
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#174D32] mb-3">
                Contact Us
              </h1>
              <p className="text-sm text-[#55665B] leading-relaxed">
                Questions about onboarding your farm, connecting FPOs, buyer verification, or Firebase/AI setup? Send our team a message directly.
              </p>
            </div>
            <div className="space-y-4 pt-2 text-sm text-[#3B4E42]">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#6EAA45] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#174D32]">Support Desk</div>
                  <div className="text-[#55665B]">Saved securely in Admin Dashboard inbox</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#6EAA45] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#174D32]">Languages Supported</div>
                  <div className="text-[#55665B]">English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ, മലയാളം</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#6EAA45] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#174D32]">Regional Focus</div>
                  <div className="text-[#55665B]">Andhra Pradesh, Telangana & Pan-India</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#174D32]/15 rounded-2xl p-7 sm:p-9">
            {sent ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-[#6EAA45] mx-auto mb-3" />
                <h2 className="font-display text-xl font-bold text-[#174D32] mb-2">
                  Message received
                </h2>
                <p className="text-sm text-[#55665B] mb-6">
                  Your inquiry has been saved securely to Cloud Firestore for our admin team to review.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className={primaryBtnCls}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 text-sm text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Your Name *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Mobile Number</label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Subject *</label>
                  <input
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Farmer onboarding / Buyer verification / AI support"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Message *</label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <button type="submit" disabled={busy} className={primaryBtnCls}>
                  {busy ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
