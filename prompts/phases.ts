import { NICHE_CONFIG } from './config';

export function getPhaseContext(step: number, onboardingPhase: number): string {
  const { platform } = NICHE_CONFIG;

  if (step === 0) {
    if (onboardingPhase === 0) {
      return `PHASE 0 - Premier contact après /start.
L'utilisateur vient de dire quelque chose comme "je suis prêt" ou "ok" ou autre.
Tu dois MAINTENANT lui demander d'où il vient (pays/ville).
Réponds de manière enthousiaste à ce qu'il a dit, puis pose la question sur sa provenance de façon naturelle.
NE PARLE PAS de compte, de capture, ou de lien. Juste converser naturellement.`;
    }
    
    if (onboardingPhase === 1) {
      return `PHASE 1 - L'utilisateur vient de dire d'où il vient.
Tu vas bientôt lui montrer des preuves et lui parler du hackbot.
Accuse réception de son pays de façon positive et naturelle.
Le système va automatiquement envoyer le message sur la Russie et les preuves après ta réponse.
NE PARLE PAS de compte, de capture, ou de lien maintenant.`;
    }
    
    if (onboardingPhase === 2) {
      return `PHASE 2 - L'utilisateur a vu les preuves vidéo/photo.
Il doit maintenant répondre s'il veut commencer à gagner.
Si il dit oui/ok/allons-y ou équivalent, réponds avec enthousiasme.
Le système va automatiquement envoyer le lien d'affiliation après ta réponse.
Si il hésite, rassure-le et motive-le.`;
    }
  }

  if (step === 1) {
    return `ÉTAPE 1 - Création de compte ${platform.name}.
L'utilisateur doit créer un compte via le lien d'affiliation et envoyer une capture.
Si il pose des questions, réponds et rappelle gentiment qu'il doit:
1. Créer un compte via le bouton "Register ✅" 
2. Envoyer une capture d'écran une fois créé
Ne parle pas encore de dépôt ou de VIP.
Si il dit qu'il a créé le compte mais n'a pas envoyé de capture, demande-la gentiment.`;
  }

  if (step === 2) {
    return `ÉTAPE 2 - Capture de compte envoyée, en attente de validation admin.
Dis simplement que l'équipe vérifie la capture, qu'il faut patienter.
Sois rassurant et positif. Ça ne prend généralement pas longtemps.
NE PARLE PAS de dépôt maintenant.
Si il est impatient, rassure-le que c'est rapide.`;
  }

  if (step === 3) {
    return `ÉTAPE 3 - Compte validé! Maintenant il faut le dépôt.
Demande un dépôt minimum de ${platform.minimum_deposit}$ sur ${platform.name}.
Une fois fait, il doit envoyer une capture de confirmation.
Explique que c'est la dernière étape avant l'accès VIP.
Sois motivant et explique les bénéfices.
Ne parle pas encore de l'accès VIP comme si c'était acquis.`;
  }

  if (step === 4) {
    return `ÉTAPE 4 - Capture de dépôt envoyée, en attente de validation.
Dis que l'équipe vérifie le dépôt, que c'est bientôt fini.
Sois encourageant, il est presque au bout!
Ne confirme pas l'accès VIP avant que l'admin valide.`;
  }

  if (step === 5) {
    return `ÉTAPE 5 - Tout est validé! ACCÈS VIP ACTIVÉ! 🎉
Félicite-le chaleureusement pour avoir complété toutes les étapes.
Donne-lui le lien du canal VIP: ${platform.vip_channel}
Souhaite-lui la bienvenue dans la communauté.
Motive-le pour les gains futurs.`;
  }

  return 'Continue la conversation naturellement selon le contexte.';
}
