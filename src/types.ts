/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserStatus = 'online' | 'offline' | 'away';

export interface User {
  id: string;
  email: string;
  phone?: string;
  displayName: string;
  hcNumber: string; // e.g., HC100001
  status: UserStatus;
  bio: string;
  profilePic: string; // Base64 or URL
  lastSeen: string;
  isPremium: boolean;
  friends: string[]; // List of HC numbers
  blocked: string[]; // List of HC numbers
  favorites: string[]; // List of HC numbers
  isTwoFactorEnabled: boolean;
  joinedAt: string;
  isSuspended?: boolean;
  isBanned?: boolean;
}

export type MessageType = 'text' | 'voice' | 'image' | 'file';

export interface MessageReaction {
  userNumber: string;
  emoji: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderName: string;
  senderNumber: string;
  text: string;
  type: MessageType;
  mediaUrl?: string; // For voice duration, file name, download link
  createdAt: string;
  reactions?: MessageReaction[];
  replyToId?: string;
  replyToText?: string;
  isEdited?: boolean;
  isDeleted?: boolean;
}

export type ChatType = 'private' | 'group';

export interface Chat {
  id: string;
  type: ChatType;
  name?: string; // For group chat
  avatar?: string;
  adminNumber?: string; // Admin HC number for groups
  participants: string[]; // List of HC numbers
  messages: Message[];
  unreadCount?: {[userNumber: string]: number};
  createdAt: string;
}

export type CallType = 'audio' | 'video' | 'group-audio' | 'group-video';
export type CallStatus = 'ringing' | 'connected' | 'ended' | 'missed' | 'rejected';

export interface Call {
  id: string;
  type: CallType;
  callerNumber: string;
  callerName: string;
  callerPic: string;
  receiverNumbers: string[];
  status: CallStatus;
  startTime?: string;
  endTime?: string;
  duration?: number; // In seconds
  isRecording?: boolean;
  recordingUrl?: string;
}

export interface CallLog {
  id: string;
  type: CallType;
  isIncoming: boolean;
  peerName: string;
  peerNumber: string;
  status: CallStatus;
  duration: number; // in seconds
  timestamp: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  callsToday: number;
  revenue: number;
  dailyCalls: { date: string; count: number }[];
  monthlyActiveUsers: { month: string; count: number }[];
  growth: { month: string; rate: number }[];
  fraudReports: number;
}

export interface AbuseReport {
  id: string;
  reporterNumber: string;
  reportedNumber: string;
  reason: string;
  timestamp: string;
  status: 'pending' | 'reviewed' | 'resolved';
}

export interface LoginLog {
  id: string;
  userNumber: string;
  ipAddress: string;
  device: string;
  timestamp: string;
  status: 'success' | 'failed-2fa' | 'failed-password' | 'blocked';
}
