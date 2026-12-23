# Guitar Path

Aplicación web para acompañar un curso estructurado de guitarra y registrar el progreso del alumno.

La aplicación incluye seis sesiones del **Bloque 01 · Entender el mástil**, organizadas en tres semanas de dos sesiones:

1. Del acorde conocido a 1–3–5.
2. De la nota al intervalo.
3. Ver tríadas dentro del mástil.
4. Las tríadas empiezan a convertirse en música.
5. Wish You Were Here: guitarra y voz.
6. De la tríada al fraseo.

Semanas: **1 · Notas e intervalos** (01–02), **2 · Tríadas en el mástil** (03–04) y **3 · Aplicación musical y voz** (05–06). Se prevén unas 24 semanas, pero el índice solo muestra contenidos disponibles.

No hay cuentas, backend ni sincronización.

## Arrancar

Requiere Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
```

Abre la dirección local que imprime Vite, normalmente `http://localhost:5173/guitar-path/`. La pantalla inicial **Hoy** muestra la sesión que puedes continuar. Los enlaces `?session=ID` y los marcadores de ejercicios siguen funcionando.

## Instalar y practicar sin conexión

Entra en [Guitar Path](https://sergioberdiales.github.io/guitar-path/) con conexión y espera a que **Hoy** muestre «Disponible sin conexión». Al pie de la pantalla, **Instalar** abre las opciones de instalación. También puedes pulsar la inicial de la cabecera. En Android usa Chrome y en iPhone usa la opción de compartir de Safari para añadir la aplicación a la pantalla de inicio.

La copia incluye las seis sesiones, los ejercicios, las fuentes y el audio generado en el dispositivo. Para los vídeos externos hace falta conexión. La primera descarga y las actualizaciones necesitan red. Si hay una edición nueva, cierra las pestañas de Guitar Path y vuelve a abrirla. Los datos se guardan en el navegador y pueden perderse al borrar los datos del sitio. Conserva una exportación antes de cambiar de dispositivo, navegador o perfil.

## Practicar

- En **Hoy**, abre el ejercicio actual o pulsa **Tengo 5 min**. Puedes elegir hasta 5, 10 o 15 minutos. Las sugerencias dan prioridad a los repasos.
- **Curso** agrupa las seis sesiones por semanas. Puedes consultar la sesión completa sin cambiar tu punto de práctica. Incluye los pasos, ejemplos, soluciones y recursos opcionales. Los vídeos se abren en otra pestaña.
- El **atril** presenta un ejercicio a la vez. Pulsa **Guía** para consultar los pasos o el número de sesión para cambiar de ejercicio. También puedes usar las flechas izquierda y derecha.
- Los ejercicios con compases tienen pulso visual, velocidad ajustable y sonido sintetizado en afinación estándar. Toca un acorde para situarte en él. La barra espaciadora inicia y pausa el pulso cuando el foco está en la página. El audio se detiene al salir, consultar la guía o cambiar de pestaña.
- El botón de expansión del atril activa la pantalla completa en navegadores compatibles. La aplicación solicita mantener la pantalla encendida mientras el atril está visible. Puedes desactivarlo en el menú de la sesión o desde la inicial de la cabecera. El ahorro de batería puede impedirlo.
- **Entrada · 4** da cuatro pulsos antes de empezar. Puedes desactivarla con el reproductor parado. **Repetir** encadena las vueltas completas del ejercicio sin otra cuenta de entrada. La pausa conserva la posición y reiniciar vuelve al primer compás.
- En el diapasón alterna notas, intervalos y trastes. Pulsa las notas para oírlas por separado. En «Cambiar solo la tercera», intenta la respuesta antes de mostrar la comparación de D y Dm.
- Marca **Practicado** o **Cómodo**. Repite la pulsación para volver a pendiente. Puedes corregir los estados al cierre. **Volver a practicar** añade el ejercicio a **Repaso** sin cambiar la valoración.
- Al cerrar, registra el total de minutos de hoy para esa sesión y una nota opcional. Si vuelves el mismo día, corrige el total en ese campo. La aplicación suma los demás días y los minutos anteriores sin fecha.
- En **Progreso** consulta los registros y el tiempo por día. Desde ahí y desde el cierre, **Exportar progreso** descarga una copia JSON de las sesiones guardadas. Incluye las notas, así que revísalas antes de compartir el archivo.

El progreso se recupera al volver desde el mismo navegador y origen. «Cómodo» es una percepción de esta sesión, no una certificación de dominio. Borrar los datos del navegador elimina el progreso; los modos privados o el almacenamiento bloqueado pueden impedir conservarlo. Un cambio de dominio, protocolo o puerto también cambia el almacenamiento disponible. No se guarda un historial de intentos.

El archivo se llama `guitar-path-progress-AAAA-MM-DD.json` (fecha UTC). Incluye, en el orden del curso, cada sesión que tenga un registro guardado; si no existe ninguno, contiene `sessions: []`. La descarga no modifica el progreso ni envía datos a ningún servicio. Todavía no existe importación: esta copia sirve para conservar y consultar los datos, no para restaurarlos desde la aplicación.

## Comprobar

```sh
npm test
npm run build
npm run preview
```

Los tests usan el runner de Node, sin dependencias adicionales. Verifican las tres semanas de dos sesiones, metadatos actuales en exportación y conservación de los registros históricos. Cubren el catálogo y la navegación, el contrato de las seis sesiones, posiciones y funciones musicales, persistencia independiente, datos corruptos, estados inválidos, errores de almacenamiento y la exportación conjunta sin modificar el almacenamiento ni incluir claves ajenas.

La prueba opcional `tests/browser/navigation.cjs` comprueba el build con Chrome a 1440 y 375 px, incluidos enlaces directos, atrás/adelante, desplegables, exportación, registros históricos, repaso, diapasón y pulso. Con Playwright ya disponible en el entorno, inicia `npm run preview` y ejecuta `node tests/browser/navigation.cjs`; admite `NODE_PATH` para localizar Playwright, `CHROME_PATH` para el navegador y `TEST_URL` para cambiar la URL. No añade dependencias al proyecto ni se ejecuta en el runner de Node.

Con el mismo entorno, `node tests/browser/offline.cjs` verifica la instalación en Chrome, el arranque sin red, los enlaces directos, el progreso, la pantalla completa, la cuenta de entrada, la repetición y el final del ejercicio. Usa un perfil de prueba temporal.

Para una comprobación manual: cambia estados desde un ejercicio y desde el cierre; introduce duración y nota; recarga o cierra y vuelve a abrir; comprueba que los valores permanecen y que las soluciones vuelven a estar ocultas. Prueba también una pantalla de 375 px y navegación con teclado.

Para comprobar la exportación, descarga el JSON desde el cierre y revisa sus metadatos, estados, minutos y nota (también con acentos y saltos de línea). Repite después de editar y guardar una nota: el nuevo archivo debe reflejar ese cambio, sin modificar el progreso. Las exportaciones son copias del estado actual, no un historial de intentos.

## Archivos principales

```text
public/content/course/index.json                        Catálogo de bloques, semanas y rutas
public/content/course/block-01/week-01/session-*.json   Contenido pedagógico
src/main.js                                             Carga, historial y controles comunes\nsrc/dashboard.js, src/lesson.js                         Hoy, Curso, Repaso, Progreso y lectura\nsrc/stand.js, src/neck.js                               Atril y diapasón\nsrc/music.js, src/audio.js, src/string.js               Tríadas, acompañamiento y síntesis local
src/application.js, src/worker.js                       Instalación, pantalla activa y uso sin conexión
scripts/build-offline.js                                Generación del catálogo de archivos sin conexión
src/course.js                                           Catálogo, enlaces, estados y continuación
src/progress.js                                         Lectura, guardado y exportación local
src/style.css, src/cover.css, src/practice.css          Diseño adaptable y temas\npublic/fonts/, src/art/                                 Tipografías locales, ilustraciones e iconos
tests/                                                  Pruebas con node:test
vite.config.js                                          Base /guitar-path/
.github/workflows/deploy-pages.yml                      Build y publicación en Pages
```

Consulta `docs/architecture.md` para el esquema del contenido y las decisiones del incremento.

Las sesiones 4–6 utilizan Sweet Child O' Mine y Wish You Were Here en los ejercicios. Se practican en afinación estándar; el contenido distingue las reducciones de práctica del acompañamiento de las grabaciones. El vídeo de Wish You Were Here se limita al nivel 1 de la introducción instrumental; la voz se trabaja con una frase de la grabación de la canción que uses habitualmente. Consulta `docs/sessions-04-06.md` para las comprobaciones y ajustes pedagógicos.

## GitHub Pages

La URL de publicación es [sergioberdiales.github.io/guitar-path](https://sergioberdiales.github.io/guitar-path/).

`npm run build` genera un sitio estático en `dist/`. `base: '/guitar-path/'` configura las rutas del HTML, CSS, JavaScript e icono. La aplicación utiliza `import.meta.env.BASE_URL` también para cargar el catálogo y el contenido JSON. Las vistas usan parámetros de consulta y anclas. El atril tiene enlaces directos `?session=<id>&play=<ejercicio>`. No hacen falta reglas de reescritura.

Vite necesita compilarse antes de publicar. El workflow `.github/workflows/deploy-pages.yml` instala con `npm ci`, ejecuta los tests y el build y publica **solo `dist/`** mediante las acciones oficiales de Pages. Se ejecuta en cada push a `main` y también manualmente. Las acciones se fijan a commits concretos; no se necesitan tokens personales ni secretos adicionales.

Activación inicial en GitHub, si Pages aún no está configurado:

1. Abre [Settings → Pages](https://github.com/sergioberdiales/guitar-path/settings/pages).
2. En **Build and deployment → Source**, selecciona **GitHub Actions**. No selecciones una rama ni una carpeta.
3. Abre [Actions → Deploy Guitar Path to GitHub Pages](https://github.com/sergioberdiales/guitar-path/actions/workflows/deploy-pages.yml). Si el primer intento falló porque Pages no estaba activado, usa **Run workflow**, elige `main` y confirma **Run workflow**.
4. Espera a que los jobs `build` y `deploy` terminen correctamente y abre la URL pública.

Para comprobar el build local, ejecuta `npm run preview` y abre `http://localhost:4173/guitar-path/`. El progreso del navegador en localhost no se traslada automáticamente al dominio de GitHub Pages.

Referencias: [Vite y GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages), [workflows de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
