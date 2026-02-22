import { bot } from './telegram';
import { UserModel, MessageModel } from '../db/models';
import { REMINDER_MESSAGES, REMINDER_DELAYS } from '../prompts';
import { validateAndRefineResponse } from './ai';
import { Markup } from 'telegraf';
import fs from 'fs/promises';
import path from 'path';

const AFFILIATE_BUTTON_LINK = process.env.AFFILIATE_BUTTON_LINK;

// Store active reminder timeouts per user
const userReminders = new Map<number, NodeJS.Timeout[]>();

// Function to clear all reminders for a user
export function clearUserReminders(chatId: number) {
  const timeouts = userReminders.get(chatId);
  if (timeouts) {
    timeouts.forEach(timeout => clearTimeout(timeout));
    userReminders.delete(chatId);
    console.log(`🗑️  Cleared all reminders for user ${chatId}`);
  }
}

// Function to save reminder message to DB
async function saveReminderMessage(chatId: number, username: string | null, message: string) {
  await MessageModel.create({
    chatId,
    username,
    messageType: 'bot_response',
    content: message,
    fileId: null,
    timestamp: new Date(),
  });
}

// Send a reminder with optional button
async function sendReminder(
  chatId: number,
  message: string,
  withButton: boolean = false
) {
  try {
    const user = await UserModel.findOne({ chatId });
    if (!user) {
      console.log(`⚠️  User ${chatId} not found, skipping reminder`);
      return;
    }

    // Validate and refine the message
    const contextMessage = 'Rappel automatique pour relancer l\'utilisateur';
    const refinedMessage = await validateAndRefineResponse(
      user,
      contextMessage,
      message,
      user.onboardingPhase
    );

    // Send with or without button
    if (withButton && AFFILIATE_BUTTON_LINK) {
      await bot.telegram.sendMessage(chatId, refinedMessage, {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
        ...Markup.inlineKeyboard([
          Markup.button.url('Register ✅', AFFILIATE_BUTTON_LINK)
        ])
      });
    } else {
      await bot.telegram.sendMessage(chatId, refinedMessage, {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true }
      });
    }

    await saveReminderMessage(chatId, user.username, refinedMessage);
    console.log(`⏰ Reminder sent to user ${chatId}: "${message.substring(0, 30)}..."`);
  } catch (error) {
    console.error(`❌ Error sending reminder to ${chatId}:`, error);
  }
}

// Send ad campaign with media from /ads folder
async function sendAdCampaign(chatId: number) {
  try {
    const user = await UserModel.findOne({ chatId });
    if (!user) return;

    // Get list of ad files
    const adsPath = path.resolve(process.cwd(), 'ads');
    const files = await fs.readdir(adsPath);
    
    // Filter text files
    const textFiles = files.filter(f => f.endsWith('.txt'));
    
    if (textFiles.length === 0) {
      console.log('⚠️  No ad files found in /ads folder');
      return;
    }

    // Pick random ad
    const randomAd = textFiles[Math.floor(Math.random() * textFiles.length)];
    const baseName = randomAd.replace('.txt', '');
    
    // Read the text content
    const textPath = path.join(adsPath, randomAd);
    const caption = await fs.readFile(textPath, 'utf-8');
    
    // Look for corresponding media file (photo or video)
    const photoExts = ['.jpg', '.jpeg', '.png'];
    const videoExts = ['.mp4', '.mov'];
    
    let mediaPath: string | null = null;
    let mediaType: 'photo' | 'video' | null = null;
    
    // Check for photo
    for (const ext of photoExts) {
      const possiblePath = path.join(adsPath, baseName + ext);
      try {
        await fs.access(possiblePath);
        mediaPath = possiblePath;
        mediaType = 'photo';
        break;
      } catch {}
    }
    
    // Check for video if no photo found
    if (!mediaPath) {
      for (const ext of videoExts) {
        const possiblePath = path.join(adsPath, baseName + ext);
        try {
          await fs.access(possiblePath);
          mediaPath = possiblePath;
          mediaType = 'video';
          break;
        } catch {}
      }
    }

    // Validate and refine the caption
    const contextMessage = 'Envoi d\'une publicité automatique';
    const refinedCaption = await validateAndRefineResponse(
      user,
      contextMessage,
      caption,
      user.onboardingPhase
    );

    // Send ad with media or just text
    const keyboard = AFFILIATE_BUTTON_LINK ? Markup.inlineKeyboard([
      Markup.button.url('Register ✅', AFFILIATE_BUTTON_LINK)
    ]) : undefined;

    if (mediaPath && mediaType === 'photo') {
      await bot.telegram.sendPhoto(chatId, { source: mediaPath }, {
        caption: refinedCaption,
        parse_mode: 'Markdown',
        ...keyboard
      });
      await saveReminderMessage(chatId, user.username, `[AD Photo] ${refinedCaption}`);
    } else if (mediaPath && mediaType === 'video') {
      await bot.telegram.sendVideo(chatId, { source: mediaPath }, {
        caption: refinedCaption,
        parse_mode: 'Markdown',
        supports_streaming: true,
        ...keyboard
      });
      await saveReminderMessage(chatId, user.username, `[AD Video] ${refinedCaption}`);
    } else {
      // No media found, send text only
      await bot.telegram.sendMessage(chatId, refinedCaption, {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
        ...keyboard
      });
      await saveReminderMessage(chatId, user.username, `[AD Text] ${refinedCaption}`);
    }

    console.log(`📢 Ad campaign sent to user ${chatId}: ${baseName}`);
  } catch (error) {
    console.error(`❌ Error sending ad campaign to ${chatId}:`, error);
  }
}

