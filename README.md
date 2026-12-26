# Open World

The real Earth in a browser window, built only from open data. Walk, fly, or pull back until you see the whole planet. The ground and the roofs are the aerial photo of the country you are over, wherever that country has opened one. 93 more layers are waiting as switches, and a stream of your own can be woven in.

**It is online: https://ranaji10.github.io/OpenWorld/**

No installation and no server of its own: everything is plain files in this folder. You look around without an account. Only weaving in something of your own asks you to sign in.

## Open it

Use the address above, or double-click `index.html` in this folder. You need an internet connection and a browser with graphics acceleration on. It was tested in Brave on Windows.

A title comes first. Once the map behind it has unfolded, press **Enter**. On a first visit three short screens follow, one question each: where to begin (your own town, a famous place, or any place you type), what is true of that place this minute (weather, sunset, how many layers of open data it has, what people left nearby), and how you would like to go about (on foot, flying, by car). Back and Skip stand in the corners. After that visit the title alone remains. You start above your own town, with the weather, sun and moon of this very minute. From there the whole Earth is open. An address that somebody sent you skips the title and opens at its spot.

The world never asks where you are. It uses your browser's location only if you allowed that on an earlier visit. Otherwise it takes the town your internet address points to, and failing that the city your clock is set to. If nothing can be read, you start above Dejvice in Prague, where this world began.

## Move around

| | |
|---|---|
| Drag | look around. From high above, a drag moves the Earth under you instead, and Shift with a drag looks around |
| W A S D or arrows | move, with Shift to go faster |
| E and Q | rise and sink |
| Scroll | zoom, all the way out to orbit |
| Double-click | go to that spot. From orbit it brings the spot into the middle and comes closer |
| Click on a thing | opens what it has to say and takes you to it |
| N | north up, with the middle of the picture kept where it is |
| F | switch between walking and flying |
| G | get into the car, or out of it. W and S are its pedals, A and D steer, Shift goes faster |
| Page Up, Page Down | one floor up or down, inside a house |
| P | show speed and detail numbers |

The scale on the right jumps between street, rooftops, city, country and orbit, and shows how high you are. Each jump keeps the spot in the middle of the picture where it is, and the street stop sets you down on it, so going up to orbit and down again brings you back. Zooming out and in again does the same. The line at the bottom is the day: bright where the sun is up at this place, dim where it is night. Slide along it to change the hour; **Now** brings back the present.

**Drive**, beside Walk and Fly, sets a small car down where you are. It follows the ground anywhere on Earth, houses stop it, and you ride behind it and can look round. On a phone the stick becomes pedals and wheel.

**The compass**, top right, shows where north is and turns you to it when pressed.

**Walk, Fly and Drive look for room.** Walk sets you down on open ground near the spot below you, facing the open view, never inside a hedge or a tree. Fly rises from a spot with open sky above it; from inside a house it first takes you out by the door you came in. Leave brings you out by that same door.

**The world as a plane photographed it** is a layer (*Aerial photo of this country*, on from the start). Switch it off for the drawn map.

**Something new** takes you to a thing somebody wove into the world that you have not seen yet: first among the streams that are on, then by opening one you have never opened.

**Go to a place** takes any place, address or coordinates (latitude first, such as `50.10, 14.39`). Click into it and it offers eight places from around the world, different each time, each with an arrow that shows which way it lies from where you look, and **Where I am now**, which asks your browser for your position and tells nobody else.

**Layers** opens the switches. They slide in from the left, and a click anywhere else closes them again. The list is a list and nothing more: a row is a switch, and while its layer is on, one line of what it found. The small *i* in a row opens the layer's panel on the other side of the picture: what the layer is, what it says right now, its settings (the year of the time machine, how a stream is shown), where to see it, and whom to thank for it. A layer that has settings opens its panel as it is switched on, and while it runs it is named in the caption at the lower left, under the weather, so its settings are one click away without a trip through the list. The list follows the place: a layer that has nothing to show where you are steps back, and a line at the foot of the list brings all of them back. A layer whose source is free for personal use only says so in its row.

**The credits** at the bottom are one line: OpenStreetMap, and how many more open sources are in the picture. Point at it, or press it, and it opens into all of them.

**Every view has an address.** Once you move, the address bar holds your spot, and the layers that are on whenever they differ from the start, like `#35.67200,139.75000,1300,20,-45&on=timemachine,aerial`. Bookmark it or send it to a friend, and it opens exactly there.

## Solid houses, and houses you can walk into

