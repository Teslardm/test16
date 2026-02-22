import { NICHE_CONFIG } from './config';

const { emojis, platform } = NICHE_CONFIG;

export const REMINDER_MESSAGES = {
  // 30 minutes après le démarrage si pas de réponse
  still_there_30min: () =>
    `t'es tjr la ? 🤔`,
  
  // 1 heure après si pas encore créé le compte (step 0 ou 1)
  account_created_1h: () =>
    `Yo tu as deja creer ton compte ? 👀`,
  
  // 6 heures après si toujours pas de compte
  urgent_6h: () =>
    `mon gars t'es tjr interesser le bot est limiter vas creer ton compte 1xbet ou linebet avec le code promo FSRAFA et tu m'envoie la capture ${emojis.warning}${emojis.fire}`,
  
  // Message d'accompagnement pour les rappels avec bouton
  reminder_with_button: () =>
    `N'oublie pas ! Crée ton compte via le bouton ci-dessous pour commencer à gagner ${emojis.money}${emojis.rocket}`,
};

// Configuration des délais de rappel (en millisecondes)
export const REMINDER_DELAYS = {
  STILL_THERE: 30 * 60 * 1000,        // 30 minutes
  ACCOUNT_CHECK: 60 * 60 * 1000,      // 1 heure
  URGENT_REMINDER: 6 * 60 * 60 * 1000, // 6 heures
  FIRST_AD: 24 * 60 * 60 * 1000,      // 24 heures
  AD_INTERVAL: 6 * 60 * 60 * 1000,    // 6 heures entre chaque ad
};

// Types de rappels pour le tracking
export type ReminderType = 
  | 'still_there_30min'
  | 'account_created_1h'
  | 'urgent_6h'
  | 'ad_campaign';

export interface ScheduledReminder {
  userId: number;
  type: ReminderType;
  scheduledFor: Date;
  sent: boolean;
}
