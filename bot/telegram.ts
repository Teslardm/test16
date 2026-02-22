import { Telegraf, Context, Markup } from 'telegraf';
import { message } from 'telegraf/filters';
import { UserModel, MessageModel } from '../db/models';
import { getAIResponse, validateAndRefineResponse } from './ai';
import { WELCOME_MESSAGES, ACCOUNT_MESSAGES, DEPOSIT_MESSAGES, VALIDATION_MESSAGES } from '../prompts';
import { scheduleReminders, clearUserReminders, cancelRemindersOnProgress } from './reminders';
import { InputFile } from 'telegraf/types';
import path from 'path';

// All configuration must come from environment variables (Replit Secrets)
const BOT_TOKEN = process.env.BOT_TOKEN;
const AFFILIATE_BUTTON_LINK = process.env.AFFILIATE_BUTTON_LINK;
const VIP_CHANNEL = process.env.VIP_CHANNEL;
const VIDEO_URL = process.env.VIDEO_URL;
const SECRET_CHANNEL_LINK = process.env.SECRET_CHANNEL_LINK || 'https://t.me/teste';

// Proof files paths (relative to workspace root)
const PROOF_FILE_1_PATH = process.env.PROOF_FILE_1_PATH;
const PROOF_FILE_2_PATH = process.env.PROOF_FILE_2_PATH;
const PROOF_FILE_3_PATH = process.env.PROOF_FILE_3_PATH;

// Custom messages
const RUSSIA_MESSAGE = process.env.RUSSIA_MESSAGE;

// Admin chat ID for receiving screenshots directly
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID ? parseInt(process.env.ADMIN_CHAT_ID) : null;

const requiredEnvVars = ['BOT_TOKEN', 'AFFILIATE_BUTTON_LINK', 'VIP_CHANNEL', 'VIDEO_URL', 'PROOF_FILE_1_PATH', 'PROOF_FILE_2_PATH', 'PROOF_FILE_3_PATH', 'RUSSIA_MESSAGE'];
const missingVars = requiredEnvVars.filter(v => !process.env[v]);
if (missingVars.length > 0) {
  console.warn(`⚠️  Missing bot environment variables: ${missingVars.join(', ')} - Bot features will be disabled`);
}

export const bot = BOT_TOKEN ? new Telegraf(BOT_TOKEN) : null as any;

// Store active timeouts for each user to cancel them if user responds early
const activeTimeouts = new Map<number, NodeJS.Timeout>();

// Cancel pending timeout for a user
function cancelPendingTimeout(chatId: number) {
  const timeout = activeTimeouts.get(chatId);
  if (timeout) {
    clearTimeout(timeout);
    activeTimeouts.delete(chatId);
    console.log(`⏹️  Cancelled pending timeout for user ${chatId}`);
  }
}

// Save message to database
async function saveMessage(
  chatId: number,
  username: string | null,
  messageType: 'text' | 'photo' | 'video' | 'bot_response',
  content: string | null,
  fileId: string | null
) {
  await MessageModel.create({
    chatId,
    username,
    messageType,
    content,
    fileId,
    timestamp: new Date(),
  });
}

// Get or create user
async function getOrCreateUser(ctx: Context) {
  const chatId = ctx.chat!.id;
  const username = ctx.from?.username || null;
  const firstName = ctx.from?.first_name || null;
  const lastName = ctx.from?.last_name || null;

  let user = await UserModel.findOne({ chatId });
  
  if (!user) {
    user = await UserModel.create({
      chatId,
      username,
      firstName,
      lastName,
      step: 0,
      onboardingPhase: 0,
      captureAccount: null,
      captureDeposit: null,
      validatedAccount: false,
      validatedDeposit: false,
      registeredAt: new Date(),
    });
  }

  return user;
}