Houses are solid. You cannot walk or fly through a wall: you slide along it. Roofs carry you, so you can land on one, walk across it, and fall off its edge. Passages under houses can be walked through.

Where somebody has mapped the inside of a house in OpenStreetMap (rooms, corridors, doors, each with its floor), the house is open. A **lit doorway** in its wall and a sign above it mark each way in. Walk through, or press **Go in** when you stand near. Inside you walk between the real walls and through the real doors, the rooms carry their names, and the arrows beside the name of the house take you to its other floors. Libraries, stations, shopping centres and universities are the most likely to be mapped. The National Technical Library, a short walk from where you start, is one. *Go to a place* lists the nearest houses you can walk into.

**What a house holds hangs on its walls.** When the house is known to Wikidata (a museum, a library, a gallery), the works that Wikidata says are kept there, and photographs from the house's own category on Wikimedia Commons, hang in frames on the walls of the floor you are on, each with a plate that names it, its maker and its licence. Only freely licensed pictures are used. Where nothing is known, the walls stay bare.

Roofs have the shape that OpenStreetMap gives them, and where nobody has written one down, a shape that fits the outline of the house and the part of the world it stands in.

## A city as photographed, in 3D

Some cities have had themselves photographed from all sides and built into one textured surface: every roof, wall and tree as it stood that summer. Where such a model is open data and a web page may read it, the layer *The city in 3D, as photographed* shows it in place of the drawn houses and trees. It is on from the start, together with the aerial photo.

- **Open today: Prague**, the model of 2023 by IPR Praha (CC BY 4.0), read live from the city's own scene service. From the air the city is itself. On foot it is the real place too, though parked cars and trees are frozen lumps, as in every model made from aerial photos.
- **How it stays fast.** The model is a tree of pieces. What decides which pieces are drawn is how large they appear on the screen, so the picture holds about the same number at any height (70 to 90 on a laptop). Workers fetch and unpack them; the page hands the graphics card two a picture at most; pieces not looked at are forgotten.
- **It opens round you.** What stops you in such a city is its houses and nothing else. So that this can be seen and not only found out, everything that is no house (parked cars, hedges, the crown of a tree) is left out of the picture in a small round space about a walker and about a car, with a stippled edge.
- **What steps aside.** The land is not drawn where a piece of the model is in the picture. Drawn houses and trees leave by the sixteenth of a block, once fine pieces stand over all of it. Until a piece has arrived, the drawn world is simply still there. Houses stay solid: what stops you is their outline.
- **It steps aside itself** while another map is laid on the ground (the time machine, parcels, a track), because the model would hide it, and when the aerial photo is switched off.
- **Another city is one line** in the table at the top of `js/mesh.js`, if its model is an Esri I3S scene service holding an integrated mesh (version 1.7 or later, Web Mercator or WGS 84) under an open licence. Models that are only offered as downloads (Helsinki, Berlin, Polish cities) need converting and a place to host them first.

## Layers that know where you are

Wherever a country or city has opened its own data, the world uses it, and credits it at the bottom of the screen. Everywhere else a worldwide source steps in.

- **Time machine.** Old maps and photographs under your feet: Prague from 1791, France from 1756, Switzerland for every single year since 1844, western Germany from 1836, Vienna in 1938, Japan from 1945. Anywhere else it looks for old maps that volunteers have pinned to the ground on Wikimedia Commons. Where houses have dates, only those already built stand up.
- **How old is each house?** From registers in Czechia, and from OpenStreetMap everywhere else. Amsterdam is complete.
- **Aerial photo of this country**, on from the start. The survey's own photo in 22 countries and territories, whole or in part, on the ground and on the roofs of the houses. Elsewhere a satellite shows the land from high up. Near the ground the drawn map takes over there, bare land such as desert, rock and open country keeps the colours the satellite saw, and every roof takes the hue the satellite saw at that house (ten metres to a dot, so a hue and no more). The sharpest picture of the whole world that is open is that satellite's; anything sharper is a country's own photo.
- **Rings of growth**, **Where the water has been**, **The land without houses** and **Infrared eyes** work on the whole planet, and are sharper in Prague.
- **River levels** in six countries, and the flow of any river on Earth by a click.
- **Property boundaries** in six countries. **Live cameras** on three continents.

## Good switches to try first

