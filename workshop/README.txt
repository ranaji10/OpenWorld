OPEN WORLD WORKSHOP

Turns 3D models into plain .glb files that Open World can read.

1. Double-click start-workshop.bat. A window opens and stays open.
2. Put a model into the folder "in".
3. A little later its .glb lies in "out". The original moves to "done".
   What could not be converted moves to "failed", with a note beside it that says why.
4. In Open World: sign in, weave something in, "A 3D model", and choose the .glb.

A model that needs other files (pictures, .mtl, .bin) is dropped together with them,
as one folder or one .zip.

Reads: .fbx .obj .glb .gltf .ply .stl .usd .usdz .abc .blend

What it does to a model
- more than 300,000 triangles: thinned down to that
- pictures larger than 2048 pixels: made smaller; only the colour picture is kept
- a skeleton: the model stands as its first movement begins; the movements are left out,
  because Open World does not play them yet
- several hundred parts: joined, one part for each material
- everything else stays as it is: places, sizes, colours, materials

The numbers are in settings.txt, which appears after the first start. A settings.txt
inside a folder you drop in counts for that folder only.

out\results.txt lists what was made. The folder "log" holds what the workshop wrote
while working.

Close the window to stop the workshop. It needs Blender in the folder BlenderSoftware
beside this one. It reads and writes only inside this folder and never uses the network.
When workshop.py is replaced by a newer one, the running workshop starts again with it.