if (bot) {
// Start command - welcome message
bot.command('start', async (ctx) => {
  const chatId = ctx.chat!.id;
  const firstName = ctx.from?.first_name || 'champion';
  
  // Check if user already exists in database
  let user = await UserModel.findOne({ chatId });
  const isExistingUser = !!user;
  
  // If user already exists, do nothing and continue with their current phase
  if (isExistingUser) {
    console.log(`👤 User ${chatId} already exists - ignoring /start command`);
    return;
  }
  
  // Create new user
  const username = ctx.from?.username || null;
  const lastName = ctx.from?.last_name || null;
  
  user = await UserModel.create({
    chatId,
    username,
    firstName,
    lastName,
    step: 0,
    onboardingPhase: 0,
    captureAccount: null,
    captureDeposit: null,
    validatedAccount: false,
    validatedDeposit: false,
    registeredAt: new Date(),
  });
  
  // New user - send full welcome flow
  console.log(`🆕 New user ${user.chatId} - sending welcome messages`);
  
  // Typing indicator for natural feel
  await ctx.sendChatAction('typing');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Send welcome message with the video caption - more personal
  const welcomeMessage = WELCOME_MESSAGES.start(firstName);
  
  await ctx.replyWithMarkdown(welcomeMessage, { link_preview_options: { is_disabled: true } });
  await saveMessage(user.chatId, user.username, 'bot_response', welcomeMessage, null);
  
  // Small delay before video
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Send the video via URL with inline keyboard button
  try {
    await ctx.replyWithVideo(VIDEO_URL, {
      caption: '',
      supports_streaming: true,
      reply_markup: {
        inline_keyboard: [[
          { text: '🔐 Rejoindre le canal secret', url: SECRET_CHANNEL_LINK }
        ]]
      }
    });
    await saveMessage(user.chatId, user.username, 'video', null, 'video_url');
  } catch (error) {
    console.error('Error sending video:', error);
  }
  
  console.log(`🚀 User ${user.chatId} started bot with onboardingPhase 0`);
  
  // Cancel any existing timeout for this user
  cancelPendingTimeout(user.chatId);
  
  // Schedule automated reminders for this user
  scheduleReminders(user.chatId, user.username);
  
  // Ask first question - wait for user response or timeout after 15 seconds
  const timeout = setTimeout(async () => {
    // Only send if user hasn't already responded (still in phase 0)
    const freshUser = await UserModel.findOne({ chatId: user.chatId });
    if (freshUser && freshUser.onboardingPhase === 0 && freshUser.step === 0) {
      await ctx.sendChatAction('typing');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const question1 = WELCOME_MESSAGES.ask_origin();
      await ctx.replyWithMarkdown(question1, { link_preview_options: { is_disabled: true } });
      await saveMessage(user.chatId, user.username, 'bot_response', question1, null);
    }
    activeTimeouts.delete(user.chatId);
  }, 15000);
  
  activeTimeouts.set(user.chatId, timeout);
});

// Handle text messages
bot.on(message('text'), async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);
    const userMessage = ctx.message.text;
    
    // Save user message
    await saveMessage(user.chatId, user.username, 'text', userMessage, null);
    
    // Cancel any pending timeout since user responded
    cancelPendingTimeout(user.chatId);
    
    // Clear early reminders if user is responding
    if (user.step === 0 && user.onboardingPhase === 0) {
      clearUserReminders(user.chatId);
      // Re-schedule for later stages
      scheduleReminders(user.chatId, user.username);
    }
    
    // ONBOARDING PHASE SYSTEM - explicit state machine (no message counting)
    console.log(`📨 User ${user.chatId} sent message. OnboardingPhase: ${user.onboardingPhase}, Step: ${user.step}`);
  
  // PHASE 0: Waiting for first response after /start (usually their country or "je veux gagner")
  if (user.onboardingPhase === 0 && user.step === 0) {
    console.log(`🌍 Phase 0: User's first message - "${userMessage.substring(0, 30)}..." - responding contextually`);
    
    // Advance to phase 1 FIRST to prevent double processing
    user.onboardingPhase = 1;
    await user.save();
    
    // Humanize: wait 2-4 seconds to simulate reading their message
    const readingTime = Math.floor(Math.random() * 2000) + 2000;
    await new Promise(resolve => setTimeout(resolve, readingTime));
    
    // Show typing for 3 seconds
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Contextual response that acknowledges their message + asks where they're from
    const predefinedResponse = WELCOME_MESSAGES.contextual_response();
    const contextualResponse = await validateAndRefineResponse(user, userMessage, predefinedResponse, 0);
    await ctx.replyWithMarkdown(contextualResponse, { link_preview_options: { is_disabled: true } });
    await saveMessage(user.chatId, user.username, 'bot_response', contextualResponse, null);

    console.log(`✅ Advanced user ${user.chatId} to onboardingPhase 1`);
    return; // Don't get AI response
    }

  
  // PHASE 1: User just told us their country - NOW we send Russia message + proof
  if (user.onboardingPhase === 1 && user.step === 0) {
    console.log(`🇷🇺 Phase 1: User told their country - "${userMessage.substring(0, 30)}..." - sending Russia + proof media`);
    
    // Advance to phase 2 FIRST to prevent double processing
    user.onboardingPhase = 2;
    await user.save();
    
    // Humanize: wait 2-4 seconds to simulate reading
    const readingTime = Math.floor(Math.random() * 2000) + 2000;
    await new Promise(resolve => setTimeout(resolve, readingTime));
    
    // Show typing for 3 seconds
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Send Russia message (acknowledges their country + shares our location)
    await ctx.replyWithMarkdown(RUSSIA_MESSAGE, { link_preview_options: { is_disabled: true } });
    await saveMessage(user.chatId, user.username, 'bot_response', RUSSIA_MESSAGE, null);
    
    // Send proof files as media group (all together in one message)
    try {
      console.log(`📹 Sending proof media group to ${user.chatId}`);
      
      // Use absolute paths to ensure files are found (preuve is at workspace root, not in DaccordVoiciTonPrompt/)
      const proof1Path = path.resolve(process.cwd(), PROOF_FILE_1_PATH);
      const proof2Path = path.resolve(process.cwd(), PROOF_FILE_2_PATH);
      const proof3Path = path.resolve(process.cwd(), PROOF_FILE_3_PATH);
      
      console.log(`📁 Proof file paths: ${proof1Path}, ${proof2Path}, ${proof3Path}`);
      
      await ctx.telegram.sendMediaGroup(user.chatId, [
        {
          type: 'photo',
          media: { source: proof1Path }
        },
        {
          type: 'video',
          media: { source: proof2Path }
        },
        {
          type: 'photo',
          media: { source: proof3Path }
        }
      ]);
      
      console.log('✅ Successfully sent proof media group');
      await saveMessage(user.chatId, user.username, 'video', null, 'proof_media_group');
    } catch (error) {
      console.error('❌ Error sending proof media group:', error);
    }
    
    // Wait 8 seconds after videos (reduced from 10)
    await new Promise(resolve => setTimeout(resolve, 8000));
    
    // Show typing for 3 seconds before asking question
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Ask the big question - more engaging
    const predefinedBigQuestion = WELCOME_MESSAGES.big_question();
    const bigQuestion = await validateAndRefineResponse(user, userMessage, predefinedBigQuestion, 1);
    await ctx.replyWithMarkdown(bigQuestion, { link_preview_options: { is_disabled: true } });
    await saveMessage(user.chatId, user.username, 'bot_response', bigQuestion, null);
    
    console.log(`✅ User ${user.chatId} still in onboardingPhase 2, waiting for yes/no response`);
    return; // Don't get AI response
  }
  
  // PHASE 2: User answered "veux-tu commencer" - send affiliate link
  if (user.onboardingPhase === 2 && user.step === 0) {
    console.log(`💰 Phase 2: User answered "veux-tu commencer", sending affiliate link`);
    
    // IMMEDIATELY update step to prevent double processing
    user.step = 1;
    await user.save();
    console.log(`✅ User ${user.chatId} advanced to step 1 (prevented double processing)`);
    
    // Humanize: wait 2-4 seconds before sending affiliate link (more responsive)
    const waitBeforeLink = Math.floor(Math.random() * 2000) + 2000;
    await new Promise(resolve => setTimeout(resolve, waitBeforeLink));
    
    // Show typing for a few seconds
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Send the affiliate message with ONLY the button (no link in text)
    const predefinedAffiliateMsg1 = ACCOUNT_MESSAGES.send_affiliate();
    const affiliateMessage1 = await validateAndRefineResponse(user, userMessage, predefinedAffiliateMsg1, 2);
    
    const sentMessage = await ctx.replyWithMarkdown(affiliateMessage1, { 
      link_preview_options: { is_disabled: true },
      ...Markup.inlineKeyboard([
        Markup.button.url('Register ✅', AFFILIATE_BUTTON_LINK)
      ])
    });
    
    // Pin the message in the chat
    try {
      await ctx.telegram.pinChatMessage(user.chatId, sentMessage.message_id, {
        disable_notification: true
      });
    } catch (error) {
      console.error('Error pinning message:', error);
    }
    
    await saveMessage(user.chatId, user.username, 'bot_response', affiliateMessage1, null);
    
    // Wait a bit before second message
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Send second message with instructions
    const predefinedAffiliateMsg2 = ACCOUNT_MESSAGES.ask_screenshot();
    const affiliateMessage2 = await validateAndRefineResponse(user, userMessage, predefinedAffiliateMsg2, 2);
    await ctx.replyWithMarkdown(affiliateMessage2, { link_preview_options: { is_disabled: true } });
    await saveMessage(user.chatId, user.username, 'bot_response', affiliateMessage2, null);
    
    return; // Don't get AI response
  }
  
  // Humanize: wait 2-4 seconds to simulate reading the message (more responsive)
  const readingTime = Math.floor(Math.random() * 2000) + 2000; // Random between 2000-4000ms
  await new Promise(resolve => setTimeout(resolve, readingTime));
  
  // Get AI response in background - pass onboardingPhase for better context
  const aiResponsePromise = getAIResponse(user, userMessage, user.onboardingPhase);
  
  // Show typing while waiting for AI + thinking time
  await ctx.sendChatAction('typing');
  
  // Wait for AI response
  const aiResponse = await aiResponsePromise;
  
  // Continue showing typing for 3-6 seconds (simulates typing the response - more fluid)
  const typingTime = Math.floor(Math.random() * 3000) + 3000; // Random between 3000-6000ms
  
  // Refresh typing indicator every 5 seconds (Telegram typing expires after 5 seconds)
  const iterations = Math.ceil(typingTime / 5000);
  for (let i = 0; i < iterations; i++) {
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, Math.min(5000, typingTime - (i * 5000))));
  }
  
  await ctx.replyWithMarkdown(aiResponse, { link_preview_options: { is_disabled: true } });
  await saveMessage(user.chatId, user.username, 'bot_response', aiResponse, null);
  } catch (error) {
    console.error('Error handling text message:', error);
    // If user was deleted, recreate them on next message
    if (error instanceof Error && error.name === 'DocumentNotFoundError') {
      console.log(`⚠️  User was deleted, will recreate on next interaction`);
    }
  }
});

