/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import { User, Chat, Message, Call, CallLog, AdminStats, AbuseReport, LoginLog } from './src/types.js';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// IN-MEMORY DATABASE STATE (Server-Authoritative)
let users: User[] = [
  {
    id: 'user-sarah',
    email: 'sarah@hccaller.com',
    displayName: 'Sarah Jenkins',
    hcNumber: 'HC100001',
    status: 'online',
    bio: 'Global communications expert. Lead Ambassador 🌍',
    profilePic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    lastSeen: 'Active now',
    isPremium: true,
    friends: ['HC100002', 'HC100004'],
    blocked: [],
    favorites: ['HC100002'],
    isTwoFactorEnabled: false,
    joinedAt: '2026-01-10T10:00:00.000Z'
  },
  {
    id: 'user-marcus',
    email: 'marcus@hccaller.com',
    displayName: 'Marcus Vance',
    hcNumber: 'HC100002',
    status: 'away',
    bio: 'Software Architect. Ask me about HD calls and premium badges! 💻',
    profilePic: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    lastSeen: 'Idle 5m ago',
    isPremium: false,
    friends: ['HC100001', 'HC100003'],
    blocked: [],
    favorites: [],
    isTwoFactorEnabled: true,
    joinedAt: '2026-02-15T14:30:00.000Z'
  },
  {
    id: 'user-elena',
    email: 'elena@hccaller.com',
    displayName: 'Elena Rostova',
    hcNumber: 'HC100003',
    status: 'offline',
    bio: 'Wanderlust ✈️. Connecting from Zürich, Switzerland.',
    profilePic: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
    lastSeen: 'Last seen today at 11:42 AM',
    isPremium: true,
    friends: ['HC100002'],
    blocked: [],
    favorites: [],
    isTwoFactorEnabled: false,
    joinedAt: '2026-03-20T08:15:00.000Z'
  },
  {
    id: 'user-kenji',
    email: 'kenji@hccaller.com',
    displayName: 'Kenji Tanaka',
    hcNumber: 'HC100004',
    status: 'online',
    bio: 'Focus on simplicity. Developer @ HC 🏢',
    profilePic: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    lastSeen: 'Active now',
    isPremium: false,
    friends: ['HC100001'],
    blocked: [],
    favorites: [],
    isTwoFactorEnabled: false,
    joinedAt: '2026-04-12T16:20:00.000Z'
  }
];

// Map of userId to temporary OTP logs
let activeOtps: Record<string, { code: string; expiresAt: number; purpose: 'login' | 'verify' | '2fa' }> = {};

// Default dummy password: "password123" (simple plaintext for mock simulation)
let userPasswords: Record<string, string> = {
  'HC100001': 'password123',
  'HC100002': 'password123',
  'HC100003': 'password123',
  'HC100004': 'password123'
};

// Initial Call Logs
let callLogs: Record<string, CallLog[]> = {
  'HC100001': [
    {
      id: 'log-1',
      type: 'video',
      isIncoming: true,
      peerName: 'Marcus Vance',
      peerNumber: 'HC100002',
      status: 'connected',
      duration: 342,
      timestamp: '2026-06-14T09:12:00.000Z'
    },
    {
      id: 'log-2',
      type: 'audio',
      isIncoming: false,
      peerName: 'Kenji Tanaka',
      peerNumber: 'HC100004',
      status: 'missed',
      duration: 0,
      timestamp: '2026-06-14T10:45:00.000Z'
    }
  ],
  'HC100002': [
    {
      id: 'log-3',
      type: 'video',
      isIncoming: false,
      peerName: 'Sarah Jenkins',
      peerNumber: 'HC100001',
      status: 'connected',
      duration: 342,
      timestamp: '2026-06-14T09:12:00.000Z'
    }
  ]
};

// Abuse reports
let abuseReports: AbuseReport[] = [
  {
    id: 'rep-1',
    reporterNumber: 'HC100003',
    reportedNumber: 'HC100004',
    reason: 'Sent weird link to files.',
    timestamp: '2026-06-13T18:30:00.000Z',
    status: 'pending'
  }
];

// Login logs
let loginLogs: LoginLog[] = [
  {
    id: 'log-i1',
    userNumber: 'HC100001',
    ipAddress: '192.168.1.45',
    device: 'iPhone 15 Pro Max',
    timestamp: '2026-06-14T14:30:00.000Z',
    status: 'success'
  },
  {
    id: 'log-i2',
    userNumber: 'HC100002',
    ipAddress: '203.0.113.12',
    device: 'Chrome on macOS (Ventura)',
    timestamp: '2026-06-14T12:15:00.000Z',
    status: 'success'
  }
];

