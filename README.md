# atlas-scratchpad

## field-map/

A static map + notes reference for a treasure-hunt research project.

- `index.html` – the page (Map, Rules and Notes views; routes on `#map`, `#rules`, `#notes`)
- `app.js` – map layers, tools and the notes search
- `places.js` – hand-curated map points (approximate) and the constraint cards
- `data.js` – generated from the interview-notes doc (questions, answers, website posts, place lists)
- `style.css`

### Map layers
| Layer | Source |
|---|---|
| USGS topo / satellite / OpenTopoMap base maps | USGS The National Map, Esri World Imagery, OpenTopoMap |
| Public land by agency | BLM Surface Management Agency cached tiles (`gis.blm.gov`) |
| Black-out above a set elevation (default 11,000 ft) | Terrain Tiles on AWS (Terrarium PNGs), decoded in the browser |
| Ruled-out states | `us-atlas` state boundaries (jsDelivr) |
| National Park Service units | NPS Land Resources Division boundary service (ArcGIS) |
| 75-mile rings | Computed from `places.js` |
| Spring search | `springs.js`, worked out once from USGS hydrography, BLM land status and USGS roads |
| Quiet water (flat creek stretches) | `quiet.js`, worked out once from USGS NHDPlus HR stream slopes, USGS roads (National Map transportation) and BLM Surface Management Agency |

Personal pins are saved in the browser (localStorage) only; use Export/Import to move them between devices.

### Publishing
Settings → Pages → Deploy from a branch → `main` / root. The page is then at
`https://aaron-montoya.github.io/atlas-scratchpad/field-map/`.
The page carries `noindex` tags so search engines skip it. The repo itself is still public.
