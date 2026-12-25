# Open World

The real Earth in a browser window, built only from open data. You start above Vítězné náměstí in Prague, with the weather, sun and moon of this very minute. Walk, fly, or pull back until you see the whole planet. 92 layers are waiting as switches, all off.

No account, no keys, no installation, no server. Everything is plain files in this folder.

## Open it

Double-click `index.html`. You need an internet connection and a browser with graphics acceleration on. It was tested in Brave on Windows.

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

The wooden post on the right jumps between street, rooftops, city, country and orbit. The slider at the bottom changes the hour, and **Now** brings back the present. The search box takes any place, address or coordinates.

You can also open a spot directly by adding it to the address: `index.html#50.0999,14.3949,200,30,-15` means latitude, longitude, height above ground, direction and tilt.

## Good switches to try first

1. **Time machine** (Prague through time), then **Watch the city grow**. The city plans of the past cover the ground, and only houses already built then stand up.
2. **Trams, buses and trains**, with **Street lamps** in the evening.
3. **City lights from space**, then the **Orbit** stop on the post.
4. **Photos where they were taken**, then walk among them.
5. **Radio whispers** and **World radio** from orbit.

Every switch shows its source, its licence and often a sign that takes you to a good spot to see it.

## Good to know

- **Two layers need a website.** *Weather balloons in flight* and *Railways in detail* refuse pages opened from a disk. They work once the folder is online.
- **Starlink swarm** comes from a list that CelesTrak gives out once every two hours. If you clear the browser data in between, wait a little.
- **What is real and what is not.** Streets, building outlines, heights, terrain and everything in the layers are real data. Facades, windows and the trees in parks are invented to fill the gaps. Some heights in the map are estimates.
- **If the picture stutters**, the world lowers its own detail after a few seconds. If your graphics card resets, it picks up where you were.

## Put it online for free

1. Make a free account at Cloudflare.
2. Open *Workers & Pages*, create a *Pages* project and choose to upload files.
3. Drop this folder in. You get a public address with no monthly cost.

**Before you earn money from it**, open `index.html` and change `commercial: false` to `commercial: true`. That hides the seven layers whose sources are for personal use only, and takes the weather from a service that allows paid use:

> Trams, buses and trains · Aircraft overhead · Radio whispers · Rain radar · Clouds from space, live · The air you breathe · Wind you can see

Several other layers come from map servers run by volunteers. They are fine for you and your friends. For a busy public site, check each one's rules first. All 92 are listed in `SOURCES.md`.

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

A card can also hold a picture (`img: 'photos/bench.jpg'`), rows of facts and a link. The full list of tools is at the top of `js/layers.js`, and the existing layers are short enough to copy from.

## What is in the folder

| | |
|---|---|
| `index.html` | open this |
| `layers/` | the 92 switches, in seven files, one per group |
| `js/` | the engine: streaming, drawing, sky, controls, signs, interface |
| `css/`, `data/` | the look, the font, the icons, the star catalogue |
| `SOURCES.md` | every source with its licence |
| `licences/` | licence texts of the code, font, icons and stars inside this folder |
