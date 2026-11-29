# Portafolio y FileGuard — ParadigmaLAB

Proyecto académico en Python para verificar la integridad de archivos mediante
SHA-256. La versión actual calcula y muestra la huella de un archivo desde
la consola. El repositorio también incluye la primera versión del portafolio
estático de Moises Medina Sanchez. FileGuard todavía no compara huellas ni se
ejecuta en el navegador. La integración con PyScript/Pyodide y la publicación en
GitHub Pages siguen pendientes.

Repositorio: [An-Sp7D3r/ParadigmaLAB](https://github.com/An-Sp7D3r/ParadigmaLAB).

## Ver el portafolio

Abre `index.html` en tu navegador. El portafolio usa HTML y CSS, sin dependencias
externas. También puedes servir esta carpeta con Python:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Visita `http://127.0.0.1:8000/`. Para detener el servidor, pulsa `Ctrl+C`.
La página contiene estudios, proyectos previos, FileGuard como proyecto en
desarrollo y el sistema de boletos como proyecto planeado. Incluye una descarga
de `fileguard.py`; el ejemplo de terminal es ilustrativo y no ejecuta Python.

## Requisitos y ejecución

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
- `fileguard.py`: `calculate_hash(content: bytes) -> str` calcula la huella sin
  pedir datos, leer archivos ni imprimir. `main()` se encarga de la consola y
  de los errores de lectura. El bloque `if __name__ == "__main__"` permite
  importar la función sin iniciar la consola.
- `examples/sample.txt`: archivo de prueba reproducible.
- `.gitignore`: excluye cachés, entornos virtuales, artefactos de Python y la
  carpeta local de trabajo temporal `work/`.

La versión actual lee el archivo completo en memoria. La adaptación al navegador
y el tratamiento de archivos grandes quedan para etapas posteriores.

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

Esta bitácora registra la ayuda recibida de IA; no afirma que el usuario haya
revisado o aprobado el código. Los próximos commits deben corresponder a nuevos
avances reales hasta cumplir el mínimo académico de tres. El commit inicial del
repositorio no representa una funcionalidad de FileGuard. Se puede consultar
el historial local con `git log --oneline`.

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

La vinculación local y los commits locales no publican cambios en GitHub.
El portafolio está preparado localmente; la ejecución web de FileGuard y la
publicación en GitHub Pages siguen pendientes. La foto y la presentación personal
quedan pendientes por decisión del usuario.