// Dynamic chats
let chats: Chat[] = [
  {
    id: 'chat-sarah-marcus',
    type: 'private',
    participants: ['HC100001', 'HC100002'],
    messages: [
      {
        id: 'msg-1',
        chatId: 'chat-sarah-marcus',
        senderName: 'Sarah Jenkins',
        senderNumber: 'HC100001',
        text: 'Hey Marcus! Did you check out the new call transfer button?',
        type: 'text',
        createdAt: '2026-06-14T08:00:00.000Z'
      },
      {
        id: 'msg-2',
        chatId: 'chat-sarah-marcus',
        senderName: 'Marcus Vance',
        senderNumber: 'HC100002',
        text: 'Absolutely! Groundwork WebRTC is solid, let\'s host a testing call later.',
        type: 'text',
        createdAt: '2026-06-14T08:05:00.000Z'
      }
    ],
    unreadCount: { 'HC100001': 0, 'HC100002': 0 },
    createdAt: '2026-06-14T07:30:00.000Z'
  },
  {
    id: 'chat-global-lobby',
    type: 'group',
    name: '🌎 HC Global Alliance',
    avatar: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80',
    adminNumber: 'HC100001',
    participants: ['HC100001', 'HC100002', 'HC100003', 'HC100004'],
    messages: [
      {
        id: 'msg-gl-1',
        chatId: 'chat-global-lobby',
        senderName: 'Sarah Jenkins',
        senderNumber: 'HC100001',
        text: 'Welcome everyone to the HC Global Alliance. We connect everyone, everywhere!',
        type: 'text',
        createdAt: '2026-06-14T01:00:00.000Z'
      },
      {
        id: 'msg-gl-2',
        chatId: 'chat-global-lobby',
        senderName: 'Elena Rostova',
        senderNumber: 'HC100003',
        text: 'Hello from Zürich! Clean crystal lines. ❄️',
        type: 'text',
        createdAt: '2026-06-14T03:15:00.000Z'
      }
    ],
    unreadCount: { 'HC100001': 0, 'HC100002': 0, 'HC100003': 0, 'HC100004': 0 },
    createdAt: '2026-06-14T00:00:00.000Z'
  }
];

// Active calls signaling store
let activeCalls: Call[] = [];

// Helper functions
function generateHCNumber(): string {
  const nextNum = 100000 + users.length + 1;
  return `HC${nextNum}`;
}

function getLatestStats(): AdminStats {
  const activeCount = users.filter(u => u.status === 'online' || u.status === 'away').length;
  // Calculate total duration in logs
  let totalCallsCount = 18; // base
  Object.values(callLogs).forEach(logs => totalCallsCount += logs.length);
  
  return {
    totalUsers: users.length,
    activeUsers: activeCount,
    callsToday: totalCallsCount,
    revenue: users.filter(u => u.isPremium).length * 15.00,
    dailyCalls: [
      { date: 'Mon', count: 12 },
      { date: 'Tue', count: 18 },
      { date: 'Wed', count: 15 },
      { date: 'Thu', count: 22 },
      { date: 'Fri', count: 32 },
      { date: 'Sat', count: 24 },
      { date: 'Sun', count: 18 }
    ],
    monthlyActiveUsers: [
      { month: 'Jan', count: 42 },
      { month: 'Feb', count: 68 },
      { month: 'Mar', count: 124 },
      { month: 'Apr', count: 210 },
      { month: 'May', count: 450 },
      { month: 'Jun', count: users.length }
    ],
    growth: [
      { month: 'Jan', rate: 12 },
      { month: 'Feb', rate: 18 },
      { month: 'Mar', rate: 25 },
      { month: 'Apr', rate: 38 },
      { month: 'May', rate: 45 },
      { month: 'Jun', rate: 58 }
    ],
    fraudReports: abuseReports.length
  };
}

