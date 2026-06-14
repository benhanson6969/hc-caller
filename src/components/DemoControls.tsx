/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, Sparkles, Phone, MessageSquare, Shield, Info, AlertTriangle } from 'lucide-react';

interface DemoControlsProps {
  currentUserNumber: string;
  activeChatId: string | null;
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
}

export default function DemoControls({
  currentUserNumber,
  activeChatId,
  onRefreshData,
  onShowSystemToast
}: DemoControlsProps) {

  const triggerIncomingCall = async (type: 'audio' | 'video') => {
    if (!currentUserNumber) {
      onShowSystemToast('Please sign in first to test simulated calls!', 'warning');
      return;
    }
    try {
      const resp = await fetch('/api/sim/receive-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetNumber: currentUserNumber, type })
      });
      const data = await resp.json();
      if (!resp.ok) {
        onShowSystemToast(data.error || 'Failed to trigger simulated call', 'warning');
      } else {
        onShowSystemToast(`📡 Simulated incoming ${type} call initialized! Ringing now...`, 'success');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Network error triggering dynamic simulator.', 'warning');
    }
  };

  const triggerIncomingMessage = async () => {
    if (!currentUserNumber) {
      onShowSystemToast('Please sign in first!', 'warning');
      return;
    }
    if (!activeChatId) {
      onShowSystemToast('Please select a chat inside the message tab first to receive a simulated text there!', 'warning');
      return;
    }

    try {
      const resp = await fetch('/api/sim/receive-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId: activeChatId, targetNumber: currentUserNumber })
      });
      const data = await resp.json();
      if (!resp.ok) {
        onShowSystemToast(data.error || 'Failed to trigger message', 'warning');
      } else {
        onShowSystemToast('📬 New simulated text received in active chat!', 'success');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Network error triggering simulation message.', 'warning');
    }
  };

  return (
    <div id="demo-simulation-controls" className="bg-slate-900/90 border border-indigo-500/30 text-slate-100 rounded-xl p-4 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />
        <h4 className="font-semibold text-sm tracking-wide uppercase text-indigo-100">HC Simulation Sandbox</h4>
      </div>
      <p className="text-xs text-slate-400 mb-3 leading-relaxed">
        Test high-fidelity call streams, rings, and real-time bot messaging inside the sandbox iframe env.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          id="btn-trigger-video-call"
          onClick={() => triggerIncomingCall('video')}
          className="flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 transition-all text-xs font-semibold rounded-lg shadow-md text-white border border-emerald-400/20"
        >
          <Phone className="h-3.5 w-3.5" />
          Simulate Video Call
        </button>

        <button
          id="btn-trigger-audio-call"
          onClick={() => triggerIncomingCall('audio')}
          className="flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 transition-all text-xs font-semibold rounded-lg shadow-md text-white border border-indigo-400/20"
        >
          <Phone className="h-3.5 w-3.5 rotate-90" />
          Simulate Audio Call
        </button>

        <button
          id="btn-trigger-text"
          onClick={triggerIncomingMessage}
          className="flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-500 hover:to-teal-600 transition-all text-xs font-semibold rounded-lg shadow-md text-white border border-teal-400/20"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Simulate Text Reply
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400 bg-slate-950/50 p-2 rounded border border-slate-800">
        <Info className="h-3 w-3 text-indigo-400 flex-shrink-0" />
        <span>
          Tip: Log in as <strong>HC100001</strong> (Sarah, password: <strong>password123</strong>) to access full Admin metrics and mock calling directly.
        </span>
      </div>
    </div>
  );
}
