/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Star, StarOff, UserCheck, ShieldAlert, CircleDot, UserX, MessageSquare, PhoneCall } from 'lucide-react';
import { User } from '../types';

interface ContactManagerProps {
  currentUser: User;
  allUsers: User[];
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
  onSelectChatByUser: (hcNumber: string) => void;
  onPlaceCall: (type: 'audio' | 'video', targetNumbers: string[]) => void;
}

export default function ContactManager({
  currentUser,
  allUsers,
  onRefreshData,
  onShowSystemToast,
  onSelectChatByUser,
  onPlaceCall
}: ContactManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Contacts lists calculated from user lists mappings
  const friends = allUsers.filter(u => currentUser.friends.includes(u.hcNumber) && u.hcNumber !== currentUser.hcNumber);
  const blocked = allUsers.filter(u => currentUser.blocked.includes(u.hcNumber) && u.hcNumber !== currentUser.hcNumber);
  const favorites = allUsers.filter(u => currentUser.favorites.includes(u.hcNumber) && u.hcNumber !== currentUser.hcNumber);

  // Filter other directory users
  const searchResults = searchQuery.trim() 
    ? allUsers.filter(u => 
        u.hcNumber !== currentUser.hcNumber &&
        (u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || 
         u.hcNumber.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : [];

  const handleContactAction = async (targetNumber: string, action: 'add_friend' | 'remove_friend' | 'toggle_block' | 'toggle_favorite') => {
    try {
      const resp = await fetch('/api/contacts/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userNumber: currentUser.hcNumber,
          targetNumber,
          action
        })
      });
      if (resp.ok) {
        onRefreshData();
        let actionLabel = '';
        if (action === 'add_friend') actionLabel = 'Added connection';
        if (action === 'remove_friend') actionLabel = 'Connection dismantled';
        if (action === 'toggle_block') actionLabel = 'Block state toggled';
        if (action === 'toggle_favorite') actionLabel = 'Starred contacts priority updated';

        onShowSystemToast(`✅ Contact update: ${actionLabel}!`, 'success');
      }
    } catch {
      onShowSystemToast('Network failing contact synchronizations.', 'warning');
    }
  };

  // Submit report simulation
  const handleReportAbuse = async (targetNum: string) => {
    const reason = window.prompt("Submit secure harassment/spam complaints report. Describe the behavior:");
    if (!reason || !reason.trim()) return;

    try {
      const resp = await fetch('/api/admin/reports/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterNumber: currentUser.hcNumber,
          reportedNumber: targetNum,
          reason
        })
      });
      if (resp.ok) {
        onShowSystemToast(`🛡️ File report submitted. Administration moderation panel is auditing.`, 'success');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Failed to reach Security hub.', 'warning');
    }
  };

  return (
    <div id="contact-manager-panel" className="p-6 space-y-6 text-left max-w-4xl mx-auto">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-extrabold text-white tracking-tight">Contact Administration Directory</h2>
        <p className="text-xs text-slate-400">Search users by unique number sequence or name metrics to begin communication tunnels.</p>
      </div>

      {/* SEARCH AND DIRECTORY EXPLORER */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3 shadow-xl">
        <label htmlFor="contacts-search" className="block text-xs font-bold text-indigo-400 uppercase tracking-widest">Search global address pool</label>
        <div className="relative">
          <input
            id="contacts-search"
            type="text"
            placeholder="Type names or codes (e.g. HC100002, Marcus...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-sm bg-slate-950 border border-slate-800 text-white rounded-xl py-3 pl-11 pr-4 outline-none focus:border-indigo-500 transition-all placeholder:text-slate-600"
          />
          <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-500" />
        </div>

        {searchResults.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <span className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider block px-1">Found Tunnels</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {searchResults.map(u => (
                <div key={u.id} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-850 rounded-xl">
                  <div className="flex items-center gap-3">
                    <img referrerPolicy="no-referrer" src={u.profilePic} className="h-9 w-9 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block">{u.displayName} {u.isPremium && <span className="text-amber-400" title="Premium Badge">⭐</span>}</span>
                      <span className="text-[10px] text-indigo-400 font-mono font-medium">{u.hcNumber}</span>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => handleContactAction(u.hcNumber, 'add_friend')}
                      className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500 text-indigo-300 hover:text-black rounded-lg text-xs font-semibold transition-all"
                      title="Add friend connection"
                    >
                      Connect
                    </button>
                    <button
                      onClick={() => handleReportAbuse(u.hcNumber)}
                      className="p-1.5 hover:bg-red-500/20 text-rose-400 rounded-lg text-xs"
                      title="File anti-spam abuse report"
                    >
                      <ShieldAlert className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FAVORITES (STARRED CONFERENCES) */}
      <div className="space-y-2.5">
        <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-widest flex items-center gap-2">
          <Star className="h-4.5 w-4.5 text-amber-400 fill-current animate-spin" style={{ animationDuration: '6s' }} />
          Speed Dial Favorites
        </h3>
        {favorites.length === 0 ? (
          <div className="p-4 bg-slate-900/30 border border-dashed border-slate-800 text-center rounded-xl text-slate-500 text-xs">
            No favorite contacts starred. Highlight priorities with the Star toggle below!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {favorites.map(u => (
              <div key={u.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between shadow-md relative overflow-hidden" style={{ backgroundImage: 'linear-gradient(to top right, rgba(234, 179, 8, 0.03), transparent)' }}>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img referrerPolicy="no-referrer" src={u.profilePic} className="h-10 w-10 rounded-xl object-cover" />
                    <span className={`absolute bottom-0 right-0 h-3/12 w-3/12 border border-slate-900 rounded-full ${u.status === 'online' ? 'bg-emerald-500' : u.status === 'away' ? 'bg-amber-500' : 'bg-slate-500'}`} />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-100 truncate">{u.displayName}</h5>
                    <span className="text-[9px] text-indigo-400 font-mono tracking-wider block">{u.hcNumber}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onSelectChatByUser(u.hcNumber)}
                    className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg"
                    title="Send instant note"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onPlaceCall('audio', [u.hcNumber])}
                    className="p-2 bg-indigo-500 text-black rounded-lg hover:bg-indigo-400"
                    title="VoIP Dial"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STANDARD FRIEND NETWORK */}
      <div className="space-y-3">
        <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-widest flex items-center gap-2">
          <CircleDot className="h-4.5 w-4.5 text-emerald-400" />
          Active Cryptographic Node Peers
        </h3>
        {friends.length === 0 ? (
          <div className="p-8 bg-slate-900/30 border border-slate-800 text-center rounded-xl text-slate-500 text-xs">
            No peer keys connected. Search and add contacts to sync with active servers.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {friends.map(u => (
              <div key={u.id} className="bg-slate-900 border border-slate-850 p-3.5 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative">
                    <img referrerPolicy="no-referrer" src={u.profilePic} className="h-11 w-11 rounded-xl object-cover object-center" />
                    <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border border-slate-900 ${u.status === 'online' ? 'bg-emerald-500' : u.status === 'away' ? 'bg-amber-500 animate-pulse' : 'bg-slate-500'}`} />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-sm font-bold text-white block truncate">{u.displayName} {u.isPremium && <span className="text-amber-400">⭐</span>}</span>
                    <span className="text-[10px] text-indigo-400 font-mono block">{u.hcNumber}</span>
                    <p className="text-[10px] text-slate-400 italic truncate max-w-[180px] mt-0.5">{u.bio}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Star Toggle Favorite */}
                  <button
                    onClick={() => handleContactAction(u.hcNumber, 'toggle_favorite')}
                    className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-amber-400 transition"
                    title="Toggle speed dial favorite"
                  >
                    {currentUser.favorites.includes(u.hcNumber) ? (
                      <Star className="h-4 w-4 text-amber-400 fill-current" />
                    ) : (
                      <Star className="h-4 w-4" />
                    )}
                  </button>

                  {/* Start Chat */}
                  <button
                    onClick={() => onSelectChatByUser(u.hcNumber)}
                    className="p-2 bg-slate-950 border border-slate-850 text-indigo-400 hover:text-white rounded-lg transition"
                    title="Message session"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </button>

                  {/* Place Call */}
                  <button
                    onClick={() => onPlaceCall('video', [u.hcNumber])}
                    className="p-2 bg-slate-950 border border-slate-850 text-teal-400 hover:text-white rounded-lg transition"
                    title="Video dial"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>

                  {/* Block Contacts */}
                  <button
                    onClick={() => handleContactAction(u.hcNumber, 'toggle_block')}
                    className="p-2 text-slate-500 hover:text-rose-400 rounded-lg"
                    title="Suspend connection"
                  >
                    <UserX className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BLOCKED BLACKLIST */}
      {blocked.length > 0 && (
        <div className="border-t border-slate-800 pt-6 space-y-3">
          <h3 className="font-extrabold text-sm text-rose-400 uppercase tracking-widest flex items-center gap-2">
            🛡️ Blocked Security Blacklist ({blocked.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {blocked.map(u => (
              <div key={u.id} className="bg-rose-950/10 border border-rose-950/30 p-3 rounded-lg flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-250 truncate">{u.displayName} ({u.hcNumber})</span>
                <button
                  onClick={() => handleContactAction(u.hcNumber, 'toggle_block')}
                  className="text-[10px] font-bold text-rose-400 hover:text-rose-300 underline"
                >
                  Unblock Tunnel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