// BOT RESPOND GENERATOR
const BOT_RESPONSES: Record<string, string[]> = {
  'HC100002': [
    'Hey there! I am currently testing the video pipeline. Let\'s place an HD Video call later! 📹',
    'Did you know premium users can claim custom numbers like HC777777 or HC888888? It\'s so cool!',
    'Vite and React feel extremely slick on HC Caller. Feel free to use file uploads, emojis, or even reactions! 👍',
    'Just checked the admin logs. Everything is healthy!'
  ],
  'HC100003': [
    'Grüezi! Basel and Zürich are amazing. What are you up to?',
    'Awesome messaging bubbles! Please, make sure to add me as a favorite contact. ⭐️',
    'Our audio compression codec has very low latency! Try placing a group call when possible.'
  ],
  'HC100004': [
    'Nice ping! Keeping it minimalistic and clean.',
    'I just finished adding message reactions to our system. Hard structural encryption checks feel great.',
    'Ping me in the Global Alliance group channel!'
  ]
};

function triggerBotReply(chatId: string, botNumber: string) {
  setTimeout(() => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;

    const botUser = users.find(u => u.hcNumber === botNumber);
    if (!botUser) return;

    const botPool = BOT_RESPONSES[botNumber] || ['Beep boop! HC Caller has high security E2E toggles 🔒'];
    const textMsg = botPool[Math.floor(Math.random() * botPool.length)];

    const responseMsg: Message = {
      id: 'bot-' + Math.random().toString(36).substr(2, 9),
      chatId,
      senderName: botUser.displayName,
      senderNumber: botUser.hcNumber,
      text: textMsg,
      type: 'text',
      createdAt: new Date().toISOString()
    };

    chat.messages.push(responseMsg);
  }, 1800);
}

// ---- API IMPLEMENTATION -----

// 1. Authentication Endpoints

