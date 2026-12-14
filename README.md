# @geolith/globe

One MapLibre globe component for geolith.app and the console: a smooth weather
field, animated wind particles and district layers, handing over from one to the
other as you zoom.

Public API: <https://www.npmjs.com/package/@geolith/globe> · Licence: Apache-2.0.

## Install

```bash
pnpm add @geolith/globe maplibre-gl vue reka-ui @geoql/v-maplibre @geoql/maplibre-gl-weather
```

All five are peers: the app owns one copy of each, so the globe never forks
the map, the UI kit or the shader runtime.

## Use

```ts
import { GlobeExperience } from '@geolith/globe';
import '@geolith/globe/style.css';
```

The whole experience, one component for every host: the map, topic and model
controls, the legend with its unit, the time axis with play, the value under the
pointer, and slots for what only the host knows.

```vue
<GlobeExperience
  :layers="layers"
  :model-labels="{ 'ecmwf-ifs': 'ECMWF', gfs: 'NOAA' }"
  :data-source="source"
  :fetch-json="fetchJson"
  :fetch-bytes="fetchBytes"
  :style="basemap"
  :scheme="dark ? 'dark' : 'light'"
  :centroid="[78.9, 22.6]"
  :district="district"
  @select="openDistrict"
>
  <template #panel="{ areaId, close }">…</template>
  <template #credit>Forecasts: …</template>
</GlobeExperience>
```

Size it by its host (`height: 100%` of a sized box). Colours come from the
host's tokens (`--card`, `--foreground`, `--border`, `--primary`).

The pieces are exported too:

```ts
import { GlobeCanvas, useGlobeState } from '@geolith/globe';
```

```vue
<GlobeCanvas
  :layers="catalogue.layers"
  :data-source="source"
  :style="basemap"
  :status="status"
  :frames="frames"
  :mix="mix"
  :wind="wind"
  :district="district"
  :centroid="[78.9, 22.6]"
  @idle="status = 'ready'"
/>
```

The component names no host and reads no key: the caller supplies a
`GlobeDataSource` whose `indexUrl` and `gridUrl` point at its own field grids,
and whose `districtUrl` is absent when the caller may show no districts.

## What is in the box

| Export                                             | What it does                                                            |
| -------------------------------------------------- | ----------------------------------------------------------------------- |
| `GlobeExperience`                                  | The whole experience: map, controls, legend, time, readout, slots       |
| `GlobeCanvas`                                      | The map: globe projection, rotation until first touch, the three layers |
| `GlobeTimeSlider`                                  | The run's own day labels, play/pause, `aria-valuetext`                  |
| `GlobeReadout`                                     | The field value under the pointer, or nothing                           |
| `GlobeLock`                                        | The locked-country state and its ask                                    |
| `useGlobeState`                                    | Layer, model, day, play, explored layers and the country lock           |
| `useGlobeFields`                                   | The index, then the chosen day and the next, for the blend              |
| `useGlobeParticles`                                | The 10 m wind pair for the selected day                                 |
| `useGlobeDistricts`                                | A district layer, or `null` for a locked country                        |
| `fieldOpacity`, `districtOpacity`, `particleCount` | The handover ramp and the particle budget                               |

## Rules the code keeps

- **No data is a state, not a zero.** A missing run is `'empty'`; a failed grid
  after a good index is `'error'` and keeps the frames it had.
- **A locked country is never drawn.** `useGlobeDistricts.layerFor` answers
  `null`, so no district source is mounted for it.
- **A component carries no catalogue.** Layers, topics, model names, days and
  the source credit come from the caller and the run index.
- **Reduced motion is honoured**: no rotation, no particles.
- **The map mounts only where it has a size**, so a hidden page never opens a
  WebGL context.

## Development

```bash
pnpm install
pnpm test        # unit tests
pnpm build       # dist/index.js + dist/index.d.ts
pnpm lint
pnpm format
pnpm typecheck
```

CI (`.github/workflows/ci.yml`) is the gate; run the same commands locally
before a PR.
