# METU SIAM: design

What the site looks like and why. The values live in `app/globals.css`; if this file and the code disagree, the code is right and this file must be fixed.

## Idea

The home page is one journey without a cut: a beam of light, galaxies, the Milky Way, the solar system, the earth, Türkiye, Ankara, METU, and the building of the Institute of Applied Mathematics. The reader moves it by scrolling. This is the one loud thing on the site. Every other page is quiet: a title, text, and nothing behind it.

## Colour

Black, white, and one colour.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--sodium` | `#ffc21a` | `#ffc21a` | Filled areas, underlines of links, the main button. Never text on white. |
| `--bg` | `#ffffff` | `#101114` | Page |
| `--surface-2` | `#f1f1ee` | `#1d1f24` | Quiet areas |
| `--ink` | `#141518` | `#f1efe9` | Text |
| `--ink-muted` | `#46484e` | `#bdbbb4` | Second level of text |
| `--ink-faint` | `#63656b` | `#97958f` | Third level of text |
| `--border` | `#d9d9d4` | `#33353b` | Lines, only where they are needed |

Sodium yellow is the light of street lamps and of the sodium lamp in an optics laboratory (589 nm). Text on it is always `#141518`. The header and the journey are night (`#0b0c10`) in both themes.

## Type

- **Headings: Gloock.** A sharp Didone for large sizes. It has one weight: always `font-weight: 400`, never a false bold.
- **Text, navigation, buttons: STIX Two Text.** It was drawn for scientific papers. 400 for text, 600 for the interface.
- Text is 18px with a line height of 1.55, and at most 66 characters wide.
- Both fonts have the Turkish letters. Test with "İğışçöü".

## Do not use

- Small labels above headings, uppercase labels, letter spacing as decoration
- Numbers such as 01, 02 or i., ii. in front of things that are not a sequence
- Rounded cards, shadows, gradients as decoration, pills
- Arrows at the end of links, dots between pieces of information
- Pictures behind the titles of inner pages

## Journey

- `components/Journey.tsx` connects the scroll position with the picture, `cosmos.ts` draws space, `journeyScene.ts` and `journeyMap.ts` draw the earth, the city, and the campus.
- Only two names are on the map: Ankara and Institute of Applied Mathematics.
- Distances are real. Galaxies are drawn three times too big, or nobody would see them.
- It ends in the middle window of the top floor. The inside is not drawn: the light of the window fills the screen (`#ffc21a`), and the latest talk stands on this light. No distances are written on the picture.
- The text is complete without WebGL. With reduced motion every stop is one still picture.
- The map data is made by `scripts/build-map.py` from Natural Earth (public domain) and OpenStreetMap (ODbL). The credit in the footer has to stay.

## Before publishing

- Contrast of text at least 4.5 : 1, visible focus, everything reachable with the keyboard
- Width 390, 768, 1366 pixels, no sideways scrolling
- Light, dark, and reduced motion
- `npx tsc --noEmit`, `npx eslint app components`, `npm run build`