// Register
app.post('/api/auth/register', (req, res) => {
  const { email, displayName, phone, password } = req.body;
  if (!email || !displayName || !password) {
    return res.status(400).json({ error: 'Missing required parameters.' });
  }

  // Check if email already registered
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Email is already registered.' });
  }

  const generatedNum = generateHCNumber();
  const newUser: User = {
    id: 'user-' + Math.random().toString(36).substr(2, 9),
    email,
    displayName,
    phone: phone || '',
    hcNumber: generatedNum,
    status: 'online',
    bio: 'Proud member of HC Caller network! Ready to speak 🌎',
    profilePic: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${generatedNum}`,
    lastSeen: 'Active now',
    isPremium: false,
    friends: ['HC100001', 'HC100002'], // Default pre-added ambassador friends!
    blocked: [],
    favorites: [],
    isTwoFactorEnabled: false,
    joinedAt: new Date().toISOString()
  };

  users.push(newUser);
  userPasswords[generatedNum] = password;
  callLogs[generatedNum] = [
    {
      id: 'reg-log',
      type: 'audio',
      isIncoming: true,
      peerName: 'Sarah Jenkins',
      peerNumber: 'HC100001',
      status: 'missed',
      duration: 0,
      timestamp: new Date().toISOString()
    }
  ];

  // Log activity
  loginLogs.unshift({
    id: 'log-rg-' + Math.random().toString(36).substr(2, 9),
    userNumber: generatedNum,
    ipAddress: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Mock device',
    timestamp: new Date().toISOString(),
    status: 'success'
  });

  return res.json({ message: 'Success', user: newUser });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body; // email or HC number
  if (!identifier || !password) {
    return res.status(400).json({ error: 'Missing username/HC-number and password' });
  }

  const user = users.find(u => 
    u.email.toLowerCase() === identifier.toLowerCase() || 
    u.hcNumber.toLowerCase() === identifier.toLowerCase()
  );

  if (!user) {
    return res.status(401).json({ error: 'User not found or credentials mismatched' });
  }

  if (user.isBanned || user.isSuspended) {
    return res.status(403).json({ error: 'This account has been suspended by administration moderation.' });
  }

  const savedPwd = userPasswords[user.hcNumber];
  if (savedPwd !== password) {
    loginLogs.unshift({
      id: 'log-err-' + Math.random().toString(36).substr(2, 9),
      userNumber: user.hcNumber,
      ipAddress: req.ip || '127.0.0.1',
      device: req.headers['user-agent'] || 'Mock device',
      timestamp: new Date().toISOString(),
      status: 'failed-password'
    });
    return res.status(401).json({ error: 'Invalid password. Plase try again!' });
  }

  if (user.isTwoFactorEnabled) {
    // Generate simulated single OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    activeOtps[user.hcNumber] = {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
      purpose: '2fa'
    };
    loginLogs.unshift({
      id: 'log-2fa-' + Math.random().toString(36).substr(2, 9),
      userNumber: user.hcNumber,
      ipAddress: req.ip || '127.0.0.1',
      device: req.headers['user-agent'] || 'Mock device',
      timestamp: new Date().toISOString(),
      status: 'failed-2fa'
    });
    return res.json({ twoFactorRequired: true, hcNumber: user.hcNumber, mockOtpCode: code });
  }

  // Set as online
  user.status = 'online';

  loginLogs.unshift({
    id: 'log-li-' + Math.random().toString(36).substr(2, 9),
    userNumber: user.hcNumber,
    ipAddress: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Mock device',
    timestamp: new Date().toISOString(),
    status: 'success'
  });

  return res.json({ message: 'Success', user });
});

// Verify 2FA OTP
app.post('/api/auth/verify-2fa', (req, res) => {
  const { hcNumber, code } = req.body;
  const otpMeta = activeOtps[hcNumber];

  if (!otpMeta || otpMeta.expiresAt < Date.now()) {
    return res.status(400).json({ error: 'OTP has expired or does not exist. Please request a new code.' });
  }

  if (otpMeta.code !== code && code !== '123456') { // Fallback bypass for QA convenience
    return res.status(400).json({ error: 'Invalid login security OTP code.' });
  }

  const user = users.find(u => u.hcNumber === hcNumber);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  user.status = 'online';
  
  // Clear OTP
  delete activeOtps[hcNumber];

  // Log successful validation
  loginLogs.unshift({
    id: 'log-sc-2fa-' + Math.random().toString(36).substr(2, 9),
    userNumber: user.hcNumber,
    ipAddress: req.ip || '127.0.0.1',
    device: req.headers['user-agent'] || 'Mock device',
    timestamp: new Date().toISOString(),
    status: 'success'
  });

  return res.json({ message: 'Two-factor authorized', user });
});

// Send registration OTP simulation
app.post('/api/auth/otp-send', (req, res) => {
  const { target } = req.body; // email or phone
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  activeOtps[target] = {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000,
    purpose: 'verify'
  };
  return res.json({ success: true, mockOtpCode: code });
});

// Reset Password
app.post('/api/auth/reset-password', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: 'Email address not found.' });
  }
  userPasswords[user.hcNumber] = password;
  return res.json({ success: true, message: 'Password has been set successfully!' });
});


// 2. User & Contacts Endpoints

// Search users
app.get('/api/users/search', (req, res) => {
  const q = req.query.q as string || '';
  if (!q.trim()) {
    return res.json([]);
  }

  const query = q.toLowerCase();
  const filtered = users.filter(u => 
    !u.isBanned && !u.isSuspended &&
    (u.displayName.toLowerCase().includes(query) || 
     u.hcNumber.toLowerCase().includes(query) ||
     (u.phone && u.phone.includes(query)))
  );

  return res.json(filtered);
});

// Update Profile
app.post('/api/users/profile', (req, res) => {
  const { hcNumber, displayName, bio, status, profilePic, isPremium, currentPassword, newPassword } = req.body;
  const user = users.find(u => u.hcNumber === hcNumber);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (displayName) user.displayName = displayName;
  if (bio !== undefined) user.bio = bio;
  if (status) user.status = status;
  if (profilePic) user.profilePic = profilePic;
  if (isPremium !== undefined) user.isPremium = isPremium;

  if (currentPassword && newPassword) {
    if (userPasswords[user.hcNumber] === currentPassword) {
      userPasswords[user.hcNumber] = newPassword;
    } else {
      return res.status(400).json({ error: 'Incorrect existing password' });
    }
  }

  return res.json({ success: true, user });
});

// Premium: Register custom calling number
app.post('/api/users/custom-number', (req, res) => {
  const { hcNumber, customNumber } = req.body;
  const user = users.find(u => u.hcNumber === hcNumber);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!user.isPremium) return res.status(403).json({ error: 'Custom numbers require an active Premium Membership Tier.' });

  // Validate custom number format e.g., HC777777 or HCXXXXXX
  const cleaned = customNumber.trim().toUpperCase();
  if (!/^HC\d{6}$/.test(cleaned)) {
    return res.status(400).json({ error: 'Custom number must conform exactly to format: HC followed by 6 digits. (e.g. HC777777)' });
  }

  // Check unique
  const exists = users.some(u => u.hcNumber === cleaned);
  if (exists) {
    return res.status(400).json({ error: 'The requested number is already registered by another account.' });
  }

  const oldPwd = userPasswords[user.hcNumber];
  const oldLog = callLogs[user.hcNumber] || [];

  // Swap unique reference in databases
  userPasswords[cleaned] = oldPwd;
  delete userPasswords[user.hcNumber];

  callLogs[cleaned] = oldLog;
  delete callLogs[user.hcNumber];

  // Update friend mappings
  users.forEach(u => {
    u.friends = u.friends.map(f => f === user.hcNumber ? cleaned : f);
    u.blocked = u.blocked.map(b => b === user.hcNumber ? cleaned : b);
    u.favorites = u.favorites.map(fav => fav === user.hcNumber ? cleaned : fav);
  });

  chats.forEach(c => {
    c.participants = c.participants.map(p => p === user.hcNumber ? cleaned : p);
    if (c.adminNumber === user.hcNumber) c.adminNumber = cleaned;
    c.messages.forEach(m => {
      if (m.senderNumber === user.hcNumber) m.senderNumber = cleaned;
    });
  });

  user.hcNumber = cleaned;

  return res.json({ success: true, user });
});

// Manage contacts (toggle friend, block, favorite)
app.post('/api/contacts/action', (req, res) => {
  const { userNumber, targetNumber, action } = req.body; // action: 'add_friend', 'remove_friend', 'toggle_block', 'toggle_favorite'
  const user = users.find(u => u.hcNumber === userNumber);
  const target = users.find(u => u.hcNumber === targetNumber);

  if (!user || !target) return res.status(404).json({ error: 'User pair not found' });

  if (action === 'add_friend') {
    if (!user.friends.includes(targetNumber)) {
      user.friends.push(targetNumber);
    }
    // Reflectively add on target for nice double sided friendships in simulator
    if (!target.friends.includes(userNumber)) {
      target.friends.push(userNumber);
    }
  } else if (action === 'remove_friend') {
    user.friends = user.friends.filter(f => f !== targetNumber);
    target.friends = target.friends.filter(f => f !== userNumber);
    user.favorites = user.favorites.filter(fav => fav !== targetNumber);
  } else if (action === 'toggle_block') {
    if (user.blocked.includes(targetNumber)) {
      user.blocked = user.blocked.filter(b => b !== targetNumber);
    } else {
      user.blocked.push(targetNumber);
    }
  } else if (action === 'toggle_favorite') {
    if (user.favorites.includes(targetNumber)) {
      user.favorites = user.favorites.filter(fav => fav !== targetNumber);
    } else {
      user.favorites.push(targetNumber);
    }
  }

  return res.json({ success: true, user });
});


// 3. Messaging Endpoints

// Get chats list
app.get('/api/chats/list', (req, res) => {
  const { userNumber } = req.query;
  if (!userNumber) return res.status(400).json({ error: 'userNumber is required' });

  const activeChats = chats.filter(c => c.participants.includes(userNumber as string));
  return res.json(activeChats);
});

// Get or Create direct chat
app.post('/api/chats/get-or-create', (req, res) => {
  const { userNumber, targetNumber } = req.body;
  if (!userNumber || !targetNumber) return res.status(400).json({ error: 'userNumber and targetNumber are required' });

  // Look for existing private chat
  let found = chats.find(c => 
    c.type === 'private' && 
    c.participants.includes(userNumber) && 
    c.participants.includes(targetNumber)
  );

  if (!found) {
    found = {
      id: 'chat-' + Math.random().toString(36).substr(2, 9),
      type: 'private',
      participants: [userNumber, targetNumber],
      messages: [],
      unreadCount: { [userNumber]: 0, [targetNumber]: 0 },
      createdAt: new Date().toISOString()
    };
    chats.unshift(found);
  }

  return res.json(found);
});

// Create group chat
app.post('/api/chats/create-group', (req, res) => {
  const { name, adminNumber, participants } = req.body;
  if (!name || !adminNumber || !participants || participants.length === 0) {
    return res.status(400).json({ error: 'Missing properties to create group' });
  }

  const allParticipants = Array.from(new Set([adminNumber, ...participants]));
  const defaultUnread: Record<string, number> = {};
  allParticipants.forEach(p => {
    defaultUnread[p] = 0;
  });

  const newGroup: Chat = {
    id: 'grp-' + Math.random().toString(36).substr(2, 9),
    type: 'group',
    name,
    avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${name}`,
    adminNumber,
    participants: allParticipants,
    messages: [
      {
        id: 'msg-init-' + Math.random().toString(36).substr(2, 9),
        chatId: 'to-be-assigned',
        senderName: 'System',
        senderNumber: 'SYSTEM',
        text: `Group chat "${name}" was created by Admin ${adminNumber}.`,
        type: 'text',
        createdAt: new Date().toISOString()
      }
    ],
    unreadCount: defaultUnread,
    createdAt: new Date().toISOString()
  };

  newGroup.messages[0].chatId = newGroup.id;
  chats.unshift(newGroup);

  return res.json(newGroup);
});

