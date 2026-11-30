# AR2 Crosshair — Instant Replay

## Objectif
Ajouter un replay vidéo local à AR2 Crosshair : conserver les 60 dernières secondes de l'écran et les exporter sur un raccourci clavier, sans service cloud ni éditeur vidéo.

## État
Prototype intégré : le binaire FFmpeg LGPL est téléchargé et vérifié en CI, puis empaqueté dans resources/native. La capture réelle et les mesures de performances doivent encore être validées sur un PC Windows avec GPU AMD.

## Contraintes produit
- Fonction désactivée par défaut ; aucun processus de capture ne démarre au lancement tant que l'utilisateur ne l'active pas.
- Durée initiale : 60 secondes, réglable plus tard.
- Raccourci de sauvegarde configurable.
- Clips enregistrés dans un dossier choisi par l'utilisateur.
- Capture locale uniquement.
- Aucun accès au contenu interne de Roblox et aucune injection.
- Arrêt propre de l'enregistrement à la fermeture de l'application.
- Indicateur clair lorsque le replay est actif, arrêté ou indisponible.
- Le crosshair, les profils et les mises à jour automatiques doivent rester indépendants du module.

## Piste technique retenue pour le prototype Windows
Évaluer FFmpeg avec Desktop Duplication (ddagrab), l'encodeur matériel H.264 AMD AMF (h264_amf) et une entrée WASAPI en loopback pour capturer le son réellement diffusé par Windows (pas le micro). Les segments courts doivent contenir vidéo et audio AAC synchronisés ; l'export concatène les segments sans réencodage. Le binaire utilisé doit explicitement fournir ddagrab, h264_amf et wasapi avec l'option -loopback. Ne pas embarquer de binaire tiers tant que sa provenance, sa licence et ses composants ne sont pas vérifiés. La prise en charge WASAPI varie selon les builds FFmpeg : ne pas considérer la compatibilité comme acquise avant test sur Windows.

Cette piste est préférée à un enregistrement permanent dans le renderer Electron : elle évite de faire dépendre le buffer vidéo de la mémoire JavaScript de l'interface. Elle doit toutefois être mesurée sur une machine réelle avant d'être présentée comme « légère ».

## Questions à valider avant intégration
1. Distribution de FFmpeg : binaire Windows compatible ddagrab + h264_amf + WASAPI loopback, taille, licence et notices. La CI utilise une archive LGPL statique de FFmpeg-Builds, épinglée sur un tag et vérifiée par SHA-256. Elle vérifie la présence de ddagrab, h264_amf et WASAPI avant empaquetage. L’utilisateur peut toujours choisir un exécutable externe en dépannage.
2. Capture de l'écran principal ou choix d'un écran ; confirmer que le son du périphérique de sortie Windows est bien capturé.
3. Débit, résolution et fréquence d'images par défaut.
4. Comportement si le disque manque d'espace ou si l'encodeur plante.
5. Tests de charge sur une RX 6500 XT pendant AR2.

## Critères d'acceptation
- Aucun processus FFmpeg quand le replay est désactivé.
- Activation/désactivation sans redémarrer Crosshair.
- Export lisible des 60 dernières secondes.
- Pas de blocage de l'interface pendant l'export.
- Arrêt du processus et nettoyage du buffer à la fermeture.
- Aucun changement des réglages/profils existants.
- Mesures CPU, GPU, RAM et FPS comparées replay désactivé/activé.

## Décision de publication
Ne pas fusionner dans main et ne pas publier de nouvelle version tant que le binaire, les tests et les mesures de performance ne sont pas validés.
