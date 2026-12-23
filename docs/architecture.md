# Arquitectura

## Aplicación

Sitio estático con Vite, HTML, CSS y JavaScript vanilla. Vite es la única dependencia directa y solo interviene en desarrollo y build. No hay framework, router, fuentes remotas, backend ni base de datos.

`src/main.js` carga el catálogo general del curso y sus sesiones JSON mediante `fetch`, selecciona la vista, administra el historial del navegador y conecta los controles comunes. Las rutas usan `import.meta.env.BASE_URL`; `base: '/guitar-path/'` corresponde al subdirectorio del repositorio en GitHub Pages. El texto del JSON y las notas se escapan antes de insertarse en HTML. Los recursos externos solo admiten HTTP/HTTPS y se abren con `noopener noreferrer`.

## Contenido

`public/content/course/index.json` es la única fuente de organización y navegación. Contiene `blocks[]` con `number`, `title` y `weeks[]`; cada semana tiene `number`, `title` y exactamente dos entradas `sessions[]`, cada una con `id` y `file` (ruta relativa al directorio del catálogo). El orden de estas listas define el recorrido, anterior y siguiente. Los bloques no tienen una duración fija.

Hay un bloque, «Entender el mástil», con tres semanas: «Notas e intervalos» (01–02), «Tríadas en el mástil» (03–04) y «Aplicación musical y voz» (05–06). Las aproximadamente 24 semanas previstas son una orientación, sin semanas ni sesiones vacías en el catálogo.

Los archivos permanecen en `public/content/course/block-01/week-01/session-01.json` hasta `session-06.json`. Esa ruta y los IDs son históricos: nunca se interpretan para obtener la semana. Se ha retirado el antiguo catálogo semanal. Los JSON de sesión ya no duplican `block` y `week`: `catalogEntries` y `attachPlacement` en `src/course.js` incorporan esos metadatos desde el catálogo al cargar, tanto para representar como para exportar. El título, número correlativo y ejercicios permanecen en el contenido. Añadir una semana exige dos sesiones reales y sus entradas de catálogo; no hay migración de progreso ni cambio de IDs.

| Campo | Contenido |
| --- | --- |
| `schemaVersion`, `id` | Versión del formato e identificador estable de la sesión. |
| `title`, `number` | Título y número correlativo de sesión en todo el curso. `block` y `week` se incorporan desde el catálogo en memoria. |
| `estimatedDuration`, `objective` | Duración orientativa como texto y objetivo pedagógico. |
| `cover` | Descripción breve de portada y fragmento destacado del título. |\n| `introduction` | `title`, `text`, `examples` y `takeaway`. |
| `resources` | Recursos con `id`, `type`, `title`, `author`, `youtubeId` o `url`, `approximateDuration`, `purpose`, `required` y `label` opcional. Una duración desconocida es `null`. |
| `exercises` | Lista ordenada de ejercicios; se describe debajo. |
| `closing` | `title`, `statusHelp` y `noteQuestion`. |

Cada ejercicio contiene `id`, `title`, `approximateDuration`, `explanation`, `steps`, `completion` (lista de criterios) y, opcionalmente, `takeaway`. Los pasos admiten `title`, `text`, `instructions` (lista ordenada), `examples` y `solution`. Una solución contiene `label`, `examples` y/o `text`; se representa con `<details>` cerrado de inicio. Cada ejemplo tiene `label`, `value` y opcionalmente `detail`.

Los bloques opcionales se omiten. El resto de campos utilizados por la sesión son obligatorios. Un fallo al cargar o representar el contenido muestra una pantalla de reintento sin tocar el progreso. No se incorpora un motor de esquemas ni CMS; los tests validan el contrato básico del contenido actual.

## Navegación y práctica

La raíz abre **Hoy**. `?view=course`, `?view=review` y `?view=progress` seleccionan las otras pestañas de `src/dashboard.js`. La lectura completa en `src/lesson.js` usa `?session=<id>` con anclas a los ejercicios y al cierre. Una sesión desconocida devuelve el índice con un aviso. `&play=<ejercicio>` abre el atril. Los enlaces funcionan al recargar en GitHub Pages. En la navegación interna se conserva el estado en memoria y se limpia el reproductor antes de cambiar de vista.

