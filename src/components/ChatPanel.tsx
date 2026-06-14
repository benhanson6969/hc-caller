/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Send, Smile, Mic, File, Image, ThumbsUp, Heart, Laugh, Flame, AlertCircle,
  Reply, Forward, Edit3, Trash2, ArrowLeft, Users, UserPlus, ShieldPlus, ChevronDown, Check, Play, Pause, X
} from 'lucide-react';
import { Chat, Message, User } from '../types';

interface ChatPanelProps {
  chat: Chat;
  currentUser: User;
  allUsers: User[];
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
  onCloseMobileChat?: () => void;
  onPlaceCall: (type: 'audio' | 'video' | 'group-audio' | 'group-video', targetNumbers: string[]) => void;
}

export default function ChatPanel({
  chat,
  currentUser,
  allUsers,
  onRefreshData,
  onShowSystemToast,
  onCloseMobileChat,
  onPlaceCall
}: ChatPanelProps) {
  const [typedText, setTypedText] = useState('');
  const [replyTarget, setReplyTarget] = useState<Message | null>(null);
  
  // Message edit state
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editingText, setEditingText] = useState('');

  // Audio recording simulation state
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioSeconds, setAudioSeconds] = useState(0);
  const recIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Group Invite Modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteHcNumber, setInviteHcNumber] = useState('');

  // Floating Forward Message state
  const [forwardMessageTarget, setForwardMessageTarget] = useState<Message | null>(null);
  const [showForwardModal, setShowForwardModal] = useState(false);

  // Auto Scroll
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat.messages]);

  // Determine chat name / details
  const isGroup = chat.type === 'group';
  const peerUser = !isGroup 
    ? allUsers.find(u => chat.participants.includes(u.hcNumber) && u.hcNumber !== currentUser.hcNumber)
    : null;

  const chatTitle = isGroup ? (chat.name || 'Group Alliance') : (peerUser ? peerUser.displayName : 'Secure Line');
  const chatAvatar = isGroup 
    ? (chat.avatar || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80')
    : (peerUser ? peerUser.profilePic : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80');

  const sendMessage = async (payload: Partial<Message>) => {
    try {
      const resp = await fetch('/api/chats/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: chat.id,
          senderNumber: currentUser.hcNumber,
          ...payload
        })
      });
      if (resp.ok) {
        setTypedText('');
        setReplyTarget(null);
        onRefreshData();
      } else {
        onShowSystemToast('Failed to dispatch message packet.', 'warning');
      }
    } catch {
      onShowSystemToast('Network messaging signal dropped.', 'warning');
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;

    sendMessage({
      text: typedText,
      type: 'text',
      replyToId: replyTarget?.id,
      replyToText: replyTarget ? `[${replyTarget.senderName}]: ${replyTarget.text}` : undefined
    });
  };

  // React to a message
  const handleReactToMessage = async (messageId: string, emoji: string) => {
    try {
      const resp = await fetch('/api/chats/message/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: chat.id,
          messageId,
          action: 'react',
          targetArgs: { userNumber: currentUser.hcNumber, emoji }
        })
      });
      if (resp.ok) {
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Reaction network failed.', 'warning');
    }
  };

  // Delete message
  const handleDeleteMessage = async (messageId: string) => {
    try {
      const resp = await fetch('/api/chats/message/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: chat.id,
          messageId,
          action: 'delete'
        })
      });
      if (resp.ok) {
        onShowSystemToast('🗑️ Message deleted.', 'info');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Failed to delete message.', 'warning');
    }
  };

  // Edit message
  const handleStartEdit = (msg: Message) => {
    setEditingMessage(msg);
    setEditingText(msg.text);
  };

  const handleSaveEdit = async () => {
    if (!editingMessage || !editingText.trim()) return;
    try {
      const resp = await fetch('/api/chats/message/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: chat.id,
          messageId: editingMessage.id,
          action: 'edit',
          targetArgs: { newText: editingText }
        })
      });
      if (resp.ok) {
        setEditingMessage(null);
        setEditingText('');
        onShowSystemToast('✎ Message amended.', 'success');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Failed to save message edit.', 'warning');
    }
  };

  // Simulated Voice Message Recorder
  const toggleVoiceRecording = () => {
    if (!isRecordingAudio) {
      setIsRecordingAudio(true);
      setAudioSeconds(0);
      recIntervalRef.current = setInterval(() => {
        setAudioSeconds(prev => prev + 1);
      }, 1000);
      onShowSystemToast('🎙️ Simulated premium voice capture active. Speak now!', 'info');
    } else {
      if (recIntervalRef.current) clearInterval(recIntervalRef.current);
      setIsRecordingAudio(false);
      
      // Dispatch finished voice clip message simulation
      sendMessage({
        text: `Voice Note (${audioSeconds}s)`,
        type: 'voice',
        mediaUrl: audioSeconds.toString()
      });
      onShowSystemToast('🎙️ Simulated voice transcription successfully sent!', 'success');
    }
  };

  // Simulated Image / File attachments Upload
  const triggerMockUpload = (fileType: 'image' | 'file') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) {
        onShowSystemToast(`📤 Uploading and encrypting: ${file.name} (${Math.round(file.size / 1024)} KB)`, 'info');
        setTimeout(() => {
          sendMessage({
            text: file.name,
            type: fileType,
            mediaUrl: fileType === 'image' 
              ? 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=80'
              : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
          });
          onShowSystemToast(`✅ ${file.name} attached as AES encrypted packet!`, 'success');
        }, 1200);
      }
    };
    input.click();
  };

  // Group Invite User Action
  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteHcNumber.trim()) return;

    // Check target exists
    const invited = allUsers.find(u => u.hcNumber === inviteHcNumber.trim().toUpperCase());
    if (!invited) {
      onShowSystemToast('HC Unique Number not found in database.', 'warning');
      return;
    }

    if (chat.participants.includes(invited.hcNumber)) {
      onShowSystemToast('User is already in this meeting chat.', 'warning');
      return;
    }

    try {
      // Simulate inviting user to chat list
      chat.participants.push(invited.hcNumber);
      if (chat.unreadCount) chat.unreadCount[invited.hcNumber] = 0;

      // Add a service log text in message list
      sendMessage({
        text: `System Alert: User ${invited.displayName} (${invited.hcNumber}) was added by ${currentUser.displayName}.`,
        type: 'text',
        senderNumber: 'SYSTEM',
        senderName: 'System'
      });

      setInviteHcNumber('');
      setShowInviteModal(false);
      onShowSystemToast(`🎉 ${invited.displayName} successfully joined the allied chat!`, 'success');
      onRefreshData();
    } catch {
      onShowSystemToast('Error sending group invite.', 'warning');
    }
  };

  // Forward message execution
  const triggerForwardMessage = (msg: Message) => {
    setForwardMessageTarget(msg);
    setShowForwardModal(true);
  };

  const handleExecuteForward = async (targetChat: Chat) => {
    if (!forwardMessageTarget) return;

    try {
      const resp = await fetch('/api/chats/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: targetChat.id,
          senderNumber: currentUser.hcNumber,
          text: `[Forwarded Message originally by ${forwardMessageTarget.senderName}]: ${forwardMessageTarget.text}`,
          type: forwardMessageTarget.type,
          mediaUrl: forwardMessageTarget.mediaUrl
        })
      });
      if (resp.ok) {
        setShowForwardModal(false);
        setForwardMessageTarget(null);
        onShowSystemToast(`✈️ Message forwarded securely to ${targetChat.name || 'Private Chat'}!`, 'success');
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Network failed forwarding code.', 'warning');
    }
  };

  return (
    <div id="chat-panel-container" className="flex flex-col h-full bg-slate-900 border-l border-slate-800 relative">
      
      {/* 1. Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800 z-10">
        <div className="flex items-center gap-3 min-w-0">
          {onCloseMobileChat && (
            <button id="btn-chat-mobile-back" onClick={onCloseMobileChat} className="p-1 px-2 text-slate-400 hover:text-white sm:hidden mr-1">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <div className="relative">
            <img referrerPolicy="no-referrer" src={chatAvatar} alt={chatTitle} className="h-10 w-10 rounded-xl object-cover border border-slate-800" />
            {!isGroup && peerUser && (
              <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-950 ${peerUser.status === 'online' ? 'bg-emerald-500' : peerUser.status === 'away' ? 'bg-amber-500 animate-pulse' : 'bg-slate-600'}`} />
            )}
          </div>

          <div className="text-left min-w-0">
            <h3 id="chat-header-title" className="font-bold text-sm text-slate-100 truncate">{chatTitle}</h3>
            <p className="text-[10px] text-slate-400 font-medium truncate">
              {isGroup 
                ? `${chat.participants.length} allied members in meeting` 
                : (peerUser ? peerUser.bio : 'Encrypted voice/data channel')}
            </p>
          </div>
        </div>

        {/* Call Action Nodes & Group Management */}
        <div className="flex items-center gap-1">
          {isGroup ? (
            <button
              id="btn-group-invite"
              onClick={() => setShowInviteModal(true)}
              className="p-2 text-slate-400 hover:text-white flex items-center gap-1.5 text-xs font-semibold bg-slate-900 border border-slate-800 rounded-lg transition-all"
              title="Add peer to Group chat"
            >
              <UserPlus className="h-4 w-4" />
              Invite
            </button>
          ) : (
            peerUser && (
              <>
                <button
                  id="btn-chat-place-audio"
                  onClick={() => onPlaceCall('audio', [peerUser.hcNumber])}
                  className="p-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
                  title="Secure Audio call"
                >
                  <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.94.725l.548 2.2a1 1 0 01-.321.988l-1.305.98a10.582 10.582 0 004.872 4.872l.98-1.305a1 1 0 01.988-.321l2.2.548a1 1 0 01.725.94V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </button>
                <button
                  id="btn-chat-place-video"
                  onClick={() => onPlaceCall('video', [peerUser.hcNumber])}
                  className="p-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-slate-800 rounded-lg transition-all"
                  title="HD Video call"
                >
                  <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </>
            )
          )}
        </div>
      </div>

      {/* 2. Chat Feed / Messages List */}
      <div id="messages-list-wrapper" className="flex-1 p-4 overflow-y-auto space-y-4" style={{ minHeight: 0 }}>
        {chat.messages.length === 0 ? (
          <div className="text-center py-16 space-y-2">
            <span className="h-10 w-10 bg-slate-950/40 border border-slate-800 text-indigo-400 rounded-full flex items-center justify-center mx-auto scale-110">
              💬
            </span>
            <p className="text-sm font-bold text-slate-200">End-to-End Encrypted Tunnel</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">Send text packets, voice transcripts, or screenshots. Multi-point connection authorized.</p>
          </div>
        ) : (
          chat.messages.map((m) => {
            const isSelf = m.senderNumber === currentUser.hcNumber;
            const isSystem = m.senderNumber === 'SYSTEM';

            if (isSystem) {
              return (
                <div key={m.id} className="text-center my-3 select-none">
                  <span className="px-3.5 py-1.5 bg-slate-950 border border-slate-850 text-[10px] text-indigo-300 font-bold uppercase rounded-lg">
                    {m.text}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={m.id}
                className={`flex gap-2.5 max-w-[85%] ${isSelf ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                {!isSelf && (
                  <div className="h-8 w-8 rounded-lg bg-slate-950 flex-shrink-0 border border-slate-800 flex items-center justify-center overflow-hidden">
                    <img referrerPolicy="no-referrer" src={allUsers.find(u => u.hcNumber === m.senderNumber)?.profilePic || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${m.senderNumber}`} className="h-full w-full object-cover" />
                  </div>
                )}

                <div className="space-y-1 text-left">
                  {/* Sender title label */}
                  {!isSelf && (
                    <span className="text-[10px] font-bold text-indigo-400 font-mono">
                      {m.senderName} ({m.senderNumber})
                    </span>
                  )}

                  {/* Message bubble itself */}
                  <div className={`p-3.5 rounded-2xl relative group ${isSelf ? 'bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white rounded-tr-none' : 'bg-slate-950 border border-slate-850 text-slate-200 rounded-tl-none'}`}>
                    
                    {/* Reply Attachment Preview */}
                    {m.replyToText && (
                      <div className="bg-slate-900 border-l-2 border-indigo-400 text-[10px] p-1.5 px-2 rounded mb-2 font-medium opacity-80 max-w-full text-slate-400 truncate">
                        {m.replyToText}
                      </div>
                    )}

                    {/* RENDER CONTENT BY MESSAGE TYPES */}
                    {m.type === 'text' && (
                      <p className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap select-text break-words">{m.text}</p>
                    )}

                    {m.type === 'voice' && (
                      <div className="flex items-center gap-3 py-1.5">
                        <span className="h-8 w-8 rounded-full bg-indigo-950 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                          <Mic className="h-4.5 w-4.5" />
                        </span>
                        <div className="text-left w-36">
                          <span className="text-xs font-bold text-white block">Voice Note</span>
                          <span className="text-[10px] text-slate-400 font-mono block">Codec: G.711 ({m.mediaUrl || '3'}s dictation)</span>
                        </div>
                        <button
                          onClick={() => onShowSystemToast('🔊 Playing simulated encrypted sound feed.', 'info')}
                          className="text-xs font-bold px-2 py-1 bg-slate-900/40 hover:bg-slate-900 text-indigo-300 border border-slate-800 rounded"
                        >
                          Play
                        </button>
                      </div>
                    )}

                    {m.type === 'image' && (
                      <div className="space-y-1.5 max-w-sm rounded-lg overflow-hidden border border-slate-800">
                        <img referrerPolicy="no-referrer" src={m.mediaUrl} alt={m.text} className="w-full h-auto object-cover max-h-48 cursor-zoom-in" onClick={() => window.open(m.mediaUrl)} />
                        <span className="text-[10px] text-slate-400 p-1 block italic">{m.text}</span>
                      </div>
                    )}

                    {m.type === 'file' && (
                      <div className="flex items-center gap-3 bg-slate-900/60 p-2.5 rounded-xl border border-slate-850">
                        <File className="h-8 w-8 text-teal-400 flex-shrink-0" />
                        <div className="text-left min-w-0">
                          <span className="text-xs font-bold text-slate-100 block truncate">{m.text}</span>
                          <span className="text-[9px] text-slate-400 font-mono uppercase block">Secured PDF • 1.4 MB</span>
                        </div>
                        <a
                          href={m.mediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 px-2 text-[10px] font-bold bg-slate-950 border border-slate-800 hover:border-slate-700 text-teal-300 rounded transition"
                        >
                          Download
                        </a>
                      </div>
                    )}

                    {/* Reactions Pill Block */}
                    {m.reactions && m.reactions.length > 0 && (
                      <div className="flex gap-1 absolute -bottom-2 right-2 flex-wrap">
                        {m.reactions.map((r, ri) => (
                          <span key={ri} className="bg-slate-900 border border-slate-800 text-[9px] px-1 rounded-full text-slate-300" title={`By ${r.userNumber}`}>
                            {r.emoji}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* HOVER QUICK FLOATING INTERACTIONS BAR */}
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-3 right-0 -translate-y-1/2 flex items-center gap-1 bg-slate-950 border border-slate-800 p-1.5 rounded-lg shadow-2xl transition-all duration-200 z-10">
                      
                      {/* Reactions */}
                      <button onClick={() => handleReactToMessage(m.id, '👍')} className="text-[10px] hover:scale-125 transition-all">👍</button>
                      <button onClick={() => handleReactToMessage(m.id, '❤️')} className="text-[10px] hover:scale-125 transition-all">❤️</button>
                      <button onClick={() => handleReactToMessage(m.id, '🔥')} className="text-[10px] hover:scale-125 transition-all">🔥</button>
                      <button onClick={() => handleReactToMessage(m.id, '😂')} className="text-[10px] hover:scale-125 transition-all">😂</button>

                      <span className="h-3 w-px bg-slate-800 mx-1" />

                      {/* Reply */}
                      <button
                        onClick={() => setReplyTarget(m)}
                        title="Reply"
                        className="p-1 text-slate-400 hover:text-indigo-400 rounded transition"
                      >
                        <Reply className="h-3.5 w-3.5" />
                      </button>

                      {/* Forward */}
                      <button
                        onClick={() => triggerForwardMessage(m)}
                        title="Forward secure message to peers"
                        className="p-1 text-slate-400 hover:text-teal-400 rounded transition"
                      >
                        <Forward className="h-3.5 w-3.5" />
                      </button>

                      {/* Edit (only if self) */}
                      {isSelf && m.type === 'text' && !m.isDeleted && (
                        <button
                          onClick={() => handleStartEdit(m)}
                          title="Edit text"
                          className="p-1 text-slate-400 hover:text-yellow-400 rounded transition"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {/* Delete (only if self) */}
                      {isSelf && !m.isDeleted && (
                        <button
                          onClick={() => handleDeleteMessage(m.id)}
                          title="Delete message"
                          className="p-1 text-slate-400 hover:text-red-400 rounded transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                  </div>

                  {/* Footnote timestamp and edit flag */}
                  <div className="text-[9px] text-slate-500 font-mono flex items-center gap-1">
                    <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {m.isEdited && <span className="text-yellow-500 font-bold italic">• Edited</span>}
                    {m.isDeleted && <span className="text-red-500 font-bold italic">• Deleted</span>}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      {/* 3. Reply Ribbon Target Indicator */}
      {replyTarget && (
        <div className="bg-slate-950 border-t border-indigo-500/20 px-4 py-2 flex justify-between items-center text-xs animate-slideUp">
          <div className="flex items-center gap-2 text-indigo-300">
            <Reply className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">Replying to <strong>{replyTarget.senderName}</strong>: {replyTarget.text}</span>
          </div>
          <button onClick={() => setReplyTarget(null)} className="p-1 text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4. Edit Inline Input Overlay */}
      {editingMessage && (
        <div className="bg-slate-950 border-t border-amber-500/20 px-4 py-3 flex gap-3 items-center z-10">
          <input
            type="text"
            className="flex-1 bg-slate-900 border border-slate-800 text-white rounded-xl px-3.5 py-2 text-xs outline-none focus:border-amber-400"
            value={editingText}
            onChange={(e) => setEditingText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveEdit();
              if (e.key === 'Escape') setEditingMessage(null);
            }}
          />
          <button
            onClick={handleSaveEdit}
            className="p-2 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition"
          >
            Save Edit
          </button>
          <button
            onClick={() => setEditingMessage(null)}
            className="p-2 font-semibold text-slate-400 text-xs hover:text-white"
          >
            Cancel
          </button>
        </div>
      )}

      {/* 5. Footer Input Area (Voice, Attachment buttons) */}
      {!editingMessage && (
        <form onSubmit={handleSendText} className="p-3 bg-slate-950 border-t border-slate-800/80 flex items-center gap-2">
          
          <div className="flex items-center gap-1 text-slate-400">
            {/* Image Attach */}
            <button
              type="button"
              onClick={() => triggerMockUpload('image')}
              className="p-2.5 hover:text-white hover:bg-slate-900 rounded-lg transition"
              title="Upload photos"
            >
              <Image className="h-4.5 w-4.5" />
            </button>

            {/* General file attach */}
            <button
              type="button"
              onClick={() => triggerMockUpload('file')}
              className="p-2.5 hover:text-white hover:bg-slate-900 rounded-lg transition"
              title="Share file packet"
            >
              <File className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="flex-1 relative">
            <input
              id="message-text-input"
              type="text"
              required={!isRecordingAudio}
              disabled={isRecordingAudio}
              placeholder={isRecordingAudio ? "🎙️ Active audio capture..." : "Send AES payload..."}
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              className="w-full text-xs md:text-sm bg-slate-900 border border-slate-800 text-white rounded-xl py-3 pl-4 pr-10 outline-none focus:border-indigo-500 disabled:opacity-40 select-all"
            />
            
            {/* Quick Emoji Picker Button */}
            <button
              type="button"
              onClick={() => {
                setTypedText(prev => prev + ' 🚀 Connect Everyone! 🌍 ');
                onShowSystemToast('Aesthetic campaign tag appended!', 'info');
              }}
              className="absolute right-3 top-3.5 text-slate-500 hover:text-white transition"
              title="Append template signature"
            >
              <Smile className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Record Audio Button */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`h-11 w-11 rounded-xl flex items-center justify-center border transition-all ${isRecordingAudio ? 'bg-red-500/20 border-red-500/40 text-red-400 animate-pulse' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'}`}
              title="Push to speak"
            >
              <Mic className="h-4.5 w-4.5" />
            </button>

            {/* Send Text Button */}
            <button
              id="btn-chat-send"
              type="submit"
              disabled={!typedText.trim() || isRecordingAudio}
              className="h-11 w-11 bg-indigo-500 text-black font-semibold rounded-xl flex items-center justify-center hover:bg-indigo-400 active:scale-95 disabled:opacity-35 disabled:hover:bg-indigo-500 cursor-pointer transition-all"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </div>

        </form>
      )}

      {/* MODAL: INVITE USERS TO GROUP MEET */}
      {showInviteModal && (
        <div id="invite-modal-backdrop" className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-sm w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-sm text-slate-100 uppercase tracking-wider">Invite Ally by HC Number</h4>
              <button onClick={() => setShowInviteModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">Users can be instant-added to the global conference room via their uniquely assigned calling ID.</p>
            
            <form onSubmit={handleInviteUser} className="space-y-3">
              <input
                id="invite-hc-input"
                type="text"
                required
                placeholder="e.g. HC100003"
                value={inviteHcNumber}
                onChange={(e) => setInviteHcNumber(e.target.value)}
                className="w-full text-sm bg-slate-950 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="w-full bg-indigo-500 hover:bg-indigo-400 text-slate-950 text-xs font-bold py-2.5 rounded-lg transition"
              >
                Add Member to Conversation
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORWARD MESSAGE DIALOG */}
      {showForwardModal && forwardMessageTarget && (
        <div id="forward-modal-backdrop" className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-sm text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Forward className="h-4.5 w-4.5 text-indigo-400" />
                Forward Encrypted Packet
              </h4>
              <button onClick={() => { setShowForwardModal(false); setForwardMessageTarget(null); }} className="text-slate-400 hover:text-white">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Select an allied conference or chat address to forward the original message:
              <br/> 
              <strong className="text-indigo-300">"{forwardMessageTarget.text}"</strong>
            </p>

            {/* List all other chats */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {allUsers.filter(u => u.hcNumber !== currentUser.hcNumber).map(u => {
                const dummyChat: Chat = {
                  id: `chat-${currentUser.hcNumber}-${u.hcNumber}`,
                  type: 'private',
                  participants: [currentUser.hcNumber, u.hcNumber],
                  messages: [],
                  createdAt: ''
                };
                return (
                  <button
                    key={u.id}
                    onClick={() => handleExecuteForward(dummyChat)}
                    className="w-full flex items-center gap-3 p-2 bg-slate-950/60 hover:bg-indigo-950/40 border border-slate-850/60 rounded-lg text-left text-xs text-white transition-all"
                  >
                    <img referrerPolicy="no-referrer" src={u.profilePic} className="h-7 w-7 rounded-md object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate">{u.displayName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{u.hcNumber}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