1. **AIgorithmic Butterfly Effect**, the first of the *Streams woven in*, at the end of the list. Each mark left in that artwork is a butterfly that set out from Prague. Choose *come to me*, or let it take you to the nearest one.
2. **Time machine**, then **Watch the place grow**. Try the signs to Paris, Bern and Tokyo.
3. **Trams, buses and trains**, with **Street lamps** in the evening.
4. **Edges of the continental plates** with **Earthquakes** and **Volcanoes**, from orbit.
5. **Photos where they were taken**, then walk among them.
6. **Radio whispers** and **World radio** from orbit.

Every switch shows its source, its licence and signs that take you to good spots to see it.

## Weave in a stream of your own

A stream is anything of yours that was never meant for a map: your posts, your photos, the places you mapped, a feed, a note. Press **Sign in**, or **Weave something in** at the foot of *Streams woven in*, and sign in with Google. Then choose a way:

| Way | What you give | What appears |
|---|---|---|
| Posts on Bluesky | a handle | a butterfly for every post |
| Posts on Mastodon or Threads | a full account name, like `@name@mastodon.social` or `@name@threads.net` | a butterfly for every post |
| Nature recorded on iNaturalist | a user name | every plant and animal where it was met |
| Photos given to Wikimedia Commons | a user name | photos with a position stand there, the others fly |
| Places mapped in OpenStreetMap | a user name | a sign wherever that person improved the map |
| Articles worked on in Wikipedia | a user name, with the language in front for any but English: `cs:Name` | each article at the place it is about |
| Music listened to, by ListenBrainz | a user name. ListenBrainz is an open diary of listening that Spotify and others can write into | a butterfly for every song |
| Work done in the open on GitHub | a user name | a butterfly for whatever was pushed, opened and released lately |
| A feed or a table on the web | the address of a blog, a podcast, a newsletter, a Google Sheet published to the web | placed where it carries a position, butterflies otherwise |
| A 3D model | the address of a `.glb` file on the web | the model itself, standing where you were looking |
| A note, left right here | a few words, and a link if you like | a page standing at the spot you are looking at |
| Pictures, as an exhibition | links, one to a line: a picture or a whole folder shared from Google Drive (*Anyone with the link*), a category on Wikimedia Commons, or the address of any picture on the web. Or pictures from this device | boards in a ring where you stand. Pictures from the device that carry their position inside them (most phone photos do) stand where they were taken |
| A file from this computer | RSS, Atom, JSON, CSV, GeoJSON, GPX, a list, a text, or a 3D model (`.glb`) | the same as a feed; a text becomes one page, a model stands where you were looking. You can also drop the file onto the world |

