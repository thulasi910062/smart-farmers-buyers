import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Info, Plus, Video } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { LiveVideoRoom } from '../components/LiveVideoRoom';
import { cardCls, EmptyState, inputCls, labelCls, primaryBtnCls, secondaryBtnCls, StatusText } from '../components/UiHelpers';
import { useAuth } from '../context/AuthContext';
import {
  listBuyerProfiles,
  listFarmerProfiles,
  listMyVideoCalls,
  requestVideoCall,
  updateVideoCallStatus,
} from '../firebase/firestoreService';
import { formatReadableError } from '../firebase/errors';
import type { BuyerProfile, FarmerProfile, VideoCallRequest } from '../types';

function makeRoomCode(prefix = 'SF'): string {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${rand}-${num}`;
}

export function VideoCallsPage() {
  const { user, role, farmerProfile, buyerProfile, authReady } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [calls, setCalls] = useState<VideoCallRequest[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [buyers, setBuyers] = useState<BuyerProfile[]>([]);

  // Active live WebRTC video room
  const [activeRoom, setActiveRoom] = useState<{ roomCode: string; cropName?: string; callId?: string } | null>(null);

  // Instant join / create inputs
  const [joinCode, setJoinCode] = useState(() => searchParams.get('room') || '');
  const [instantCrop, setInstantCrop] = useState('');

  // Schedule new request form
  const [showSchedule, setShowSchedule] = useState(false);
  const [partnerId, setPartnerId] = useState('');
  const [cropName, setCropName] = useState('');
  const [scheduledFor, setScheduledFor] = useState(() => new Date(Date.now() + 3600000).toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const displayName =
    farmerProfile?.farmName ||
    buyerProfile?.businessName ||
    farmerProfile?.displayName ||
    buyerProfile?.displayName ||
    user?.displayName ||
    'Guest User';

  const load = async () => {
    if (!user) return;
    setCalls(await listMyVideoCalls(user.uid, role || 'farmer').catch(() => []));
  };

  useEffect(() => {
    if (authReady && user) {
      void load();
      if (role === 'farmer') {
        listBuyerProfiles(40).then(setBuyers).catch(() => {});
      } else {
        listFarmerProfiles(40).then(setFarmers).catch(() => {});
      }
    }
  }, [authReady, user?.uid, role]);

  // Deep-link auto-join via ?room=SF-...&autojoin=1
  useEffect(() => {
    const room = searchParams.get('room');
    const autojoin = searchParams.get('autojoin');
    if (room && autojoin === '1') {
      const cleaned = room.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (cleaned) {
        setActiveRoom({ roomCode: cleaned });
      }
    }
  }, [searchParams]);

  const enterRoom = (roomCode: string, crop?: string, callId?: string) => {
    const cleaned = roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleaned) {
      setError('Please enter a valid room code (for example SF-ABCD-123).');
      return;
    }
    setError('');
    setNotice('');
    setActiveRoom({ roomCode: cleaned, cropName: crop, callId });
    setSearchParams({ room: cleaned });
  };

  const handleStartInstant = () => {
    const code = makeRoomCode('SF');
    enterRoom(code, instantCrop.trim() || 'Instant Crop Inspection');
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    enterRoom(joinCode, instantCrop.trim() || undefined);
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in first to schedule and save video call requests.');
      return;
    }
    if (!partnerId) {
      setError('Please select a farmer or buyer from the list.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const code = makeRoomCode('SF');
      const isFarmer = role === 'farmer';
      const callId = await requestVideoCall({
        farmerId: isFarmer ? user.uid : partnerId,
        buyerId: isFarmer ? partnerId : user.uid,
        requesterName: displayName,
        cropName: cropName.trim() || 'Crop Inspection',
        scheduledFor,
        roomCode: code,
        notes: notes.trim(),
      });
      setShowSchedule(false);
      setCropName('');
      setNotes('');
      await load();
      setNotice(`Scheduled video call room ${code}. Click "Join Live Call" anytime to start.`);
      if (callId) {
        enterRoom(code, cropName.trim() || 'Crop Inspection', callId);
      }
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = () => {
    setActiveRoom(null);
    setSearchParams({});
  };

  return (
    <DashboardLayout
      title="Live Video Calling & Crop Inspection"
      subtitle="Start or join real-time camera & microphone video calls with farmers and buyers using room codes or invite links."
      actions={
        user && !activeRoom ? (
          <button
            type="button"
            onClick={() => setShowSchedule((v) => !v)}
            className={primaryBtnCls}
          >
            <Plus className="w-4 h-4" />
            {showSchedule ? 'Hide Schedule Form' : 'Schedule Call Request'}
          </button>
        ) : undefined
      }
    >
      {/* Active Live WebRTC Video Call Room */}
      {activeRoom ? (
        <div className="mb-8 space-y-4">
          <LiveVideoRoom
            roomCode={activeRoom.roomCode}
            cropName={activeRoom.cropName}
            userName={displayName}
            userRole={role || 'guest'}
            onLeave={handleLeave}
          />
          {activeRoom.callId && (
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (activeRoom.callId) {
                    await updateVideoCallStatus(activeRoom.callId, 'completed').catch(() => {});
                    await load();
                  }
                  handleLeave();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#174D32] text-white rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                End &amp; Mark Inspection Completed
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Instant Live Video Call Launcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
            <div className={`lg:col-span-6 ${cardCls} p-6 flex flex-col justify-between gap-4`}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Video className="w-5 h-5 text-[#6EAA45]" />
                  <h2 className="font-display text-lg font-bold text-[#174D32]">Start Instant Live Video Call</h2>
                </div>
                <p className="text-xs text-[#55665B] leading-relaxed">
                  Opens your camera and microphone immediately, creates a private room code, and lets you share an invite link so the other farmer or buyer joins live.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={instantCrop}
                  onChange={(e) => setInstantCrop(e.target.value)}
                  placeholder="Crop or topic (e.g. Red Chilli lot)"
                  className={`${inputCls} flex-1`}
                />
                <button type="button" onClick={handleStartInstant} className={primaryBtnCls}>
                  <Video className="w-4 h-4" /> Start Live Call
                </button>
              </div>
            </div>

            <form onSubmit={handleJoinSubmit} className={`lg:col-span-6 ${cardCls} p-6 flex flex-col justify-between gap-4`}>
              <div>
                <h2 className="font-display text-lg font-bold text-[#174D32] mb-1">Join with Room Code</h2>
                <p className="text-xs text-[#55665B] leading-relaxed">
                  Received a code like <span className="font-mono font-semibold text-[#174D32]">SF-ABCD-123</span> from a farmer or buyer? Enter it below to join live.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter room code (SF-XXXX-XXX)"
                  className={`${inputCls} font-mono uppercase flex-1`}
                />
                <button type="submit" className={secondaryBtnCls}>
                  Join Live Room
                </button>
              </div>
            </form>
          </div>

          <div className="mb-6 p-4 bg-white border border-[#6EAA45]/40 rounded-xl flex items-start gap-3">
            <Info className="w-5 h-5 text-[#6EAA45] shrink-0 mt-0.5" />
            <div className="text-xs text-[#45574C] leading-relaxed">
              <strong className="text-[#174D32]">Live Calls Enabled:</strong> Real peer-to-peer WebRTC audio &amp; video streaming, front/back camera switching (for live field inspections), and real-time in-call chat are active. Allow camera and microphone permissions when prompted by your browser. Note: users on strict corporate firewalls may need a TURN relay server.
            </div>
          </div>
        </>
      )}

      {error && (
        <div className="mb-5 p-3.5 text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-5 p-3.5 text-xs text-[#174D32] bg-[#6EAA45]/10 border border-[#6EAA45]/30 rounded-lg">
          {notice}
        </div>
      )}

      {/* Optional Schedule Form */}
      {showSchedule && user && !activeRoom && (
        <form onSubmit={handleSchedule} className={`${cardCls} p-6 mb-6 space-y-4 max-w-2xl`}>
          <h2 className="font-display text-base font-bold text-[#174D32]">Schedule a Crop Inspection Call</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>
                {role === 'farmer' ? 'Select Buyer *' : 'Select Farmer *'}
              </label>
              <select
                required
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
                className={inputCls}
              >
                <option value="">Choose {role === 'farmer' ? 'buyer' : 'farmer'}...</option>
                {role === 'farmer'
                  ? buyers.map((b) => (
                      <option key={b.ownerId} value={b.ownerId}>
                        {b.businessName} ({b.displayName})
                      </option>
                    ))
                  : farmers.map((f) => (
                      <option key={f.ownerId} value={f.ownerId}>
                        {f.farmName} ({f.displayName})
                      </option>
                    ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Crop Name *</label>
              <input
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="Sona Masoori Paddy"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Scheduled Date &amp; Time *</label>
              <input
                required
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Notes (Optional)</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Inspect grain moisture & storage bags"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={primaryBtnCls}>
              {busy ? 'Creating Room...' : 'Create & Join Live Call'}
            </button>
            <button type="button" onClick={() => setShowSchedule(false)} className={secondaryBtnCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Scheduled Calls List */}
      <h2 className="font-display text-lg font-bold text-[#174D32] mb-4">Your Scheduled Video Calls</h2>
      {!user ? (
        <EmptyState
          icon={<Video className="w-8 h-8" />}
          title="Sign in to save scheduled calls"
          description="You can start or join an instant live video call above anytime, or sign in to view your saved farmer-buyer inspection requests."
        />
      ) : calls.length === 0 ? (
        <EmptyState
          icon={<Video className="w-8 h-8" />}
          title="No video inspection requests yet"
          description="Click 'Schedule Call Request' above, or open Find Farmers / Marketplace to request a live crop inspection."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {calls.map((c) => (
            <div key={c.id} className={`${cardCls} p-6 space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#6EAA45]">{c.roomCode}</span>
                <StatusText
                  label={c.status.toUpperCase()}
                  tone={
                    c.status === 'confirmed' || c.status === 'completed'
                      ? 'green'
                      : c.status === 'cancelled'
                        ? 'red'
                        : 'gold'
                  }
                />
              </div>
              <h3 className="font-display text-lg font-bold text-[#174D32]">{c.cropName}</h3>
              <p className="text-xs text-[#55665B]">
                Scheduled: {c.scheduledFor} · Requested by {c.requesterName || 'Partner'}
              </p>
              {c.notes && <p className="text-xs text-[#3B4E42]">{c.notes}</p>}
              <div className="pt-2 flex flex-wrap gap-2">
                {c.status !== 'cancelled' && c.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => enterRoom(c.roomCode, c.cropName, c.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#6EAA45] hover:bg-[#5f963a] text-white rounded-md cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Join Live Call
                  </button>
                )}
                {c.status === 'requested' && (
                  <button
                    type="button"
                    onClick={() => c.id && updateVideoCallStatus(c.id, 'confirmed').then(load)}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#174D32] text-white rounded-md cursor-pointer"
                  >
                    Confirm Slot
                  </button>
                )}
                {c.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => c.id && updateVideoCallStatus(c.id, 'completed').then(load)}
                    className="px-3.5 py-1.5 text-xs font-semibold border border-[#174D32]/20 text-[#174D32] rounded-md cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
                {c.status !== 'completed' && c.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => c.id && updateVideoCallStatus(c.id, 'cancelled').then(load)}
                    className="px-3.5 py-1.5 text-xs font-semibold border border-[#174D32]/20 text-[#55665B] rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
