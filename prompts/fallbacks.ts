import { NICHE_CONFIG } from './config';

const { emojis, platform } = NICHE_CONFIG;

export function getFallbackResponse(step: number): string {
  const fallbacks = {
    0: [
      `Cool ! ${emojis.cool} Dis-moi d'où tu viens pour commencer ?`,
      `Super ${emojis.check} Alors, tu viens d'où exactement ?`,
      `Parfait ! ${emojis.strong} Et dis-moi, d'où tu nous rejoins ?`,
    ],
    1: [
      `Super tu ne vas pas regretter mon gars ! ${emojis.strong} Bref avant de commencer il faut que tu cree un nouveau compte sur 1xbet ou linebet avec le code promo FSRAFA car notre hack  fonctionne UNIQUEMENT si tu crées un nouveau compte  avec se code promo sur  ${platform.name} tu peux cliquer sur le lien en bas ok :\n\n${emojis.check} ${platform.affiliate_link}\n\nUne fois créé, envoie-moi une capture d'écran pour que je vérifie la compatibilité ${emojis.check}`,
      `Ok ${emojis.cool} Assure-toi de créer ton compte via le bouton Register ${emojis.check} ci-dessus, puis envoie-moi la capture d'écran ${emojis.photo}`,
    ],
    2: [
      `Super ${emojis.check} Patiente juste un instant pendant que je vérifie la compatibilité de ton compte ${emojis.hourglass}`,
      `Merci ${emojis.check} Je regarde ça tout de suite ${emojis.hourglass}`,
    ],
    3: [
      `C'est tout bon ${emojis.check}\nMaintenant, dernière étape pour activer ton compte:\n${emojis.money} fais le dépôt minimum de ${platform.minimum_deposit}$ puis renvoie-moi la capture.\nEnsuite, je t'active l'accès au bot ${emojis.fire}`,
      `Parfait ${emojis.strong} Dernière étape: dépose ${platform.minimum_deposit}$ minimum et envoie la preuve ${emojis.photo}`,
    ],
    4: [
      `Parfait! Je vérifie ton dépôt ${emojis.hourglass}`,
      `Super ${emojis.check} L'équipe regarde ton dépôt maintenant ${emojis.hourglass}`,
    ],
    5: [
      `Félicitations! ${emojis.party} Ton accès VIP est activé! Rejoins-nous: ${platform.vip_channel} ${emojis.fire}`,
      `Bienvenue ${emojis.party} Tu es maintenant VIP ${emojis.fire} Rejoins le canal: ${platform.vip_channel}`,
    ],
  };

  const stepFallbacks = fallbacks[step as keyof typeof fallbacks];
  if (!stepFallbacks) {
    return `Continue comme ça ${emojis.strong}`;
  }

  return stepFallbacks[Math.floor(Math.random() * stepFallbacks.length)];
}
