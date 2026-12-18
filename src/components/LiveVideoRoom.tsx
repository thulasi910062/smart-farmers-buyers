import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Link2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Send,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';

interface PeerMeta {
  peerId: string;
  name: string;
  role: string;
  audioOn: boolean;
  videoOn: boolean;
}

interface RemotePeerState {
  meta: PeerMeta;
  stream: MediaStream | null;
  connectionState: RTCPeerConnectionState | 'connecting';
}

interface CallChatMessage {
  id: string;
  peerId: string;
  name: string;
  role: string;
  text: string;
  timestamp: number;
}

interface LiveVideoRoomProps {
  roomCode: string;
  cropName?: string;
  userName: string;
  userRole: string;
  onLeave: () => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

function makePeerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/video`;
}

function RemoteVideoTile({ peer }: { peer: RemotePeerState }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (peer.stream && el.srcObject !== peer.stream) {
      el.srcObject = peer.stream;
    }
    if (peer.stream) {
      el.play().catch(() => {});
    }
  }, [peer.stream]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#163424] border border-white/10 aspect-video flex items-center justify-center">
      {peer.stream && peer.meta.videoOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <>
          {/* Keep hidden video element mounted so remote audio always plays even when camera is off */}
          {peer.stream && <video ref={videoRef} autoPlay playsInline className="hidden" />}
          <div className="text-center p-6">
            <div className="w-16 h-16 rounded-full bg-[#6EAA45]/25 text-[#E9F5E3] font-display text-2xl font-bold flex items-center justify-center mx-auto mb-3">
              {(peer.meta.name || 'P').charAt(0).toUpperCase()}
            </div>
            <p className="text-sm font-semibold text-white">{peer.meta.name}</p>
            <p className="text-xs text-white/65 capitalize mt-0.5">
              {peer.meta.role} · {!peer.meta.videoOn ? 'Camera off' : 'Connecting video...'}
            </p>
          </div>
        </>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-xs text-white font-medium">
          <span>{peer.meta.name}</span>
          <span className="text-white/60 capitalize">· {peer.meta.role}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {!peer.meta.audioOn && (
            <span className="p-1.5 rounded-full bg-[#B42318]/90 text-white" title="Microphone muted">
              <MicOff className="w-3.5 h-3.5" />
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
              peer.connectionState === 'connected'
                ? 'bg-[#6EAA45]/90 text-white'
                : peer.connectionState === 'failed' || peer.connectionState === 'disconnected'
                  ? 'bg-[#B42318]/90 text-white'
                  : 'bg-[#E9A23B]/90 text-[#17281E]'
            }`}
          >
            {peer.connectionState}
          </span>
        </div>
      </div>
    </div>
  );
}

