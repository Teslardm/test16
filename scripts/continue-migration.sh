#!/bin/bash

# Script pour continuer la migration en arrière-plan
echo "🚀 Lancement de la migration en arrière-plan..."

# Lancer la migration et sauvegarder les logs
nohup npm run migrate-legacy -- --skip-messages > /tmp/migration-output.log 2>&1 &

PID=$!
echo "✅ Migration lancée avec PID: $PID"
echo "📝 Logs disponibles dans: /tmp/migration-output.log"
echo ""
echo "Pour suivre la progression en temps réel:"
echo "  tail -f /tmp/migration-output.log"
echo ""
echo "Pour vérifier la progression:"
echo "  tsx scripts/check-progress.ts"