// Schedule all reminders for a user after /start
export function scheduleReminders(chatId: number, username: string | null) {
  // Clear any existing reminders first
  clearUserReminders(chatId);

  const timeouts: NodeJS.Timeout[] = [];

  // 1. Reminder after 30 minutes if no response
  const timeout30min = setTimeout(async () => {
    const user = await UserModel.findOne({ chatId });
    // Only send if user is still in step 0 (hasn't responded much)
    if (user && user.step === 0 && user.onboardingPhase <= 1) {
      await sendReminder(chatId, REMINDER_MESSAGES.still_there_30min());
    }
  }, REMINDER_DELAYS.STILL_THERE);
  timeouts.push(timeout30min);

  // 2. Reminder after 1 hour if account not created
  const timeout1h = setTimeout(async () => {
    const user = await UserModel.findOne({ chatId });
    // Send if user hasn't created account (step 0 or 1)
    if (user && user.step <= 1) {
      await sendReminder(
        chatId,
        REMINDER_MESSAGES.account_created_1h(),
        true // with button
      );
    }
  }, REMINDER_DELAYS.ACCOUNT_CHECK);
  timeouts.push(timeout1h);

  // 3. Urgent reminder after 6 hours
  const timeout6h = setTimeout(async () => {
    const user = await UserModel.findOne({ chatId });
    // Send if user still hasn't created account
    if (user && user.step <= 1) {
      await sendReminder(
        chatId,
        REMINDER_MESSAGES.urgent_6h(),
        true // with button
      );
    }
  }, REMINDER_DELAYS.URGENT_REMINDER);
  timeouts.push(timeout6h);

  // 4. Start ad campaign after 24 hours
  const timeout24h = setTimeout(async () => {
    const user = await UserModel.findOne({ chatId });
    // Send ads if user still hasn't completed onboarding
    if (user && user.step < 5) {
      // Send first ad
      await sendAdCampaign(chatId);
      
      // Schedule ads every 6 hours
      const adInterval = setInterval(async () => {
        const currentUser = await UserModel.findOne({ chatId });
        // Stop sending ads if user completed onboarding
        if (!currentUser || currentUser.step >= 5) {
          clearInterval(adInterval);
          console.log(`✅ Stopped ad campaign for user ${chatId} - onboarding completed`);
          return;
        }
        await sendAdCampaign(chatId);
      }, REMINDER_DELAYS.AD_INTERVAL);
      
      // Store the interval as a timeout (for cleanup purposes)
      timeouts.push(adInterval as any);
    }
  }, REMINDER_DELAYS.FIRST_AD);
  timeouts.push(timeout24h);

  // Store all timeouts
  userReminders.set(chatId, timeouts);
  console.log(`⏰ Scheduled ${timeouts.length} reminders for user ${chatId}`);
}

// Cancel reminders when user advances in the flow
export function cancelRemindersOnProgress(chatId: number, newStep: number) {
  if (newStep > 1) {
    // User has progressed, clear early reminders
    clearUserReminders(chatId);
    console.log(`✅ Cleared reminders for user ${chatId} - progressed to step ${newStep}`);
  }
}