export function LiveVideoRoom({
  roomCode,
  cropName,
  userName,
  userRole,
  onLeave,
}: LiveVideoRoomProps) {
  const selfIdRef = useRef<string>(makePeerId());
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const reconnectTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mediaError, setMediaError] = useState('');
  const [mediaReady, setMediaReady] = useState(false);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'closed'>('connecting');
  const [remotePeers, setRemotePeers] = useState<Record<string, RemotePeerState>>({});
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<CallChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const audioOnRef = useRef(audioOn);
  const videoOnRef = useRef(videoOn);
  useEffect(() => {
    audioOnRef.current = audioOn;
  }, [audioOn]);
  useEffect(() => {
    videoOnRef.current = videoOn;
  }, [videoOn]);

  const peerList = useMemo(() => Object.values(remotePeers), [remotePeers]);

  // Call duration timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatOpen]);

  const formatDuration = (total: number) => {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const sendSignal = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const closePeerConnection = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      try {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // ignore
      }
      pcsRef.current.delete(peerId);
    }
    pendingIceRef.current.delete(peerId);
    setRemotePeers((prev) => {
      if (!(peerId in prev)) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const ensurePeerConnection = useCallback(
    (meta: PeerMeta): RTCPeerConnection => {
      const existing = pcsRef.current.get(meta.peerId);
      if (existing) {
        setRemotePeers((prev) => ({
          ...prev,
          [meta.peerId]: {
            meta,
            stream: prev[meta.peerId]?.stream || null,
            connectionState: existing.connectionState || 'connecting',
          },
        }));
        return existing;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);

      // Attach local camera & mic tracks
      const stream = localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: 'rtc:ice',
            roomCode,
            to: meta.peerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        const remoteStream = event.streams?.[0];
        if (!remoteStream) return;
        setRemotePeers((prev) => ({
          ...prev,
          [meta.peerId]: {
            meta: prev[meta.peerId]?.meta || meta,
            stream: remoteStream,
            connectionState: pc.connectionState || 'connected',
          },
        }));
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setRemotePeers((prev) => {
          const entry = prev[meta.peerId];
          if (!entry) return prev;
          return {
            ...prev,
            [meta.peerId]: { ...entry, connectionState: state },
          };
        });
      };

      pcsRef.current.set(meta.peerId, pc);
      setRemotePeers((prev) => ({
        ...prev,
        [meta.peerId]: {
          meta,
          stream: prev[meta.peerId]?.stream || null,
          connectionState: 'connecting',
        },
      }));

      return pc;
    },
    [roomCode, sendSignal],
  );

  const flushPendingIce = useCallback(async (peerId: string, pc: RTCPeerConnection) => {
    const queue = pendingIceRef.current.get(peerId);
    if (!queue || !queue.length) return;
    pendingIceRef.current.delete(peerId);
    for (const cand of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // ignore stale ICE
      }
    }
  }, []);

  const attachLocalTracksToPeers = useCallback((stream: MediaStream) => {
    pcsRef.current.forEach((pc) => {
      const senders = pc.getSenders();
      stream.getTracks().forEach((track) => {
        const match = senders.find((s) => s.track?.kind === track.kind);
        if (match) {
          match.replaceTrack(track).catch(() => {});
        } else {
          pc.addTrack(track, stream);
        }
      });
    });
  }, []);

  const startLocalMedia = useCallback(
    async (mode: 'user' | 'environment', isCameraSwitch = false) => {
      setMediaError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMediaError('Camera and microphone access requires HTTPS or a modern browser (Chrome, Edge, Safari).');
        setMediaReady(false);
        return null;
      }

      try {
        // Try video + audio first
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: { echoCancellation: true, noiseSuppression: true },
          });
        } catch {
          // Fallback to audio-only if camera isn't present or blocked
          stream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          setVideoOn(false);
          videoOnRef.current = false;
          setMediaError('Camera unavailable — joined in audio-only mode. Allow camera access to share live video.');
        }

        // Stop old tracks if switching camera
        if (isCameraSwitch && localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
        }

        // Preserve current mute/video toggles
        stream.getAudioTracks().forEach((t) => {
          t.enabled = audioOnRef.current;
        });
        stream.getVideoTracks().forEach((t) => {
          t.enabled = videoOnRef.current;
        });

        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }

        attachLocalTracksToPeers(stream);
        setMediaReady(true);

        if (navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
          const cams = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(cams.length > 1);
        }

        return stream;
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera & microphone permission denied. Click the lock/camera icon in your browser address bar, allow access, and retry.'
            : 'Could not start camera or microphone. You can still stay connected via live in-call chat.';
        setMediaError(msg);
        setMediaReady(false);
        setAudioOn(false);
        setVideoOn(false);
        audioOnRef.current = false;
        videoOnRef.current = false;
        return null;
      }
    },
    [attachLocalTracksToPeers],
  );

  // Main boot: start local camera/mic, then connect real WebSocket signaling server
  useEffect(() => {
    unmountedRef.current = false;

    const connectWs = () => {
      if (unmountedRef.current) return;
      setWsStatus((prev) => (prev === 'closed' ? 'reconnecting' : 'connecting'));

      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        setWsStatus('connected');
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomCode,
            peerId: selfIdRef.current,
            name: userName,
            role: userRole,
            audioOn: audioOnRef.current,
            videoOn: videoOnRef.current,
          }),
        );
      };

      ws.onmessage = async (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = String(msg.type || '');

        if (type === 'room:joined') {
          const peers = (msg.peers as PeerMeta[] | undefined) || [];
          // As the newly joined peer, initiate WebRTC offers to all existing peers (prevents glare)
          for (const peer of peers) {
            if (!peer.peerId || peer.peerId === selfIdRef.current) continue;
            const pc = ensurePeerConnection(peer);
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendSignal({
                type: 'rtc:offer',
                roomCode,
                to: peer.peerId,
                sdp: offer,
              });
            } catch {
              // ignore transient offer error
            }
          }
          return;
        }

        if (type === 'peer:joined') {
          const peer = msg.peer as PeerMeta | undefined;
          if (peer && peer.peerId && peer.peerId !== selfIdRef.current) {
            ensurePeerConnection(peer);
          }
          return;
        }

        if (type === 'peer:left') {
          const peerId = String(msg.peerId || '');
          if (peerId) closePeerConnection(peerId);
          return;
        }

        if (type === 'rtc:offer') {
          const from = String(msg.from || '');
          const fromMeta = msg.fromMeta as PeerMeta | undefined;
          const sdp = msg.sdp as RTCSessionDescriptionInit | undefined;
          if (!from || !sdp) return;
          const pc = ensurePeerConnection(
            fromMeta || { peerId: from, name: 'Partner', role: 'user', audioOn: true, videoOn: true },
          );
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            await flushPendingIce(from, pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal({
              type: 'rtc:answer',
              roomCode,
              to: from,
              sdp: answer,
            });
          } catch {
            // ignore offer collision
          }
          return;
        }

        if (type === 'rtc:answer') {
          const from = String(msg.from || '');
          const sdp = msg.sdp as RTCSessionDescriptionInit | undefined;
          if (!from || !sdp) return;
          const pc = pcsRef.current.get(from);
          if (!pc) return;
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            await flushPendingIce(from, pc);
          } catch {
            // ignore
          }
          return;
        }

        if (type === 'rtc:ice') {
          const from = String(msg.from || '');
          const candidate = msg.candidate as RTCIceCandidateInit | undefined;
          if (!from || !candidate) return;
          const pc = pcsRef.current.get(from);
          if (pc && pc.remoteDescription) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch {
              // ignore
            }
          } else {
            const arr = pendingIceRef.current.get(from) || [];
            arr.push(candidate);
            pendingIceRef.current.set(from, arr);
          }
          return;
        }

        if (type === 'media:state') {
          const peerId = String(msg.peerId || '');
          if (!peerId || peerId === selfIdRef.current) return;
          setRemotePeers((prev) => {
            const entry = prev[peerId];
            if (!entry) return prev;
            return {
              ...prev,
              [peerId]: {
                ...entry,
                meta: {
                  ...entry.meta,
                  audioOn: Boolean(msg.audioOn),
                  videoOn: Boolean(msg.videoOn),
                },
              },
            };
          });
          return;
        }

        if (type === 'room:chat') {
          const chatId = String(msg.id || '');
          if (!chatId) return;
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === chatId)) return prev; // idempotent
            return [
              ...prev.slice(-99),
              {
                id: chatId,
                peerId: String(msg.peerId || ''),
                name: String(msg.name || 'Partner'),
                role: String(msg.role || 'user'),
                text: String(msg.text || ''),
                timestamp: Number(msg.timestamp) || Date.now(),
              },
            ];
          });
        }
      };

      ws.onerror = () => {
        // handled in onclose
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        setWsStatus('reconnecting');
        if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = window.setTimeout(connectWs, 1800);
      };
    };

    void startLocalMedia('user', false).finally(() => {
      if (!unmountedRef.current) connectWs();
    });

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try {
          if (wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'room:leave', roomCode }));
          }
          wsRef.current.onclose = null;
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      pcsRef.current.forEach((pc) => {
        try {
          pc.close();
        } catch {
          // ignore
        }
      });
      pcsRef.current.clear();
      pendingIceRef.current.clear();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, [closePeerConnection, ensurePeerConnection, flushPendingIce, roomCode, sendSignal, startLocalMedia, userName, userRole]);

  const toggleMic = () => {
    const next = !audioOn;
    setAudioOn(next);
    audioOnRef.current = next;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    sendSignal({ type: 'media:state', roomCode, audioOn: next, videoOn: videoOnRef.current });
  };

  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    videoOnRef.current = next;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    sendSignal({ type: 'media:state', roomCode, audioOn: audioOnRef.current, videoOn: next });
  };

  const switchCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    await startLocalMedia(nextMode, true);
  };

  const copyText = (text: string, type: 'code' | 'link') => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    }).catch(() => {});
  };

  const shareLink = `${window.location.origin}/video-calls?room=${encodeURIComponent(roomCode)}&autojoin=1`;

  const handleChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = chatInput.trim();
    if (!txt) return;
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setChatInput('');
    sendSignal({ type: 'room:chat', roomCode, id, text: txt });
  };

  return (
    <div className="bg-[#0E2418] text-white rounded-2xl overflow-hidden border border-[#174D32] shadow-2xl">
      {/* Top call bar */}
      <div className="px-4 sm:px-6 py-3.5 bg-[#0A1B12] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[#6EAA45] shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm sm:text-base font-bold truncate">
                {cropName ? `Live Call · ${cropName}` : 'Live Crop Inspection Call'}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/10 text-[#E9A23B]">
                {roomCode}
              </span>
            </div>
            <p className="text-[11px] text-white/65">
              {formatDuration(callSeconds)} · {peerList.length + 1} in room ·{' '}
              {wsStatus === 'connected'
                ? 'Live signaling connected'
                : wsStatus === 'reconnecting'
                  ? 'Reconnecting signaling...'
                  : 'Connecting...'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(roomCode, 'code')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-[#6EAA45]" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedType === 'code' ? 'Copied Code' : 'Copy Code'}
          </button>
          <button
            type="button"
            onClick={() => copyText(shareLink, 'link')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E9A23B] hover:bg-[#d8932f] text-[#17281E] cursor-pointer"
          >
            {copiedType === 'link' ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedType === 'link' ? 'Link Copied' : 'Copy Invite Link'}
          </button>
        </div>
      </div>

      {/* Permission / Media notice */}
      {mediaError && (
        <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-xl bg-[#E9A23B]/15 border border-[#E9A23B]/40 text-xs text-[#FDE6B8] flex flex-wrap items-center justify-between gap-3">
          <span>{mediaError}</span>
          <button
            type="button"
            onClick={() => void startLocalMedia(facingMode, true)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#E9A23B] text-[#17281E] font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Retry Camera / Mic
          </button>
        </div>
      )}

      {/* Main video stage + optional chat drawer */}
      <div className="p-4 sm:p-6 flex flex-col lg:flex-row gap-4">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Local Camera Tile */}
          <div className="relative rounded-2xl overflow-hidden bg-[#163424] border border-white/10 aspect-video flex items-center justify-center">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${
                videoOn && mediaReady ? '' : 'hidden'
              }`}
            />
            {(!videoOn || !mediaReady) && (
              <div className="text-center p-6">
                <div className="w-16 h-16 rounded-full bg-[#174D32] text-white font-display text-2xl font-bold flex items-center justify-center mx-auto mb-3 border border-white/15">
                  {(userName || 'Y').charAt(0).toUpperCase()}
                </div>
                <p className="text-sm font-semibold text-white">{userName} (You)</p>
                <p className="text-xs text-white/65 mt-0.5">
                  {mediaReady ? 'Camera turned off' : 'Camera not active'}
                </p>
              </div>
            )}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-xs text-white font-medium">
                <span>{userName} (You)</span>
                <span className="text-white/60 capitalize">· {userRole}</span>
              </span>
              {!audioOn && (
                <span className="p-1.5 rounded-full bg-[#B42318]/90 text-white" title="Microphone muted">
                  <MicOff className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          </div>

          {/* Remote Participants or Waiting Card */}
          {peerList.length === 0 ? (
            <div className="rounded-2xl bg-[#132E20] border border-dashed border-white/20 aspect-video flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Users className="w-9 h-9 text-[#6EAA45]" />
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Waiting for Partner to Join
                </h3>
                <p className="text-xs text-white/70 mt-1 max-w-xs leading-relaxed">
                  Share room code <span className="font-mono text-[#E9A23B] font-semibold">{roomCode}</span> or send the invite link so the farmer or buyer joins this live video inspection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(shareLink, 'link')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#6EAA45] hover:bg-[#5f963a] text-white cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                {copiedType === 'link' ? 'Invite Link Copied!' : 'Copy Invite Link'}
              </button>
            </div>
          ) : (
            peerList.map((peer) => <RemoteVideoTile key={peer.meta.peerId} peer={peer} />)
          )}
        </div>

        {/* Live In-Call Chat Drawer */}
        {chatOpen && (
          <div className="w-full lg:w-72 bg-[#132E20] border border-white/10 rounded-2xl flex flex-col max-h-[360px] lg:max-h-none">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#E9A23B]" /> Live Call Chat
              </span>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1 text-white/60 hover:text-white cursor-pointer"
                aria-label="Close call chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[160px]">
              {chatMessages.length === 0 ? (
                <p className="text-[11px] text-white/50 text-center py-6">
                  Share quantities, prices, or pickup dates live during the call.
                </p>
              ) : (
                chatMessages.map((m) => {
                  const isSelf = m.peerId === selfIdRef.current;
                  return (
                    <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] text-white/50 mb-0.5">{isSelf ? 'You' : m.name}</span>
                      <div
                        className={`px-3 py-1.5 rounded-xl text-xs max-w-[90%] break-words ${
                          isSelf ? 'bg-[#6EAA45] text-white' : 'bg-white/10 text-white'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleChatSend} className="p-2.5 border-t border-white/10 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type message..."
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white/10 text-xs text-white placeholder:text-white/45 outline-none focus:ring-1 focus:ring-[#6EAA45]"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-[#6EAA45] text-white disabled:opacity-40 cursor-pointer"
                aria-label="Send chat message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Bottom control bar */}
      <div className="px-4 py-4 bg-[#0A1B12] border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={toggleMic}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
            audioOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-[#B42318] hover:bg-[#912018] text-white'
          }`}
        >
          {audioOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {audioOn ? 'Mute' : 'Unmute'}
        </button>

        <button
          type="button"
          onClick={toggleVideo}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
            videoOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-[#B42318] hover:bg-[#912018] text-white'
          }`}
        >
          {videoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          {videoOn ? 'Stop Video' : 'Start Video'}
        </button>

        {hasMultipleCameras && (
          <button
            type="button"
            onClick={() => void switchCamera()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Flip Camera
          </button>
        )}

        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
            chatOpen ? 'bg-[#E9A23B] text-[#17281E]' : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Chat {chatMessages.length > 0 ? `(${chatMessages.length})` : ''}
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-[#D92D20] hover:bg-[#B42318] text-white cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          End Call
        </button>
      </div>
    </div>
  );
}
