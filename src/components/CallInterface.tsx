/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  PhoneOff, Mic, MicOff, Volume2, Video, VideoOff, Play, Pause,
  Share2, Eye, Paintbrush, Maximize2, Minimize2, Radio, Disc, ArrowUpRight, Check, X, ShieldAlert, Monitor, Sparkles
} from 'lucide-react';
import { Call } from '../types';

interface CallInterfaceProps {
  activeCall: Call;
  currentUserNumber: string;
  onHangup: () => void;
  onAnswer: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
  onRefreshData: () => void;
}

export default function CallInterface({
  activeCall,
  currentUserNumber,
  onHangup,
  onAnswer,
  onShowSystemToast,
  onRefreshData
}: CallInterfaceProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [videoActive, setVideoActive] = useState(activeCall.type.includes('video'));
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [screenSharing, setScreenSharing] = useState(false);
  const [backgroundBlur, setBackgroundBlur] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'none' | 'sepia' | 'grayscale' | 'cyberpunk' | 'vhs' | 'thermal'>('none');
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Call Recording and Timing state
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Transfer menu
  const [showTransferDropdown, setShowTransferDropdown] = useState(false);

  const isCaller = activeCall.callerNumber === currentUserNumber;
  const isIncoming = !isCaller && activeCall.status === 'ringing';

  // Toggle call recording via API
  const handleToggleRecord = async () => {
    try {
      const resp = await fetch('/api/calls/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callId: activeCall.id,
          action: 'record_toggle',
          updaterNumber: currentUserNumber
        })
      });
      if (resp.ok) {
        setIsRecording(!isRecording);
        onShowSystemToast(!isRecording ? '⏺️ Call recording activated! Storing session keys.' : '⏹️ Recording paused. Saving copy to cloud archive.', 'success');
      }
    } catch {
      onShowSystemToast('Recording signaling unavailable.', 'warning');
    }
  };

  // Answer call
  const handleAnswerCall = async () => {
    try {
      const resp = await fetch('/api/calls/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callId: activeCall.id,
          action: 'answer',
          updaterNumber: currentUserNumber
        })
      });
      if (resp.ok) {
        onAnswer();
        onShowSystemToast('📞 Secure WebRTC peer channel established!', 'success');
      }
    } catch {
      onShowSystemToast('Failed to accept call.', 'warning');
    }
  };

  // Reject / Hangup Call
  const handleRejectOrHangup = async (action: 'reject' | 'hangup') => {
    try {
      await fetch('/api/calls/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callId: activeCall.id,
          action,
          updaterNumber: currentUserNumber
        })
      });
      onHangup();
      onShowSystemToast(action === 'reject' ? 'Call declined.' : 'Connection closed.', 'info');
    } catch {
      onShowSystemToast('Network signaling offline.', 'warning');
    }
  };

  // Transfer Call Simulation
  const handleTransferCall = (targetNum: string, targetName: string) => {
    onShowSystemToast(`🔄 Transferring active call locks to ${targetName} (${targetNum})...`, 'info');
    setShowTransferDropdown(false);
    setTimeout(() => {
      // Complete transfer simulation by hanging up and logging
      handleRejectOrHangup('hangup');
      onShowSystemToast(`✅ Call successfully transferred to ${targetName}.`, 'success');
    }, 2000);
  };

  // Call timer loop
  useEffect(() => {
    if (activeCall.status === 'connected') {
      timerRef.current = setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setSeconds(0);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [activeCall.status]);

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Filter styles generator
  const getFilterStyle = () => {
    switch (selectedFilter) {
      case 'sepia': return 'sepia contrast-125 brightness-90';
      case 'grayscale': return 'grayscale contrast-150';
      case 'cyberpunk': return 'hue-rotate-90 saturate-200 contrast-125';
      case 'vhs': return 'saturate-50 contrast-125 brightness-110 blur-[0.4px] animate-pulse';
      case 'thermal': return 'invert saturate-200 hue-rotate-180 contrast-200';
      default: return '';
    }
  };

  // Peer Avatar / Screen sources
  const peerImage = activeCall.callerPic || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80';
  const remoteCamImage = activeCall.callerNumber === 'HC100001' 
    ? "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&h=450&q=80"
    : "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&h=450&q=80";

  return (
    <div id="call-interface-modal" className={`fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between p-4 transition-all duration-300 ${isFullscreen ? '' : 'sm:inset-6 sm:rounded-2xl sm:border sm:border-slate-800 sm:shadow-2xl'}`}>
      
      {/* 1. Header Navigation */}
      <div className="flex justify-between items-center bg-slate-900/40 backdrop-blur-md px-4 py-3 rounded-xl border border-slate-800/60 z-10">
        <div className="flex items-center gap-2.5">
          <span className="p-1 px-2.5 bg-indigo-500/10 border border-indigo-500/30 text-[10px] font-bold tracking-widest text-indigo-300 rounded-full animate-pulse uppercase">
            {activeCall.type.toUpperCase()}
          </span>
          <div className="text-left">
            <h3 className="font-bold text-sm text-slate-100 truncate max-w-xs">{isCaller ? 'Outgoing Connection' : 'Incoming Secure Line'}</h3>
            <p className="text-[10px] text-slate-400 font-mono tracking-wider">ID: {activeCall.id}</p>
          </div>
        </div>

        {activeCall.status === 'connected' && (
          <div className="flex items-center gap-2 bg-slate-950/60 px-3 py-1.5 rounded-full border border-slate-800 text-xs font-semibold text-emerald-400 font-mono">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{formatTime(seconds)}</span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {/* Custom Recording Indicator */}
          {isRecording && (
            <div className="flex items-center gap-1 px-2 py-1 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] rounded-full font-bold uppercase animate-pulse">
              <Disc className="h-3 w-3" />
              REC
            </div>
          )}

          <button
            id="btn-call-fullscreen"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all"
            title="Toggle fullscreen styling"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 2. Main Calling Screen Space (Interactive Webcam grids or Audio Waves) */}
      <div className="flex-1 my-4 relative rounded-xl overflow-hidden bg-slate-900 border border-slate-800/80 flex items-center justify-center">
        
        {/* VIDEO MODE RENDERING */}
        {videoActive ? (
          <div className="absolute inset-0 w-full h-full grid grid-cols-1 md:grid-cols-2 gap-2 p-2">
            
            {/* Peer remote video view */}
            <div id="remote-vid-holder" className="relative rounded-lg overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-800 group">
              {activeCall.status === 'connected' ? (
                <>
                  <img
                    referrerPolicy="no-referrer"
                    src={remoteCamImage}
                    alt="Peer Stream"
                    className="w-full h-full object-cover transition-all"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-slate-950/75 p-2 px-3 rounded-lg border border-slate-800">
                    <img referrerPolicy="no-referrer" src={activeCall.callerPic} className="h-4.5 w-4.5 rounded-full object-cover" />
                    <span className="text-xs font-semibold text-white">{activeCall.callerName}</span>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div className="relative inline-block">
                    <img referrerPolicy="no-referrer" src={peerImage} className="h-20 w-20 rounded-2xl object-cover ring-2 ring-indigo-500" />
                    <span className="absolute bottom-0 right-0 h-4 w-4 bg-yellow-500 border-2 border-slate-950 rounded-full animate-pulse" />
                  </div>
                  <h4 className="font-bold text-white text-base">{activeCall.callerName}</h4>
                  <p className="text-xs text-indigo-400 animate-pulse font-mono uppercase tracking-widest">{activeCall.status === 'ringing' ? 'Initiating Link Signaling...' : 'Waiting...'}</p>
                </div>
              )}
            </div>

            {/* Self webcam preview */}
            <div id="local-vid-holder" className="relative rounded-lg overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-800 group">
              {screenSharing ? (
                <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
                  <Monitor className="h-12 w-12 text-teal-400 animate-bounce mb-3" />
                  <p className="text-sm font-bold text-white">Sharing Screen Mirror</p>
                  <p className="text-xs text-slate-400 mt-1">HD Stream output is broadcasting directly to remote peer.</p>
                </div>
              ) : (
                <>
                  <img
                    referrerPolicy="no-referrer"
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&h=450&q=80"
                    alt="Self Stream"
                    className={`w-full h-full object-cover ${getFilterStyle()} ${backgroundBlur ? 'blur-md brightness-90 saturate-75' : ''}`}
                  />
                  {backgroundBlur && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="px-3 py-1 bg-teal-400 text-black text-[9px] font-extrabold uppercase rounded-full shadow-lg border border-white/20">
                        Blur Active
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 bg-slate-950/75 p-2 px-3 rounded-lg border border-slate-800 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-400" />
                    <span className="text-xs font-semibold text-white">Your Camera ({cameraFacing})</span>
                  </div>
                </>
              )}
            </div>
            
          </div>
        ) : (
          /* AUDIO CALL MODE DISPLAY (Minimalist Ambient Visualizer) */
          <div className="text-center p-8 space-y-4 max-w-sm">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/20 rounded-full scale-125 blur-lg animate-ping" />
              <img
                referrerPolicy="no-referrer"
                src={peerImage}
                alt={activeCall.callerName}
                className="h-28 w-28 rounded-full border-4 border-slate-800 object-cover mx-auto relative z-10 shadow-2xl"
              />
            </div>
            
            <div className="space-y-1">
              <h2 className="text-xl font-extrabold text-white tracking-tight">{activeCall.callerName}</h2>
              <p className="text-xs text-indigo-400 font-mono">{activeCall.callerNumber}</p>
            </div>

            {activeCall.status === 'ringing' ? (
              <p className="text-xs text-amber-400 font-medium animate-pulse tracking-wide uppercase">📡 Connecting VoIP Encrypted Lines...</p>
            ) : (
              <div className="flex justify-center items-center gap-1 py-1 px-3 bg-slate-950/60 rounded-full border border-slate-800 inline-flex">
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce" />
                <span className="h-2.5 w-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                <span className="text-[10px] text-slate-400 font-mono ml-2 uppercase">Audio Feed Cryptographically Signed</span>
              </div>
            )}
          </div>
        )}

        {/* Video Filter Select Overlay Menu (when cam is on) */}
        {videoActive && activeCall.status === 'connected' && (
          <div className="absolute top-4 right-4 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 shadow-xl flex flex-col gap-1 z-10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-1 px-1">Filter</span>
            <div className="grid grid-cols-3 gap-1 max-w-[140px]">
              {(['none', 'sepia', 'grayscale', 'cyberpunk', 'vhs', 'thermal'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setSelectedFilter(f)}
                  className={`text-[9px] font-bold py-1 rounded transition-all capitalize border ${selectedFilter === f ? 'bg-indigo-500 text-slate-950 border-indigo-400' : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Controls Dashboard (Mutes, Blurs, Filters, Reject buttons) */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 p-4 rounded-xl space-y-4">
        
        {/* Call Mode Modifiers */}
        {activeCall.status === 'connected' && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-800/60 pb-3">
            
            {/* Background Blur */}
            <button
              onClick={() => setBackgroundBlur(!backgroundBlur)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${backgroundBlur ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/40 shadow-inner' : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-300'}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Blur BG
            </button>

            {/* Change camera front/back */}
            <button
              onClick={() => setCameraFacing(prev => prev === 'front' ? 'back' : 'front')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-950/80 text-slate-400 border border-slate-800 hover:text-slate-300 transition-all"
            >
              <Radio className="h-3.5 w-3.5 rotate-45" />
              Flip Cam
            </button>

            {/* Screen sharing toggler */}
            <button
              onClick={() => {
                setScreenSharing(!screenSharing);
                onShowSystemToast(!screenSharing ? '🖥️ Desktop Screen Mirror Stream Initialized.' : 'Camera stream restored.', 'info');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${screenSharing ? 'bg-teal-500/10 text-teal-300 border-teal-500/40' : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-300'}`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Share Screen
            </button>

            {/* Call Transfer simulation */}
            <div className="relative">
              <button
                id="btn-call-transfer"
                onClick={() => setShowTransferDropdown(!showTransferDropdown)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-950/30 text-indigo-300 border border-indigo-800/40 hover:bg-slate-900 transition-all"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Transfer
              </button>

              {showTransferDropdown && (
                <div className="absolute bottom-10 left-0 bg-slate-950 border border-slate-800 rounded-xl p-2.5 shadow-2xl w-48 z-20 space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block px-2 py-1 border-b border-slate-900">Transfer Secure Token</span>
                  <button
                    onClick={() => handleTransferCall('HC100002', 'Marcus Vance')}
                    className="w-full text-left text-xs text-white hover:bg-slate-800 p-2 rounded transition-all"
                  >
                    Transfer to Marcus (HC100002)
                  </button>
                  <button
                    onClick={() => handleTransferCall('HC100003', 'Elena Rostova')}
                    className="w-full text-left text-xs text-white hover:bg-slate-800 p-2 rounded transition-all"
                  >
                    Transfer to Elena (HC100003)
                  </button>
                </div>
              )}
            </div>

            {/* Record Toggle */}
            <button
              onClick={handleToggleRecord}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${isRecording ? 'bg-red-500/15 text-red-400 border-red-500/30' : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-slate-300'}`}
            >
              <Disc className="h-3.5 w-3.5 fill-current" />
              {isRecording ? 'Stop Recording' : 'Cloud Record'}
            </button>

          </div>
        )}

        {/* Primary Hangup/Answer Control Action Row */}
        <div className="flex items-center justify-center gap-6">
          
          {/* MUTE MICROPHONE */}
          {activeCall.status === 'connected' && (
            <button
              id="btn-call-mute"
              onClick={() => setIsMuted(!isMuted)}
              className={`h-12 w-12 rounded-full flex items-center justify-center border cursor-pointer transition-all ${isMuted ? 'bg-red-500/25 border-red-500/40 text-red-200' : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-850'}`}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? <MicOff className="h-5.5 w-5.5" /> : <Mic className="h-5.5 w-5.5" />}
            </button>
          )}

          {/* INCOMING CALL RINGING CONTROL DIALOGS */}
          {isIncoming ? (
            <div className="flex items-center gap-4">
              <button
                id="btn-answer-call"
                onClick={handleAnswerCall}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/10 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Check className="h-5 w-5" />
                Accept Call
              </button>

              <button
                id="btn-decline-call"
                onClick={() => handleRejectOrHangup('reject')}
                className="px-6 py-3 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-bold rounded-xl shadow-lg shadow-rose-600/10 flex items-center gap-2 cursor-pointer transition-all"
              >
                <X className="h-5 w-5" />
                Decline
              </button>
            </div>
          ) : (
            /* SIMPLE TERMINATION BUTTON/REJECT (for outgoing or active users) */
            <button
              id="btn-hangup-call"
              onClick={() => handleRejectOrHangup(activeCall.status === 'ringing' ? 'reject' : 'hangup')}
              className="px-7 py-3 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-sm font-bold rounded-xl shadow-lg shadow-red-500/10 flex items-center gap-2.5 cursor-pointer transition-all"
            >
              <PhoneOff className="h-4.5 w-4.5" />
              {activeCall.status === 'ringing' ? 'Cancel Call' : 'Hang Up'}
            </button>
          )}

          {/* CAM ACTION STREAM SWITCHER IN CALL */}
          {activeCall.status === 'connected' && (
            <button
              id="btn-call-camtoggle"
              onClick={() => setVideoActive(!videoActive)}
              className={`h-12 w-12 rounded-full flex items-center justify-center border cursor-pointer transition-all ${videoActive ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-800 border-slate-700 text-slate-500 hover:bg-slate-700'}`}
              title={videoActive ? 'Deactivate Web Camera' : 'Activate Web Camera'}
            >
              {videoActive ? <Video className="h-5.5 w-5.5" /> : <VideoOff className="h-5.5 w-5.5" />}
            </button>
          )}

        </div>

        {/* SECURE CERTIFICATE SUMMARY */}
        <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-mono select-none">
          <ShieldAlert className="h-3.5 w-3.5 text-indigo-400" />
          <span>E2E Advanced Encryption Standard Key Signature Authorized — Port 3000 AES</span>
        </div>
      </div>

    </div>
  );
}