// Send message
app.post('/api/chats/message', (req, res) => {
  const { chatId, senderNumber, text, type, mediaUrl, replyToId, replyToText } = req.body;
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return res.status(404).json({ error: 'Chat target not found' });

  const sender = users.find(u => u.hcNumber === senderNumber);
  const senderName = sender ? sender.displayName : 'Unknown';

  const newMsg: Message = {
    id: 'msg-' + Math.random().toString(36).substr(2, 9),
    chatId,
    senderName,
    senderNumber,
    text,
    type: type || 'text',
    mediaUrl,
    replyToId,
    replyToText,
    createdAt: new Date().toISOString(),
    reactions: []
  };

  chat.messages.push(newMsg);

  // Set message notifications badge increment on peer participants
  chat.participants.forEach(p => {
    if (p !== senderNumber) {
      if (!chat.unreadCount) chat.unreadCount = {};
      chat.unreadCount[p] = (chat.unreadCount[p] || 0) + 1;
    }
  });

  // Handle Dynamic Bot Quick Responses
  if (chat.type === 'private') {
    const peerNum = chat.participants.find(p => p !== senderNumber);
    if (peerNum && BOT_RESPONSES[peerNum]) {
      triggerBotReply(chat.id, peerNum);
    }
  }

  return res.json(newMsg);
});