// Handle photo messages (screenshots)
bot.on(message('photo'), async (ctx) => {
  try {
    const user = await getOrCreateUser(ctx);
    const photo = ctx.message.photo[ctx.message.photo.length - 1]; // Get highest resolution
    const fileId = photo.file_id;
    
    // Save photo message
    await saveMessage(user.chatId, user.username, 'photo', null, fileId);
    
    // Humanize: wait 6-8 seconds to simulate examining the screenshot
    const examiningTime = Math.floor(Math.random() * 2000) + 6000; // Random between 6000-8000ms
    await new Promise(resolve => setTimeout(resolve, examiningTime));
    
    // Show typing for 5 seconds before responding
    await ctx.sendChatAction('typing');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    let predefinedResponse = '';
    let contextMessage = 'L\'utilisateur a envoyé une capture d\'écran';
    
    // Step 1: Account screenshot submitted
    if (user.step === 1 && !user.captureAccount) {
      user.captureAccount = fileId;
      user.step = 2;
      await user.save();
      
      // Cancel early reminders as user has progressed
      cancelRemindersOnProgress(user.chatId, user.step);
      
      predefinedResponse = ACCOUNT_MESSAGES.screenshot_received();

      // Forward to admin on Telegram
      if (ADMIN_CHAT_ID && bot) {
        try {
          await bot.telegram.sendPhoto(ADMIN_CHAT_ID, fileId, {
            caption: `📸 Capture COMPTE\n👤 ${user.firstName || ''} ${user.lastName || ''}\n🆔 @${user.username || 'N/A'}\n💬 Chat ID: ${user.chatId}`,
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Accepter', callback_data: `validate_approve_account_${user.chatId}` },
                { text: '❌ Refuser', callback_data: `validate_reject_account_${user.chatId}` },
              ]]
            }
          });
        } catch (err) {
          console.error('Error forwarding account screenshot to admin:', err);
        }
      }
    }
    // Step 3: Deposit screenshot submitted
    else if (user.step === 3 && !user.captureDeposit) {
      user.captureDeposit = fileId;
      user.step = 4;
      await user.save();
      
      // Cancel early reminders as user has progressed
      cancelRemindersOnProgress(user.chatId, user.step);
      
      predefinedResponse = DEPOSIT_MESSAGES.deposit_received();

      // Forward to admin on Telegram
      if (ADMIN_CHAT_ID && bot) {
        try {
          await bot.telegram.sendPhoto(ADMIN_CHAT_ID, fileId, {
            caption: `📸 Capture DÉPÔT\n👤 ${user.firstName || ''} ${user.lastName || ''}\n🆔 @${user.username || 'N/A'}\n💬 Chat ID: ${user.chatId}`,
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Accepter', callback_data: `validate_approve_deposit_${user.chatId}` },
                { text: '❌ Refuser', callback_data: `validate_reject_deposit_${user.chatId}` },
              ]]
            }
          });
        } catch (err) {
          console.error('Error forwarding deposit screenshot to admin:', err);
        }
      }
    }
    else {
      predefinedResponse = ACCOUNT_MESSAGES.screenshot_generic();
    }
    
    // Validate and refine the response
    const response = await validateAndRefineResponse(user, contextMessage, predefinedResponse, user.onboardingPhase);
    
    await ctx.replyWithMarkdown(response, { link_preview_options: { is_disabled: true } });
    await saveMessage(user.chatId, user.username, 'bot_response', response, null);
  } catch (error) {
    console.error('Error handling photo message:', error);
    if (error instanceof Error && error.name === 'DocumentNotFoundError') {
      console.log(`⚠️  User was deleted, will recreate on next interaction`);
    }
  }
});

