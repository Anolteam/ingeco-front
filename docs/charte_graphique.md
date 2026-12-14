# Charte graphique — Ingeco Territoires

Ingeco Territoires adopte un langage visuel doux, inclusif et chaleureux, basé sur une palette pastel inspirée du territoire et de la terre. L'interface privilégie la simplicité et la lisibilité avec un design plat (sans ombres portées ni arrière-plans décoratifs).

Deux thèmes sont disponibles et s'adaptent automatiquement aux préférences système de l'utilisateur (`prefers-color-scheme`), tout en restant modifiables manuellement à tout moment :

- **Thème clair** — lumineux et apaisant, basé sur des tons sable et bleu givré.
- **Thème sombre** — confortable pour les yeux, basé sur des tons ardoise profonds réchauffés par des accents pastel.

Les valeurs ci-dessous sont implémentées sous forme de custom properties CSS dans [`src/styles/tokens.css`](../src/styles/tokens.css) ; toujours consommer les tokens (`var(--brand)`, `var(--space-4)`…) plutôt que des valeurs codées en dur.

## Ton et voix

Le site s'adresse aux particuliers. La communication doit être **inclusive, chaleureuse et accessible** :

- **Accueil et bienveillance** : privilégier un langage simple, direct et humain, sans jargon administratif ou technique inutile.
- **Écriture inclusive** : utiliser des formulations épicènes ou inclusives pour que chaque personne se sente concernée et bienvenue.
- **Vouvoiement chaleureux** : vouvoyer l'utilisateur tout en gardant un ton proche et rassurant ("Découvrez les projets près de chez vous", "Votre demande a bien été envoyée").
- **Messages d'erreur constructifs** : expliquer clairement quoi faire sans culpabiliser l'utilisateur (ex. : "Ce format de fichier n'est pas pris en charge. Essayez avec un fichier PDF ou JPG.").

## Couleur

| Token | Thème clair | Thème sombre | Usage |
|---|---|---|---|
| `surface-100` | `#FBFBFA` | `#1B1F21` | **Fond principal** — Blanc Naturel (clair) / Ardoise profonde (sombre). |
| `surface-200` | `#F4EDE2` | `#242A2D` | **Cartes et panneaux** — Sable Doux (clair) / Ardoise sombre (sombre). |
| `surface-300` | `#E6EFF0` | `#2D3538` | **Zones secondaires** — Bleu Givré (clair) / Ardoise moyenne (sombre) pour les champs et fonds alternatifs. |
| `border` | `#D7E2E3` | `#3B4549` | Séparateurs et bordures fines (assurent la hiérarchie visuelle en l'absence d'ombres). |
| `ink` | `#3E4447` | `#F4F6F6` | Texte principal et titres (Ardoise Douce en clair). |
| `ink-muted` | `#6E777C` | `#A8B3B8` | Texte secondaire, métadonnées, légendes. |
| `brand` | `#6699A1` | `#8BB7BD` | **Bleu Sourd / Pastel** — Liens, actions primaires, éléments interactifs. |
| `brand-soft` | `#A0C4C7` | `#2A3D40` | **Bleu-Vert Pastel** — Fonds de badges, étiquettes, surbrillances légères. |
| `brand-ink` | `#FBFBFA` | `#1B1F21` | Texte et icônes posés sur un fond `brand`. |
| `accent` | `#F3B697` | `#F3B697` | **Pêche Doux** — Boutons d'appel à l'action (CTA), état de survol, mise en avant chaleureuse. |
| `accent-deep` | `#CFA390` | `#E09F7E` | **Sienne Adouci** — État actif/pressé des CTA ou accentuation secondaire. |
| `accent-ink` | `#3E4447` | `#1B1F21` | Texte et icônes posés sur un fond `accent` ou `accent-deep`. |
| `success` | `#5E9E8C` | `#7BC2AE` | Confirmation, validation de formulaire, état positif. |
| `success-ink` | `#FBFBFA` | `#1B1F21` | Texte et icônes posés sur un fond `success`. |
| `danger` | `#C86D5B` | `#E08977` | Erreurs de saisie, alertes importantes. |
| `danger-ink` | `#FBFBFA` | `#1B1F21` | Texte et icônes posés sur un fond `danger`. |
| `focus-ring` | `#6699A1` | `#8BB7BD` | Anneau de focus clavier visible sur tout élément interactif. |