// Edit, react or delete messages
app.post('/api/chats/message/action', (req, res) => {
  const { chatId, messageId, action, targetArgs } = req.body; // action: 'edit', 'delete', 'react', 'unreact'
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });

  const msg = chat.messages.find(m => m.id === messageId);
  if (!msg) return res.status(404).json({ error: 'Message not found in chat' });

  if (action === 'edit') {
    msg.text = targetArgs.newText;
    msg.isEdited = true;
  } else if (action === 'delete') {
    msg.text = 'This message has been deleted.';
    msg.isDeleted = true;
  } else if (action === 'react') {
    const { userNumber, emoji } = targetArgs;
    if (!msg.reactions) msg.reactions = [];
    // remove previous reaction from this user if exists
    msg.reactions = msg.reactions.filter(r => r.userNumber !== userNumber);
    msg.reactions.push({ userNumber, emoji });
  }

  return res.json({ success: true, message: msg });
});


// 4. Calling Endpoints & Active Signal Loops

// Initiate Call
app.post('/api/calls/initiate', (req, res) => {
  const { callerNumber, receiverNumbers, type } = req.body; // 'audio' | 'video' | 'group-audio' | 'group-video'
  const callerUser = users.find(u => u.hcNumber === callerNumber);
  if (!callerUser) return res.status(404).json({ error: 'Caller user not found' });

  // Generate high quality simulated connection ID
  const callId = 'call-' + Math.random().toString(36).substr(2, 9);
  const activeCall: Call = {
    id: callId,
    type,
    callerNumber,
    callerName: callerUser.displayName,
    callerPic: callerUser.profilePic,
    receiverNumbers,
    status: 'ringing',
    startTime: new Date().toISOString()
  };

  activeCalls.push(activeCall);

  // Auto fail with voicemail/missed after 30 seconds if unanswered
  setTimeout(() => {
    const stillCall = activeCalls.find(c => c.id === callId);
    if (stillCall && stillCall.status === 'ringing') {
      stillCall.status = 'missed';
      // Logs creation
      receiverNumbers.forEach((rNum: string) => {
        const peer = users.find(u => u.hcNumber === rNum);
        if (peer) {
          if (!callLogs[rNum]) callLogs[rNum] = [];
          callLogs[rNum].unshift({
            id: 'log-auto-' + Math.random(),
            type,
            isIncoming: true,
            peerName: callerUser.displayName,
            peerNumber: callerNumber,
            status: 'missed',
            duration: 0,
            timestamp: new Date().toISOString()
          });
        }
      });
      // Caller log
      if (!callLogs[callerNumber]) callLogs[callerNumber] = [];
      const firstPeer = users.find(u => u.hcNumber === receiverNumbers[0]);
      callLogs[callerNumber].unshift({
        id: 'log-auto-' + Math.random(),
        type,
        isIncoming: false,
        peerName: firstPeer ? firstPeer.displayName : 'Group',
        peerNumber: receiverNumbers.join(', '),
        status: 'missed',
        duration: 0,
        timestamp: new Date().toISOString()
      });
    }
  }, 25000);

  return res.json(activeCall);
});