- **Private or public.** Each time you weave, you are asked who may see it. *Private* is for you alone, on every device you sign in on. *Public* puts it in the list of streams of every visitor, with a name of your choice beside it. You can change your mind at any time in your profile (your name, at the top), and take the stream out again there.
- **What is kept.** For a stream from an account or an address, only the name or address you gave, the title, your choice of private or public, and the spot you stood on. The posts and photos themselves are read afresh from their home each time. Notes are kept as you wrote them. A file is never uploaded: it stays in the browser you chose it in.
- **Things that carry a position** are set down where they belong, and tracks are drawn on the ground. **Everything else becomes a butterfly**, with a wing pattern drawn from its own words. At first they all stay around you. Let them go, and each one starts from where you stood on the day it was written, and wanders off at the pace of a real one.
- **Each thing is shown as what it is.** A thing with a place is a sign there. A note is a page standing at its spot. A text (a letter, a report) stays whole and becomes one page where you wove it in, to walk up to and read. Pictures without a place become an exhibition: boards in a ring. Only what is left becomes butterflies. A list is still a list: lines that begin with a dash or a number, or a column of short lines.
- **What a machine wrote becomes a cloth.** A system log, a stack trace, a dump of data is not a page to read. It is woven into a cloth that hangs between two poles where you stood: its lines are the threads, errors glow red, warnings amber, times silver. The card tells what it is made of and keeps the full text folded away.
- **Google Photos albums** cannot be read by a web page: Google gives album links to no site but its own. Share the pictures from Google Drive instead, or choose them from the device.
- **Shown as.** In the panel of your stream (the small *i* in its row), or in your profile, you can ask for another form: butterflies, signs in a ring, an exhibition, pages, a cloth. When you weave you can also say it in plain words ("as an exhibition, public"); the page listens for a few words, and passes anything else to an AI if you have connected one.
- **A 3D model** is read by the page itself and lit by the same sun as everything else. Its size, the way it faces, its height above the ground and a little life (standing, turning, floating, or wandering about and resting at night) are set where it stands: click the model, and its card holds the sliders. The same are numbers in your profile. A model from a file stays in your browser; one given by its address can be public, and any place that lets other pages read the file will do (a public GitHub repository does, by the file's raw or jsDelivr address). Read: plain `.glb` files with colours, one picture per material (holes in a picture stay holes) and colours per corner. A model of hundreds of parts is gathered into a few as it is read, so it costs the graphics card little. Not yet: moving skeletons, and files packed with Draco or Meshopt. For those, for other formats and for models that are too heavy there is the workshop, see below.
- **Versions of a model.** One design drawn several ways (a house as it stands, with the extension, with the other roof) can share one spot. Add the further versions in your profile, each by its address or, for a model kept in the browser, as a file. They stand there one at a time; whoever looks at the model switches between them on its card, and the version you chose last is the one a visitor meets first.
- **The world does not fill up.** Everything woven in passes through one curator (`js/crowd.js`). The picture holds a fixed number of woven marks, however many there are; where several fall on one spot, one stands for all and says how many; every weaver gets a first mark in before anybody gets a second; and what you have not seen comes before what you have. A thing counts as seen once you have opened it or stood by it; that is remembered in your browser only, as check marks, and sent nowhere.
- **Notes people left.** Every public note stands in the world for every visitor, as part of one layer that is on from the start.
- **Talking about what was left.** Whoever is signed in can answer a public thing from its card: *Say something here* puts words beside it for every visitor, under a name; *Write to* sends a letter that only its writer and the person who left the thing can read. Nothing goes by post: a number beside your name, at the top, says letters wait, and you read and answer them in your profile. What you wrote you can remove; the owner of a thing can remove what was said beside it.
- **The keeper.** One account looks after what stands in public. A visitor who finds something wrong tells the keeper from the same sheet. The keeper's desk (a part of the keeper's profile) shows those reports, the public shelf and the public words, and can take a thing off the shelf (it stays its owner's, private), remove a note or remove words. It cannot read letters or private streams.
- **Also kept with your account:** one private entry that holds whether the welcome has been shown. Deleting the account deletes it too.
- **Your profile.** Your name at the top opens a page of your own over the world, with room to work in. *What you wove in* lists every thing of yours and opens each into what can be changed: its name, private or public, the name shown beside it, how it is shown, where its home is. A note can be reworded, given a link, moved to where you are looking or taken out by itself; so can each picture of an exhibition, and more pictures can be hung. *Letters* shows the threads on one side and the one you are reading beside them. *Account* holds the name you sign with, the welcome, the AI, what this browser remembers of what you have seen, the side of the stick on a touch screen, signing out and deleting the account. Every change is kept the moment you make it. A thing of your own also says so on its card in the world, with *Change it*, which opens the profile at that thing.
- **Your account** is your Google name and picture, nothing more. In your profile, under *Account*, you can sign out, or delete the account together with everything you wove in.
- **Instagram, Facebook, TikTok, LinkedIn and Spotify** let a page read what you posted there only after they have approved that page, and this one is not approved by any of them. Until then, ask them for the copy of your data that they must hand you, and weave in the files from that copy.

A public stream appears for everybody at once, and nobody reads it first. Every visitor who is signed in can tell the keeper that something is wrong with it, and the keeper can take it off the shelf from the keeper's desk.

To build a stream into the world for everyone, add one block to `layers/streams.js`. The Butterfly Effect there is the example, and the tools are described at the top of `js/weave.js`.

## The workshop: any 3D model, made ready with Blender

The page reads plain `.glb` files. Everything else goes through the workshop first: other formats (`.fbx .obj .ply .stl .usd .usdz .abc .blend`, and `.gltf` or `.glb` files that are packed), models that are too heavy, models with pictures that are too large. It is a script that runs inside [Blender](https://www.blender.org/) on your own computer, without Blender's window. It uses no network and touches nothing outside its own folder.

1. Have Blender on the computer (tried with versions 5.3 and 5.4). On Windows, a copy in a folder `BlenderSoftware` beside `workshop/` is found by itself; so is an installed one.
2. Double-click `workshop/start-workshop.bat`. A window opens and stays open. On another system, run `blender --background --factory-startup --python workshop/workshop.py` yourself.
3. Put a model into `workshop/in`. A model that needs other files (pictures, `.mtl`, `.bin`) is dropped together with them, as one folder or one `.zip`.
4. A little later its `.glb` lies in `workshop/out`, and the original has moved to `done`. What could not be converted moves to `failed`, with a note beside it that says why.

What it does to a model: more than 300,000 triangles are thinned to that; pictures larger than 2,048 pixels are made smaller, and only the colour picture is kept; a skeleton is stood as its first movement begins and the movements are left out, because the page does not play them yet; several hundred parts are joined; a heavy mesh with flat faces is smoothed where the faces meet at less than 40 degrees, which makes the file three times lighter. The numbers stand in `workshop/settings.txt`, and a `settings.txt` inside a dropped folder counts for that folder alone: `tall = 9` makes the model nine metres tall, `scale = 0.01` mends a file drawn in centimetres. `workshop/out/results.txt` lists what was made, with triangles, parts, pictures and size in metres.

The workshop keeps running until its window is closed. It starts a fresh Blender for every lot, and starts again by itself when `workshop.py` is replaced by a newer one.

## The welcome, Plus, and an AI of your own

- **The welcome.** The first time somebody signs in they are shown, in three short steps, what can be done here and how private and public work. It is shown once per account, on whatever device (the account remembers it), and can be opened again in your profile, under *Account*.
- **Plus.** Open World is free. A few things cost its keeper storage or work and are marked Plus in the welcome: larger exhibitions, public 3D models, more versions of one model, and later worlds from games, simulations and avatars. Nothing is on sale yet: `OW.plan.preview` in `js/guide.js` is `true`, and while it is, everything that works is open to everybody. The limits per plan stand in the same line.
- **An AI of your own.** The site has none. A visitor who has an OpenRouter account connects it with one click (OAuth with PKCE: no key to copy, no server of ours). Their browser then asks a free model there directly, to understand a wish in plain words or to answer how something is done here. OpenRouter allows 50 free questions a day. The key lives in the page's memory only. What the AI answers is never run: a wish is reduced to a few known words, anything else is shown as plain text.

## Good to know

- **Some things need a website.** *Weather balloons in flight* and *Railways in detail* refuse pages opened from a disk, and so does Google's sign-in. They work at the address above.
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

`dev.html?b=<branch or commit>` runs the world from any other branch or commit, to try a change before it goes live. Add `&first` (or `?first` on the site itself) to be shown the way in again as on a first visit.

**Accounts and the shelf of streams** are the only part that is not a plain file. They live in a Firebase project, `open-world-earth`, on Google's no-cost Spark plan, which has no billing account and so cannot charge anything: if a free quota runs out, weaving pauses until the next day. Sign-in is Firebase Authentication with Google as the only provider. The streams are documents in Cloud Firestore, kept in the European Union. Who may read and write what is decided by the rules in `firestore.rules`; the copy in this folder is for reading, and the one that counts is published in the Firebase console. The rules also name the keeper, by the account's Firebase user id (Authentication, Users, in the console): put your own there. `privacy.html` says in plain words what is kept and who can read it. The block `firebase: { … }` in `index.html` only names the project. It is not a secret. To run a copy of this world with accounts of your own, create a Firebase project, switch on Google sign-in and Firestore, add your site's address to the authorised domains, publish the rules and put your project's block there. Without that block the world works as before and simply offers no sign-in.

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
| `js/` | the engine: streaming, drawing, sky, controls, markers, interface, `weave.js` for streams and the ways to weave, `me.js` for accounts, `near.js` for the town you start over, `phys.js` for solid houses, `osm.js` and `indoor.js` for roofs and interiors |
| `css/`, `fonts/`, `data/` | the look, the two typefaces, the icons, the star catalogue, the plate boundaries, the city of every time zone |
| `js/mesh.js`, `js/crowd.js`, `js/model.js`, `js/guide.js` | a city as photographed in 3D; the curator that keeps woven things from crowding and remembers what you have seen; 3D models people bring; the welcome, Plus and the AI |
| `js/talk.js` | what people say to each other about a thing that was woven in: words beside it, letters, reports, and the keeper's desk |
| `js/profile.js` | your profile: the page where what you wove in is changed, letters are read and the account is kept |
| `workshop/` | the workshop: a script that runs inside Blender on your own computer and turns any 3D model into a `.glb` the world can read, see *The workshop* |
| `firestore.rules` | who may read and write the streams that people wove in and what they say to each other, see *How it is published* |
| `privacy.html` | what is kept about a visitor, where, and who can read it |
| `SOURCES.md` | every source with its licence, country by country where it matters |
| `licences/` | licence texts of the code, fonts, icons and data inside this folder |
| `dev.html` | runs a test build, see above |