// Handle channel join requests (when someone tries to join the channel)
bot.on('chat_join_request', async (ctx) => {
  try {
    const chatId = ctx.chatJoinRequest.from.id;
    const username = ctx.chatJoinRequest.from.username || null;
    const firstName = ctx.chatJoinRequest.from.first_name || null;
    const lastName = ctx.chatJoinRequest.from.last_name || null;
    
    // Check if user already exists
    let user = await UserModel.findOne({ chatId });
    const isExistingUser = !!user;
    
    // If user already exists, do nothing and continue with their current phase
    if (isExistingUser) {
      console.log(`👤 Join request from existing user ${username || chatId} - ignoring request`);
      return;
    }
    
    // Create new user
    user = await UserModel.create({
      chatId,
      username,
      firstName,
      lastName,
      step: 0,
      onboardingPhase: 0,
      captureAccount: null,
      captureDeposit: null,
      validatedAccount: false,
      validatedDeposit: false,
      registeredAt: new Date(),
    });
    
    // New user - send full welcome flow
    console.log(`🆕 Join request from new user ${username || chatId} - sending welcome messages`);
    
    // Wait 5 seconds before sending DM (humanize join request response)
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Send welcome message directly (same as /start)
    const welcomeMessage = WELCOME_MESSAGES.join_request(firstName || 'champion');
    
    await bot.telegram.sendMessage(chatId, welcomeMessage, { 
      parse_mode: 'Markdown',
      link_preview_options: { is_disabled: true }
    });
    await saveMessage(chatId, username, 'bot_response', welcomeMessage, null);
    
    // Small delay before video
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Send the video via URL with inline keyboard button
    try {
      await bot.telegram.sendVideo(chatId, VIDEO_URL, {
        caption: '',
        supports_streaming: true,
        reply_markup: {
          inline_keyboard: [[
            { text: '🔐 Rejoindre le canal secret', url: SECRET_CHANNEL_LINK }
          ]]
        }
      });
      await saveMessage(chatId, username, 'video', null, 'video_url');
    } catch (error) {
      console.error('Error sending video on join request:', error);
    }
    
    // Schedule automated reminders for this user
    scheduleReminders(chatId, username);
    
    // Ask first question - 2-4 seconds for responsive feel
    const thinkingTime = Math.floor(Math.random() * 2000) + 2000;
    setTimeout(async () => {
      const question1 = WELCOME_MESSAGES.ask_origin();
      await bot.telegram.sendMessage(chatId, question1, { 
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true }
      });
      await saveMessage(chatId, username, 'bot_response', question1, null);
    }, thinkingTime);
    
    console.log(`📩 Join request from ${username || chatId} - Full onboarding started`);
  } catch (error) {
    console.error('Error handling join request:', error);
  }
});

