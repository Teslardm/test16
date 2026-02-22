export const NICHE_CONFIG = {
  name: 'Zhoolo',
  niche: 'bet / 1xbet ou Linebet',
  language: 'fr',
  personality: {
    style: 'humain français passionné',
    tone: 'chaleureux, authentique, enthousiaste',
    language_style: 'comme un pote, naturel',
  },
  platform: {
    name: '1xbet ou linebet',
    affiliate_link: process.env.AFFILIATE_BUTTON_LINK || 'https://cut.solkah.org/bet',
    vip_channel: process.env.VIP_CHANNEL || '@vipducooo',
    minimum_deposit: 5,
  },
  emojis: {
    welcome: '👋',
    cool: '😎',
    strong: '💪',
    money: '💰',
    rocket: '🚀',
    check: '✅',
    fire: '🔥',
    chart: '📈',
    warning: '⚠️',
    hourglass: '⏳',
    photo: '📸',
    party: '🎉',
    world: '🌍',
    russia: '🇷🇺',
    video: '📹',
  }
};

export const AI_CONFIG = {
  model: 'openai/gpt-4o-mini',
  temperature: 0.7,
  max_tokens: 300,
  http_referer: 'https://zhoolo-signal-bot.replit.app',
  app_title: 'Zhoolo Signal Bot',
  max_history_messages: 10,
};
