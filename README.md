# Open World

The real Earth in a browser window, built only from open data. Walk, fly, or pull back until you see the whole planet. 94 layers are waiting as switches, all off, and a stream of your own can be woven in.

**It is online: https://ranaji10.github.io/OpenWorld/**

No account, no keys, no installation, no server. Everything is plain files in this folder.

## Open it

Use the address above, or double-click `index.html` in this folder. You need an internet connection and a browser with graphics acceleration on. It was tested in Brave on Windows.

You start above Vítězné náměstí in Prague, where this world began, with the weather, sun and moon of this very minute. From there the whole Earth is open.

## Move around

| | |
|---|---|
| Drag | look around |
| W A S D or arrows | move, with Shift to go faster |
| E and Q | rise and sink |
| Scroll | zoom, all the way out to orbit |
| Double-click | go to that spot |
| F | switch between walking and flying |
| P | show speed and detail numbers |

The wooden post on the right jumps between street, rooftops, city, country and orbit. The slider at the bottom changes the hour, and **Now** brings back the present.

The search box takes any place, address or coordinates. Click into it and the signpost offers eight places from around the world, different each time, and **Where I am now**, which asks your browser for your position and tells nobody else.

**Every view has an address.** Once you move, the address bar holds your spot and the layers that are on, like `#35.67200,139.75000,1300,20,-45&on=timemachine,aerial`. Bookmark it or send it to a friend, and it opens exactly there.

## Layers that know where you are

Wherever a country or city has opened its own data, the world uses it, and credits it at the bottom of the screen. Everywhere else a worldwide source steps in.

- **Time machine.** Old maps and photographs under your feet: Prague from 1791, France from 1756, Switzerland for every single year since 1844, western Germany from 1836, Vienna in 1938, Japan from 1945. Anywhere else it looks for old maps that volunteers have pinned to the ground on Wikimedia Commons. Where houses have dates, only those already built stand up.
- **How old is each house?** From registers in Czechia, and from OpenStreetMap everywhere else. Amsterdam is complete.
- **Aerial photo of this country.** The national survey's own photo in 16 countries and territories, a satellite elsewhere.
- **Rings of growth**, **Where the water has been**, **The land without houses** and **Infrared eyes** work on the whole planet, and are sharper in Prague.
- **River levels** in six countries, and the flow of any river on Earth by a click.
- **Property boundaries** in six countries. **Live cameras** on four continents.

## Good switches to try first

1. **AIgorithmic Butterfly Effect**, at the top. Each mark left in that artwork is a butterfly that set out from Prague. Choose *come to me*, or let it take you to the nearest one.
2. **Time machine**, then **Watch the place grow**. Try the signs to Paris, Bern and Tokyo.
3. **Trams, buses and trains**, with **Street lamps** in the evening.
4. **Edges of the continental plates** with **Earthquakes** and **Volcanoes**, from orbit.
5. **Photos where they were taken**, then walk among them.
6. **Radio whispers** and **World radio** from orbit.

Every switch shows its source, its licence and signs that take you to good spots to see it.

## Weave in a stream of your own

A stream is any list that was never meant for a map: a feed, a table, notes, a walk you recorded. At the foot of **Streams woven in**, give the address of a feed or choose a file (RSS, Atom, JSON, CSV, GeoJSON, GPX or plain lines). You can also drop a file onto the world.

- Things that carry a position are set down where they belong, and tracks are drawn on the ground.
- Everything else becomes a butterfly, with a wing pattern drawn from its own words. At first they all stay around you. Let them go, and each one starts from where you stood on the day it was written, and wanders off at the pace of a real one.
- Your stream is read by your browser and kept in your browser. Nothing is uploaded.

To build a stream into the world for everyone, add one block to `layers/streams.js`. The Butterfly Effect there is the example, and the tools are described at the top of `js/weave.js`.

## Good to know

- **Two layers need a website.** *Weather balloons in flight* and *Railways in detail* refuse pages opened from a disk. They work at the address above.
- **Starlink swarm** comes from a list that CelesTrak gives out once every two hours. If you clear the browser data in between, wait a little.
- **What is real and what is not.** Streets, building outlines, heights, terrain and everything in the layers are real data. Facades, windows and the trees in parks are invented to fill the gaps. Some heights in the map are estimates. A butterfly's journey is invented too: only its words and its birthday are real.
- **The far north and south.** The map data ends at 85 degrees, so you can fly to Svalbard and the coast of Antarctica but not stand on the poles.
- **Thin places.** Where few volunteers have mapped, towns have fewer houses and layers have less to show. The world says so instead of pretending.
- **If the picture stutters**, the world lowers its own detail after a few seconds. If your graphics card resets, it picks up where you were.

## How it is published

The folder is the website. It lives in the repository [ranaji10/OpenWorld](https://github.com/ranaji10/OpenWorld), and GitHub Pages serves the `main` branch as it is, at no cost. To publish a change, commit it to `main`. In `index.html`, every file name ends in `?v=` and a date: replace that date everywhere in the file when you publish, so returning visitors never get a mix of old and new files.

`dev.html?b=<branch or commit>` runs the world from any other branch or commit, to try a change before it goes live.

**Before you earn money from it**, open `index.html` and change `commercial: false` to `commercial: true`. That hides the eight layers whose sources are for personal or non-commercial use only, and takes the weather from a service that allows paid use:

> AIgorithmic Butterfly Effect · Trams, buses and trains · Aircraft overhead · Radio whispers · Rain radar · Clouds from space, live · The air you breathe · Wind you can see

Several other layers come from map servers run by volunteers or by public agencies. They are fine for a personal site. For a busy one, check each source's rules first. All of them are listed in `SOURCES.md`.

## Add your own layer

A layer is one small block. It never touches the engine, and everything it creates disappears when you switch it off. Make a file `layers/mine.js`:

```js
OW.layer({
  id: 'mine', group: 'stories', name: 'Our places', about: 'Spots worth remembering.',
  source: ['Us', 'https://example.com'], licence: 'private',
  go: { name: 'The river bench', lat: 50.1093, lon: 14.3942, agl: 60, heading: 180, pitch: -10 },
  start(on) {
    const pins = on.pins({ icon: 'star' });
    pins.set([
      { lat: 50.1078, lon: 14.3945, title: 'The river bench', sub: 'Sunday mornings',
        card: { title: 'The river bench', text: 'Write as much as you like here.' } },
    ]);
    on.count(1, 'place');
  },
});
```

Then add one line to `index.html`, below the other layers:

```html
<script src="layers/mine.js"></script>
```

A card can also hold a picture (`img: 'photos/bench.jpg'`), rows of facts and a link. The full list of tools is at the top of `js/layers.js`. `on.where(fn)` runs your code again whenever the visitor crosses into another country, which is how the layers above pick their local source.

## What is in the folder

| | |
|---|---|
| `index.html` | open this |
| `layers/` | the switches, one file per group. `streams.js` holds the streams, `time.js` the time machine and its archives |
| `js/` | the engine: streaming, drawing, sky, controls, signs, interface, and `weave.js` for streams |
| `css/`, `data/` | the look, the font, the icons, the star catalogue, the plate boundaries |
| `SOURCES.md` | every source with its licence, country by country where it matters |
| `licences/` | licence texts of the code, font, icons and data inside this folder |
| `dev.html` | runs a test build, see above |