// Handle admin callback queries for Accept/Reject buttons
bot.on('callback_query', async (ctx) => {
  try {
    const callbackData = (ctx.callbackQuery as any).data as string;
    if (!callbackData || !callbackData.startsWith('validate_')) return;

    // Security: only allow admin to use validation buttons
    const senderId = ctx.from?.id;
    if (!ADMIN_CHAT_ID || senderId !== ADMIN_CHAT_ID) {
      await ctx.answerCbQuery('Accès refusé');
      return;
    }

    const parts = callbackData.split('_');
    if (parts.length !== 4) {
      await ctx.answerCbQuery('Erreur: données invalides');
      return;
    }

    const action = parts[1];
    const type = parts[2];
    const chatId = parseInt(parts[3], 10);

    if ((action !== 'approve' && action !== 'reject') || (type !== 'account' && type !== 'deposit') || isNaN(chatId)) {
      await ctx.answerCbQuery('Erreur: données invalides');
      return;
    }

    await handleValidation(chatId, action, type);

    const statusEmoji = action === 'approve' ? '✅' : '❌';
    const statusText = action === 'approve' ? 'Accepté' : 'Refusé';
    const typeText = type === 'account' ? 'Compte' : 'Dépôt';

    await ctx.answerCbQuery(`${statusEmoji} ${typeText} ${statusText}`);

    try {
      await ctx.editMessageCaption(
        `${statusEmoji} ${typeText} ${statusText}\n👤 Chat ID: ${chatId}\n⏰ ${new Date().toLocaleString('fr-FR')}`,
        { reply_markup: { inline_keyboard: [] } }
      );
    } catch (editErr) {
      console.error('Error updating message caption:', editErr);
    }
  } catch (error) {
    console.error('Error handling callback query:', error);
    try { await ctx.answerCbQuery('Erreur lors de la validation'); } catch (_) {}
  }
});

} // end if (bot)

