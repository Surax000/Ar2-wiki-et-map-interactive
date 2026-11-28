# Importer le vrai personnage Roblox R6

Le Skin Creator sait maintenant chercher en priorité un export du rig R6 officiel. Le modèle provisoire reste utilisé automatiquement tant que l'export n'est pas ajouté.

## Export depuis Roblox Studio

1. Ouvre Roblox Studio et crée/ouvre une expérience.
2. Dans l'onglet **Avatar** (ou **Accueil**), clique sur **Personnage**.
3. Dans le générateur, sélectionne **R6**, puis le style **Block**.
4. Dans **Explorateur**, repère le modèle **Rig** créé dans l'espace de travail.
5. Fais un clic droit sur **Rig**, puis choisis **Exporter la sélection**.
6. Exporte au format **OBJ**. Studio peut produire un fichier OBJ et un fichier MTL associé.

## Ajouter l'export au dépôt

Place les fichiers dans ce dossier avec exactement ces noms :

- `roblox-r6.obj`
- `roblox-r6.mtl`

Si Studio fournit des textures séparées, conserve-les dans `project/models/` et vérifie que les chemins référencés par le MTL sont corrects.

Le viewer cherche d'abord `roblox-r6.mtl` et `roblox-r6.obj`. Si ces fichiers sont absents ou ne peuvent pas être chargés, il revient automatiquement au modèle provisoire `ar2-player-base`.

## Important

L'export OBJ est une géométrie statique : il ne transporte pas forcément les décalcomanies du visage ni toute la structure d'animation du rig Roblox. Le visage pourra donc nécessiter une texture séparée. Le but de cette étape est d'obtenir les proportions et les six parties du R6 de référence dans le configurateur web.
