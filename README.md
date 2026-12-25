# Open World

The real Earth in a browser window, built only from open data. Walk, fly, or pull back until you see the whole planet. The ground and the roofs are the aerial photo of the country you are over, wherever that country has opened one. 93 more layers are waiting as switches, and a stream of your own can be woven in.

**It is online: https://ranaji10.github.io/OpenWorld/**

No account, no keys, no installation, no server. Everything is plain files in this folder.

## Open it

Use the address above, or double-click `index.html` in this folder. You need an internet connection and a browser with graphics acceleration on. It was tested in Brave on Windows.

A title comes first. Once the map behind it has unfolded, press **Enter**. You start above Dejvice in Prague, where this world began, with the weather, sun and moon of this very minute. From there the whole Earth is open. An address that somebody sent you skips the title and opens at its spot.

## Move around

| | |
|---|---|
| Drag | look around |
| W A S D or arrows | move, with Shift to go faster |
| E and Q | rise and sink |
| Scroll | zoom, all the way out to orbit |
| Double-click | go to that spot |
| F | switch between walking and flying |
| Page Up, Page Down | one floor up or down, inside a house |
| P | show speed and detail numbers |

The scale on the right jumps between street, rooftops, city, country and orbit, and shows how high you are. Each jump keeps the spot in the middle of the picture where it is, and the street stop sets you down on it, so going up to orbit and down again brings you back. Zooming out and in again does the same. The line at the bottom is the day: bright where the sun is up at this place, dim where it is night. Slide along it to change the hour; **Now** brings back the present.

**Photo**, beside Walk and Fly, switches between the world as a plane photographed it and the world as a drawn map.

**Go to a place** takes any place, address or coordinates (latitude first, such as `50.10, 14.39`). Click into it and it offers eight places from around the world, different each time, each with an arrow that shows which way it lies from where you look, and **Where I am now**, which asks your browser for your position and tells nobody else.

**Layers** opens the switches. They slide in from the left and out again.

**Every view has an address.** Once you move, the address bar holds your spot, and the layers that are on whenever they differ from the start, like `#35.67200,139.75000,1300,20,-45&on=timemachine,aerial`. Bookmark it or send it to a friend, and it opens exactly there.

## Solid houses, and houses you can walk into

Houses are solid. You cannot walk or fly through a wall: you slide along it. Roofs carry you, so you can land on one, walk across it, and fall off its edge. Passages under houses can be walked through.

Where somebody has mapped the inside of a house in OpenStreetMap (rooms, corridors, doors, each with its floor), the house is open. A **lit doorway** in its wall and a sign above it mark each way in. Walk through, or press **Go in** when you stand near. Inside you walk between the real walls and through the real doors, the rooms carry their names, and the arrows beside the name of the house take you to its other floors. Libraries, stations, shopping centres and universities are the most likely to be mapped. The National Technical Library, a short walk from where you start, is one.

Roofs have the shape that OpenStreetMap gives them, and where nobody has written one down, a shape that fits the outline of the house and the part of the world it stands in.

## Layers that know where you are

Wherever a country or city has opened its own data, the world uses it, and credits it at the bottom of the screen. Everywhere else a worldwide source steps in.

- **Time machine.** Old maps and photographs under your feet: Prague from 1791, France from 1756, Switzerland for every single year since 1844, western Germany from 1836, Vienna in 1938, Japan from 1945. Anywhere else it looks for old maps that volunteers have pinned to the ground on Wikimedia Commons. Where houses have dates, only those already built stand up.
- **How old is each house?** From registers in Czechia, and from OpenStreetMap everywhere else. Amsterdam is complete.
- **Aerial photo of this country**, on from the start. The national survey's own photo in 16 countries and territories, on the ground and on the roofs of the houses. Elsewhere a satellite shows the land from high up, and the drawn map takes over near the ground.
- **Rings of growth**, **Where the water has been**, **The land without houses** and **Infrared eyes** work on the whole planet, and are sharper in Prague.
- **River levels** in six countries, and the flow of any river on Earth by a click.
- **Property boundaries** in six countries. **Live cameras** on three continents.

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
- **What is real and what is not.** Streets, building outlines, terrain and everything in the layers are real data. So are roof shapes, wall and roof materials and heights wherever OpenStreetMap has them, and the rooms, doors and floors of the houses you can enter. Where an aerial photo is on, what you see on the ground and on the roofs is the photo itself: the roofs read it from straight above, so a tall house can wear its picture a few metres off. Over a photo the trees keep their leaves all year, because the photo was taken in summer. Invented to fill the gaps: facades and windows, the trees in parks, a roof shape where none is mapped, and the height of a house nobody has measured (it takes the usual height of the measured houses round it). Inside a house the height of a storey, the colours and the ceilings are invented, and a room without a mapped door gets one towards the corridor. A house without a mapped entrance gets one, and its sign says so. A butterfly's journey is invented too: only its words and its birthday are real.
- **The far north and south.** The map data ends at 85 degrees, so you can fly to Svalbard and the coast of Antarctica but not stand on the poles.
- **Thin places.** Where few volunteers have mapped, towns have fewer houses and layers have less to show. The world says so instead of pretending.
- **If the picture stutters**, the world lowers its own detail after a few seconds, checks whether that helped, and takes the step back if it did not. If your graphics card resets, it picks up where you were.
- **Roofs and interiors arrive a moment after the houses.** They are asked from servers that volunteers run, one question at a time and only while you are low and unhurried, and every answer is kept in your browser for eight days. If no server answers, nothing breaks: roofs stay guessed and houses stay shut.

## How it looks, and why

The world is the picture and the interface is its caption. It keeps to the left edge and the bottom, so the middle stays free.

- **Two voices.** An atlas serif, Old Standard, says what places and things are called. An instrument sans, Sofia Sans, gives readings and controls. Water is set in italics and land upright, as on a map.
- **One shape.** The ring: every button, switch and marker, the reading on the height scale, the handle on the day line. A ring that is chosen fills from the middle, like an iris opening.
- **One colour** besides chalk white: the colour of the sunlight where you are. Straw at noon, amber at the golden hour, silver at night.
- **A place is announced when you arrive**, in large letters for a few seconds, the way a film titles a new scene. Nothing else moves unless you did something.
- **The picture is treated like film:** soft edges, a little glow round bright light, darker corners, a fine grain.
- **Photographed where it can be, drawn where it cannot.** Nothing brings a place home like its own roofs, lawns and tram tracks, so the photo comes first. The walls are still invented, and beside a photo they are kept plain, so they do not shout over what is real. The drawn map remains one press away, and it is what you see wherever no country has opened its photo.

All of it is in `css/style.css`, with the reasons written at the top.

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
| `js/` | the engine: streaming, drawing, sky, controls, markers, interface, `weave.js` for streams, `phys.js` for solid houses, `osm.js` and `indoor.js` for roofs and interiors |
| `css/`, `fonts/`, `data/` | the look, the two typefaces, the icons, the star catalogue, the plate boundaries |
| `SOURCES.md` | every source with its licence, country by country where it matters |
| `licences/` | licence texts of the code, fonts, icons and data inside this folder |
| `dev.html` | runs a test build, see above |
