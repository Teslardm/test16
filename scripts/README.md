# Scripts de Migration

Ce dossier contient les scripts utilitaires pour la migration et la gestion des données.

## Import des utilisateurs legacy

Le script `import-legacy-users.ts` permet d'importer les utilisateurs d'une ancienne base de données MongoDB vers le nouveau système.

### Prérequis

1. Ajouter le secret `LEGACY_MONGODB_URI` dans Replit Secrets :
   ```
   mongodb+srv://username:password@cluster.mongodb.net/database_name?appName=Cluster0
   ```

2. S'assurer que le bot Telegram est configuré et opérationnel

### Utilisation

#### Mode Dry-Run (Test)

**Recommandé pour tester avant la migration réelle !**

```bash
npm run migrate-legacy -- --dry-run
```

Ce mode :
- ✅ Se connecte aux deux bases de données
- ✅ Compte les utilisateurs à importer
- ✅ Affiche un échantillon des utilisateurs
- ❌ N'importe AUCUNE donnée
- ❌ N'envoie AUCUN message

#### Migration Réelle

**Option 1 : Import SANS envoyer les messages (Recommandé pour 6499+ utilisateurs)**

```bash
npm run migrate-legacy -- --skip-messages
```

Ce mode :
- ✅ Importe tous les anciens utilisateurs rapidement
- ✅ Ignore les utilisateurs déjà existants  
- ✅ Initialise les nouveaux utilisateurs à step 0
- ⏭️  Ne pas envoyer de messages (utilisez Mass DM dans l'admin panel après)
- ⚡ Rapide : ~2-5 minutes pour 6499 utilisateurs

**Option 2 : Import ET envoi des messages de bienvenue**

```bash
npm run migrate-legacy
```

Ce mode :
- ✅ Importe tous les anciens utilisateurs
- ✅ Ignore les utilisateurs déjà existants
- ✅ Initialise les nouveaux utilisateurs à step 0
- ✅ Envoie le message de bienvenue à tous les nouveaux utilisateurs
- ✅ Throttle l'envoi à 20 messages/minute (respecte les limites Telegram)
- ✅ Met à jour le step à 1 pour les utilisateurs qui ont reçu le message
- ⏱️ Lent : ~5.4 heures pour 6499 utilisateurs

### Fonctionnement

1. **Connexion** : Se connecte à l'ancienne et à la nouvelle base de données
2. **Récupération** : Récupère tous les utilisateurs de la collection `vxuser`
3. **Déduplication** : Vérifie si chaque `chatId` existe déjà
4. **Import** : Crée les nouveaux utilisateurs avec :
   - `chatId` : ID Telegram de l'utilisateur
   - `step` : 0 (avant le message de bienvenue)
   - `onboardingPhase` : 0
   - `registeredAt` : Date actuelle
   - `hasCompletedOnboarding` : false
5. **Messaging** : Envoie le message de bienvenue à tous les utilisateurs importés
   - Rate limit : 20 messages/minute (~3 secondes entre chaque message)
   - Logs en temps réel du statut d'envoi

### Résultat

Le script affiche un résumé détaillé :

```
📊 MIGRATION SUMMARY
===================
Total legacy users: 150
Imported: 145
Skipped (already exist): 5

Welcome messages sent: 143
Welcome messages failed: 2

Failed chat IDs:
  - 123456789
  - 987654321
```

### Sécurité

- ✅ Les utilisateurs existants ne sont jamais écrasés
- ✅ Le secret LEGACY_MONGODB_URI peut être supprimé après migration
- ✅ Mode dry-run pour tester sans risque
- ✅ Logs détaillés de chaque opération

### Après la Migration

1. Vérifier le résumé de migration
2. Vérifier dans l'admin panel que les utilisateurs sont bien importés
3. Supprimer le secret `LEGACY_MONGODB_URI` de Replit Secrets (optionnel)

### Dépannage

**Erreur de connexion à la base legacy :**
- Vérifier que `LEGACY_MONGODB_URI` est bien configuré
- Vérifier que l'IP de Replit est autorisée dans MongoDB Atlas

**Messages de bienvenue non envoyés :**
- Vérifier que `BOT_TOKEN` est bien configuré
- Les utilisateurs qui ont bloqué le bot apparaîtront dans "Failed chat IDs"

**Utilisateurs déjà existants :**
- C'est normal ! Le script les ignore automatiquement
- Ils conservent leur progression actuelle

### Notes

- Le script peut être exécuté plusieurs fois sans risque
- Les utilisateurs déjà importés seront automatiquement ignorés
- La vitesse d'envoi des messages est limitée pour respecter les contraintes Telegram
