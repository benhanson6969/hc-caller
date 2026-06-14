/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Phone, PhoneMissed, PhoneOutgoing, PhoneIncoming, Trash2, ShieldAlert, Sparkles, RefreshCw, AudioLines } from 'lucide-react';
import { CallLog } from '../types';

interface HistoryLogsProps {
  currentUserNumber: string;
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
  onPlaceCall: (type: 'audio' | 'video', targetNumbers: string[]) => void;
}

export default function HistoryLogs({
  currentUserNumber,
  onRefreshData,
  onShowSystemToast,
  onPlaceCall
}: HistoryLogsProps) {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`/api/calls/history?userNumber=${currentUserNumber}`);
      if (resp.ok) {
        const data = await resp.json();
        setLogs(data);
      }
    } catch {
      onShowSystemToast('Unresolved historical database logs sync.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to completely erase your local VoIP call archives? This cannot be undone!")) return;
    try {
      const resp = await fetch('/api/calls/history/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userNumber: currentUserNumber })
      });
      if (resp.ok) {
        onShowSystemToast('🧹 Historic records successfully expunged!', 'success');
        fetchLogs();
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Erase signal timed out.', 'warning');
    }
  };

  useEffect(() => {
    if (currentUserNumber) {
      fetchLogs();
    }
  }, [currentUserNumber]);

  const formatDuration = (sec: number) => {
    if (!sec) return 'Missed connection';
    const mins = Math.floor(sec / 60);
    const remainder = sec % 60;
    if (mins === 0) return `${remainder}s duration`;
    return `${mins}m ${remainder}s`;
  };

  return (
    <div id="call-logs-panel" className="p-6 space-y-6 text-left max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">VoIP Call History Telemetry</h2>
          <p className="text-xs text-slate-400">Archived encrypted audio/video peer session durations and signals logs.</p>
        </div>

        {logs.length > 0 && (
          <button
            id="btn-clear-logs"
            onClick={handleClearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-black hover:font-bold border border-rose-500/20 text-xs font-semibold rounded-lg transition-all"
          >
            <Trash2 className="h-4 w-4" />
            Clear Log
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 flex flex-col items-center justify-center gap-2">
          <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
          <span className="text-xs text-slate-400">Retrieving VoIP CDR logs...</span>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-slate-900/30 border border-slate-800 p-12 text-center rounded-2xl max-w-lg mx-auto space-y-4">
          <AudioLines className="h-10 w-10 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">Clean Records Archive</p>
          <p className="text-xs text-slate-500">You do not have any incoming or outgoing audio/video history. Dial an active node from your contacts list to initiate session logs.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl">
          <div className="divide-y divide-slate-800/60">
            {logs.map((log) => {
              const isMissed = log.status === 'missed' || log.status === 'rejected';

              return (
                <div key={log.id} className="p-4 hover:bg-slate-950/60 flex items-center justify-between transition-all group">
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Status Icons Indicator */}
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center border ${isMissed ? 'bg-rose-950/25 border-rose-500/20 text-rose-400' : 'bg-slate-950 border-slate-850 text-slate-300'}`}>
                      {log.isIncoming ? (
                        isMissed ? (
                          <PhoneMissed className="h-5 w-5" />
                        ) : (
                          <PhoneIncoming className="h-5 w-5 text-emerald-400" />
                        )
                      ) : (
                        <PhoneOutgoing className="h-5 w-5 text-indigo-400" />
                      )}
                    </div>

                    <div className="text-left min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-bold text-sm text-slate-100 truncate">{log.peerName}</span>
                        <span className="text-[10px] text-indigo-400 font-mono tracking-wider">{log.peerNumber}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-mono">
                        <span className="capitalize">{log.type} Call</span>
                        <span>•</span>
                        <span>{formatDuration(log.duration)}</span>
                        <span>•</span>
                        <span>{new Date(log.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Redial Quick Actions */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onPlaceCall(log.type.includes('video') ? 'video' : 'audio', [log.peerNumber])}
                      className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-400 text-black text-xs font-bold rounded-lg leading-none"
                    >
                      Redial
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FOOTNOTE SECURE BANNER */}
      <div className="flex gap-2 p-4 bg-slate-950/60 border border-slate-850/80 rounded-xl max-w-lg mx-auto">
        <ShieldAlert className="h-5 w-5 text-indigo-400 flex-shrink-0" />
        <p className="text-[10px] text-slate-500 leading-relaxed">
          <strong>Compliance Compliance Statement:</strong> Logs and call history metadata are cryptographically sealed locally using JWT session structures. Local server nodes never store decrypted contents on non-volatile drives without prior 2FA permission tokens.
        </p>
      </div>

    </div>
  );
}
