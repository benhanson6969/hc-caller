/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sparkles, Trophy, Shuffle, Check, ShieldAlert, BadgeInfo, Star, CreditCard } from 'lucide-react';
import { User } from '../types';

interface PremiumHubProps {
  currentUser: User;
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
}

export default function PremiumHub({
  currentUser,
  onRefreshData,
  onShowSystemToast
}: PremiumHubProps) {
  const [customNumInput, setCustomNumInput] = useState('');
  const [changingNumber, setChangingNumber] = useState(false);

  // Toggle active premium credentials
  const handleTogglePremium = async () => {
    const nextPremiumState = !currentUser.isPremium;
    try {
      const resp = await fetch('/api/users/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcNumber: currentUser.hcNumber,
          isPremium: nextPremiumState
        })
      });
      if (resp.ok) {
        onRefreshData();
        onShowSystemToast(
          nextPremiumState 
            ? '⭐ Upgraded to HC Premium membership! Accessing Custom ID Numbers and Cloud logs.'
            : 'Premium tier deactivated.', 
          'success'
        );
      }
    } catch {
      onShowSystemToast('Failed to sync billing updates.', 'warning');
    }
  };

  // Set custom numbers
  const handleAssignCustomNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNumInput.trim()) return;

    setChangingNumber(true);
    try {
      const resp = await fetch('/api/users/custom-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcNumber: currentUser.hcNumber,
          customNumber: customNumInput.trim()
        })
      });
      const data = await resp.json();

      if (!resp.ok) {
        onShowSystemToast(data.error || 'Custom code assignment rejected.', 'warning');
      } else {
        onShowSystemToast(`✨ Your platform address is successfully customized to ${data.user.hcNumber}!`, 'success');
        setCustomNumInput('');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Failed to commit customized address.', 'warning');
    } finally {
      setChangingNumber(false);
    }
  };

  return (
    <div id="premium-hub-panel" className="p-6 space-y-6 text-left max-w-4xl mx-auto">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Trophy className="h-6 w-6 text-amber-400 animate-pulse" />
          HC Premium Membership Center
        </h2>
        <p className="text-xs text-slate-400">Upgrade your communication tier for custom directory routing addresses and gold security badges.</p>
      </div>

      {/* CORE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* PREMIUM BENEFIT MATRIX CARD */}
        <div className="bg-gradient-to-tr from-slate-900 via-indigo-950/20 to-slate-900 border border-indigo-500/30 p-6 rounded-2xl shadow-xl space-y-5 relative">
          <div className="flex justify-between items-center">
            <div>
              <span className="p-1 px-2.5 bg-indigo-500/10 border border-indigo-400/20 text-[9px] font-extrabold tracking-widest text-indigo-300 rounded-full uppercase">
                ALL ACCESS
              </span>
              <h3 className="font-extrabold text-lg text-white mt-1.5">HC VIP Benefits</h3>
            </div>
            
            {currentUser.isPremium ? (
              <span className="h-10 w-10 flex items-center justify-center bg-amber-500 border border-white text-slate-950 rounded-xl font-bold font-mono tracking-widest text-[10px] shadow-lg shadow-amber-500/25">
                ACTIVE
              </span>
            ) : (
              <span className="text-slate-500 font-semibold text-xs text-right">
                $15.00/mo
              </span>
            )}
          </div>

          <div className="space-y-3">
            {[
              { title: 'Custom Calling Numbers', desc: 'Swap standard generated codes for highly memorable sequences (e.g. HC777777).' },
              { title: 'Ultra HD Calls Filter Sync', desc: 'Activates high-performance video filters, blur frames, and thermal imaging webcams.' },
              { title: 'Larger Multi-Point Group Calls', desc: 'Invite up to 100 participants to real-time group sessions.' },
              { title: 'Cloud Call Recording Archive', desc: 'Record active audio calls and view secure playback archives dynamically.' },
              { title: 'Gold Premium Badge', desc: 'Unique status visual overlay next to your name globally in searches.' }
            ].map((b, bi) => (
              <div key={bi} className="flex gap-3">
                <span className="h-5 w-5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 flex items-center justify-center text-xs flex-shrink-0 font-bold mt-0.5">
                  ✓
                </span>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-200 block">{b.title}</span>
                  <p className="text-[10px] text-slate-405 text-slate-400">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <button
            id="btn-buy-premium"
            onClick={handleTogglePremium}
            className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all border ${currentUser.isPremium ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white' : 'bg-gradient-to-r from-indigo-500 to-teal-400 text-slate-950 hover:opacity-90 shadow-lg shadow-indigo-500/10'}`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            {currentUser.isPremium ? 'Cancel Premium Suite' : 'Upgrade Membership Now'}
          </button>
        </div>

        {/* CUSTOM NUMBER CONSOLE (Requires Premium) */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-extrabold text-sm text-slate-150 text-slate-200 uppercase tracking-widest flex items-center gap-2">
              <Shuffle className="h-4.5 w-4.5 text-teal-400" />
              Custom Number Manager
            </h3>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              Premium members can discard standard incremental user digits. Choose a customized 6-digit address to stand out globally on searches.
            </p>

            <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-xl text-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Current Active Address</span>
              <span id="label-current-hcid" className="text-xl font-mono font-black text-indigo-400 block tracking-widest mt-1">
                {currentUser.hcNumber}
              </span>
            </div>
          </div>

          {!currentUser.isPremium ? (
            <div className="bg-amber-950/10 border border-amber-500/20 p-4 rounded-xl text-xs text-amber-300 flex items-start gap-2.5 mt-4">
              <BadgeInfo className="h-4.5 w-4.5 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Premium Lockout:</strong> Custom addresses require an active membership level tier. Upgrade above to access this manager.
              </span>
            </div>
          ) : (
            <form onSubmit={handleAssignCustomNumber} className="space-y-3.5 mt-5">
              <div>
                <label htmlFor="custom-num-seq" className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Proposed Custom Sequence</label>
                <input
                  id="custom-num-seq"
                  type="text"
                  required
                  placeholder="e.g. HC777777"
                  value={customNumInput}
                  onChange={(e) => setCustomNumInput(e.target.value)}
                  className="w-full text-center text-sm font-mono tracking-widest bg-slate-950 border border-slate-800 text-white rounded-xl py-3 outline-none focus:border-indigo-500"
                />
                <span className="text-[9px] text-slate-500 block text-center mt-1">Must start with 'HC' followed by exactly 6 numbers.</span>
              </div>

              <button
                id="btn-submit-custom-number"
                type="submit"
                disabled={changingNumber || !customNumInput}
                className="w-full bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold py-3 rounded-xl transition cursor-pointer disabled:opacity-40"
              >
                {changingNumber ? 'Re-writing directory tags...' : 'Apply Address Realignment'}
              </button>
            </form>
          )}

        </div>

      </div>

      {/* COMPLIANCE ALERT */}
      <div className="flex gap-2.5 p-4 bg-slate-950/50 border border-slate-850/80 rounded-xl">
        <ShieldAlert className="h-5 w-5 text-indigo-400 flex-shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-500 leading-relaxed text-left">
          <strong>Registration Terms:</strong> Re-addressing unique HC Caller records can disrupt legacy signaling pathways. Friends linked to your previous ID (e.g. {currentUser.hcNumber}) will automatically have their address books updated reflection-side, but old voicemail attachments may lose references.
        </p>
      </div>

    </div>
  );
}
