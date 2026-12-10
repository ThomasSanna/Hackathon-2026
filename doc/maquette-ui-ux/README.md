# Maquette UI/UX

Maquette de référence pour l'interface de FiereLink. Les pages du site doivent suivre ces écrans et les règles ci-dessous.

Maquette interactive : https://claude.ai/artifact/HzaNp2y64Jv4VuhWyQgcKD (lien privé, demander l'accès à l'équipe).

## Écrans

| Fichier | Écran |
|---|---|
| `Main.dc.html` | Tableau de bord organisateur (bureau) : menu en 4 groupes, réglage de taille du texte, avancement de la foire, actions prioritaires, remplissage des créneaux. |
| `Benevole.dc.html` | Espace bénévole (mobile) : prochain créneau, compte à rebours, badges, prise de créneau avec confettis et « Annuler ». |
| `AccueilMobile.dc.html` | Accueil public (mobile) : la carte des foires d'abord, fiche de la foire au toucher, puis page de la foire. |
| `Foire.dc.html` | Page publique d'une foire (bureau) : photo, fanions, jauges « la foire se remplit », programme, galerie, infos pratiques. |
| `Carte.dc.html` | Plan de la foire : filtres, liste synchronisée, version texte. Dans le site, on garde la carte OpenStreetMap existante. |
| `Composants.dc.html` | Composants de référence : couleurs, textes, boutons, statuts, champs, messages, page vide, animations. |

Les fichiers `.dc.html` sont au format du canevas de design Claude. Ils ne s'ouvrent pas seuls dans un navigateur : il faut passer par le lien de la maquette. `canvas.json` décrit la disposition des écrans.

## Règles à suivre

- Deux ambiances : festive pour le public et les bénévoles (photos, fanions, couleurs chaudes), calme pour l'organisation (une bannière photo seulement).
- Couleurs :
  - violet `#5A3378` pour les actions et la structure ;
  - or `#D5B57B` pour le décor et les fonds, jamais pour du texte sur fond blanc (contraste trop faible) ;
  - terracotta `#B4532A` et vert maquis `#2F6B4F` pour le côté festif.
- Polices : Atkinson Hyperlegible pour le texte (conçue pour les malvoyants), Bricolage Grotesque pour les grands titres uniquement.
- Texte courant : 18 px sur ordinateur, 16 px sur mobile, jamais moins de 13 px.
- Zones cliquables d'au moins 44 px, toujours un mot sur les boutons, pas d'emoji : icônes au trait.
- Un statut n'est jamais indiqué par la couleur seule : icône et mot.
- Texte posé sur une photo : toujours un voile violet foncé dessous.
- Animations courtes (0,15 à 0,6 s) : apparition, barres qui se remplissent, fanions, confettis une seule fois. Toutes coupées avec `prefers-reduced-motion`.
- Focus clavier visible, une version liste pour chaque carte, une description pour chaque photo.
- Les textes, dates et chiffres de la maquette sont des exemples.

## Crédits photos

Toutes les photos sont de Pierre Bona, publiées sur Wikimedia Commons sous licence Creative Commons Attribution - Partage dans les mêmes conditions. Elles ont été redimensionnées. Toute réutilisation sur le site doit garder ce crédit.

| Fichier | Original | Licence |
|---|---|---|
| `images/vezzani-fete-du-bois-2016.jpg` | [Vezzani garde républicaine à la fête du bois 2016](https://commons.wikimedia.org/wiki/File:Vezzani_garde_r%C3%A9publicaine_%C3%A0_la_f%C3%AAte_du_bois_2016.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `images/vezzani-panorama.jpg` | [Vezzani panorama village](https://commons.wikimedia.org/wiki/File:Vezzani_panorama_village.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `images/vezzani-musee-du-bois.jpg` | [Vezzani musée du bois 1](https://commons.wikimedia.org/wiki/File:Vezzani_mus%C3%A9e_du_bois_1.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `images/aregno-foire-amandula-2013.jpg` | [Aregno foire Amandula 2013](https://commons.wikimedia.org/wiki/File:Aregno_foire_Amandula_2013.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `images/omessa-foire-de-francardo-2015.jpg` | [Omessa foire de Francardo 2015](https://commons.wikimedia.org/wiki/File:Omessa_foire_de_Francardo_2015.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `images/venaco-foire-2016-stand.jpg` | [Venaco foire 2016 stand Rossi Galéria](https://commons.wikimedia.org/wiki/File:Venaco_foire_2016_stand_Rossi_Gal%C3%A9ria.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `images/bocognano-foire-castagna.jpg` | [Bocognano stand foire Castagna](https://commons.wikimedia.org/wiki/File:Bocognano_stand_foire_Castagna.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

### Utilisation dans le site

Deux de ces photos servent de fond festif dans l'application, toujours avec leur crédit affiché dessus (`components/ui/photo-credit.tsx`, liste dans `lib/photos.ts`) :

- `front/fierelink/public/photos/aregno-foire-amandula-2013.jpg` : bandeau de la page d'accueil (grand écran) ;
- `front/fierelink/public/photos/vezzani-fete-du-bois-2016.jpg` : haut de l'espace bénévole.

La même photo de Vezzani est la couverture de la foire de démonstration (`back/app/demo_assets/`, posée par `seed-demo` avec son crédit). Une foire sans couverture n'emprunte jamais une photo qui ne la montre pas : elle garde un fond violet. Les organisateurs saisissent le crédit de leur propre photo dans les réglages de la foire (« Crédit de la photo ») ; il s'affiche sur la photo, sur la page publique comme dans l'espace organisateur.
