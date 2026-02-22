# Dossier ADS - Campagnes Publicitaires

Ce dossier contient les médias et textes pour les campagnes publicitaires automatiques.

## Structure

Chaque publicité est composée de :
- Un fichier média (photo ou vidéo)
- Un fichier texte correspondant avec le même nom

### Format des fichiers

Pour une publicité avec photo :
```
ads/
  ├── ad1.jpg          # Photo de la publicité 1
  ├── ad1.txt          # Texte/légende de la publicité 1
  ├── ad2.mp4          # Vidéo de la publicité 2
  └── ad2.txt          # Texte/légende de la publicité 2
```

### Format du fichier texte

Chaque fichier `.txt` contient la légende Markdown de la publicité :

```markdown
🚀 Découvre comment gagner de l'argent facilement !

💰 Des milliers de personnes gagnent déjà chaque jour
✅ 100% fiable et prouvé
🔥 Rejoins-nous maintenant !

Clique sur le bouton ci-dessous pour commencer 👇
```

## Ajouter une nouvelle publicité

1. Ajouter votre fichier média (photo ou vidéo) dans ce dossier
2. Créer un fichier `.txt` avec le même nom
3. Écrire la légende dans le fichier `.txt`
4. Le bot utilisera automatiquement ces fichiers pour les rappels après 24h

## Notes

- Les formats supportés pour les photos : `.jpg`, `.jpeg`, `.png`
- Les formats supportés pour les vidéos : `.mp4`, `.mov`
- Les légendes supportent le format Markdown
- Les ads sont envoyées toutes les 6 heures après 24h d'inactivité