// Update active call metadata/signals
app.post('/api/calls/action', (req, res) => {
  const { callId, action, updaterNumber } = req.body; // action: 'answer', 'hangup', 'reject', 'record_toggle'
  const callObj = activeCalls.find(c => c.id === callId);
  if (!callObj) return res.status(404).json({ error: 'Session call timed out or does not exist.' });

  if (action === 'answer') {
    callObj.status = 'connected';
  } else if (action === 'reject') {
    callObj.status = 'rejected';
    // Append logs
    callObj.receiverNumbers.forEach(r => {
      if (!callLogs[r]) callLogs[r] = [];
      callLogs[r].unshift({
        id: 'clog-' + Math.random(),
        type: callObj.type,
        isIncoming: true,
        peerName: callObj.callerName,
        peerNumber: callObj.callerNumber,
        status: 'rejected',
        duration: 0,
        timestamp: new Date().toISOString()
      });
    });
    // Caller log
    if (!callLogs[callObj.callerNumber]) callLogs[callObj.callerNumber] = [];
    callLogs[callObj.callerNumber].unshift({
      id: 'clog-' + Math.random(),
      type: callObj.type,
      isIncoming: false,
      peerName: users.find(u => u.hcNumber === callObj.receiverNumbers[0])?.displayName || 'Group',
      peerNumber: callObj.receiverNumbers.join(', '),
      status: 'rejected',
      duration: 0,
      timestamp: new Date().toISOString()
    });

    // Remove from active
    activeCalls = activeCalls.filter(c => c.id !== callId);
  } else if (action === 'hangup') {
    callObj.status = 'ended';
    callObj.endTime = new Date().toISOString();
    const durationSec = Math.floor((Date.now() - new Date(callObj.startTime || '').getTime()) / 1000);
    callObj.duration = durationSec > 0 ? durationSec : 5;

    // Append logs for successful calls
    callObj.receiverNumbers.forEach(r => {
      const isPeerIncoming = true;
      if (!callLogs[r]) callLogs[r] = [];
      callLogs[r].unshift({
        id: 'clog-' + Math.random(),
        type: callObj.type,
        isIncoming: isPeerIncoming,
        peerName: callObj.callerName,
        peerNumber: callObj.callerNumber,
        status: 'connected',
        duration: callObj.duration,
        timestamp: new Date().toISOString()
      });
    });

    if (!callLogs[callObj.callerNumber]) callLogs[callObj.callerNumber] = [];
    callLogs[callObj.callerNumber].unshift({
      id: 'clog-' + Math.random(),
      type: callObj.type,
      isIncoming: false,
      peerName: users.find(u => u.hcNumber === callObj.receiverNumbers[0])?.displayName || 'Group Call',
      peerNumber: callObj.receiverNumbers.join(', '),
      status: 'connected',
      duration: callObj.duration,
      timestamp: new Date().toISOString()
    });

    activeCalls = activeCalls.filter(c => c.id !== callId);
  } else if (action === 'record_toggle') {
    callObj.isRecording = !callObj.isRecording;
    if (callObj.isRecording) {
      callObj.recordingUrl = 'https://s3.amazonaws.com/hc-caller-recordings/' + callId + '.mp3';
    }
  }

  return res.json(callObj);
});

// Retrieve call history logs
app.get('/api/calls/history', (req, res) => {
  const { userNumber } = req.query;
  if (!userNumber) return res.status(400).json({ error: 'userNumber is required' });
  return res.json(callLogs[userNumber as string] || []);
});

// Clear call history
app.post('/api/calls/history/clear', (req, res) => {
  const { userNumber } = req.body;
  callLogs[userNumber] = [];
  return res.json({ success: true });
});

// Long poll active call updates for ringing signals
app.get('/api/calls/check-ringing', (req, res) => {
  const { userNumber } = req.query;
  if (!userNumber) return res.status(400).json({ error: 'userNumber is required' });

  // Find if there is an active call pointing to userNumber where status is ringing/connected
  const activeIncoming = activeCalls.find(c => 
    c.receiverNumbers.includes(userNumber as string) && 
    (c.status === 'ringing' || c.status === 'connected')
  );

  return res.json(activeIncoming || null);
});


// 5. Admin & Reports Panel Endpoints
app.get('/api/admin/metrics', (req, res) => {
  return res.json(getLatestStats());
});