Cada ejercicio puede añadir `stand` con su consigna `prompt`. El atril muestra los ejemplos o la referencia breve `reference`, las soluciones cerradas y el criterio de finalización. `sounds` relaciona ejemplos con sus notas MIDI. La guía mantiene accesible el contenido completo. Hay dos variantes interactivas.

- `neck.shapes` enumera tríadas de las cuerdas G–B–e. `challenge` permite intentar el ejercicio antes de ver la forma. `compare` añade una comparación de la tercera de D y Dm. `src/music.js` calcula notas y funciones desde trastes y afinación estándar.
- `loop` define cuatro acordes, vueltas, compases por acorde y una indicación por pulso en 4/4. `voicing` permite tríadas, terceras o memoria sin pistas. `passes` puede indicar en cada vuelta los índices de acordes que se tocan como tríadas. El sonido y las pistas usan la misma posición y distribución.

`src/audio.js` sintetiza referencias locales con Web Audio tras una acción del usuario. Programa sonido con el reloj de audio y mantiene el pulso visual si falta audio. Al cambiar de ejercicio, ocultar la página o abrir la guía, el reproductor se detiene. Los iconos de Lucide y las fuentes Manrope, Fraunces e IBM Plex Mono se sirven localmente con licencias en `public/` y `public/fonts/`.

## Sonido, pantalla y versión sin conexión

`src/string.js` genera cuerdas pulsadas mediante el algoritmo de Karplus–Strong con retardo fraccionario. Cada altura se calcula una sola vez por contexto de audio. Los cuatro pulsos de entrada preceden al primer ataque. Cuando se activa la repetición, la secuencia completa vuelve al primer compás sin reintroducir la cuenta. Las preferencias de entrada, repetición y pantalla se conservan en el navegador y quedan fuera de la exportación.

`src/application.js` gestiona la instalación y la solicitud de mantener encendida la pantalla mientras el atril esté visible. El navegador puede rechazar o revocar la solicitud. Al ocultar la página se libera, y al volver al atril visible se solicita de nuevo. La pantalla completa se pide a partir de un gesto y se abandona al salir del atril.

`npm run build` ejecuta Vite y después `scripts/build-offline.js`. Este genera `dist/sw.js` a partir de `src/worker.js` con una lista y una versión de los archivos finales que incluye las sesiones JSON. El registro solo se activa en producción. Para probarlo en local se necesita `npm run preview`.

El trabajador limita su alcance a la base del repositorio. Descarga una edición completa con `cache.addAll`. Si falta un archivo, la edición anterior permanece activa. La nueva espera a que se cierren las pestañas de la anterior antes de retirar sus cachés. Las navegaciones a la raíz con parámetros y anclas cargan la misma entrada HTML. Los archivos externos y el progreso personal quedan fuera de la caché.

## Progreso local

`src/progress.js` guarda un objeto por sesión con la clave `guitar-path:progress:v1:<session-id>`:

```json
{
  "exercises": { "listen-major-minor": "practiced" },
  "actualDuration": 28,
  "note": "Me costó localizar la tercera en la segunda posición."
}
```

Todos los ejercicios empiezan en `pending`. Los únicos estados son `pending`, `practiced` y `comfortable`. Se escriben inmediatamente al cambiar un estado o editar el cierre. Los controles del ejercicio y del cierre permanecen sincronizados sin reconstruir la página. La duración admite minutos enteros positivos o `null`; la nota puede quedar vacía.

Los campos opcionales `review` (identificadores de repaso), `noteAt` (fecha ISO de edición) y `days` (lista de objetos con `date` en formato local AAAA-MM-DD y `minutes`) amplían el mismo registro. `actualDuration` conserva el total, incluida la parte histórica sin fecha. Cada edición de hoy sustituye solo esa fecha. La lectura nunca asigna fechas ficticias a registros antiguos. Un error de lectura conserva el registro original y muestra un aviso. Si falla el guardado, las ediciones se mantienen en memoria durante la visita.

## Índice y continuación

El índice abre el bloque y la semana activos mediante `details` y `summary`. El estado agregado se calcula solo con los ejercicios. Una sesión está pendiente al empezar, en curso si quedan ejercicios, practicada cuando todos se han trabajado y cómoda cuando todos se marcan así.

