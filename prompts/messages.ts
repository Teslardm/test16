import { NICHE_CONFIG } from './config';

const { emojis, platform, name } = NICHE_CONFIG;

export const WELCOME_MESSAGES = {
  start: (firstName: string) => 
    `Salut ${firstName} ! ${emojis.welcome}\n\nC'est super d'accueillir de nouveaux membres dans mon équipe ! ici je vais te partager des hack on vas faire que du cash ${emojis.strong}\nSi t'es prêt·e à utiliser mon hackbot et profiter des faille dit juste « je veux gagner » d'accord ? ${emojis.rocket}`,
  
  join_request: (firstName: string) =>
    `Salut ${firstName || 'champion'} ! ${emojis.welcome}\n\nC'est super d'accueillir de nouveaux membres dans mon équipe ! Tu rejoins une communauté de personnes fortes et prometteuses ${emojis.strong}\nSi t'es prêt·e à utiliser mon hackbot et profiter des faille dit juste « je veux gagner » d'accord ? ${emojis.rocket}`,
  
  
  ask_origin: () =>
    `Yo frero comment ça vas ? `,
  
  contextual_response: () =>
    `Super ! ${emojis.check}  j'ai un hack bot qui va t'aider à gagner. Du coup, tu viens d'où toi ? ${emojis.world}`,
  
  big_question: () =>
    `Alors tu veux le bot?? ${emojis.money}${emojis.rocket}`,
};

export const ACCOUNT_MESSAGES = {
  send_affiliate: () =>
    `Super! ${emojis.strong}\n\n bon avant de commencer il faut que tu cree un nouveau compte sur 1xbet ou linebet ou melbet avec le code promo <b>FSRAFA</b> car notre hack  fonctionne UNIQUEMENT si tu crées un nouveau compte sur ${platform.name}** via le bouton ci-dessous ${emojis.check}`,
  
  ask_screenshot: () =>
    `Une fois ton compte créé, <b>envoie-moi une capture d'écran de ton ID</b> pour que je vérifie si ton compte est bien compatible avec notre hack bot ${emojis.check}`,
  
  screenshot_received: () =>
    `Merci ! ${emojis.check} J'ai bien reçu ta capture, elle est en cours de vérification par l'équipe ${emojis.hourglass}\n\nOn revient vers toi très vite !`,
  
  screenshot_generic: () =>
    `Merci pour cette capture ! ${emojis.photo} Notre équipe va l'examiner.`,
};

export const DEPOSIT_MESSAGES = {
  ask_deposit: () =>
    `Félicitations ! ${emojis.check} Ton compte a été validé !\n\nMaintenant, pour activer ton accès au canal VIP, tu dois faire un dépôt minimum de ${platform.minimum_deposit}$ sur ton compte ${platform.name} ${emojis.money}\n\nUne fois le dépôt effectué, envoie-moi une capture d'écran de la confirmation ${emojis.photo}`,
  
  deposit_received: () =>
    `Parfait ! ${emojis.check} Ta preuve de dépôt est en cours de vérification ${emojis.hourglass}\n\nL'équipe va valider ton dépôt très vite.`,
};

export const VALIDATION_MESSAGES = {
  account_approved: () =>
    `Félicitations ! ${emojis.check} Ton compte a été validé !\n\nMaintenant, pour activer ton accès au canal VIP, tu dois faire un dépôt minimum de ${platform.minimum_deposit}$ sur ton compte ${platform.name} ${emojis.money}\n\nUne fois le dépôt effectué, envoie-moi une capture d'écran de la confirmation ${emojis.photo}`,
  
  account_rejected: () =>
    `Désolé ${emojis.warning} ta capture ne correspond pas. Clique sur le bouton Register ${emojis.check} ci-dessus pour créer un nouveau compte.\n\nEt envoie-moi une nouvelle capture d'écran de ton compte.`,
  
  deposit_approved: () =>
    `Félicitations ! ${emojis.party} Ton compte est activé !\n\nTu peux maintenant rejoindre le canal VIP et recevoir les meilleurs signaux  ${emojis.check} ${platform.vip_channel}\n\nBienvenue dans la communauté ! ${emojis.fire}${emojis.strong}${emojis.chart}`,
  
  deposit_rejected: () =>
    `Désolé ${emojis.warning} la preuve de dépôt n'est pas valide.\n\nTu dois déposer au moins ${platform.minimum_deposit}$ pour activer ton compte et recevoir les signaux ${emojis.money}\n\nEnvoie-moi une nouvelle capture après avoir effectué le dépôt.`,
};
