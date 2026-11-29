# Portafolio y FileGuard — ParadigmaLAB

Proyecto académico en Python para verificar la integridad de archivos mediante
SHA-256. FileGuard calcula la huella de un archivo y permite compararla con una
referencia desde el portafolio estático de Moises Medina Sanchez. Python se
ejecuta en el navegador con Pyodide. La versión de consola también se conserva.
La publicación en GitHub Pages sigue pendiente.

Repositorio: [An-Sp7D3r/ParadigmaLAB](https://github.com/An-Sp7D3r/ParadigmaLAB).

## Ejecutar el portafolio y la aplicación web

Desde esta carpeta, inicia un servidor local con Python 3:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Visita `http://127.0.0.1:8000/` y pulsa **Probar FileGuard**. Para detener el
servidor, pulsa `Ctrl+C`. Abrir el HTML con doble clic muestra el portafolio,
pero la ejecución de Python requiere HTTP local o HTTPS, como GitHub Pages.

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

La web necesita JavaScript y conexión a internet para descargar Pyodide
314.0.8 desde jsDelivr. No necesitas instalar paquetes con `pip` ni instalar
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
- `fileguard.js`: selección y lectura del archivo, controles y mensajes de la web.
- `fileguard-worker.js`: carga Pyodide e importa el módulo Python en un Web Worker.
- `fileguard.py`: `calculate_hash(content: bytes) -> str` calcula la huella sin
  pedir datos, leer archivos ni imprimir. `compare_hashes(actual_hash,
  expected_hash)` valida y compara dos huellas. Ambas funciones se reutilizan
  desde el navegador. `main()` se encarga de la consola y de los errores de
  lectura. El bloque `if __name__ == "__main__"` permite importar el módulo sin
  iniciar la consola.
- `examples/sample.txt`: archivo de prueba reproducible.
- `tests/test_fileguard.py`: pruebas del núcleo de Python y de la consola.
- `.gitignore`: excluye cachés, entornos virtuales, artefactos de Python y la
  carpeta local de trabajo temporal `work/`.

## Comprobaciones

Desde esta carpeta, sin instalar dependencias:

```powershell
python -m unittest discover -s tests -v
```

Las ocho pruebas cubren huellas conocidas, contenido vacío y binario, comparación
con referencias en mayúsculas y espacios exteriores, diferencias de contenido,
referencias inválidas, ejecución de consola, errores de lectura e importación
independiente. La sintaxis de JavaScript se puede comprobar con Node.js:

```powershell
node --check fileguard.js
node --check fileguard-worker.js
```

Durante el desarrollo también se ejecutaron el worker y los manejadores de la
interfaz en Node.js con Pyodide real y un DOM simulado. Se verificaron cálculo,
comparación, referencias inválidas, cambio de archivo, límite de tamaño, error
de lectura, fallo del worker y copia manual. Esta comprobación no sustituye una
revisión visual en un navegador, que sigue pendiente por la limitación de
conexión de la herramienta utilizada.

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

La vinculación local y los commits locales no publican cambios en GitHub.
La aplicación y el portafolio están preparados localmente; la revisión manual de
la web y la publicación en GitHub Pages siguen pendientes. La foto y la
presentación personal quedan pendientes por decisión del usuario.