`guitar-path:last-session:v1` y `guitar-path:practice:v1` recuerdan la sesión y el ejercicio del atril. Consultar el índice o una lectura conserva ese punto. Al valorar se borra el ejercicio activo y se prioriza el siguiente pendiente. Al completar la sesión se buscan sesiones en curso y después pendientes. Los repasos se guardan por separado. Las preferencias de navegación, tema y tempo quedan fuera de la exportación.

## Exportación del progreso

La acción **Exportar progreso** aparece en Progreso y en el cierre. `createProgressExport` en `src/progress.js` recibe los metadatos de las sesiones conocidas y lee sus claves de progreso en `localStorage` en el momento de exportar. La interfaz le pasa las seis sesiones cargadas desde el catálogo. No enumera el almacenamiento ni recoge claves ajenas, sesiones desconocidas o preferencias del navegador.

El formato de intercambio tiene su propia versión y conserva los IDs estables:

```json
{
  "format": "guitar-path-progress",
  "schemaVersion": 1,
  "exportedAt": "2026-08-31T14:00:00.000Z",
  "sessions": [
    {
      "sessionId": "block-01-week-01-session-01",
      "title": "Del acorde conocido a 1–3–5",
      "block": { "number": 1, "title": "Entender el mástil" },
      "week": { "number": 1, "title": "Notas e intervalos" },
      "sessionNumber": 1,
      "progress": {
        "exercises": {
          "listen-major-minor": "comfortable",
          "unpack-known-chord": "practiced",
          "map-g": "pending",
          "build-d-triads": "pending",
          "play-music": "pending"
        },
        "actualDuration": 28,
        "note": "B ↔ B♭: lo escucho.\nMe costó localizar la tercera."
      }
    }
  ]
}
```

`exportedAt` es la fecha/hora UTC en formato ISO 8601 de la exportación, no la fecha de práctica. Los estados, minutos y nota se normalizan con la misma función que el guardado actual. Las sesiones sin registro se omiten; una primera visita sin guardar produce `sessions: []`. Si falla la lectura o el JSON guardado no se puede interpretar, no se descarga una copia vacía: se muestra un aviso. Los cambios que no hayan podido guardarse no forman parte del archivo.

La función solo lee y devuelve objetos nuevos; no escribe, borra ni migra registros. El código de interfaz crea un `Blob` JSON UTF-8 con sangrado y lo descarga como `guitar-path-progress-AAAA-MM-DD.json`, usando la misma fecha UTC. El enlace temporal se elimina y su URL se libera después de iniciar la descarga.

El almacenamiento sigue siendo exclusivamente local. La exportación no contacta con ChatGPT ni con ningún servidor: compartir el fichero es una acción manual del usuario. El fichero incluye las notas libres. **No existe importación, sincronización ni historial de intentos**; exportar tampoco crea un nuevo intento ni cambia los estados `pending`, `practiced` y `comfortable`.

## Publicación en GitHub Pages

La aplicación se publica en `https://sergioberdiales.github.io/guitar-path/`. El workflow `.github/workflows/deploy-pages.yml` se ejecuta en pushes a `main` o mediante `workflow_dispatch`. El job `build` usa Node.js 22, `npm ci`, los tests y `npm run build`; sube únicamente `dist/` como artefacto. El job `deploy` configura Pages y publica ese artefacto en el entorno `github-pages`.

Solo el job de despliegue tiene permisos `pages: write` e `id-token: write`; el build únicamente puede leer el código. Se utilizan acciones oficiales fijadas por SHA y el token efímero de GitHub Actions, sin secretos personales. La concurrencia evita despliegues simultáneos sin interrumpir el que está en curso.

La opción **Settings → Pages → Source** debe ser **GitHub Actions**. El README recoge los pasos de activación y de ejecución manual. No se publica `node_modules/` ni se versiona `dist/`.

## Antes del siguiente incremento

- Probar las sesiones 4–6 con la guitarra y ajustar el contenido a partir del uso real.
- Decidir si bastará un estado por sesión o harán falta intentos separados; hoy los cambios sustituyen el mismo registro.
- Mantener fuera de alcance la importación y cualquier catálogo amplio de posiciones hasta que exista evidencia de uso.
