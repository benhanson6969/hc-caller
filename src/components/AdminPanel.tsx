/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  TrendingUp, Users, PhoneCall, DollarSign, ShieldAlert, FileText, Activity,
  Ban, ShieldCheck, Trash2, AlertTriangle, Fingerprint, RefreshCw, Eye
} from 'lucide-react';
import { User, AdminStats, AbuseReport, LoginLog } from '../types';

interface AdminPanelProps {
  currentUserNumber: string;
  onRefreshData: () => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
}

export default function AdminPanel({
  currentUserNumber,
  onRefreshData,
  onShowSystemToast
}: AdminPanelProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [userList, setUserList] = useState<User[]>([]);
  const [reports, setReports] = useState<AbuseReport[]>([]);
  const [securityLogs, setSecurityLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Tabs within admin panel
  const [adminTab, setAdminTab] = useState<'dash' | 'users' | 'reports' | 'security'>('dash');

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // Parallel fetch admin endpoints
      const [resMetrics, resUsers, resReports, resLogs] = await Promise.all([
        fetch('/api/admin/metrics'),
        fetch('/api/admin/users'),
        fetch('/api/admin/reports'),
        fetch('/api/admin/security-logs')
      ]);

      if (resMetrics.ok && resUsers.ok && resReports.ok && resLogs.ok) {
        setStats(await resMetrics.json());
        setUserList(await resUsers.json());
        setReports(await resReports.json());
        setSecurityLogs(await resLogs.json());
      }
    } catch {
      onShowSystemToast('Administrative secure link inaccessible.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleModerateUser = async (targetNumber: string, action: 'suspend' | 'unsuspend' | 'ban' | 'unban' | 'delete') => {
    if ((action === 'delete') && !window.confirm(`Destructive Action: Are you sure you want to completely PURGE account ${targetNumber} from memory?`)) return;
    try {
      const resp = await fetch('/api/admin/user/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetNumber, action })
      });
      if (resp.ok) {
        onShowSystemToast(`Moderation alert: Account ${targetNumber} updated to ${action}!`, 'success');
        fetchAdminData();
        onRefreshData();
      }
    } catch {
      onShowSystemToast('Failed to deploy moderation enforcement.', 'warning');
    }
  };

  const handleResolveReport = async (reportId: string, action: 'resolved' | 'ignored') => {
    try {
      const resp = await fetch('/api/admin/reports/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, action })
      });
      if (resp.ok) {
        onShowSystemToast(`Abuse report resolved as ${action}.`, 'success');
        fetchAdminData();
      }
    } catch {
      onShowSystemToast('Failed to patch report.', 'warning');
    }
  };

  return (
    <div id="admin-panel" className="p-6 space-y-6 text-left max-w-6xl mx-auto">
      
      {/* BRAND & HEADER ACTIONS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Activity className="h-6 w-6 text-indigo-400 animate-pulse" />
            HC Systems Control Panel
          </h2>
          <p className="text-xs text-slate-400">Real-time telemetry, active directory accounts moderation, and compliance fraud filters.</p>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800/80">
          <button
            onClick={() => { fetchAdminData(); onShowSystemToast('Syncing telemetry matrix...', 'info'); }}
            className="p-1.5 px-3 hover:bg-slate-900 rounded-lg text-xs text-slate-300 font-semibold flex items-center gap-1.5"
            title="Reload live nodes data"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Systems
          </button>
        </div>
      </div>

      {/* ADMIN SUB-TABS */}
      <div className="flex gap-2 border-b border-slate-850 pb-2 overflow-x-auto">
        {[
          { id: 'dash', label: 'Dashboard Telemetry', count: null },
          { id: 'users', label: 'User Directory Moderation', count: userList.length },
          { id: 'reports', label: 'Abuse Complaints', count: reports.filter(r => r.status === 'pending').length },
          { id: 'security', label: 'Login IP Telemetry', count: securityLogs.length }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setAdminTab(t.id as any)}
            className={`text-xs font-semibold py-2 px-4 rounded-lg transition-all whitespace-nowrap ${adminTab === t.id ? 'bg-indigo-500 text-slate-950 shadow-lg shadow-indigo-500/10 font-bold' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            {t.label} {t.count !== null && t.count > 0 && <span className="ml-1 px-1.5 py-0.5 bg-rose-500/20 text-rose-400 font-bold text-[9px] rounded-full">{t.count}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-24 space-y-3 flex flex-col items-center justify-center">
          <RefreshCw className="h-10 w-10 text-indigo-500 animate-spin" />
          <span className="text-xs text-slate-400 font-mono">Securing admin credential channels...</span>
        </div>
      ) : (
        <>
          {/* TAB: DASHBOARD TELEMETRY */}
          {adminTab === 'dash' && stats && (
            <div id="admin-telemetry-space" className="space-y-6">
              
              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Total Users */}
                <div id="card-total-users" className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex justify-between items-center text-slate-400 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Total Registers</span>
                    <Users className="h-4.5 w-4.5 text-indigo-400" />
                  </div>
                  <span className="text-2xl font-black text-white block tracking-tight">{stats.totalUsers}</span>
                  <span className="text-[10px] text-teal-400 flex items-center gap-1 font-mono mt-1">
                    <TrendingUp className="h-3 w-3" />
                    +15.2% Growth Rate
                  </span>
                </div>

                {/* Active Users */}
                <div id="card-active-users" className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex justify-between items-center text-slate-400 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Active Channels</span>
                    <Activity className="h-4.5 w-4.5 text-emerald-400" />
                  </div>
                  <span className="text-2xl font-black text-white block tracking-tight">{stats.activeUsers}</span>
                  <span className="text-[10px] text-slate-400 font-mono mt-1">
                    {(stats.activeUsers / stats.totalUsers * 105).toFixed(1)}% Active Load Ratio
                  </span>
                </div>

                {/* Calls Today */}
                <div id="card-calls-today" className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex justify-between items-center text-slate-400 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider">VoIP Calls Today</span>
                    <PhoneCall className="h-4.5 w-4.5 text-indigo-400" />
                  </div>
                  <span className="text-2xl font-black text-white block tracking-tight">{stats.callsToday}</span>
                  <span className="text-[10px] text-indigo-3 w-3 text-indigo-400 font-mono mt-1">
                    Avg length: 5m 4s
                  </span>
                </div>

                {/* Revenue Premium */}
                <div id="card-revenue" className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow">
                  <div className="flex justify-between items-center text-slate-400 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider">Est. Monthly ARPU</span>
                    <DollarSign className="h-4.5 w-4.5 text-amber-500" />
                  </div>
                  <span className="text-2xl font-black text-white block tracking-tight">${stats.revenue.toFixed(2)}</span>
                  <span className="text-[10px] text-amber-400 font-bold flex items-center mt-1">
                    ★ Premium Tier Activated
                  </span>
                </div>

              </div>

              {/* DESIGN HIGH-POLISH CUSTOM SVG ANALYTICS PLOTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Chart 1: Daily VoIP Call Activity */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Daily Call Load Chart (Week-to-week)</span>
                  <div className="h-44 bg-slate-950 rounded-lg p-3 flex flex-col justify-between">
                    <div className="flex-1 flex items-end justify-between gap-1">
                      {stats.dailyCalls.map((d, di) => {
                        const maxVal = Math.max(...stats.dailyCalls.map(c => c.count));
                        const pctHeight = (d.count / maxVal) * 80;
                        return (
                          <div key={di} className="flex-1 flex flex-col justify-end items-center h-full group relative">
                            {/* Floating Tooltip */}
                            <span className="opacity-0 group-hover:opacity-100 absolute bottom-12 bg-indigo-500 text-slate-950 font-bold text-[9px] p-1 rounded transition-opacity duration-200 pointer-events-none z-10">
                              {d.count} calls
                            </span>
                            <div
                              className="w-4 bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-sm group-hover:from-indigo-400 group-hover:to-teal-400 transition-all cursor-pointer"
                              style={{ height: `${pctHeight}%` }}
                            />
                            <span className="text-[10px] text-slate-500 mt-1.5 font-semibold font-mono">{d.date[0]}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Chart 2: Cumulative registers (MongoDB/Postgres Growth) */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-widest block">Monthly Active User Directory Growth</span>
                  <div className="h-44 bg-slate-950 rounded-lg p-3 flex flex-col justify-between">
                    <div className="flex-1 flex items-end justify-between pb-1 relative">
                      {/* Drawing line in pure HTML/SVG */}
                      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <polyline
                          fill="none"
                          stroke="#14b8a6"
                          strokeWidth="2.5"
                          points="5,90 25,80 45,65 65,40 85,25 95,5"
                        />
                        {/* Area glow below polyline */}
                        <polygon
                          fill="rgba(20, 184, 166, 0.08)"
                          points="5,90 25,80 45,65 65,40 85,25 95,5 95,100 5,100"
                        />
                      </svg>

                      {stats.monthlyActiveUsers.map((m, mi) => (
                        <div key={mi} className="flex flex-col items-center z-10">
                          <span className="text-[8px] bg-slate-900 px-1 border border-slate-800 rounded text-slate-300 font-mono font-bold">{m.count}</span>
                          <span className="text-[10px] text-slate-500 font-bold mt-1 uppercase font-mono">{m.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB: SERVICES MODERATION */}
          {adminTab === 'users' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest p-4 block bg-slate-950 border-b border-slate-850">Directory Accounts Audit</span>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                    <tr>
                      <th className="p-3 pl-4">Account Pair</th>
                      <th className="p-3">Email Anchor</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right pr-4">Enforcement Audit Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {userList.map(u => {
                      const isSuspended = u.isSuspended;
                      const isBanned = u.isBanned;
                      
                      return (
                        <tr key={u.id} className="hover:bg-slate-950/40">
                          <td className="p-3 pl-4 flex items-center gap-3">
                            <img referrerPolicy="no-referrer" src={u.profilePic} className="h-8.5 w-8.5 rounded-lg object-cover" />
                            <div>
                              <span className="font-bold text-slate-100 flex items-center gap-1">
                                {u.displayName}
                                {u.isPremium && <span className="text-amber-400" title="Premium subscription">⭐</span>}
                              </span>
                              <span className="text-[10px] text-indigo-400 font-mono block">{u.hcNumber}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono text-slate-400">{u.email}</td>
                          <td className="p-3">
                            {isBanned ? (
                              <span className="px-2 py-0.5 bg-red-500/15 border border-red-500/20 text-red-400 font-bold text-[9px] rounded-full uppercase">Banned</span>
                            ) : isSuspended ? (
                              <span className="px-2 py-0.5 bg-amber-500/15 border border-amber-500/20 text-amber-400 font-bold text-[9px] rounded-full uppercase">Suspended</span>
                            ) : (
                              <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 font-bold text-[9px] rounded-full uppercase">Active</span>
                            )}
                          </td>
                          <td className="p-3 text-right pr-4 space-x-1 whitespace-nowrap">
                            
                            {/* Ban Toggle */}
                            {isBanned ? (
                              <button
                                onClick={() => handleModerateUser(u.hcNumber, 'unban')}
                                className="px-2 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-md text-[10px] font-bold"
                              >
                                Unban
                              </button>
                            ) : (
                              <button
                                onClick={() => handleModerateUser(u.hcNumber, 'ban')}
                                className="px-2 py-1 bg-rose-500/10 hover:bg-rose-500 hover:text-slate-950 text-rose-400 rounded-md text-[10px] font-bold border border-rose-500/20"
                              >
                                Ban Account
                              </button>
                            )}

                            {/* Suspend Toggle */}
                            {isSuspended ? (
                              <button
                                onClick={() => handleModerateUser(u.hcNumber, 'unsuspend')}
                                className="px-2 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-md text-[10px] font-bold"
                              >
                                Revoke Suspension
                              </button>
                            ) : (
                              <button
                                onClick={() => handleModerateUser(u.hcNumber, 'suspend')}
                                className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500 hover:text-slate-950 text-amber-400 rounded-md text-[10px] font-bold border border-amber-500/20"
                              >
                                Suspend
                              </button>
                            )}

                            {/* Purge delete entry */}
                            {u.hcNumber !== 'HC100001' && (
                              <button
                                onClick={() => handleModerateUser(u.hcNumber, 'delete')}
                                className="p-1 hover:bg-red-500/10 text-slate-500 hover:text-red-400 rounded transition"
                                title="Purge database entry"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: ABUSE REPORTS */}
          {adminTab === 'reports' && (
            <div className="space-y-3">
              <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle className="h-4.5 w-4.5 text-rose-500 animate-bounce" />
                Anti-Spam Pending Complaints Audit
              </h3>
              {reports.length === 0 ? (
                <div className="p-12 bg-slate-900 border border-slate-800 border-dashed rounded-xl text-center text-slate-500 text-xs">
                  Zero pending complaints reports recorded. Network directory is working cleanly!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reports.map(r => (
                    <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 relative overflow-hidden" style={{ backgroundImage: r.status === 'pending' ? 'linear-gradient(to top right, rgba(239, 68, 68, 0.02), transparent)' : '' }}>
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-rose-400 font-mono text-[10px] uppercase">Compliance ID: {r.id}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${r.status === 'pending' ? 'bg-red-500/15 border-red-500/20 text-red-400' : 'bg-slate-950 border-slate-850 text-slate-400'}`}>
                          {r.status}
                        </span>
                      </div>

                      <div className="text-left text-xs space-y-1">
                        <p className="text-slate-400">Reporter: <strong className="text-white font-mono">{r.reporterNumber}</strong></p>
                        <p className="text-slate-400 font-medium">Reported Target: <strong className="text-rose-400 font-mono">{r.reportedNumber}</strong></p>
                        <p className="text-slate-200 mt-2 bg-slate-950 py-2.5 px-3 border border-slate-850/80 rounded italic">"{r.reason}"</p>
                      </div>

                      <div className="flex gap-2 justify-end pt-2 border-t border-slate-800/60">
                        {r.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleResolveReport(r.id, 'ignored')}
                              className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 text-[10px] font-bold rounded-lg border border-slate-800 transition-all"
                            >
                              Dismiss Complaint
                            </button>
                            <button
                              onClick={() => {
                                handleModerateUser(r.reportedNumber, 'suspend');
                                handleResolveReport(r.id, 'resolved');
                              }}
                              className="px-2.5 py-1.5 bg-rose-500 hover:bg-rose-400 text-slate-950 text-[10px] font-bold rounded-lg transition-all"
                            >
                              Enforce Suspend & Resolve
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: SECURE ACCESS CONTROL SECURITY LOGS */}
          {adminTab === 'security' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
              <span className="p-4 bg-slate-950 border-b border-slate-850 text-[10px] text-indigo-400 font-mono uppercase font-bold block">Access Security & Devices telemetry</span>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                    <tr>
                      <th className="p-3 pl-4">Account ID</th>
                      <th className="p-3">Client IP Address</th>
                      <th className="p-3">Device Fingerprint Signature</th>
                      <th className="p-3">Verification Flag</th>
                      <th className="p-3 text-right pr-4">UTC Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono">
                    {securityLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-950/40 text-[11px] text-slate-300">
                        <td className="p-3 pl-4 font-bold text-slate-100">{log.userNumber}</td>
                        <td className="p-3 text-slate-400">{log.ipAddress}</td>
                        <td className="p-3 text-slate-400 truncate max-w-[200px]" title={log.device}>{log.device}</td>
                        <td className="p-3">
                          {log.status === 'success' ? (
                            <span className="text-emerald-400 font-bold">● SHA-256 VALID</span>
                          ) : (
                            <span className="text-rose-400 font-bold">✖ {log.status.toUpperCase()}</span>
                          )}
                        </td>
                        <td className="p-3 text-right pr-4 text-slate-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </>
      )}

    </div>
  );
}
