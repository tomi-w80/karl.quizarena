# 3D-Grafik von QuizArena

Alle Modelle entstehen aus Python-Code, ohne fremde Modelle oder Bilder. Für den Betrieb der App wird dieser Ordner nicht gebraucht.

```sh
python3.13 -m venv bl && bl/bin/pip install bpy==5.3.1 pillow
mkdir -p aus/welten aus/modi
bl/bin/python blender/welten.py aus/welten quer          # 16 Spielwelten, etwa eine Minute je Bild
bl/bin/python blender/welten.py aus/welten hoch          # dasselbe im Hochformat fürs Handy
bl/bin/python blender/modi.py aus/modi                   # 19 Spielmodi
bl/bin/python blender/pokal.py aus/modi                  # Pokal und Krone: GLB-Modelle und Standbilder
cp aus/modi/*.glb public/assets/3d/
bl/bin/python blender/packen.py aus/welten aus/modi      # WebP-Dateien und public/js/lichter.js
```

Eine einzelne Welt zum Ausprobieren: `bl/bin/python blender/welten.py aus/welten probe weltraum`.

`public/js/vendor/three.js` ist ein mit esbuild verkleinerter Auszug aus three.js 0.182.0 (`WebGLRenderer`, `GLTFLoader` und
die Klassen, die `public/js/pokal.js` importiert).