// Handle validation from admin panel
export async function handleValidation(
  chatId: number,
  action: 'approve' | 'reject',
  type: 'account' | 'deposit'
) {
  const user = await UserModel.findOne({ chatId });
  
  if (!user) {
    throw new Error('User not found');
  }
  
  let predefinedMessage = '';
  let contextMessage = '';
  
  if (type === 'account') {
    if (action === 'approve') {
      user.validatedAccount = true;
      user.step = 3;
      await user.save();
      
      // Cancel reminders as user has progressed
      cancelRemindersOnProgress(user.chatId, user.step);
      
      predefinedMessage = VALIDATION_MESSAGES.account_approved();
      contextMessage = 'L\'admin a approuvé le compte de l\'utilisateur';
    } else {
      user.captureAccount = null;
      user.step = 1;
      await user.save();
      
      // Reschedule reminders since user needs to try again
      scheduleReminders(user.chatId, user.username);
      
      predefinedMessage = VALIDATION_MESSAGES.account_rejected();
      contextMessage = 'L\'admin a rejeté le compte de l\'utilisateur';
    }
  } else if (type === 'deposit') {
    if (action === 'approve') {
      user.validatedDeposit = true;
      user.step = 5;
      await user.save();
      
      // Clear all reminders as user completed onboarding
      clearUserReminders(user.chatId);
      
      predefinedMessage = VALIDATION_MESSAGES.deposit_approved();
      contextMessage = 'L\'admin a approuvé le dépôt de l\'utilisateur';
    } else {
      user.captureDeposit = null;
      user.step = 3;
      await user.save();
      
      // Reschedule reminders since user needs to try again
      scheduleReminders(user.chatId, user.username);
      
      predefinedMessage = VALIDATION_MESSAGES.deposit_rejected();
      contextMessage = 'L\'admin a rejeté le dépôt de l\'utilisateur';
    }
  }
  
  // Validate and refine the response
  const message = await validateAndRefineResponse(user, contextMessage, predefinedMessage, user.onboardingPhase);
  
  // Send message to user
  await bot.telegram.sendMessage(chatId, message, { 
    parse_mode: 'Markdown',
    link_preview_options: { is_disabled: true }
  });
  await saveMessage(chatId, user.username, 'bot_response', message, null);
}

