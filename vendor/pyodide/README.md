# Bundled Python runtime

These unmodified runtime assets are from Pyodide 314.0.8. FileGuard serves them
from the same origin as the application to avoid a separate CDN request at run
time. No additional Python packages are loaded by FileGuard.

Upstream distribution: https://cdn.jsdelivr.net/pyodide/v314.0.8/full/

Source and license: https://github.com/pyodide/pyodide/tree/314.0.8

`LICENSE` contains the upstream Mozilla Public License 2.0. The bundled CPython
3.14.2 license is provided in `LICENSE-PYTHON` and comes from
https://github.com/python/cpython/blob/v3.14.2/LICENSE.

`SHA256SUMS` records the exact upstream runtime bytes. The root `.gitattributes`
prevents Git from changing the line endings of these assets on Windows.

Deployment guidance: https://pyodide.org/en/stable/usage/downloading-and-deploying.html

FileGuard uses `pyodide.mjs` in a module-type worker. Pyodide 314 rejects classic
workers using importScripts. `pyodide.js` is retained solely to reproduce that
rejection in the regression test; the application does not load it.

The ES module loader, Emscripten runtime, WebAssembly binary, Python standard
library archive and package lockfile must be deployed together. `.nojekyll` in
the project root tells GitHub Pages to publish the static files directly.
