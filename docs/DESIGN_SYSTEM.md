# Design system

**The idea: a school wall map you can collect.** Political-map colours, flat and confident, on a deep sea blue. The prototype shows it working. Treat it as a direction to test, not a finished brand.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `sea` | `#0b5cad` | same | Hero, pack opening, selected states |
| `deep` | `#083f7a` | same | Header, card backs |
| `red` | `#d92d3a` | same | The one main action on a screen, progress, "New" |
| `ink` | `#10233a` | `#eef6ff` | Text |
| `ground` | `#ffffff` | `#071d33` | Page |
| `panel` | `#eaf4ff` | `#0d2b49` | Empty slots, quiet areas |

Map tints for card art, always with dark ink: butter `#ffd45e`, rose `#f7a3b5`, mint `#93d9b3`, sky `#8fc7f5`, apricot `#ffb27d`. Tints rotate like neighbouring countries. They carry no meaning.

**Rarity** shows in the frame and in words: common white, uncommon white, rare blue `#9fd0ff`, epic lilac `#c9b3f4`, legendary gold gradient. Open point: common and uncommon look the same in the prototype. Check whether testers mind.

## Type

- **Gabarito** 800 for titles and card names; **Figtree** 400 and 600 for everything else.
- Scale: 52, 32, 20, 18, 16, 14, and 13 as the minimum.
- Neither has been checked for Hebrew. Choose a Hebrew partner before translating.
- Script cards use Noto Sans for their writing system, so letters look the same on every device.

## Space, shape and motion

- Spacing steps: 4, 8, 12, 16, 24, 36, 48, 64. Radius: 7 art, 12 cards, 18 dialogs.
- Breakpoints: 760 and 1160. Bottom navigation below 760.
- Touch targets are at least 44 px.
- Motion: 150 ms on hover, 300 ms on reveal. Reveal all is always offered. Nothing moves under reduced motion.

## The card

5:7 at every size. Front: number, art, name, kind, rarity. The name is real text, never part of the picture.

| Size | Width | Where |
|---|---:|---|
| Small | 136–172 | Packs, phone grids |
| Medium | up to 220 | Album and collection |
| Large | 260 | Card page |

The "back" is the card page, not a flip. Facts, connections, sources and a question do not fit on a small card at a readable size.

## Artwork

- One object per card, centred, drawn from two to five flat shapes, recognisable at 80 px.
- Companies are shown by an object from their story: a rubber boot for Nokia, playing cards for Nintendo. Never a logo, a brand typeface, or a copy of a recognisable product design. The Sony and Logitech drawings need this check before launch.
- Flags follow official proportions and colours, and are never decorated or cropped.

## Screens and their states

| Screen | Purpose | Empty | Loading | Failure |
|---|---|---|---|---|
| Home | One obvious next step | Starter pack | Pack outline | Show albums, retry the pack |
| Pack | Surprise | Next pack time and other things to do | Pack stays sealed | "Your pack is safe", retry with the same grant |
| Album | Progress and what is missing | Numbered slots | Slots | Last known progress |
| Card | Learn and follow connections | Public page plus how to get it | Text first, art second | Text without art |
| Collection | Admire and find | Link to the pack | Grid outline | Retry |

## Voice

Plain and curious, never childish. "4 new cards for your album", not "AMAZING PULL!!!". Do not shame, hurry or guilt anyone into returning.

## Components for the MVP

`Card`, `CardSlot`, `Pack`, `PackOpening`, `AlbumTile`, `ProgressBar`, `StageTrack`, `Question`, `ConnectionChips`, `SwapPanel`, `Badge`, `FilterChips`, `Search`, `EmptyState`, `Skeleton`, `Dialog`, `Toast`.