## Typographie

L'interface repose entièrement sur une seule famille typographique moderne et très lisible :

- **`sans`** — `'Inter', system-ui, -apple-system, sans-serif` : utilisée pour les titres comme pour le texte courant.

| Style | Famille | Taille / interligne | Graisse | Usage |
|---|---|---|---|---|
| `display-lg` | sans | 36px / 44px, tracking -0.02em | 700 | Titre principal de page (H1). |
| `h2` | sans | 24px / 32px, tracking -0.01em | 600 | Titres de section. |
| `h3` | sans | 18px / 26px | 600 | Sous-titres et titres de cartes. |
| `body` | sans | 16px / 24px | 400 | Texte courant, paragraphes, formulaires. |
| `body-small` | sans | 14px / 20px | 400 | Métadonnées, légendes et aide contextuelle. |
| `label` | sans | 12px / 16px, tracking 0.04em, MAJUSCULES | 600 | Badges, étiquettes, libellés de champs. |
| `button` | sans | 15px / 20px | 600 | Texte des boutons d'action. |

## Espacement

Grille de 4px :

| Token | Valeur | Usage |
|---|---|---|
| `space-1` | 4px | Écart minimal (icône + libellé). |
| `space-2` | 8px | Écart entre deux éléments d'un même groupe. |
| `space-3` | 12px | Écart entre deux champs ou éléments de liste. |
| `space-4` | 16px | Padding intérieur standard d'une carte ou d'un champ. |
| `space-5` | 24px | Écart entre deux sections ou blocs de contenu. |
| `space-6` | 32px | Marge extérieure d'un panneau ou d'une modale. |
| `space-7` | 48px | Espacement majeur entre grandes sections de page. |

## Rayons

Les coins arrondis sont harmonisés autour d'une valeur de référence de **12px** pour un rendu doux et accueillant :

| Token | Valeur | Usage |
|---|---|---|
| `radius-sm` | 8px | Petites puces, tags et éléments compacts. |
| `radius-md` | 12px | **Rayon principal** — Cartes, boutons, champs de formulaire, panneaux et modales. |
| `radius-full` | 999px | Avatars et badges en forme de pilule. |

## Élévation et arrière-plans

- **Aucune ombre portée** (`box-shadow: none`) : le design est strictement plat.
- **Aucun arrière-plan décoratif** : pas de motifs, textures ou images de fond sous le contenu.
- La séparation et la hiérarchie entre les éléments reposent exclusivement sur les niveaux de surface (`surface-100`, `surface-200`, `surface-300`) et les bordures (`1px solid var(--border)`).

## Imagerie et iconographie

- **Logo** : utiliser le logo officiel *Ingeco Territoires* en veillant à son contraste en thème clair comme en thème sombre.
- **Icônes** : utiliser exclusivement la bibliothèque **Lucide** (`lucide` / `lucide-react`), avec une épaisseur de trait constante (`stroke-width: 1.75` ou `2`) pour s'accorder avec la police *Inter*.

## États et mouvement

- **État désactivé** : réduit l'opacité du texte et du fond à `48%` sans altérer la teinte, avec `cursor: not-allowed`.
- **Transitions** : rapides et discrètes (`150ms ease`) sur les changements de couleur de fond, de bordure et de thème.
- **Accessibilité** : respecter systématiquement la préférence système `prefers-reduced-motion` en désactivant les transitions non essentielles.