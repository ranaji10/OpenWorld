# Sources

Everything the world shows, where it comes from and on what terms. The same list opens in the world itself, under *All sources and licences*.

A star marks the eight layers whose terms allow personal use but not a paid product. Setting `commercial: true` in `index.html` hides them.

Licence terms change. Look at the source's own page before you publish something that depends on it.

## The world itself

| Part | Source | Terms |
|---|---|---|
| Streets, buildings, water, woods | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | ODbL, credit required |
| Map tiles | [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/) | free, also for paid use; credit required |
| The city in 3D, as photographed: Prague | [IPR Praha](https://geoportalpraha.cz/), photorealistic 3D model of 2023, read from the scene service `praha2023_merged_WM` on ArcGIS Online | CC BY 4.0; credit "© IPR Praha" |
| Roof shapes, materials and storeys; rooms, corridors and doors inside houses | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, asked through the [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) at overpass-api.de, overpass.private.coffee and overpass.openstreetmap.fr | ODbL, credit required; servers run by volunteers, fair use. The world asks one question at a time and keeps each answer for eight days |
| Shape of the land | [Mapterhorn](https://mapterhorn.com/attribution), with [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) as backup | open data, credit required |
| The Earth from far away | [NASA GIBS](https://earthdata.nasa.gov/gibs), Blue Marble | public domain |
| The ground and the roofs as photographed, on from the start | The aerial photo of the country you are over, listed under *Aerial photo of this country* below; elsewhere [Sentinel-2 cloudless by EOX](https://s2maps.eu) (the mosaic of 2016) from high up, its colours on bare land near the ground, and its hue on every roof | open, credited for each country; CC BY 4.0 |
| What hangs on the walls inside a house | Works that [Wikidata](https://www.wikidata.org) says are kept in that house (asked through [QLever](https://qlever.dev/wikidata) or Wikidata's own query service), and photographs from the house's category on [Wikimedia Commons](https://commons.wikimedia.org), which keeps only pictures under a free licence | Wikidata CC0; each picture under its own free licence, named on its plate with its maker |
| Live weather \* | [Open-Meteo](https://open-meteo.com/) | CC BY 4.0, free service for non-commercial use |
| Live weather, backup | [MET Norway](https://api.met.no/) | CC BY 4.0, also for paid use |
| Place search and names | [Photon](https://photon.komoot.io/) by komoot, from OpenStreetMap | free, fair use |
| The town you start over | Your browser's own location, only if you allowed it on an earlier visit. Otherwise the town your internet address points to, asked from [GeoJS](https://www.geojs.io/) and then from [BigDataCloud](https://www.bigdatacloud.com/free-api/free-reverse-geocoding-to-city-api); GeoJS works with GeoLite2 data created by [MaxMind](https://www.maxmind.com). Failing both, the city of your time zone, from the [IANA time zone database](https://www.iana.org/time-zones) in `data/zones.js` | free services without a key, fair use; public domain. Asking them shows them your internet address, as any request does. The answer is kept in your browser for twelve hours and sent nowhere |
| Stars | [d3-celestial](https://github.com/ofrohn/d3-celestial) | BSD 3-Clause |


## Streams woven in

| Layer | Source | Terms |
|---|---|---|
| AIgorithmic Butterfly Effect \* | [AIgorithmic Butterfly Effect](https://ranaji10.github.io/aigorithmic-butterfly-effect/) | Wingbeats CC0; the lines and colours of 2021 CC BY-NC-SA 4.0 |

What visitors weave in themselves is read from the place it lives, by one of these ways. It stays the work of whoever made it, on the terms of its home. The world shows it with its author and a link back.

| Way | Read from | Terms |
|---|---|---|
| Posts on Bluesky | the public [Bluesky API](https://docs.bsky.app/docs/advanced-guides/api-directory), `public.api.bsky.app` | open to read without a key, fair use; each post is its author's |
| Posts on Mastodon or Threads | the public API of the account's own server ([Mastodon API](https://docs.joinmastodon.org/api/)); Threads accounts that share to the open social web, through mastodon.social | open to read without a key, fair use; each post is its author's |
| Nature recorded on iNaturalist | the [iNaturalist API](https://api.inaturalist.org/v1/docs/) | fair use; each record and photo carries the licence its observer chose, often CC BY-NC |
| Photos given to Wikimedia Commons | the [Wikimedia Commons API](https://commons.wikimedia.org/w/api.php) | each photo has its own free licence, mostly CC BY-SA, named on its page |
| Places mapped in OpenStreetMap | the [OpenStreetMap API](https://wiki.openstreetmap.org/wiki/API_v0.6), changesets | ODbL, credit required |
| Articles worked on in Wikipedia | the [MediaWiki API](https://www.mediawiki.org/wiki/API:Main_page) of that language's Wikipedia | CC BY-SA 4.0 |
| Music listened to | the [ListenBrainz API](https://listenbrainz.readthedocs.io/) | CC0 |
| Work done in the open on GitHub | the [GitHub REST API](https://docs.github.com/en/rest/activity/events), public events | GitHub's terms; sixty questions an hour from one visitor |
| A feed, a table or a file | the address or the file you give | whatever its publisher says |
| Pictures, as an exhibition | a picture shared from Google Drive with *Anyone with the link* (read from Google's own picture address for that file), a category on Wikimedia Commons, the address of any picture whose server lets a web page read it, or pictures from the device, which stay in the browser | each picture is its maker's; whoever hangs it answers for having the right to show it |

| Accounts and the shelf of streams | Run by | Terms |
|---|---|---|
| Signing in | [Firebase Authentication](https://firebase.google.com/docs/auth) with Google as the only way in. Google tells the page your name and picture | [Firebase terms](https://firebase.google.com/terms); no-cost Spark plan |
| The streams people wove in, the words said beside them, letters, and reports to the keeper | [Cloud Firestore](https://firebase.google.com/docs/firestore), kept in the European Union (`eur3`). The rules are in `firestore.rules`; `privacy.html` says in plain words what is kept | the same |
| The code that talks to both | [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk), fetched from Google only when somebody signs in or has signed in before | Apache 2.0 |

## Moving right now

| Layer | Source | Terms |
|---|---|---|
| Trams, buses and trains \* | [Transitous](https://transitous.org/sources/) | Mixed open licences |
| Aircraft overhead \* | [AvioADSB](https://avioadsb.org) | CC BY-NC 4.0 |
| Space stations and bright satellites | [CelesTrak](https://celestrak.org) | Free to use |
| Navigation satellites | [CelesTrak](https://celestrak.org) | Free to use |
| Starlink swarm | [CelesTrak](https://celestrak.org) | Free to use |
| Ships in the Baltic | [Fintraffic Digitraffic](https://www.digitraffic.fi/en/marine-traffic/) | CC BY 4.0 |
| Weather balloons in flight | [SondeHub](https://sondehub.org) | CC BY-SA 2.0 |
| Shared bikes | [CityBikes](https://citybik.es) | Free with credit |
| Wikipedia being edited | [Wikimedia EventStreams](https://stream.wikimedia.org) | CC BY-SA 4.0 |
| Radio whispers \* | [WSPR.live](https://wspr.live) | Free for own use |
| Rocket launches coming up | [Launch Library 2](https://thespacedevs.com/llapi) | Free, 15 questions an hour |

## Stories and sounds

| Layer | Source | Terms |
|---|---|---|
| World radio | [Radio Browser](https://www.radio-browser.info) | Public domain list; each stream belongs to its station |
| Photos where they were taken | [Wikimedia Commons](https://commons.wikimedia.org) | Open, credited on each photo |
| Wikipedia articles | [Wikipedia](https://www.wikipedia.org) | CC BY-SA 4.0 |
| When was this built? | [Wikidata](https://www.wikidata.org) | CC0 |
| Who is this street named after? | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL, with Wikidata (CC0) |
| Films shot here | [Wikidata](https://www.wikidata.org) | CC0 |
| Street photos by volunteers | [Panoramax](https://panoramax.fr) | CC BY-SA 4.0 |
| Live cameras | TfL, Fintraffic, LTA, Transport Department HK, WSDOT, USGS, OpenStreetMap, listed below | Open government licences, ODbL |
| Birdsong and wild sounds | [iNaturalist](https://www.inaturalist.org) | Open licences, credited on each |
| Notes from mappers | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| World Heritage sites | [Wikidata](https://www.wikidata.org) | CC0 |
| Shipwrecks | [Wikidata](https://www.wikidata.org) | CC0 |
| Battles through the ages | [Wikidata](https://www.wikidata.org) | CC0 |
| Lighthouses | [Wikidata](https://www.wikidata.org) | CC0 |

## Sky and weather

| Layer | Source | Terms |
|---|---|---|
| Constellations and planets | [d3-celestial](https://github.com/ofrohn/d3-celestial) | BSD 3-Clause |
| Northern and southern lights | [NOAA SWPC](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) | Public domain |
| Rain radar \* | [RainViewer](https://www.rainviewer.com/) | Personal and educational use |
| Clouds from space, live \* | [EUMETSAT and NOAA](https://view.eumetsat.int) | EUMETSAT terms; NOAA public domain |
| The air you breathe \* | [Copernicus CAMS via Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) | CC BY 4.0, free service for non-commercial use |
| Sensors on people’s balconies | [Sensor.Community](https://sensor.community) | DbCL 1.0 |
| Wind you can see \* | [Open-Meteo](https://open-meteo.com/) | CC BY 4.0, free service for non-commercial use |

## Nature and planet

| Layer | Source | Terms |
|---|---|---|
| Earthquakes | [USGS](https://earthquake.usgs.gov/earthquakes/feed/) | Public domain |
| Volcanoes | [NOAA NCEI and USGS](https://www.ngdc.noaa.gov/hazel/view/hazards/volcano/event-search) | Public domain |
| Storms, wildfires and icebergs | [NASA EONET](https://eonet.gsfc.nasa.gov) | Public domain |
| Animals and plants seen here | [iNaturalist](https://www.inaturalist.org) | Open licences, credited on each |
| Fossils beneath you | [Paleobiology Database](https://paleobiodb.org) | CC BY 4.0 |
| Dinosaurs of the world | [Paleobiology Database](https://paleobiodb.org) | CC BY 4.0 |
| Craters from space rocks | [Wikidata](https://www.wikidata.org) | CC0 |
| River levels | National water agencies, GloFAS, listed below | Open, credited for each country |
| Edges of the continental plates | [Peter Bird, Hugo Ahlenius (Nordpil)](https://github.com/fraxen/tectonicplates) | ODC Attribution 1.0 |
| The rock below | [Macrostrat](https://macrostrat.org) | CC BY 4.0 |
| How green the Earth is | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Snow on the ground | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Heat of the ground | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Heat of the sea | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Sea ice | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Water in the soil | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Rain over the whole Earth | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Dust and smoke in the air | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Height of the forests | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| Where people live | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| The sea floor | [GEBCO](https://www.gebco.net) | Public domain |

## Through time

| Layer | Source | Terms |
|---|---|---|
| Time machine | National and city archives, Wikimedia Commons, listed below | Open, credited for each place |
| How old is each house? | [IPR Praha, ČÚZK, OpenStreetMap](https://www.openstreetmap.org/copyright) | CC BY 4.0 and ODbL |
| Rings of growth | [DLR World Settlement Footprint, IPR Praha](https://geoservice.dlr.de/web/datasets/wsf_evo) | CC BY 4.0 |
| Where the water has been | [EC JRC and Google, NASA, IPR Praha](https://global-surface-water.appspot.com) | Free with credit |
| Roads of the ancestors | [OpenStreetMap, IPR Praha](https://www.openstreetmap.org/copyright) | ODbL and CC BY 4.0 |

## City up close

| Layer | Source | Terms |
|---|---|---|
| Street names on the ground | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Cafés, pubs and restaurants | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Sculptures, museums and sights | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Playgrounds and sport | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Toilets, water and benches | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Embassies | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Defibrillators | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Street bookcases | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Electric car chargers | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Architecture worth a detour | [Wikidata, IPR Praha](https://www.wikidata.org) | CC0 and CC BY 4.0 |
| Viewpoints | [OpenStreetMap, IPR Praha](https://www.openstreetmap.org/copyright) | ODbL and CC BY 4.0 |
| Springs, fountains and drinking water | [OpenStreetMap, IPR Praha](https://www.openstreetmap.org/copyright) | ODbL and CC BY 4.0 |
| Every mapped tree | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Prague’s tree register | [IPR Praha](https://geoportalpraha.cz/en) | CC BY 4.0 |
| Street lamps | [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL |
| Power grid | [Open Infrastructure Map](https://openinframap.org) | ODbL (OpenStreetMap) |
| Pipelines and data cables | [Open Infrastructure Map](https://openinframap.org) | ODbL (OpenStreetMap) |
| Property boundaries | National land registries, listed below | Open, credited for each country |
| Contour lines | [Mapterhorn](https://mapterhorn.com/attribution) | Open terrain data |

## The ground as another map

| Layer | Source | Terms |
|---|---|---|
| Aerial photo of this country | National mapping agencies, listed below | Open, credited for each country |
| Newest aerial photo of Prague | [IPR Praha](https://geoportalpraha.cz/en) | CC BY 4.0 |
| Satellite view of the world | [EOX, Copernicus Sentinel](https://s2maps.eu) | CC BY 4.0 |
| Yesterday from space | [NASA GIBS](https://earthdata.nasa.gov/gibs) | Public domain |
| City lights from space | [NASA Black Marble](https://blackmarble.gsfc.nasa.gov) | Public domain |
| Topographic map | [OpenTopoMap](https://opentopomap.org) | CC BY-SA 3.0 |
| Marked hiking trails | [Waymarked Trails](https://hiking.waymarkedtrails.org) | CC BY-SA 3.0 |
| Marked cycling routes | [Waymarked Trails](https://cycling.waymarkedtrails.org) | CC BY-SA 3.0 |
| Cyclist’s map | [CyclOSM](https://www.cyclosm.org) | CC BY-SA 2.0 |
| Railways in detail | [OpenRailwayMap](https://www.openrailwaymap.org) | CC BY-SA 2.0 |
| Ski slopes | [OpenSnowMap](https://www.opensnowmap.org) | CC BY-SA |
| Sea marks | [OpenSeaMap](https://www.openseamap.org) | CC BY-SA 2.0 |
| The Roman Empire | [DARE, University of Gothenburg](https://imperium.ahlfeldt.se) | CC BY 4.0 |
| Infrared eyes | [NASA and USGS Landsat, IPR Praha](https://earthdata.nasa.gov/gibs) | Public domain, and CC BY 4.0 for Prague |
| The land without houses | [Mapterhorn, IPR Praha](https://mapterhorn.com/attribution) | Open terrain data, and CC BY 4.0 for Prague |
| Borders through history | [OpenHistoricalMap](https://www.openhistoricalmap.org) | CC0 |

## Sources that change with the place

Some layers use the best open source of whichever country or city you are in. The world credits the one in use at the bottom of the screen. Where no source is listed, the layer says so and falls back to a worldwide one.

### Aerial photo of this country

| Where | Source | Terms |
|---|---|---|
| Czechia | [ČÚZK](https://geoportal.cuzk.gov.cz) | CC BY 4.0 |
| Switzerland, Liechtenstein | [swisstopo](https://www.swisstopo.admin.ch), SWISSIMAGE | Free geodata, credit required |
| France | [IGN](https://geoservices.ign.fr), BD ORTHO | Licence Ouverte 2.0 |
| Spain | [IGN España, PNOA](https://pnoa.ign.es) | CC BY 4.0 |
| Netherlands | [Beeldmateriaal Nederland via PDOK](https://www.pdok.nl) | CC BY 4.0 |
| Austria | [basemap.at](https://basemap.at) | CC BY 4.0 |
| Poland | [GUGiK](https://www.geoportal.gov.pl) | Open data, credit required |
| Estonia | [Maa-amet](https://geoportaal.maaamet.ee) | Open data licence of the Estonian Land Board, credit required |
| Portugal, the mainland | [Direção-Geral do Território](https://www.dgterritorio.gov.pt), orthophotos of 2025 | CC BY 4.0 |
| Finland | [National Land Survey of Finland](https://www.maanmittauslaitos.fi/en), handed out by the volunteers of [Kapsi](https://kartat.kapsi.fi/) | CC BY 4.0; Kapsi's server is meant for personal projects, so a busy or paid site should fetch from the Survey itself |
| Svalbard | [Norwegian Polar Institute](https://geodata.npolar.no) | CC BY 4.0 according to the record of this service at Geonorge. The same photo in the polar projection is CC BY-NC 4.0, so ask the Institute before any paid use |
| Belgium: Flanders | [Digitaal Vlaanderen](https://www.vlaanderen.be/digitaal-vlaanderen) | Free open data licence of Flanders, credit required |
| Belgium: Wallonia | [Service public de Wallonie](https://geoportail.wallonie.be) | Open data, credit required |
| Germany: North Rhine-Westphalia | [Geobasis NRW](https://www.bezreg-koeln.nrw.de/geobasis-nrw) | DL-DE Zero 2.0 |
| Germany: Bavaria, Berlin, Brandenburg, Saxony, Hesse, Baden-Württemberg, Lower Saxony, Thuringia | The survey office of each state | Open data of each state (DL-DE or CC BY), credit required |
| Germany: Hamburg | [Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung](https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/aemter-und-landesbetrieb/landesbetrieb-geoinformation-und-vermessung) | DL-DE BY 2.0 |
| Germany: Saxony-Anhalt | [GeoBasis-DE / LVermGeo LSA](https://www.lvermgeo.sachsen-anhalt.de) | DL-DE BY 2.0 |
| Germany: Rhineland-Palatinate | [GeoBasis-DE / LVermGeoRP](https://lvermgeo.rlp.de) | DL-DE BY 2.0 |
| Germany: Saarland | [LVGL Saarland](https://www.saarland.de/lvgl) | DL-DE BY 2.0 |
| Germany: Mecklenburg-Vorpommern | [GeoBasis-DE / MV](https://www.laiv-mv.de) | CC BY 4.0 |
| Italy: South Tyrol | [Autonomous Province of Bolzano](https://geoportal.buergernetz.bz.it), orthophoto of 2023 | CC BY 4.0 |
| Sweden: Gothenburg | [City of Gothenburg](https://goteborg.se/wps/portal/start/kommun-o-politik/kommunfakta/oppna-data) | CC0 |
| United States | [USGS](https://www.usgs.gov/programs/national-geospatial-program/national-map), NAIP | Public domain |
| Japan | [GSI](https://maps.gsi.go.jp/development/ichiran.html), seamless photo | GSI terms: free with credit |
| Taiwan | [NLSC](https://maps.nlsc.gov.tw) | Open Government Data License, credit required |
| Hong Kong | [Lands Department](https://portal.csdi.gov.hk) | Free with credit |
| Australia: New South Wales | [Spatial Services](https://www.spatial.nsw.gov.au) | CC BY 4.0 |
| Australia: Queensland | [State of Queensland](https://www.qld.gov.au/environment/land/title/mapping) | CC BY 4.0 |
| Argentina, where the survey's planes flew | [Instituto Geográfico Nacional](https://www.ign.gob.ar) | Open data of Argentina, credit required |
| Canada: Toronto | [City of Toronto](https://open.toronto.ca) | Open Government Licence – Toronto. Contains information licensed under that licence |
| Everywhere else, and under the photos that cover only part of a country | [Sentinel-2 cloudless by EOX](https://s2maps.eu), Copernicus Sentinel data 2016. From high up it is shown as it is. Near the ground the drawn map takes over, and land the map says nothing about keeps the satellite's colours | CC BY 4.0 |

Tasmania, South Australia and the City of Buenos Aires also hand out sharp aerial photos, but not under an open licence (Tasmania's is CC BY-NC-ND), so the world does not use them.

### Time machine: old maps and photographs

| Where | What | Source | Terms |
|---|---|---|---|
| Prague | Ten city plans, 1791 to 1944 | [IPR Praha](https://geoportalpraha.cz/en) | CC BY 4.0 |
| Vienna | Aerial photos of 1938 and 1956 | [Stadt Wien](https://data.wien.gv.at) | CC BY 4.0 |
| Switzerland | The national map of every year, 1844 to 2018 | [swisstopo](https://www.swisstopo.admin.ch/en/timetravel) | Free geodata, credit required |
| North Rhine-Westphalia | Prussian surveys of 1836 to 1850 and 1891 to 1912, map sheets of 1936 to 1945 | [Geobasis NRW](https://www.bezreg-koeln.nrw.de/geobasis-nrw) | DL-DE Zero 2.0 |
| France | Cassini’s map (1750s to 1780s), staff map (1820 to 1866), aerial photos of 1950 to 1965 | [IGN](https://geoservices.ign.fr) and BnF | Licence Ouverte 2.0 |
| Japan | Aerial photos from 1945 to 1990 | [GSI](https://maps.gsi.go.jp/development/ichiran.html) | GSI terms: free with credit |
| Everywhere else | Old maps that volunteers have pinned to the ground | [Wikimaps Warper](https://warper.wmflabs.org), maps from Wikimedia Commons | Each map has its own free licence or is in the public domain |

House dates come from [IPR Praha](https://geoportalpraha.cz/en) in Prague (CC BY 4.0), from the RÚIAN register of [ČÚZK](https://geoportal.cuzk.gov.cz) in the rest of Czechia (CC BY 4.0), and everywhere else from the `start_date` that volunteers wrote into [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).

### Property boundaries

| Where | Source | Terms |
|---|---|---|
| Czechia | [ČÚZK](https://geoportal.cuzk.gov.cz) | CC BY 4.0 |
| Netherlands | [Kadaster via PDOK](https://www.pdok.nl) | Open data, credit required |
| France | [IGN](https://geoservices.ign.fr), Parcellaire Express | Licence Ouverte 2.0 |
| Spain | [Dirección General del Catastro](https://www.sedecatastro.gob.es) | Free with credit |
| Poland | [GUGiK](https://www.geoportal.gov.pl) | Open data, credit required |
| Germany: North Rhine-Westphalia | [Geobasis NRW](https://www.bezreg-koeln.nrw.de/geobasis-nrw) | DL-DE Zero 2.0 |

### River levels

| Where | Source | Terms |
|---|---|---|
| Germany | [PEGELONLINE](https://www.pegelonline.wsv.de) | DL-DE Zero 2.0 |
| England | [Environment Agency](https://environment.data.gov.uk/flood-monitoring/doc/reference) | Open Government Licence |
| France | [Hub’Eau](https://hubeau.eaufrance.fr/page/api-hydrometrie) | Licence Ouverte 2.0 |
| Switzerland | Federal Office for the Environment, through [existenz.ch](https://api.existenz.ch) | Open government data, credit required |
| United States | [USGS](https://waterdata.usgs.gov) | Public domain |
| Canada | [Environment and Climate Change Canada](https://api.weather.gc.ca) | Open Government Licence, Canada |
| Any river on Earth, by a click \* | [GloFAS](https://www.globalfloods.eu) through [Open-Meteo](https://open-meteo.com/en/docs/flood-api) | CC BY 4.0, free service for non-commercial use |

### Live cameras

| Where | Source | Terms |
|---|---|---|
| London | [Transport for London](https://tfl.gov.uk/info-for/open-data-users/) | TfL open data terms, credit required |
| Finland | [Fintraffic Digitraffic](https://www.digitraffic.fi/en/) | CC BY 4.0 |
| Singapore | [Land Transport Authority](https://data.gov.sg) | Singapore Open Data Licence |
| Hong Kong | [Transport Department](https://data.gov.hk/en-data/dataset/hk-td-tis_2-traffic-snapshot-images) | Free with credit |
| Washington State | [WSDOT](https://wsdot.wa.gov) | Public information, credit required |
| Volcanoes of the United States | [USGS](https://volcview.wr.usgs.gov) | Public domain |
| Anywhere | Webcams that volunteers added to [OpenStreetMap](https://www.openstreetmap.org/copyright) | ODbL; each camera belongs to its owner |

### Other layers with a local and a worldwide source

| Layer | In Prague | Everywhere else |
|---|---|---|
| Rings of growth | [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | [World Settlement Footprint Evolution](https://geoservice.dlr.de/web/datasets/wsf_evo) © DLR, CC BY 4.0 |
| Where the water has been | The floods of 2013 and of a century, [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | [Global Surface Water](https://global-surface-water.appspot.com), EC JRC and Google, free with credit; flood maps of the last days from [NASA GIBS](https://earthdata.nasa.gov/gibs), public domain |
| Roads of the ancestors | [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL |
| Architecture worth a detour | [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | [Wikidata](https://www.wikidata.org), CC0 |
| Viewpoints; springs, fountains and drinking water | [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL |
| Infrared eyes | Aerial survey, [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | Landsat (WELD) through [NASA GIBS](https://earthdata.nasa.gov/gibs), public domain |
| The land without houses | Laser survey, [IPR Praha](https://geoportalpraha.cz/en), CC BY 4.0 | Worked out in your browser from [Mapterhorn](https://mapterhorn.com/attribution) heights |

### About the streams

The AIgorithmic Butterfly Effect is read live from [its own site](https://ranaji10.github.io/aigorithmic-butterfly-effect/). Wingbeats are public domain (CC0). The lines of 2021 and the colours taken from its screenshots are CC BY-NC-SA 4.0, which is why the stream carries a star. Marks that were taken back there are skipped here.

What a visitor weaves in is read by that visitor's browser, straight from its home, each time the stream is switched on. Of a stream from an account or an address, the shelf keeps only the name or address that was given, the title, whether it is private or public, the name to show beside a public one, and the spot its owner stood on. Notes are kept as they were written, three hundred at most. A file is kept in the browser it was chosen in and sent nowhere. A private stream can be read by its owner alone; the rules that see to it are in `firestore.rules`.


## Code, fonts and icons inside this folder

| What | Terms |
|---|---|
| [three.js](https://threejs.org) r188 | MIT |
| [satellite.js](https://github.com/shashwatak/satellite-js) | MIT |
| [earcut](https://github.com/mapbox/earcut) | ISC |
| [Maki](https://github.com/mapbox/maki) and [Temaki](https://github.com/rapideditor/temaki) icons | CC0 |
| [Old Standard TT](https://fonts.google.com/specimen/Old+Standard+TT) typeface by Alexey Kryukov | SIL Open Font Licence 1.1 |
| [Sofia Sans](https://github.com/lettersoup/Sofia-Sans) typeface by Lettersoup | SIL Open Font Licence 1.1 |
| Plate boundaries in `data/plates.js`: Peter Bird (2003), converted by [Hugo Ahlenius, Nordpil](https://github.com/fraxen/tectonicplates) | Open Data Commons Attribution 1.0 |
| The city of every time zone in `data/zones.js`, from `zone.tab` of the [IANA time zone database](https://www.iana.org/time-zones) | public domain |

Their full texts are in `licences/`.
