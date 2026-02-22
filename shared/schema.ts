import { z } from "zod";

// MongoDB User Schema - tracks Telegram users through the 5-step flow
export interface TelegramUser {
  _id?: string;
  chatId: number;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  step: number; // 1-5: account creation → screenshot → deposit request → deposit proof → VIP access
  onboardingPhase: number; // 0: waiting for country, 1: sent proof waiting for response, 2: completed onboarding
  captureAccount: string | null; // Telegram file_id for account screenshot
  captureDeposit: string | null; // Telegram file_id for deposit screenshot
  validatedAccount: boolean;
  validatedDeposit: boolean;
  registeredAt: Date;
}

// Message history tracking
export interface Message {
  _id?: string;
  chatId: number;
  username: string | null;
  messageType: 'text' | 'photo' | 'video' | 'bot_response';
  content: string | null;
  fileId: string | null;
  timestamp: Date;
}

// Admin credentials (hardcoded for now)
export interface AdminCredentials {
  username: string;
  password: string;
}

// Statistics response
export interface Statistics {
  totalUsers: number;
  validatedAccounts: number;
  validatedDeposits: number;
  successRate: number;
  lastMassDM?: {
    success: number;
    failed: number;
    failedUserIds: number[];
    timestamp: Date;
  };
}

// Mass DM request
export const massDmSchema = z.object({
  messageType: z.enum(['text', 'photo', 'video']),
  text: z.string().optional(),
  fileUrl: z.string().optional(),
  caption: z.string().optional(),
  buttonText: z.string().optional(),
  buttonUrl: z.string().optional(),
});

export type MassDmRequest = z.infer<typeof massDmSchema>;

// Validation action
export const validationSchema = z.object({
  chatId: z.number(),
  action: z.enum(['approve', 'reject']),
  type: z.enum(['account', 'deposit']),
});

export type ValidationRequest = z.infer<typeof validationSchema>;

// Login schema
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type LoginRequest = z.infer<typeof loginSchema>;

// Custom message schema (for sending to specific user)
export const customMessageSchema = z.object({
  chatId: z.number(),
  message: z.string().min(1, "Message is required"),
});

export type CustomMessageRequest = z.infer<typeof customMessageSchema>;

// Mass DM Result
export interface MassDMResult {
  success: number;
  failed: number;
  failedUserIds: number[];
}
