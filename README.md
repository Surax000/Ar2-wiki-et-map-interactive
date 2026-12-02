# Ar2-wiki-et-map-interactive

Wiki communautaire d'Apocalypse Rising 2 : catalogue d'armes et d'objets, comparateur, carte interactive et outils de planification.


## Images

Les images des armes, munitions, chargeurs, accessoires, sacs et objets viennent du [wiki Apocalypse Rising (Fandom)](https://roblox-apocalypse-rising.fandom.com/wiki/Apocalypse_Rising_Wiki) (licence CC BY-SA). La liste complète des sources est dans [img/items/CREDITS.md](img/items/CREDITS.md).

Les images des événements aléatoires viennent du même wiki ; les sources sont dans [img/events/CREDITS.md](img/events/CREDITS.md). L'onglet « Événements aléatoires » explique chaque événement (loot, infectés, emplacements) avec des probabilités estimées : le jeu ne publie aucun taux officiel.

L'onglet « Guide des accessoires » réunit les 24 accessoires : effets, réticules, armes compatibles, rareté estimée et la carte des 120 spawns documentés par le wiki (photos dans [img/attachments/CREDITS.md](img/attachments/CREDITS.md)).

L'onglet « Clefs » répertorie les clefs de salles verrouillées, keycards spéciales et outils utilitaires d'après les sources communautaires citées sur les fiches. Les localisations et contenus peuvent changer et ne sont pas des garanties de butin.

La carte de Kin Flats inclut des repères communautaires pour le bunker, les toits d'Union Square, l'arrière-boutique d'armurerie et les spawns rapportés de la Trinity keycard, ainsi que deux itinéraires Loot Run. Les points non confirmés sont signalés comme approximatifs. Les événements répertoriés sur Halsey/Beta restent sur cette carte; l'Obsidian Room est placée à Salem (Faris), conformément au wiki.

L'onglet « Cosmétiques » liste les 481 cosmétiques documentés par le wiki (vêtements, chapeaux, masques, ceintures, tenues rares, cosmétiques d'événement et packs Robux) avec leurs lieux, les infectés qui les lâchent, leurs couleurs et une rareté estimée (images dans [img/cosmetics/CREDITS.md](img/cosmetics/CREDITS.md)). Les fiches sont aussi accessibles depuis Find Item, la recherche instantanée et un filtre dédié de la carte. Tu peux ajouter les cosmétiques à ta liste de loot, les marquer comme trouvés et les conserver dans ta sauvegarde. Les pourcentages sont des estimations : le jeu ne publie aucun taux officiel.

## Données et fonctionnement hors ligne

Le site s’affiche sous le nom SRX WIKI, Ar2 (V50). La révision et la date du snapshot du catalogue sont indiquées en bas du site et décrites dans [data-version.json](./data-version.json). Cette date décrit l'état du dépôt, pas une vérification officielle de chaque statistique. Les données principales du catalogue sont séparées de l'interface dans [site-data.js](./site-data.js); les guides d’armes et d’accessoires, cosmétiques et événements utilisent leurs scripts dédiés.

Le site peut être installé depuis un navigateur compatible. Après une première visite en ligne, le service worker conserve la page, les données et les ressources visitées pour les ouvrir hors ligne. Les images et ressources externes qui n'ont pas encore été chargées nécessitent toujours une connexion.

## Mise à jour du catalogue

Les objets du catalogue sont déclarés dans `site-data.js`. Après toute modification de cette source, synchroniser l'index embarqué utilisé par les overlays Windows avec :

```sh
node scripts/sync-ar2-index.js
```

La mise à jour des données ne nécessite pas une recompilation si l'index Windows conserve son schéma compatible. Les versions de l'application et du contenu restent distinctes. Les explosifs placés du 19 novembre 2026 sont documentés uniquement à partir du changelog officiel ; leurs dégâts, rayons, délais et taux d'apparition inconnus ne sont pas estimés.

## Vérifications

Les contrôles des données et des ressources du site se lancent sans dépendances supplémentaires :

```sh
node --test test/*.test.js
```
