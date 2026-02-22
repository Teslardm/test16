# 📝 Guide de Configuration des Prompts

Ce dossier contient tous les prompts et messages de votre bot Telegram. Vous pouvez facilement modifier la niche, les messages et le comportement du bot en éditant ces fichiers.

## 🗂️ Structure des Fichiers

### `config.ts` - Configuration Générale
**Modifier ici pour changer de niche !**

```typescript
export const NICHE_CONFIG = {
  name: 'Zhoolo',              // Nom du bot
  niche: 'Trading / Pocket Option',  // Votre niche
  platform: {
    name: 'Pocket Option',     // Nom de la plateforme
    minimum_deposit: 25,       // Dépôt minimum requis
  },
  // ... autres paramètres
}
```

**Exemple pour changer de niche (Crypto) :**
```typescript
export const NICHE_CONFIG = {
  name: 'CryptoMaster',
  niche: 'Crypto / Binance',
  platform: {
    name: 'Binance',
    minimum_deposit: 50,
  },
}
```

### `system.ts` - Prompt Système pour l'IA
Définit la personnalité et les règles du bot. Le prompt s'adapte automatiquement à la configuration dans `config.ts`.

**Modifier ici pour :**
- Changer le style de conversation
- Ajuster le ton (formel/décontracté)
- Modifier les règles de comportement

### `phases.ts` - Contextes des Phases d'Onboarding
Définit ce que l'IA doit faire à chaque étape du parcours utilisateur.

**Phases disponibles :**
- Phase 0 : Premier contact
- Phase 1 : Question d'origine
- Phase 2 : Après les preuves vidéo
- Step 1 : Création de compte
- Step 2 : Validation de compte en cours
- Step 3 : Demande de dépôt
- Step 4 : Validation de dépôt en cours
- Step 5 : Accès VIP activé

**Modifier ici pour :**
- Changer les instructions de chaque phase
- Adapter le parcours à votre produit

### `messages.ts` - Messages Prédéfinis
Tous les messages fixes envoyés par le bot.

**Catégories :**
- `WELCOME_MESSAGES` : Messages de bienvenue
- `ACCOUNT_MESSAGES` : Messages liés à la création de compte
- `DEPOSIT_MESSAGES` : Messages liés au dépôt
- `VALIDATION_MESSAGES` : Messages de validation/rejet

**Modifier ici pour :**
- Personnaliser tous les messages du bot
- Adapter le wording à votre audience

### `fallbacks.ts` - Réponses de Secours
Messages utilisés quand l'API d'IA ne fonctionne pas.

**Modifier ici pour :**
- Définir des réponses de secours pour chaque étape

## 🔄 Comment Changer de Niche

### Exemple : Passer de Trading à Dropshipping

1. **Modifier `config.ts`**
```typescript
export const NICHE_CONFIG = {
  name: 'DropKing',
  niche: 'Dropshipping / Shopify',
  platform: {
    name: 'Shopify',
    affiliate_link: 'https://shopify.com/ref/...',
    vip_channel: '@dropshipping_vip',
    minimum_deposit: 0,  // Pas de dépôt pour Shopify
  },
}
```

2. **Adapter `phases.ts`**
Remplacez les mentions de "dépôt" par "création de boutique" par exemple.

3. **Personnaliser `messages.ts`**
Modifiez les messages pour parler de Shopify au lieu de Pocket Option.

4. **Tester**
Redémarrez le workflow et testez votre bot !

## 🎨 Personnalisation Avancée

### Changer les Emojis
Dans `config.ts`, section `emojis` :
```typescript
emojis: {
  welcome: '👋',
  money: '💰',
  // ... ajoutez vos emojis préférés
}
```

### Ajuster le Modèle d'IA
Dans `config.ts`, section `AI_CONFIG` :
```typescript
export const AI_CONFIG = {
  model: 'openai/gpt-4o-mini',  // Modèle OpenRouter
  temperature: 0.7,              // Créativité (0-1)
  max_tokens: 300,               // Longueur max des réponses
}
```

## ⚠️ Bonnes Pratiques

1. **Testez après chaque modification** : Redémarrez le workflow et testez avec un utilisateur
2. **Gardez les phases cohérentes** : Si vous modifiez une phase, vérifiez que les autres sont cohérentes
3. **Conservez les emojis** : Ils rendent le bot plus humain et engageant
4. **Messages courts** : 1-3 phrases maximum pour rester naturel

## 🚀 Variables d'Environnement à Configurer

N'oubliez pas de mettre à jour les secrets Replit si vous changez de niche :
- `AFFILIATE_BUTTON_LINK` : Lien d'affiliation
- `VIP_CHANNEL` : Canal VIP Telegram
- `VIDEO_URL` : Vidéo de présentation
- `RUSSIA_MESSAGE` : Message personnalisé après la question d'origine

## 📚 Exemples de Niches

### Exemple 1 : Formation en Ligne
```typescript
NICHE_CONFIG = {
  name: 'FormationPro',
  niche: 'Formation / Udemy',
  platform: {
    name: 'Udemy',
    minimum_deposit: 0,
  }
}
```

### Exemple 2 : Affiliation Amazon
```typescript
NICHE_CONFIG = {
  name: 'AmazonMaster',
  niche: 'Affiliation / Amazon',
  platform: {
    name: 'Amazon Associates',
    minimum_deposit: 0,
  }
}
```

### Exemple 3 : Coaching Sportif
```typescript
NICHE_CONFIG = {
  name: 'FitCoach',
  niche: 'Fitness / Programme VIP',
  platform: {
    name: 'Programme Fitness',
    minimum_deposit: 49,
  }
}
```

---

**🎯 Astuce Finale :** Gardez toujours une copie de vos configurations avant de faire des modifications importantes !
