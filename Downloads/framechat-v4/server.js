const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 5e6 });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const channels = {};

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces))
    for (const iface of interfaces[name])
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
  return 'localhost';
}

io.on('connection', (socket) => {
  console.log(`[+] ${socket.id}`);

  socket.on('admin:create-channel', ({ channelName, secretCode, adminName }, cb) => {
    if (!channelName || !secretCode || !adminName) return cb({ ok: false, error: 'Missing fields.' });
    if (channels[secretCode]) return cb({ ok: false, error: 'Code already in use.' });
    channels[secretCode] = {
      name: channelName, createdBy: adminName,
      members: new Map(), messages: [], voiceUsers: new Set(), adminSocketId: socket.id
    };
    socket.join(secretCode);
    channels[secretCode].members.set(socket.id, { username: adminName, role: 'admin' });
    socket.data = { code: secretCode, username: adminName, role: 'admin' };
    cb({ ok: true, channel: { name: channelName, code: secretCode } });
    broadcastMembers(secretCode);
  });

  socket.on('user:join-channel', ({ secretCode, username }, cb) => {
    if (!secretCode || !username) return cb({ ok: false, error: 'Missing fields.' });
    const ch = channels[secretCode];
    if (!ch) return cb({ ok: false, error: 'Invalid secret code.' });
    socket.join(secretCode);
    ch.members.set(socket.id, { username, role: 'user' });
    socket.data = { code: secretCode, username, role: 'user' };
    cb({ ok: true, channel: { name: ch.name, createdBy: ch.createdBy }, history: ch.messages.slice(-100) });
    broadcastMembers(secretCode);
    socket.to(secretCode).emit('chat:system', { text: `${username} joined the channel`, ts: Date.now() });
  });

  socket.on('chat:message', ({ text }, cb) => {
    const { code, username, role } = socket.data || {};
    if (!code || !username || !text?.trim()) return cb?.({ ok: false });
    const msg = { id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, username, role, text: text.trim(), ts: Date.now(), type: 'text' };
    channels[code].messages.push(msg);
    io.to(code).emit('chat:message', msg);
    cb?.({ ok: true });
  });

  // Photo sharing
  socket.on('chat:photo', ({ dataUrl }, cb) => {
    const { code, username, role } = socket.data || {};
    if (!code || !username || !dataUrl) return cb?.({ ok: false });
    const msg = { id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, username, role, dataUrl, ts: Date.now(), type: 'photo' };
    channels[code].messages.push(msg);
    io.to(code).emit('chat:message', msg);
    cb?.({ ok: true });
  });

  socket.on('admin:announce', ({ text }, cb) => {
    const { code, role } = socket.data || {};
    if (role !== 'admin') return;
    const msg = { text: `📢 ${text}`, ts: Date.now(), isAnnouncement: true };
    channels[code].messages.push({ username: '__system__', ...msg });
    io.to(code).emit('chat:system', msg);
    cb?.({ ok: true });
  });

  socket.on('admin:kick', ({ targetUsername }, cb) => {
    const { code, role } = socket.data || {};
    if (role !== 'admin') return cb?.({ ok: false, error: 'Not admin.' });
    const ch = channels[code];
    if (!ch) return cb?.({ ok: false });
    let targetSocketId = null;
    for (const [sid, member] of ch.members.entries()) {
      if (member.username === targetUsername && member.role !== 'admin') { targetSocketId = sid; break; }
    }
    if (!targetSocketId) return cb?.({ ok: false, error: 'User not found.' });
    io.to(targetSocketId).emit('user:kicked', { message: `You have been removed by the admin.` });
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) { targetSocket.leave(code); targetSocket.data = {}; }
    ch.members.delete(targetSocketId);
    ch.voiceUsers.delete(targetSocketId);
    broadcastMembers(code);
    broadcastVoiceUsers(code);
    io.to(code).emit('voice:peer-left', { fromId: targetSocketId });
    io.to(code).emit('chat:system', { text: `👢 ${targetUsername} was removed by the admin`, ts: Date.now() });
    cb?.({ ok: true });
  });

  socket.on('admin:close-channel', (_, cb) => {
    const { code, role } = socket.data || {};
    if (role !== 'admin') return;
    io.to(code).emit('channel:closed', { message: 'Admin has closed this channel.' });
    io.in(code).socketsLeave(code);
    delete channels[code];
    cb?.({ ok: true });
  });

  // WebRTC voice/video
  socket.on('voice:join', ({ video = false } = {}, cb) => {
    const { code, username } = socket.data || {};
    if (!code) return cb?.({ ok: false });
    const ch = channels[code];
    ch.voiceUsers.add(socket.id);
    const peersInVoice = [...ch.voiceUsers].filter(id => id !== socket.id);
    peersInVoice.forEach(peerId => io.to(peerId).emit('voice:new-peer', { fromId: socket.id, username, video }));
    broadcastVoiceUsers(code);
    cb?.({ ok: true, peers: peersInVoice });
    io.to(code).emit('chat:system', { text: `${video ? '📹' : '🎙️'} ${username} joined ${video ? 'video' : 'voice'}`, ts: Date.now() });
  });

  socket.on('voice:leave', () => leaveVoice(socket));
  socket.on('voice:offer', ({ targetId, offer }) => io.to(targetId).emit('voice:offer', { fromId: socket.id, offer }));
  socket.on('voice:answer', ({ targetId, answer }) => io.to(targetId).emit('voice:answer', { fromId: socket.id, answer }));
  socket.on('voice:ice', ({ targetId, candidate }) => io.to(targetId).emit('voice:ice', { fromId: socket.id, candidate }));

  socket.on('disconnect', () => {
    const { code, username } = socket.data || {};
    if (code && channels[code]) {
      leaveVoice(socket, true);
      channels[code].members.delete(socket.id);
      broadcastMembers(code);
      if (username) io.to(code).emit('chat:system', { text: `${username} left the channel`, ts: Date.now() });
    }
  });

  function leaveVoice(sock, silent = false) {
    const { code, username } = sock.data || {};
    if (!code || !channels[code]) return;
    const ch = channels[code];
    if (ch.voiceUsers.has(sock.id)) {
      ch.voiceUsers.delete(sock.id);
      io.to(code).emit('voice:peer-left', { fromId: sock.id });
      broadcastVoiceUsers(code);
      if (!silent && username) io.to(code).emit('chat:system', { text: `🔇 ${username} left voice`, ts: Date.now() });
    }
  }
});

function broadcastMembers(code) {
  if (!channels[code]) return;
  const list = [...channels[code].members.entries()].map(([id, m]) => ({ ...m, socketId: id }));
  io.to(code).emit('channel:members', { count: list.length, users: list });
}
function broadcastVoiceUsers(code) {
  if (!channels[code]) return;
  const users = [...channels[code].voiceUsers].map(id => {
    const m = channels[code].members.get(id);
    return { id, username: m?.username || '?' };
  });
  io.to(code).emit('voice:users', users);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIP();
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║      FRAME CHAT v4 — MATRIX STYLE        ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log(`║  Local:   http://localhost:${PORT}            ║`);
  console.log(`║  Network: http://${ip}:${PORT}         ║`);
  console.log('╚══════════════════════════════════════════╝\n');
});
