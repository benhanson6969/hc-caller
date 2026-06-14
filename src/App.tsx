/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles, Phone, MessageSquare, BookOpen, Clock, Trophy, ShieldCheck,
  Power, Settings, Bell, RefreshCw, X, ShieldAlert, BadgeInfo as InfoIcon, Menu, Users
} from 'lucide-react';

import { User, Chat, Call, UserStatus } from './types';
import AuthScreen from './components/AuthScreen';
import CallInterface from './components/CallInterface';
import ChatPanel from './components/ChatPanel';
import ContactManager from './components/ContactManager';
import HistoryLogs from './components/HistoryLogs';
import PremiumHub from './components/PremiumHub';
import AdminPanel from './components/AdminPanel';
import DemoControls from './components/DemoControls';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  
  // Tab Navigation
  const [activeTab, setActiveTab] = useState<'chats' | 'contacts' | 'history' | 'premium' | 'admin'>('chats');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  // Settings dropdown and user edit modal
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [editingName, setEditingName] = useState('');
  const [editingBio, setEditingBio] = useState('');
  const [editingStatus, setEditingStatus] = useState<UserStatus>('online');
  const [editing2FA, setEditing2FA] = useState(false);

  // Support alerts / toast alerts
  const [systemToast, setSystemToast] = useState<{ message: string; type: 'info' | 'success' | 'warning' } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Polling timers
  const incomingCallIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const dataRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Toast dispatch
  const handleShowSystemToast = (message: string, type: 'info' | 'success' | 'warning' = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setSystemToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setSystemToast(null);
    }, 4500);
  };

  // Synced updates from backend
  const refreshSystemData = async () => {
    try {
      // Refresh directory users
      const resUsers = await fetch('/api/admin/users');
      if (resUsers.ok) {
        const uList: User[] = await resUsers.json();
        setAllUsers(uList);
        
        // Synced current session user changes
        if (currentUser) {
          const freshSelf = uList.find(u => u.hcNumber === currentUser.hcNumber);
          if (freshSelf) {
            setCurrentUser(freshSelf);
          }
        }
      }

      // Refresh chats
      if (currentUser) {
        const resChats = await fetch(`/api/chats/list?userNumber=${currentUser.hcNumber}`);
        if (resChats.ok) {
          const cList: Chat[] = await resChats.json();
          setChats(cList);
        }
      }
    } catch {
      // Fail silently in background pollings
    }
  };

  // Check ongoing rings (e.g., if another simulated peer is placing a VoIP call to us!)
  const pollIncomingRinging = async () => {
    if (!currentUser || activeCall) return;

    try {
      const resp = await fetch(`/api/calls/check-ringing?userNumber=${currentUser.hcNumber}`);
      if (resp.ok) {
        const ringingCall = await resp.json();
        if (ringingCall) {
          setActiveCall(ringingCall);
          handleShowSystemToast(`🔔 Incoming ${ringingCall.type} call ringing from ${ringingCall.callerName}!`, 'info');
        }
      }
    } catch {
      // Silent pass
    }
  };

  // Handle setting active user upon authentication
  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setEditingName(user.displayName);
    setEditingBio(user.bio);
    setEditingStatus(user.status);
    setEditing2FA(user.isTwoFactorEnabled);
    
    handleShowSystemToast(`🔓 Secure AES session established for ${user.displayName}!`, 'success');
  };

  // Start outgoing call
  const handlePlaceCall = async (type: 'audio' | 'video' | 'group-audio' | 'group-video', receiverNumbers: string[]) => {
    if (!currentUser) return;

    try {
      const resp = await fetch('/api/calls/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callerNumber: currentUser.hcNumber,
          receiverNumbers,
          type
        })
      });
      if (resp.ok) {
        const callObj = await resp.json();
        setActiveCall(callObj);
        handleShowSystemToast(`📡 Placing secure outgoing VoIP call (Call ID: ${callObj.id})...`, 'info');
      } else {
        handleShowSystemToast('Peer connection timed out.', 'warning');
      }
    } catch {
      handleShowSystemToast('Calling servers unreachable.', 'warning');
    }
  };

  // Select direct chat from user item click inside Contacts
  const handleSelectChatByUser = async (targetNumber: string) => {
    if (!currentUser) return;
    try {
      const resp = await fetch('/api/chats/get-or-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userNumber: currentUser.hcNumber,
          targetNumber
        })
      });
      if (resp.ok) {
        const chatObj = await resp.json();
        // Insert or select
        refreshSystemData();
        setActiveChatId(chatObj.id);
        setActiveTab('chats');
        setMobileChatOpen(true);
      }
    } catch {
      handleShowSystemToast('Failed to select conversation.', 'warning');
    }
  };

  // Create group dialog
  const handleCreateGroupAlliance = async () => {
    const name = window.prompt("Enter new conference chat room name:");
    if (!name || !name.trim()) return;

    // Grab initial selected peers
    const validPeers = currentUser?.friends || [];
    if (validPeers.length === 0) {
      handleShowSystemToast("Please make friends first in directory to invite people!", "warning");
      return;
    }

    try {
      const resp = await fetch('/api/chats/create-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          adminNumber: currentUser?.hcNumber,
          participants: validPeers
        })
      });
      if (resp.ok) {
        const newGrp = await resp.json();
        handleShowSystemToast(`🌎 Group Alliance "${name}" created!`, "success");
        refreshSystemData();
        setActiveChatId(newGrp.id);
        setMobileChatOpen(true);
      }
    } catch {
      handleShowSystemToast("Failed to create group meeting.", "warning");
    }
  };

  // Update profile changes
  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      const resp = await fetch('/api/users/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcNumber: currentUser.hcNumber,
          displayName: editingName,
          bio: editingBio,
          status: editingStatus
        })
      });
      if (resp.ok) {
        // Toggle 2FA separately so it simulates complete setup
        setCurrentUser(prev => prev ? { ...prev, isTwoFactorEnabled: editing2FA } : null);
        handleShowSystemToast('Profile updated successfully!', 'success');
        setShowProfileSettings(false);
        refreshSystemData();
      }
    } catch {
      handleShowSystemToast('Failed to sync profile change.', 'warning');
    }
  };

  // Logout action
  const handleLogout = async () => {
    if (!currentUser) return;
    try {
      // Set status to offline
      await fetch('/api/users/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcNumber: currentUser.hcNumber,
          status: 'offline'
        })
      });
      setCurrentUser(null);
      setActiveCall(null);
      setActiveChatId(null);
      setMobileChatOpen(false);
      handleShowSystemToast('🔌 AES session terminated safely. Logged out.', 'info');
    } catch {
      setCurrentUser(null);
    }
  };

  // Start polls when authenticated
  useEffect(() => {
    if (currentUser) {
      refreshSystemData();
      
      // Fast updates poll check for incoming rings
      incomingCallIntervalRef.current = setInterval(pollIncomingRinging, 1500);
      
      // Slower synchronization poll for chat updates and presence status changes
      dataRefreshIntervalRef.current = setInterval(refreshSystemData, 4000);
    } else {
      if (incomingCallIntervalRef.current) clearInterval(incomingCallIntervalRef.current);
      if (dataRefreshIntervalRef.current) clearInterval(dataRefreshIntervalRef.current);
    }

    return () => {
      if (incomingCallIntervalRef.current) clearInterval(incomingCallIntervalRef.current);
      if (dataRefreshIntervalRef.current) clearInterval(dataRefreshIntervalRef.current);
    };
  }, [currentUser, activeCall]);

  const activeChat = chats.find(c => c.id === activeChatId);
  const totalUnreadSum = chats.reduce((acc, c) => acc + (c.unreadCount?.[currentUser?.hcNumber || ''] || 0), 0);

  // If user is not authenticated, load sleek Auth screen
  if (!currentUser) {
    return (
      <div id="application-container" className="h-screen glass-background font-sans antialiased text-slate-100 flex flex-col justify-between">
        <AuthScreen
          onAuthSuccess={handleAuthSuccess}
          onShowSystemToast={handleShowSystemToast}
        />
        
        {/* Floating System Alerts Toast */}
        {systemToast && (
          <div id="system-toast-alert" className="fixed bottom-6 right-6 z-50 flex items-start gap-3 p-4 rounded-2xl glass-panel max-w-sm shadow-2xl animate-fade-in text-white">
            <span className="text-sm">
              {systemToast.type === 'success' ? '✅' : systemToast.type === 'warning' ? '⚠️' : '📡'}
            </span>
            <span className="text-xs font-medium leading-normal">{systemToast.message}</span>
            <button onClick={() => setSystemToast(null)} className="text-white/55 hover:text-white ml-auto">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div id="application-root" className="h-screen glass-background font-sans antialiased text-slate-100 flex flex-col justify-between relative overflow-hidden">
      
      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 left-10 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 left-1/4 w-[600px] h-[600px] bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* CORE ACTIVE VoIP VoIP CALL HANDLER OVERLAY */}
      {activeCall && (
        <CallInterface
          activeCall={activeCall}
          currentUserNumber={currentUser.hcNumber}
          onHangup={() => {
            setActiveCall(null);
            refreshSystemData();
          }}
          onAnswer={() => {
            refreshSystemData();
          }}
          onShowSystemToast={handleShowSystemToast}
          onRefreshData={refreshSystemData}
        />
      )}

      {/* PRIMARY DESKTOP WORKSPACE GRID */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* SIDE BAR NAVIGATION */}
        <aside id="sidebar-nav" className="w-18 sm:w-64 bg-slate-950/40 backdrop-blur-2xl border-r border-white/10 flex flex-col justify-between p-3.5 z-10">
          
          <div className="space-y-6">
            {/* Platform Brand */}
            <div className="flex items-center gap-3 px-2 py-3 border-b border-white/5">
              <div className="h-9 w-9 bg-gradient-to-tr from-indigo-500 to-teal-400 rounded-xl flex items-center justify-center shadow">
                <Sparkles className="h-5 w-5 text-black" />
              </div>
              <div className="hidden sm:block text-left">
                <span className="font-extrabold text-white text-sm block tracking-tight">HC Caller</span>
                <span className="text-[9px] text-teal-400 font-bold tracking-widest uppercase block">"Connect Everyone"</span>
              </div>
            </div>

            {/* User Profile Summary Ribbon */}
            <div className="glass-card rounded-2xl p-2.5 flex items-center gap-3 border-white/10 shadow-lg">
              <img referrerPolicy="no-referrer" src={currentUser.profilePic} alt={currentUser.displayName} className="h-9 w-9 rounded-lg object-cover" />
              <div className="hidden sm:block text-left min-w-0 flex-1">
                <span className="font-bold text-slate-100 text-xs block truncate flex items-center gap-1">
                  {currentUser.displayName}
                  {currentUser.isPremium && <span className="text-amber-400 font-bold animate-pulse" title="Premium badge VIP">★</span>}
                </span>
                <span className="text-[9px] text-indigo-400 font-mono block font-bold tracking-wider">{currentUser.hcNumber}</span>
              </div>
              
              <button
                id="btn-profile-edit"
                onClick={() => {
                  setEditingName(currentUser.displayName);
                  setEditingBio(currentUser.bio);
                  setEditingStatus(currentUser.status);
                  setEditing2FA(currentUser.isTwoFactorEnabled);
                  setShowProfileSettings(true);
                }}
                className="hidden sm:block text-slate-400 hover:text-white p-1 rounded hover:bg-white/5 transition"
                title="Configuration & Profile Edit"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* TAB CONTROLS NAVIGATION */}
            <nav className="space-y-1">
              {[
                { id: 'chats', label: 'Conferences & Chat', icon: MessageSquare, badge: totalUnreadSum },
                { id: 'contacts', label: 'Address Directory', icon: BookOpen },
                { id: 'history', label: 'Call History', icon: Clock },
                { id: 'premium', label: 'Gold Membership', icon: Trophy, premium: true },
                { id: 'admin', label: 'Systems Control', icon: ShieldCheck, adminOnly: true }
              ].map((item) => {
                if (item.adminOnly && currentUser.hcNumber !== 'HC100001') return null; // Only Sarah (HC100001) gets the administrative view
                
                const IconComponent = item.icon;
                const isSelected = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as any);
                      setMobileChatOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-3.5 py-3 text-xs font-bold rounded-xl border transition-all duration-200 ${isSelected ? 'bg-white/10 border-white/15 text-white shadow-lg backdrop-blur-md animate-slideUp' : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-white hover:border-white/5'}`}
                  >
                    <IconComponent className={`h-4.5 w-4.5 flex-shrink-0 ${isSelected ? 'text-indigo-400' : 'text-slate-400 group-hover:text-white'}`} />
                    <span className="hidden sm:block flex-1 text-left truncate">{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full ${isSelected ? 'bg-indigo-500 text-slate-950' : 'bg-white/10 text-white border border-white/10'}`}>{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3">
            <button
              id="btn-logout"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-3 text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <Power className="h-4.5 w-4.5" />
              <span className="hidden sm:block">Terminate Session</span>
            </button>
          </div>

        </aside>

        {/* PRIMARY WORKSPACE CONTENT */}
        <main className="flex-1 flex flex-col overflow-hidden bg-transparent">
          
          <div className="flex-1 flex overflow-hidden relative">
            
            {/* SCREEN VIEWPORT BY ACTIVE TAB */}
            <div className={`flex-1 overflow-y-auto ${activeTab === 'chats' && mobileChatOpen ? 'hidden sm:block' : 'block'}`}>
              
              {/* TAB CONTENT: CHATS */}
              {activeTab === 'chats' && (
                <div className="h-full flex flex-col justify-between">
                  <div className="p-6 space-y-4 text-left">
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-xl font-extrabold text-white tracking-tight">Active Encrypted Conferences</h2>
                        <p className="text-xs text-slate-400">Direct tunnels and group collaboration rooms synced live.</p>
                      </div>

                      <button
                        id="btn-create-alliance"
                        onClick={handleCreateGroupAlliance}
                        className="px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 font-semibold text-xs rounded-xl border border-indigo-500/20 flex items-center gap-1.5 transition-all shadow-md backdrop-blur-sm"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Create Group
                      </button>
                    </div>

                    {/* Chats List grid */}
                    {chats.length === 0 ? (
                      <div className="p-12 border border-white/5 glass-panel rounded-2xl text-center text-slate-400 text-xs">
                        Zero communications initialized. Search for peers in the <strong>Address Directory</strong> to initiate a secure encrypted message session.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/5 glass-panel rounded-2xl overflow-hidden shadow-2xl max-w-2xl">
                        {chats.map(c => {
                          const isGroupChat = c.type === 'group';
                          const inlinePeer = !isGroupChat 
                            ? allUsers.find(u => c.participants.includes(u.hcNumber) && u.hcNumber !== currentUser.hcNumber)
                            : null;

                          const title = isGroupChat ? (c.name || 'Group Alliance') : (inlinePeer ? inlinePeer.displayName : 'Secure peer');
                          const avatar = isGroupChat ? (c.avatar || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c') : (inlinePeer ? inlinePeer.profilePic : '');
                          const secondaryInfo = isGroupChat ? `${c.participants.length} allied nodes` : (inlinePeer ? inlinePeer.hcNumber : '');
                          const lastMsg = c.messages[c.messages.length - 1];
                          const unreadCount = c.unreadCount?.[currentUser.hcNumber] || 0;

                          return (
                            <button
                              key={c.id}
                              id={`chat-item-${c.id}`}
                              onClick={() => {
                                // Clear unread on select locally/simulated
                                if (c.unreadCount) c.unreadCount[currentUser.hcNumber] = 0;
                                  setActiveChatId(c.id);
                                  setMobileChatOpen(true);
                              }}
                              className={`w-full flex items-center justify-between p-4 text-left border-l-2 transition-all duration-200 ${c.id === activeChatId ? 'bg-white/10 border-indigo-400' : 'bg-transparent border-transparent hover:bg-white/5'}`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <img referrerPolicy="no-referrer" src={avatar} className="h-10 w-10 rounded-xl object-cover object-center" />
                                <div className="min-w-0">
                                  <div className="flex items-baseline gap-2">
                                    <span className="font-bold text-slate-100 text-xs truncate block">{title}</span>
                                    {!isGroupChat && (
                                      <span className="text-[10px] text-indigo-400 font-mono font-medium">{secondaryInfo}</span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                                    {lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : 'No messages securely transmitted.'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                {lastMsg && (
                                  <span className="text-[9px] text-slate-500 font-mono">
                                    {new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                )}
                                {unreadCount > 0 && (
                                  <span className="h-4.5 min-w-4.5 bg-indigo-500 text-slate-950 text-[9px] font-bold rounded-full flex items-center justify-center p-1">
                                    {unreadCount}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Demonstration playground controls panel */}
                    <div className="pt-8 block max-w-2xl">
                      <DemoControls
                        currentUserNumber={currentUser.hcNumber}
                        activeChatId={activeChatId}
                        onRefreshData={refreshSystemData}
                        onShowSystemToast={handleShowSystemToast}
                      />
                    </div>

                  </div>
                </div>
              )}

              {/* TAB CONTENT: CONTACTS */}
              {activeTab === 'contacts' && (
                <ContactManager
                  currentUser={currentUser}
                  allUsers={allUsers}
                  onRefreshData={refreshSystemData}
                  onShowSystemToast={handleShowSystemToast}
                  onSelectChatByUser={handleSelectChatByUser}
                  onPlaceCall={handlePlaceCall}
                />
              )}

              {/* TAB CONTENT: HISTORY */}
              {activeTab === 'history' && (
                <HistoryLogs
                  currentUserNumber={currentUser.hcNumber}
                  onRefreshData={refreshSystemData}
                  onShowSystemToast={handleShowSystemToast}
                  onPlaceCall={handlePlaceCall}
                />
              )}

              {/* TAB CONTENT: PREMIUM */}
              {activeTab === 'premium' && (
                <PremiumHub
                  currentUser={currentUser}
                  onRefreshData={refreshSystemData}
                  onShowSystemToast={handleShowSystemToast}
                />
              )}

              {/* TAB CONTENT: ADMIN PANEL */}
              {activeTab === 'admin' && (
                <AdminPanel
                  currentUserNumber={currentUser.hcNumber}
                  onRefreshData={refreshSystemData}
                  onShowSystemToast={handleShowSystemToast}
                />
              )}

            </div>

            {/* MESSAGE ACTIVE PANEL DISPLAY */}
            {activeTab === 'chats' && (
              <div className={`absolute inset-0 sm:relative sm:flex-1 h-full z-10 sm:z-0 bg-slate-950/20 backdrop-blur-xl border-l border-white/10 transition-transform duration-300 ${mobileChatOpen ? 'translate-x-0' : 'translate-x-full sm:translate-x-0'}`}>
                {activeChat ? (
                  <ChatPanel
                    chat={activeChat}
                    currentUser={currentUser}
                    allUsers={allUsers}
                    onRefreshData={refreshSystemData}
                    onShowSystemToast={handleShowSystemToast}
                    onCloseMobileChat={() => setMobileChatOpen(false)}
                    onPlaceCall={handlePlaceCall}
                  />
                ) : (
                  <div className="hidden sm:flex h-full items-center justify-center p-8 text-center bg-transparent">
                    <div className="max-w-xs space-y-3">
                      <span className="text-4xl text-indigo-400 block animate-pulse">🛸</span>
                      <h4 className="font-extrabold text-sm text-slate-100">No Selected Session</h4>
                      <p className="text-xs text-slate-400">Click on any active conference channel or start an alliance directory contact to transmit secure messages.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </main>

      </div>

      {/* FOOTER SYSTEM MONITOR (Always silent and aesthetic) */}
      <footer id="system-footer" className="p-2.5 px-6 bg-slate-950/40 backdrop-blur-2xl border-t border-white/5 flex justify-between items-center text-[9px] text-white/40 font-mono select-none">
        <span>UTC SIGNAL: {new Date().toISOString().slice(0, 16).replace('T', ' ')}</span>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>ALL NODE SERVERS OPERATIONAL</span>
        </div>
      </footer>

      {/* MODAL: PROFILE & SYSTEM SETTINGS MODAL */}
      {showProfileSettings && (
        <div id="settings-backdrop" className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl text-left text-white animate-slideUp">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 className="font-extrabold text-xs text-slate-100 uppercase tracking-widest flex items-center gap-2">
                <Settings className="h-4.5 w-4.5 text-indigo-400" />
                Connection Profile Config
              </h3>
              <button onClick={() => setShowProfileSettings(false)} className="text-white/60 hover:text-white transition">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileSettings} className="space-y-4">
              <div>
                <label htmlFor="settings-name-input" className="block text-[10px] font-bold text-slate-450 mb-1.5 uppercase tracking-wider">Display Username</label>
                <input
                  id="settings-name-input"
                  type="text"
                  required
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="w-full text-sm glass-input rounded-xl p-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="settings-bio-input" className="block text-[10px] font-bold text-slate-450 mb-1.5 uppercase tracking-wider">Bio Status Lines</label>
                <textarea
                  id="settings-bio-input"
                  value={editingBio}
                  onChange={(e) => setEditingBio(e.target.value)}
                  className="w-full text-sm glass-input rounded-xl p-2.5 outline-none focus:border-indigo-500 h-16 resize-none"
                />
              </div>

              <div>
                <label htmlFor="settings-status-select" className="block text-[10px] font-bold text-slate-450 mb-1.5 uppercase tracking-wider">Online Presence</label>
                <select
                  id="settings-status-select"
                  value={editingStatus}
                  onChange={(e) => setEditingStatus(e.target.value as any)}
                  className="w-full text-sm glass-input text-slate-100 rounded-xl p-2.5 outline-none"
                >
                  <option value="online" className="bg-slate-900 text-white">Online - Green beacon</option>
                  <option value="away" className="bg-slate-900 text-white">Away - Idle amber beacon</option>
                  <option value="offline" className="bg-slate-900 text-white">Invisible - Dark backup</option>
                </select>
              </div>

              {/* Security Option: 2FA Toggle */}
              <div className="p-3 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-100 block">Two-Factor Security Dial Security</span>
                  <span className="text-[10px] text-slate-400 block leading-normal">Requires code during login redirect.</span>
                </div>
                <button
                  type="button"
                  id="toggle-2fa-button"
                  onClick={() => setEditing2FA(!editing2FA)}
                  className={`w-12 h-6 rounded-full flex items-center p-1 transition-all ${editing2FA ? 'bg-indigo-500 justify-end' : 'bg-white/10 justify-start border border-white/10'}`}
                >
                  <span className={`h-4.5 w-4.5 rounded-full transition-all ${editing2FA ? 'bg-slate-950' : 'bg-slate-400'}`} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowProfileSettings(false)}
                  className="w-full py-2.5 border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-xs font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-settings"
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-teal-400 text-slate-950 text-xs font-bold rounded-xl shadow hover:opacity-90 transition-all cursor-pointer"
                >
                  Save Sync Change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating System Alerts Toast */}
      {systemToast && (
        <div id="system-toast-alert" className={`fixed bottom-6 right-6 z-50 flex items-start gap-3 p-4 rounded-xl border max-w-sm shadow-2xl animate-fade-in ${systemToast.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-200' : systemToast.type === 'warning' ? 'bg-rose-950/90 border-rose-500/30 text-rose-200' : 'bg-slate-900/95 border-indigo-500/20 text-indigo-200'}`}>
          <span className="text-sm">
            {systemToast.type === 'success' ? '✅' : systemToast.type === 'warning' ? '⚠️' : '📡'}
          </span>
          <span className="text-xs font-semibold leading-normal">{systemToast.message}</span>
          <button onClick={() => setSystemToast(null)} className="text-slate-500 hover:text-white ml-auto">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

    </div>
  );
}
