# Portafolio y FileGuard — ParadigmaLAB

Proyecto académico en Python para verificar la integridad de archivos mediante
SHA-256. FileGuard calcula huellas, compara dos archivos o una huella de
referencia y genera reportes descargables desde el portafolio estático de Moises
Medina Sanchez. Python se
ejecuta en el navegador con Pyodide. La versión de consola también se conserva.
Sitio publicado: [Abrir el portafolio y FileGuard](https://an-sp7d3r.github.io/ParadigmaLAB/).

Repositorio: [An-Sp7D3r/ParadigmaLAB](https://github.com/An-Sp7D3r/ParadigmaLAB).

## Ejecutar el portafolio y la aplicación web

Desde esta carpeta, inicia un servidor local con Python 3:

```powershell
python serve.py
```

Visita `http://127.0.0.1:8000/` y pulsa **Probar FileGuard**. Para detener el
servidor, pulsa `Ctrl+C`. Abrir el HTML con doble clic muestra el portafolio,
pero la ejecución de Python requiere HTTP local o HTTPS, como GitHub Pages.
Usa `serve.py` para la prueba local: fija los tipos de contenido de los módulos
JavaScript y WebAssembly, que pueden variar al usar el servidor genérico en Windows.

1. En **Select your file**, selecciona `examples/sample.txt`.
2. Pulsa **Calculate hash**. La primera vez se descarga el intérprete de Python.
3. La huella aparecerá en **Your file's SHA-256**. **Copy hash** permite copiarla;
   si el navegador bloquea el portapapeles, se selecciona el texto para copiarlo
   manualmente.
4. Pega la huella esperada indicada más abajo en **Reference SHA-256** y pulsa
   **Compare hashes**. El resultado debe ser **Match**.
5. Sustituye la referencia por 64 ceros y compara de nuevo: aparecerá **Mismatch**.
   También puedes modificar una copia del archivo y compararla con la huella
   original para comprobar el cambio.

### Comparar dos archivos

1. Selecciona el archivo original en **Select your file**.
2. En **Comparison method**, elige **Two files**.
3. Selecciona el segundo archivo y pulsa **Compare files**. No hace falta
   calcular previamente la primera huella: el botón calcula las necesarias.
4. Se muestran ambas huellas y el resultado **Match** o **Mismatch**.

Para una prueba reproducible, selecciona `examples/sample.txt` en ambos campos:
debe aparecer **Match**. Después selecciona `examples/sample-modified.txt` como
segundo archivo y vuelve a comparar: debe aparecer **Mismatch**. El archivo
modificado contiene `abd`, sin salto de línea. El nombre del archivo no
interviene en el cálculo.

### Descargar un reporte

Después de calcular una huella o completar una comparación, pulsa **Download
report**. Se solicita la descarga de un `.txt` generado por Python con el nombre,
tamaño en bytes, SHA-256 y fecha de cálculo en UTC. Si hay una comparación
vigente, también incluye la referencia o los datos del segundo archivo, la fecha
de comparación y el resultado.

Si no has comparado, el reporte indica **Not compared**. Cambiar de archivo
original elimina sus resultados. Cambiar la referencia, el segundo archivo o
el método elimina la comparación anterior, por lo que el reporte del archivo
original vuelve a indicar **Not compared** hasta completar una nueva
comparación. No se guarda el contenido de los archivos en el reporte.

La web necesita JavaScript. Pyodide 314.0.8 se incluye en `vendor/pyodide/` y se
descarga desde el mismo sitio que la página, sin acceder al CDN de jsDelivr
durante el uso. El intérprete ocupa aproximadamente 13 MiB. No necesitas instalar
paquetes con `pip` ni instalar
Python en el equipo que visita el sitio publicado. El archivo elegido se lee
localmente y no se envía a un servidor. Los archivos de la aplicación y el
intérprete sí se descargan por la red.

Esta versión admite archivos de hasta **25 MiB** y los lee completos en memoria.
El trabajo de Python se realiza en un Web Worker para mantener la página
disponible. Cambiar de archivo borra el resultado anterior. La comparación
acepta mayúsculas y espacios exteriores, y rechaza referencias que no tengan
exactamente 64 caracteres hexadecimales. Un resultado Match indica que la huella
coincide con la referencia proporcionada; usa una referencia de confianza.

## Ejecutar la versión de consola

Se necesita Python 3. No hay dependencias externas. Desde esta carpeta:

```powershell
python fileguard.py
```

Cuando aparezca `Enter the file path:`, escribe la ruta del archivo sin comillas.
Las rutas relativas se interpretan desde la carpeta donde ejecutaste el comando.
Para probar el ejemplo incluido, escribe `examples/sample.txt`.
Ese archivo contiene exactamente los tres bytes de `abc`, sin salto de línea.
Su resultado esperado es:

```text
SHA-256: ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
```

Si no se puede leer el archivo, se muestra un error y el programa termina con
código 1. Una ejecución correcta termina con código 0.

## Organización actual

- `index.html` y `styles.css`: contenido y diseño adaptable del portafolio.
- `serve.py`: servidor local con los tipos MIME necesarios para los módulos y Wasm.
- `fileguard.js`: selección y lectura del archivo, controles y mensajes de la web.
- `fileguard-worker.js`: carga Pyodide e importa el módulo Python en un Web Worker.
- `fileguard.py`: `calculate_hash(content: bytes) -> str` calcula la huella sin
  pedir datos, leer archivos ni imprimir. `compare_hashes(actual_hash,
  expected_hash)` valida y compara dos huellas. Ambas funciones se reutilizan
  desde el navegador. `create_report(...)` genera el texto del reporte a partir
  de los datos calculados y vuelve a determinar el resultado de la comparación
  desde las huellas. `main()` se encarga de la consola y de los errores de
  lectura. El bloque `if __name__ == "__main__"` permite importar el módulo sin
  iniciar la consola.
- `examples/sample.txt`: archivo de prueba reproducible.
- `examples/sample-modified.txt`: ejemplo con contenido distinto para comprobar
  el resultado Mismatch.
- `tests/test_fileguard.py`: pruebas del núcleo de Python y de la consola.
- `tests/test_runtime_assets.py`: comprueba por HTTP los archivos del
  intérprete, su contenido y el tipo MIME de WebAssembly bajo una subruta.
- `tests/test_web.cjs`: prueba el worker y los controles con Pyodide real en
  Node.js, usando un DOM simulado.
- `vendor/pyodide/`: intérprete sin modificar, licencias de Pyodide y CPython,
  y sumas SHA-256 de los archivos distribuidos.
- `.nojekyll`: permite publicar directamente los archivos estáticos en Pages.
- `.gitignore`: excluye cachés, entornos virtuales, artefactos de Python y la
  carpeta local de trabajo temporal `work/`.

## Comprobaciones

Desde esta carpeta, sin instalar dependencias:

```powershell
python -m unittest discover -s tests -v
```

Las catorce pruebas cubren huellas conocidas, contenido vacío y binario, comparación
con referencias en mayúsculas y espacios exteriores, diferencias de contenido,
referencias inválidas, ejecución de consola, errores de lectura e importación
independiente, reportes sin comparación, reportes con referencia o dos archivos,
datos inválidos, nombres con saltos de línea y los recursos del intérprete
servidos por HTTP. La sintaxis de JavaScript se puede
comprobar con Node.js:

```powershell
node --check fileguard.js
node --check fileguard-worker.js
node --experimental-vm-modules tests/test_web.cjs
```

La prueba de Node.js ejecuta el worker y los manejadores de la interfaz con
Pyodide real y un DOM simulado. No necesita descargar dependencias. También
ejecuta la detección de entorno del cargador original en contextos de worker:
reproduce el rechazo del worker clásico y verifica que el cargador ES Modules
acepta el entorno de worker de tipo módulo. Verifica cálculo,
comparación, referencias inválidas, cambio de archivo, límite de tamaño, error
de lectura, fallo del worker, copia manual, comparación de dos archivos y el
texto de los reportes generado como Blob para la descarga. También se comprobó
la invalidación de comparaciones y reportes al cambiar las selecciones durante
una operación. Esta comprobación no sustituye una
revisión en un navegador: la carga de módulos y los controles se simulan en
la prueba funcional. La prueba de entorno evalúa el cargador original y la prueba
HTTP comprueba por separado la publicación local de los recursos. La conexión
de la herramienta de navegador no estuvo disponible durante el desarrollo.

## Bitácora de colaboración con IA

### 28 de noviembre de 2026 — primera etapa

- El usuario definió el alcance: Python sin dependencias externas, mensajes del
  programa en inglés y explicaciones en español, sin construir todavía la web.
- Codex revisó la carpeta antes de editarla: estaba vacía y no había un
  repositorio Git inicializado.
- Siguiendo el requisito del usuario, se separó el cálculo sobre bytes de la
  consola para poder reutilizarlo posteriormente en el navegador.
- Codex redactó el código, este README y el `.gitignore`, y añadió un ejemplo
  con contenido conocido para comprobar el resultado.
- Se ejecutó la consola con `examples/sample.txt`: la huella coincidió con el
  valor esperado y con `Get-FileHash` de PowerShell. También se comprobaron el
  contenido vacío, el cambio de huella al modificar bytes, la importación sin
  iniciar la consola y los errores de archivo inexistente, carpeta y ruta vacía.
  Todas esas comprobaciones pasaron con Python 3.13.2.

### 28 de noviembre de 2026 — integración con el repositorio

- El usuario identificó `An-Sp7D3r/ParadigmaLAB` como repositorio del proyecto
  mediante una captura. Codex comprobó el acceso y leyó sus archivos originales:
  un README con el nombre del proyecto y un `.gitignore` de Python.
- Se enlazó esta carpeta con el repositorio y se recuperó su historial, incluido
  el commit inicial `eaf1c07`, conservando los archivos locales de FileGuard.
- Se conservó el `.gitignore` original del repositorio y se añadió `/work/`
  para excluir archivos temporales. El README inicial se amplió con el alcance,
  las instrucciones y esta bitácora.
- Se mantuvo el trabajo en la etapa de consola para permitir su revisión antes
  de desarrollar la interfaz web. El avance se identifica con el mensaje de
  commit `Add FileGuard SHA-256 console application and usage guide`.

Esta bitácora registra la ayuda recibida de IA. El usuario confirmó que ejecutó
correctamente el ejemplo de consola. No se atribuye al usuario la escritura ni
la revisión de funciones que todavía no haya comprobado. El historial registra
avances de consola, portafolio e integración web; el commit inicial del
repositorio no representa una funcionalidad de FileGuard. Consulta los commits
con `git log --oneline`.

### 28 de noviembre de 2026 — primera versión del portafolio

- El usuario aportó su nombre, sus estudios en Seguridad en informática y redes
  en Universidad Madero, tres proyectos previos y la idea de gestionar boletos
  para becarios. También decidió dejar su foto y presentación para más adelante.
- Se creó una página estática con HTML y CSS, sin foto ni biografía inventadas.
  Se respetaron los nombres de los proyectos y se identificó expresamente el
  sistema de boletos como una idea cuyo desarrollo todavía no ha comenzado.
- FileGuard se presenta como una aplicación de consola en desarrollo, con una
  descarga del código y un ejemplo de salida. No se añadió un botón que simule
  ejecutar Python en el navegador.
- Se usó una estructura adaptable para móvil, navegación por secciones y estilos
  de foco para teclado. La revisión visual automatizada del navegador no estuvo
  disponible por una limitación de conexión de la herramienta. Se comprobaron
  las respuestas HTTP y las referencias locales de la página.

### 28 de noviembre de 2026 — FileGuard en el navegador

- El usuario autorizó comenzar la aplicación web después de revisar el alcance.
  Codex añadió el selector de archivos, cálculo, copia y comparación de huellas,
  conservando los mensajes de la aplicación en inglés.
- Se eligió Pyodide directamente para ejecutar el mismo módulo `fileguard.py`,
  sin añadir la capa de PyScript. JavaScript conecta los controles con Python;
  el cálculo SHA-256 y la comparación se realizan en Python.
- Se fijó la versión 314.0.8 del intérprete y se consultó su
  [documentación oficial](https://pyodide.org/en/stable/usage/quickstart.html).
- Se introdujeron un worker, un límite de 25 MiB y un tiempo máximo de espera de
  dos minutos por petición. Estas decisiones acotan el uso de memoria y permiten
  reintentar si la carga del intérprete o un cálculo no termina.
- Se añadieron ocho pruebas de Python. También se hicieron comprobaciones de
  integración temporales con Pyodide real en Node.js y controles simulados.
  Todas pasaron. La herramienta de navegador volvió a fallar al conectarse;
  no se afirma haber realizado una revisión visual ni una prueba manual de la web.

### 28 de noviembre de 2026 — comparación de archivos y reportes

- El usuario pidió implementar las dos mejoras propuestas: comparar dos
  archivos directamente y descargar un reporte de la comprobación.
- Se conservaron el cálculo individual y la comparación con referencia. Se
  añadió un selector del método de comparación y una segunda selección de
  archivo; las huellas y la comparación siguen ejecutándose en Python.
- Se decidió generar también el reporte en Python. Los metadatos corresponden
  al último cálculo completado; las fechas se expresan en UTC. El reporte
  conserva ambas huellas al comparar archivos y usa Not compared cuando no hay
  una comparación vigente.
- Para evitar confusiones, cambiar las selecciones invalida los resultados
  correspondientes. Una operación que termina después de un cambio no muestra
  la comparación anterior ni descarga un reporte desactualizado.
- Se añadieron cinco pruebas de Python y un archivo de ejemplo modificado.
  Las trece pruebas pasaron, al igual que las comprobaciones de integración
  temporales con Pyodide real, controles simulados y contenido de los Blobs de
  reporte. La descarga manual y la revisión visual en navegador siguen pendientes.

### 28 de noviembre de 2026 — corrección de la carga de Python

- El usuario publicó el sitio y compartió una captura del fallo al cargar
  `pyodide.js` mediante importScripts desde jsDelivr. La URL respondió HTTP 200
  en la comprobación de desarrollo, por lo que no se atribuye el fallo a una
  versión inexistente ni se afirma conocer qué impidió esa descarga en su navegador.
- La prueba previa utilizaba Pyodide real, pero sustituía importScripts: no
  cubría la descarga externa que falló. Se documentó esa limitación.
- Se incluyeron los cinco archivos necesarios del intérprete en el repositorio
  y se estableció explícitamente su ruta relativa al worker, para que todos se
  sirvan desde el mismo origen que la página. Se conservaron las licencias y
  se añadió `.nojekyll` para publicar los recursos sin transformarlos.
- Se versionaron las URL del script y del worker para evitar reutilizar los
  cargadores anteriores. Se incorporó una prueba HTTP del contenido de los
  recursos y su tipo MIME, y se hizo reproducible la prueba Node.js en tests.

El sitio ya está publicado en GitHub Pages. La comprobación manual completa de
la aplicación en el navegador y la incorporación de foto y presentación personal
siguen pendientes; estas últimas se aplazaron por decisión del usuario.

### 28 de noviembre de 2026 — corrección del tipo de worker

- El usuario volvió a informar del fallo tras publicar el intérprete local.
  Se inspeccionó el código distribuido de Pyodide y la
  [guía oficial de workers](https://pyodide.org/en/stable/usage/webworker.html):
  Pyodide 314 requiere un worker de tipo módulo y rechaza los workers clásicos.
- La corrección anterior había cambiado el alojamiento, pero mantenía
  importScripts y el worker clásico. Esa incompatibilidad era la causa que no
  cubrían las pruebas anteriores en Node.js. No se atribuye el fallo al archivo
  que seleccionó el usuario ni a un bloqueo del CDN sin evidencia.
- Se cambió el constructor a `{ type: "module" }` y se utiliza el cargador
  `pyodide.mjs` mediante importación de módulos desde el mismo sitio. Si la
  importación falla, se conserva el detalle original en el mensaje de error.
- Se añadió una regresión que ejecuta la detección de entorno del cargador real:
  falla con un worker clásico y acepta el entorno de módulo. Las pruebas de los
  controles también exigen que FileGuard cree un worker con ese tipo.
- Las catorce pruebas de Python y las comprobaciones de entorno e integración
  con Pyodide real pasaron. No se afirma haber completado una prueba visual o
  de interacción dentro de un navegador mediante la herramienta no disponible.
- Al añadir una comprobación explícita del tipo MIME de `.mjs`, se detectó que
  el servidor genérico en este Windows lo entregaba como text/plain. Se añadió
  `serve.py` y la prueba HTTP utiliza su manejador para verificar text/javascript
  y application/wasm. GitHub Pages ya servía los módulos con el tipo correcto.