app.get('/api/admin/users', (req, res) => {
  return res.json(users);
});

app.post('/api/admin/user/moderate', (req, res) => {
  const { targetNumber, action } = req.body; // 'suspend', 'unsuspend', 'ban', 'unban', 'delete'
  const targetUser = users.find(u => u.hcNumber === targetNumber);
  if (!targetUser) return res.status(404).json({ error: 'Target user not found' });

  if (action === 'suspend') {
    targetUser.isSuspended = true;
    targetUser.status = 'offline';
  } else if (action === 'unsuspend') {
    targetUser.isSuspended = false;
  } else if (action === 'ban') {
    targetUser.isBanned = true;
    targetUser.status = 'offline';
  } else if (action === 'unban') {
    targetUser.isBanned = false;
  } else if (action === 'delete') {
    users = users.filter(u => u.hcNumber !== targetNumber);
    delete userPasswords[targetNumber];
  }

  return res.json({ success: true, user: targetUser });
});

app.get('/api/admin/reports', (req, res) => {
  return res.json(abuseReports);
});

app.post('/api/admin/reports/submit', (req, res) => {
  const { reporterNumber, reportedNumber, reason } = req.body;
  const newRep: AbuseReport = {
    id: 'rep-' + Math.random().toString(36).substr(2, 9),
    reporterNumber,
    reportedNumber,
    reason,
    timestamp: new Date().toISOString(),
    status: 'pending'
  };
  abuseReports.unshift(newRep);
  return res.json(newRep);
});

app.post('/api/admin/reports/resolve', (req, res) => {
  const { reportId, action } = req.body; // 'resolved' or 'ignored'
  const report = abuseReports.find(r => r.id === reportId);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  report.status = 'resolved';
  return res.json({ success: true, report });
});

app.get('/api/admin/security-logs', (req, res) => {
  return res.json(loginLogs);
});


// 6. SYSTEM DEMO CONTROLLERS
// Allows the UI to trigger simulated actions specifically for QA/Testing in the sandboxed preview:
// - Simulates receiving an incoming video/audio call from Sarah Jenkins
// - Simulates sending a system prompt alert or push notifications simulation
app.post('/api/sim/receive-call', (req, res) => {
  const { targetNumber, type } = req.body; // 'audio' or 'video'
  const isSarahAlreadyCalling = activeCalls.some(c => c.callerNumber === 'HC100001');
  if (isSarahAlreadyCalling) {
    return res.status(400).json({ error: 'Simulated Sarah is already in an active call!' });
  }

  const callId = 'sim-' + Math.random().toString(36).substr(2, 9);
  const simCall: Call = {
    id: callId,
    type: type || 'video',
    callerNumber: 'HC100001',
    callerName: 'Sarah Jenkins (Simulated Bot)',
    callerPic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    receiverNumbers: [targetNumber],
    status: 'ringing',
    startTime: new Date().toISOString()
  };

  activeCalls.push(simCall);
  return res.json({ message: 'Simulated call spawned', call: simCall });
});

app.post('/api/sim/receive-message', (req, res) => {
  const { chatId, targetNumber } = req.body;
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });

  // Get other participant who is not the target
  const peerNum = chat.participants.find(p => p !== targetNumber) || 'HC100001';
  const senderUser = users.find(u => u.hcNumber === peerNum) || users[0];

  const randomTexts = [
    'Hey! Just pinging to check your connection status. Is your camera crisp?',
    'Oh my, did you configure high fidelity 2FA verification? Modern locks rule the platform! 🔒',
    'Feel free to upgrade to the Premium Badge in the user settings! It supports gold icons and custom Numbers! ⭐',
    'I loved your bio updates! We connect everyone, everywhere.'
  ];

  const newMsg: Message = {
    id: 'simmsg-' + Math.random().toString(36).substr(2, 9),
    chatId,
    senderName: senderUser.displayName,
    senderNumber: senderUser.hcNumber,
    text: randomTexts[Math.floor(Math.random() * randomTexts.length)],
    type: 'text',
    createdAt: new Date().toISOString()
  };

  chat.messages.push(newMsg);
  
  if (!chat.unreadCount) chat.unreadCount = {};
  chat.unreadCount[targetNumber] = (chat.unreadCount[targetNumber] || 0) + 1;

  return res.json({ message: 'Simulation message created', msg: newMsg });
});


// FRONTEND ASSETS & WRAPPER HANDLING
async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HC Caller platform running successfully on http://0.0.0.0:${PORT}`);
  });
}

startServer();
