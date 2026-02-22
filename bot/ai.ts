import axios from 'axios';
import type { TelegramUser } from '@shared/schema';
import { MessageModel } from '../db/models';
import { getSystemPrompt, getPhaseContext, getFallbackResponse, AI_CONFIG } from '../prompts';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

if (!OPENROUTER_API_KEY) {
  console.warn('⚠️  OPENROUTER_API_KEY environment variable is not defined - AI features will be disabled');
}

export async function validateAndRefineResponse(
  user: TelegramUser,
  userMessage: string,
  predefinedResponse: string,
  onboardingPhase?: number
): Promise<string> {
  try {
    const recentMessages = await MessageModel.find({ chatId: user.chatId })
      .sort({ timestamp: -1 })
      .limit(AI_CONFIG.max_history_messages)
      .exec();
    
    recentMessages.reverse();
    
    const conversationHistory = recentMessages
      .filter(msg => msg.messageType === 'text' || msg.messageType === 'bot_response')
      .map(msg => ({
        role: msg.messageType === 'text' ? 'user' : 'assistant',
        content: msg.content || ''
      }));
    
    const systemPrompt = getSystemPrompt();
    const contextMessage = getPhaseContext(user.step, onboardingPhase || 0);
    
    const validationPrompt = `Message de l'utilisateur: "${userMessage}"

Réponse prédéfinie: "${predefinedResponse}"

Ta mission: Vérifie si la réponse prédéfinie est cohérente et appropriée par rapport au message de l'utilisateur et à la phase actuelle du processus.

RÈGLE LANGUE OBLIGATOIRE:
- Détecte la langue du message de l'utilisateur
- Ta réponse DOIT être dans la MÊME LANGUE que le message de l'utilisateur
- Si l'utilisateur écrit en anglais, traduis/adapte la réponse en anglais
- Si l'utilisateur écrit en arabe, traduis/adapte la réponse en arabe
- Cela s'applique à TOUTE langue détectée

Si la réponse prédéfinie EST appropriée ET dans la bonne langue:
- Renvoie exactement la réponse prédéfinie sans modification

Si la réponse prédéfinie N'EST PAS dans la langue de l'utilisateur:
- Traduis et adapte la réponse dans la langue de l'utilisateur
- Garde le même objectif et le même sens
- Adapte les expressions pour qu'elles soient naturelles dans cette langue

Si la réponse prédéfinie N'EST PAS appropriée ou crée une incohérence:
- Reformule la réponse pour qu'elle soit naturelle et cohérente
- RESPECTE ABSOLUMENT la phase actuelle (ne parle pas d'étapes futures)
- Garde le même objectif que la réponse prédéfinie
- Adapte-toi au ton et au contexte du message de l'utilisateur

Réponds UNIQUEMENT avec le message final à envoyer (sans explication).`;
    
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: AI_CONFIG.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'system', content: `Contexte utilisateur: ${contextMessage}` },
          ...conversationHistory,
          { role: 'user', content: validationPrompt },
        ],
        temperature: AI_CONFIG.temperature,
        max_tokens: AI_CONFIG.max_tokens,
      },
      {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': AI_CONFIG.http_referer,
          'X-Title': AI_CONFIG.app_title,
        },
      }
    );
    
    const refinedResponse = response.data.choices[0].message.content;
    console.log(`🔍 Validation: "${predefinedResponse.substring(0, 30)}..." -> "${refinedResponse.substring(0, 30)}..."`);
    return refinedResponse;
  } catch (error) {
    console.error('OpenRouter API validation error:', error);
    console.log('⚠️  Fallback: using predefined response as-is');
    return predefinedResponse;
  }
}

export async function getAIResponse(
  user: TelegramUser,
  userMessage: string,
  onboardingPhase?: number
): Promise<string> {
  try {
    const recentMessages = await MessageModel.find({ chatId: user.chatId })
      .sort({ timestamp: -1 })
      .limit(AI_CONFIG.max_history_messages)
      .exec();
    
    recentMessages.reverse();
    
    const conversationHistory = recentMessages
      .filter(msg => msg.messageType === 'text' || msg.messageType === 'bot_response')
      .map(msg => ({
        role: msg.messageType === 'text' ? 'user' : 'assistant',
        content: msg.content || ''
      }));
    
    const systemPrompt = getSystemPrompt();
    const contextMessage = getPhaseContext(user.step, onboardingPhase || 0);
    
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: AI_CONFIG.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'system', content: `Contexte utilisateur: ${contextMessage}` },
          ...conversationHistory,
          { role: 'user', content: userMessage },
        ],
        temperature: AI_CONFIG.temperature,
        max_tokens: AI_CONFIG.max_tokens,
      },
      {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': AI_CONFIG.http_referer,
          'X-Title': AI_CONFIG.app_title,
        },
      }
    );
    
    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('OpenRouter API error:', error);
    return getFallbackResponse(user.step);
  }
}
