import { Schema, model } from 'mongoose';
import type { TelegramUser, Message } from '@shared/schema';

// User Schema
const userSchema = new Schema<TelegramUser>({
  chatId: { type: Number, required: true, unique: true },
  username: { type: String, default: null },
  firstName: { type: String, default: null },
  lastName: { type: String, default: null },
  step: { type: Number, default: 0 },
  onboardingPhase: { type: Number, default: 0 },
  captureAccount: { type: String, default: null },
  captureDeposit: { type: String, default: null },
  validatedAccount: { type: Boolean, default: false },
  validatedDeposit: { type: Boolean, default: false },
  registeredAt: { type: Date, default: Date.now },
});

// Message Schema
const messageSchema = new Schema<Message>({
  chatId: { type: Number, required: true },
  username: { type: String, default: null },
  messageType: { type: String, required: true, enum: ['text', 'photo', 'video', 'bot_response'] },
  content: { type: String, default: null },
  fileId: { type: String, default: null },
  timestamp: { type: Date, default: Date.now },
});

export const UserModel = model<TelegramUser>('User', userSchema);
export const MessageModel = model<Message>('Message', messageSchema);
