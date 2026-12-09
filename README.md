# Skypiedia

One Piece Card Game deck builder, list keeper and card searcher — made for players, by players.

**Live file:** `index.html` is the whole app (data included). Open it, or serve the repo root with GitHub Pages.

## What's in v0.1
- Search with labelled terms (Name / Type / Has / Text includes / Text mentions / Attribute / Card type), colors, cost, power, counter, Legal or All cards, one-of-each or all versions.
- Results page with Edit search and a Both tab; Advanced search with typed shortcuts.
- Card pop-up: all versions, text, own count, tag to a Leader, add to a list, TCGplayer link.
- Deck builds grouped by Leader, Cooking / Completed, cover card, legality check, stats, sample hand, text export, buy list from missing cards.
- Leader pages: every tagged card plus every card in that Leader's decks.
- Lists are saved in the browser for now (no accounts yet).

## Layout
- `src/` — app source (`style.css`, `app1-4.js`) and `build.py`, which inlines them with `data.js` into `index.html`.
- `tools/build_cards.py` — builds `data.js` from the punk-records English card data (all colors, every version).
- Legal list: Dec 3, 2026 (official Block and banned lists). Re-check when the format changes.

## Rebuilding
- Run `python3 src/build.py` from any directory to rebuild the self-contained HTML from the checked-in sources.
- To regenerate the card dataset, provide the English punk-records dataset and the legality source HTML: `python3 tools/build_cards.py --cards-dir /path/to/english --legality-file /path/to/legality.html`. The default output is `src/data.js`. The upstream inputs are not included in this repository.
- The deployed GitHub Pages site derives its price and extras feed URLs from its current GitHub Pages owner and repository. Other hosts use same-directory JSON files.
