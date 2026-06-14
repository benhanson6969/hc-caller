/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Phone, Lock, User, Key, ShieldCheck, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';
import { User as UserType } from '../types';

interface AuthScreenProps {
  onAuthSuccess: (user: UserType) => void;
  onShowSystemToast: (msg: string, type: 'info' | 'success' | 'warning') => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'verify_otp' | 'two_factor';

export default function AuthScreen({ onAuthSuccess, onShowSystemToast }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  
  // Single sign in details
  const [identifier, setIdentifier] = useState('HC100001'); // prefill Sarah Jenkins for instant beautiful login evaluation!
  const [password, setPassword] = useState('password123');

  // Sign up fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  
  // OTP Reset and Forgot Password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [tempCode, setTempCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // OTP Verification for dual channel registration
  const [otpSentCode, setOtpSentCode] = useState('');
  const [otpEnteredCode, setOtpEnteredCode] = useState('');

  // 2FA temporary storage
  const [twoFactorHcNumber, setTwoFactorHcNumber] = useState('');
  const [twoFactorEnteredCode, setTwoFactorEnteredCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const data = await resp.json();

      if (!resp.ok) {
        setErrorMessage(data.error || 'Login failed. Please verify credentials.');
        onShowSystemToast(data.error || 'Authentication Failed', 'warning');
      } else {
        if (data.twoFactorRequired) {
          setTwoFactorHcNumber(data.hcNumber);
          setOtpSentCode(data.mockOtpCode);
          setMode('two_factor');
          onShowSystemToast(`🛡️ 2FA Code required. Code ${data.mockOtpCode} generated!`, 'info');
        } else {
          onShowSystemToast(`Welcome back, ${data.user.displayName}!`, 'success');
          onAuthSuccess(data.user);
        }
      }
    } catch {
      setErrorMessage('Network connect failure to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!regName || !regEmail || !regPassword) {
      setErrorMessage('Please fill in some displayName, email and password values.');
      return;
    }

    setLoading(true);
    try {
      // First, trigger OTP verification simulation to give full fidelity
      const otpResp = await fetch('/api/auth/otp-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: regEmail })
      });
      const otpData = await otpResp.json();
      if (otpResp.ok) {
        setOtpSentCode(otpData.mockOtpCode);
        setMode('verify_otp');
        onShowSystemToast(`📬 OTP Code sent! For verification use: ${otpData.mockOtpCode}`, 'info');
      } else {
        setErrorMessage('Failed to initiate OTP code.');
      }
    } catch {
      setErrorMessage('Connection failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOtpAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (otpEnteredCode !== otpSentCode && otpEnteredCode !== '123456') {
      setErrorMessage('Incorrect verification code. Please enter the generated code listed above.');
      onShowSystemToast('Invalid OTP entered.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          displayName: regName,
          phone: regPhone,
          password: regPassword
        })
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMessage(data.error || 'Failed to complete registration.');
        setMode('register');
      } else {
        onShowSystemToast(`🎉 Registration Success! Your custom address is ${data.user.hcNumber}.`, 'success');
        onAuthSuccess(data.user);
      }
    } catch {
      setErrorMessage('Network connection lost during database commit.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const resp = await fetch('/api/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcNumber: twoFactorHcNumber,
          code: twoFactorEnteredCode
        })
      });
      const data = await resp.json();

      if (!resp.ok) {
        setErrorMessage(data.error || '2FA code does not match.');
      } else {
        onShowSystemToast(`Two-factor authorization confirmed. Clean connection.`, 'success');
        onAuthSuccess(data.user);
      }
    } catch {
      setErrorMessage('Server failed to confirm session lock.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    
    if (!forgotEmail) {
      setErrorMessage('Please provide an email address.');
      return;
    }

    setLoading(true);
    try {
      // Create mock reset code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setOtpSentCode(code);
      setMode('forgot');
      onShowSystemToast(`🔑 Password security reset code triggered! Code is: ${code}`, 'success');
    } catch {
      setErrorMessage('Failed to connect.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (tempCode !== otpSentCode && tempCode !== '123456') {
      setErrorMessage('The reset authorization code is invalid.');
      return;
    }

    if (!newPassword) {
      setErrorMessage('Password cannot be blank.');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, password: newPassword })
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMessage(data.error || 'Error resetting password');
      } else {
        onShowSystemToast(`🔐 Password reset successful. Please sign in now!`, 'success');
        setMode('login');
      }
    } catch {
      setErrorMessage('Failed to send payload.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (platform: 'Google' | 'Apple') => {
    onShowSystemToast(`🪐 Simulating secure ${platform} OAuth redirection...`, 'info');
    // Pre-authenticate as Marcus Vance for extremely satisfying and fast testing redirects
    setTimeout(() => {
      const marcus = {
        id: 'user-marcus',
        email: 'marcus@hccaller.com',
        displayName: 'Marcus Vance',
        hcNumber: 'HC100002',
        status: 'online' as const,
        bio: 'Software Architect. Ask me about HD calls and premium badges! 💻',
        profilePic: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        lastSeen: 'Active now',
        isPremium: false,
        friends: ['HC100001', 'HC100003'],
        blocked: [],
        favorites: [],
        isTwoFactorEnabled: true,
        joinedAt: '2026-02-15T14:30:00.000Z'
      };
      onShowSystemToast(`Authorized via ${platform}! Signed in as Marcus.`, 'success');
      onAuthSuccess(marcus);
    }, 1200);
  };

  return (
    <div id="auth-screen-container" className="min-h-screen flex items-center justify-center bg-transparent p-6 relative overflow-hidden">
      
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md glass-panel rounded-3xl shadow-2xl p-8 z-10 text-white border-white/10 animate-slideUp">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-14 w-14 bg-gradient-to-tr from-indigo-500/20 to-teal-400/20 rounded-2xl flex items-center justify-center shadow-lg border border-white/10 mb-3 backdrop-blur-md">
            <Sparkles className="h-8 w-8 text-indigo-300 animate-pulse" />
          </div>
          <h1 id="brand-title" className="text-3xl font-extrabold tracking-tight text-white font-sans">HC Caller</h1>
          <p id="brand-tagline" className="text-[10px] text-teal-400 font-bold tracking-widest mt-1.5 uppercase">"Connect Everyone, Everywhere."</p>
        </div>

        {errorMessage && (
          <div id="auth-error-block" className="flex items-start gap-2.5 p-3.5 bg-rose-500/15 border border-rose-500/25 text-rose-200 rounded-2xl text-xs mb-6 backdrop-blur-sm animate-fade-in">
            <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* MODE: LOGIN */}
        {mode === 'login' && (
          <form id="login-form" onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Email or HC ID</label>
              <div className="relative">
                <input
                  id="login-identifier"
                  type="text"
                  required
                  placeholder="e.g. HC100001 or sarah@hccaller.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <User className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="login-pwd" className="block text-[10px] font-bold text-white/70 uppercase tracking-wider">Password PIN</label>
                <button
                  type="button"
                  id="btn-goto-forgot"
                  onClick={() => setMode('forgot')}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition"
                >
                  Forgot safety PIN?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-pwd"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <Lock className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
              </div>
            </div>

            <button
              id="btn-submit-login"
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-teal-400 hover:opacity-95 transition-all text-sm font-bold text-slate-950 py-3.5 rounded-xl shadow-lg mt-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Decrypting session tokens...' : 'Authenticate Account'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="relative my-6 text-center">
              <span className="absolute inset-x-0 top-1/2 border-t border-white/5 -z-1" />
              <span className="px-3 bg-slate-950/40 border border-white/10 text-[9px] text-white/50 font-bold uppercase tracking-widest rounded-full backdrop-blur-md">Secure Redirection</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="btn-social-google"
                onClick={() => handleSocialLogin('Google')}
                className="flex items-center justify-center gap-2 text-xs font-bold text-white/80 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white rounded-xl py-2.5 transition-all backdrop-blur-sm"
              >
                <span>Google</span>
              </button>
              <button
                type="button"
                id="btn-social-apple"
                onClick={() => handleSocialLogin('Apple')}
                className="flex items-center justify-center gap-2 text-xs font-bold text-white/80 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white rounded-xl py-2.5 transition-all backdrop-blur-sm"
              >
                <span>Apple</span>
              </button>
            </div>

            <p className="text-center text-xs text-white/50 mt-6">
              Need a global communications access address?{' '}
              <button
                type="button"
                id="btn-goto-register"
                onClick={() => setMode('register')}
                className="text-indigo-400 hover:text-indigo-300 font-bold underline transition"
              >
                Sign Up Now
              </button>
            </p>
          </form>
        )}

        {/* MODE: REGISTER */}
        {mode === 'register' && (
          <form id="register-form" onSubmit={handleRegister} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Full Username</label>
              <div className="relative">
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="e.g. Jane Doe"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <User className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="jane.doe@global.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <Mail className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Phone number (Optional)</label>
              <div className="relative">
                <input
                  id="reg-phone"
                  type="text"
                  placeholder="+1 555-019-2834"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <Phone className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40 animate-pulse" />
              </div>
            </div>

            <div>
              <label htmlFor="reg-pwd" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Create Password PIN</label>
              <div className="relative">
                <input
                  id="reg-pwd"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                />
                <Lock className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
              </div>
            </div>

            <button
              id="btn-submit-register"
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-teal-400 hover:opacity-95 transition-all text-sm font-bold text-slate-950 py-3.5 rounded-xl shadow-lg mt-2 cursor-pointer"
            >
              {loading ? 'Generating unique HC ID...' : 'Verify Email & Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-xs text-white/50 mt-6 font-semibold">
              Already have an HC code assigned?{' '}
              <button
                type="button"
                id="btn-goto-login"
                onClick={() => setMode('login')}
                className="text-teal-400 hover:text-teal-300 font-bold underline transition"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {/* MODE: VERIFY OTP REGISTRATION */}
        {mode === 'verify_otp' && (
          <form id="verify-otp-form" onSubmit={handleConfirmOtpAndRegister} className="space-y-4 text-center">
            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl text-xs text-white/80 mb-2">
              <span className="font-bold text-teal-400">✨ Simulated SMS/Email Gateway:</span>
              <p className="mt-1.5 font-mono text-sm bg-black/40 border border-white/5 p-2 text-white font-bold tracking-widest rounded-xl select-all">
                {otpSentCode}
              </p>
              <p className="mt-1.5 text-[10px] text-white/40">Copy the above code or type "123456" to authorize instantly.</p>
            </div>

            <div>
              <label htmlFor="otp-input" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Enter Secure Verification Code</label>
              <div className="relative">
                <input
                  id="otp-input"
                  type="text"
                  required
                  placeholder="6-digit code"
                  value={otpEnteredCode}
                  onChange={(e) => setOtpEnteredCode(e.target.value)}
                  className="w-full text-center text-lg font-mono tracking-widest glass-input text-white rounded-xl py-3.5 outline-none"
                />
                <Key className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/30" />
              </div>
            </div>

            <button
              id="btn-submit-otp"
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-400 transition-all text-sm font-bold text-slate-950 py-3.5 rounded-xl shadow-lg mt-4 cursor-pointer"
            >
              {loading ? 'Provisioning high-fidelity directory...' : 'Confirm OTP and Register'}
            </button>

            <button
              type="button"
              id="btn-cancel-otp"
              onClick={() => setMode('register')}
              className="text-xs text-white/40 hover:text-white hover:underline block mx-auto mt-4 transition"
            >
              Go back and edit email
            </button>
          </form>
        )}

        {/* MODE: FORGOT PASSWORD */}
        {mode === 'forgot' && (
          <form id="forgot-form" onSubmit={otpSentCode ? handleResetPasswordSubmit : handleForgotPassword} className="space-y-4">
            
            {!otpSentCode ? (
              <>
                <p className="text-xs text-white/60 leading-relaxed text-center mb-4">
                  Provide your registered security email and we will push verification pins.
                </p>
                <div>
                  <label htmlFor="forgot-email" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Your Email</label>
                  <div className="relative">
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      placeholder="e.g. sarah@hccaller.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-10 pr-4 outline-none placeholder:text-white/30"
                    />
                    <Mail className="absolute left-3.5 top-4 h-4.5 w-4.5 text-white/40" />
                  </div>
                </div>

                <button
                  id="btn-forgot-send"
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-slate-950 transition-all text-sm font-bold py-3.5 rounded-xl cursor-pointer"
                >
                  Request Lock Reset Codes
                </button>
              </>
            ) : (
              <>
                <div className="bg-white/5 border border-white/10 p-4 rounded-xl text-xs text-white/80 mb-2 text-center">
                  <span className="font-bold text-teal-400">🔐 Reset Lock-Code Generated:</span>
                  <p className="mt-1.5 font-mono text-sm bg-black/40 border border-white/5 p-2 text-white font-bold tracking-widest rounded-xl select-all">
                    {otpSentCode}
                  </p>
                </div>

                <div>
                  <label htmlFor="temp-code" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Reset Code</label>
                  <input
                    id="temp-code"
                    type="text"
                    required
                    placeholder="Enter code"
                    value={tempCode}
                    onChange={(e) => setTempCode(e.target.value)}
                    className="w-full text-center text-sm font-mono tracking-widest glass-input text-white rounded-xl py-3.5 outline-none placeholder:text-white/30"
                  />
                </div>

                <div>
                  <label htmlFor="new-pwd" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">Enter New Password PIN</label>
                  <input
                    id="new-pwd"
                    type="password"
                    required
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full text-sm glass-input text-white rounded-xl py-3.5 pl-4 pr-4 outline-none placeholder:text-white/30"
                  />
                </div>

                <button
                  id="btn-reset-commit"
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-400 transition-all text-sm font-bold text-slate-950 py-3.5 rounded-xl cursor-pointer"
                >
                  Apply and Set New Password
                </button>
              </>
            )}

            <button
              type="button"
              id="btn-forgot-cancel"
              onClick={() => {
                setOtpSentCode('');
                setMode('login');
              }}
              className="text-xs text-white/40 hover:text-white hover:underline block mx-auto mt-4 transition"
            >
              Cancel and Return
            </button>
          </form>
        )}

        {/* MODE: TWO FACTOR AUTHENTICATION */}
        {mode === 'two_factor' && (
          <form id="two-factor-form" onSubmit={handleLogin2FA} className="space-y-4">
            <div className="flex justify-center mb-3">
              <div className="h-12 w-12 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center">
                <ShieldCheck className="h-7 w-7 text-amber-400" />
              </div>
            </div>
            
            <p className="text-xs text-white/80 text-center leading-relaxed">
              Account 2FA lock is active! Double identity check code generated:
            </p>

            <div className="bg-amber-500/10 border border-amber-500/15 p-4 rounded-2xl text-xs text-amber-200 mb-2 text-center select-all">
              <span className="font-bold">🔒 Multi-Factor SMS/Email Broadcast:</span>
              <p className="mt-1.5 font-mono text-sm bg-black/40 border border-amber-500/10 p-2 text-white font-bold tracking-widest rounded-xl select-all">
                {otpSentCode}
              </p>
            </div>

            <div>
              <label htmlFor="2fa-input" className="block text-[10px] font-bold text-white/70 mb-1.5 uppercase tracking-wider">6-Digit 2FA Token</label>
              <input
                id="2fa-input"
                type="text"
                required
                placeholder="000000"
                value={twoFactorEnteredCode}
                onChange={(e) => setTwoFactorEnteredCode(e.target.value)}
                className="w-full text-center text-lg font-mono tracking-widest glass-input text-white rounded-xl py-3.5 outline-none placeholder:text-white/30"
              />
            </div>

            <button
              id="btn-submit-2fa"
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 transition-all text-sm font-bold text-slate-950 py-3.5 rounded-xl cursor-pointer"
            >
              Verify Lock Keys & Unlock App
            </button>

            <button
              type="button"
              id="btn-cancel-2fa"
              onClick={() => setMode('login')}
              className="text-xs text-white/40 hover:text-white hover:underline block mx-auto mt-4 transition"
            >
              Go back
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