// Send custom message to a specific user
export async function sendCustomMessage(chatId: number, message: string): Promise<void> {
  try {
    const user = await UserModel.findOne({ chatId });
    
    if (!user) {
      throw new Error(`User with chatId ${chatId} not found`);
    }
    
    await bot.telegram.sendMessage(chatId, message, { 
      parse_mode: 'Markdown',
      link_preview_options: { is_disabled: true }
    });
    
    await saveMessage(chatId, user.username, 'bot_response', message, null);
    
    console.log(`✉️  Sent custom message to user ${chatId}`);
  } catch (error) {
    console.error(`Failed to send custom message to ${chatId}:`, error);
    throw error;
  }
}

// Store last mass DM result
export let lastMassDMResult: { success: number; failed: number; failedUserIds: number[]; timestamp: Date } | null = null;

// Send mass DM to all users (optimized with parallel batches)
export async function sendMassDM(params: {
  messageText?: string;
  photoUrl?: string;
  videoUrl?: string;
  caption?: string;
  buttonText?: string;
  buttonUrl?: string;
}): Promise<{ success: number; failed: number; failedUserIds: number[] }> {
  const users = await UserModel.find({});
  
  let successCount = 0;
  let failedCount = 0;
  const failedUserIds: number[] = [];
  
  // Prepare inline keyboard if button is provided
  const keyboard = params.buttonText && params.buttonUrl 
    ? Markup.inlineKeyboard([
        Markup.button.url(params.buttonText, params.buttonUrl)
      ])
    : undefined;
  
  // Send messages in parallel batches (20 messages per batch)
  // Telegram limit: 30 msg/sec, we use 20 for safety margin
  const BATCH_SIZE = 20;
  const BATCH_DELAY = 1000; // 1 second between batches
  
  console.log(`📤 Starting mass DM to ${users.length} users (batches of ${BATCH_SIZE})...`);
  
  for (let i = 0; i < users.length; i += BATCH_SIZE) {
    const batch = users.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(users.length / BATCH_SIZE);
    
    console.log(`📦 Processing batch ${batchNum}/${totalBatches} (${batch.length} users)...`);
    
    // Send all messages in this batch in parallel
    const promises = batch.map(async (user) => {
      try {
        // Send photo with caption and button
        if (params.photoUrl) {
          await bot.telegram.sendPhoto(user.chatId, params.photoUrl, {
            caption: params.caption || '',
            parse_mode: 'Markdown',
            ...keyboard
          });
          // Save message without blocking
          saveMessage(user.chatId, user.username, 'photo', params.caption || null, params.photoUrl).catch(console.error);
        }
        // Send video with caption and button
        else if (params.videoUrl) {
          await bot.telegram.sendVideo(user.chatId, params.videoUrl, {
            caption: params.caption || '',
            parse_mode: 'Markdown',
            ...keyboard
          });
          saveMessage(user.chatId, user.username, 'video', params.caption || null, params.videoUrl).catch(console.error);
        }
        // Send text message with button
        else if (params.messageText) {
          await bot.telegram.sendMessage(user.chatId, params.messageText, { 
            parse_mode: 'Markdown',
            link_preview_options: { is_disabled: true },
            ...keyboard
          });
          saveMessage(user.chatId, user.username, 'bot_response', params.messageText, null).catch(console.error);
        }
        
        return { success: true, chatId: user.chatId };
      } catch (error) {
        console.error(`Failed to send message to ${user.chatId}:`, error);
        return { success: false, chatId: user.chatId };
      }
    });
    
    // Wait for all messages in this batch to complete
    const results = await Promise.all(promises);
    
    // Update counters
    for (const result of results) {
      if (result.success) {
        successCount++;
      } else {
        failedCount++;
        failedUserIds.push(result.chatId);
      }
    }
    
    console.log(`✅ Batch ${batchNum} complete: ${successCount} sent, ${failedCount} failed`);
    
    // Wait before next batch (respect rate limits)
    if (i + BATCH_SIZE < users.length) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
    }
  }
  
  console.log(`📊 Mass DM complete: ${successCount} success, ${failedCount} failed`);
  
  // Store the result
  lastMassDMResult = {
    success: successCount,
    failed: failedCount,
    failedUserIds,
    timestamp: new Date()
  };
  
  return { success: successCount, failed: failedCount, failedUserIds };
}

// Start bot with polling
export function startBot() {
  if (!bot) {
    console.warn('⚠️  Bot not initialized - missing BOT_TOKEN');
    return;
  }
  bot.launch({
    dropPendingUpdates: true,
  });
  
  console.log('🤖 Telegram bot started');
  
  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
