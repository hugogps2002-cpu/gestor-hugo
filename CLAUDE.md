# gestor-hugo

Planificador de estudios web personal para Hugo, estudiante de Ingeniería Informática al que le cuesta organizarse. Hugo es principiante programando proyectos y quiere entender cada cambio.

## Reglas del proyecto

- Solo HTML, CSS y JavaScript puro: sin frameworks, sin librerías y sin paso de build.
- Los datos se guardan en el navegador con `localStorage`: sin backend ni cuentas.
- Código simple, separado en `index.html` (estructura), `style.css` (estilos) y `app.js` (lógica), con comentarios breves que expliquen lo importante.
- Al terminar cada paso, explicar en pocas líneas qué se ha hecho y por qué.
- Antes de escribir código para un paso nuevo, proponer un plan breve y esperar su aprobación.
- Hacer solo el paso pedido; no avanzar a funcionalidades futuras.

## Estado actual

- **Paso 1 (hecho):** lista de tareas con título, fecha límite y asignatura; marcar como completada (tachada, otro color); borrar; persistencia en `localStorage` (clave `gestor-hugo-tareas`); tareas atrasadas (fecha pasada y sin completar) resaltadas en rojo.
- **Paso 2 (hecho):** vista principal "Hoy / Esta semana" con las tareas pendientes agrupadas (Atrasadas, Hoy, Mañana, Resto de esta semana, Más adelante plegada), ordenadas por fecha; secciones vacías ocultas; mensaje si no hay nada pendiente. Pestaña "Todas" con la lista completa del paso 1. La semana va de lunes a domingo.
- **Paso 3 (hecho):** pestaña "Calendario" con cuadrícula mensual (lunes a domingo), navegación mes anterior / siguiente / Hoy, día de hoy destacado, hasta 3 tareas por casilla con "+N más", y panel con la lista completa del día pulsado. El color de cada asignatura se calcula automáticamente a partir de su nombre (`colorAsignatura()`); todavía no se elige a mano.
- **Paso 4 (hecho):** campos opcionales `dificultad` (1-5) y `horas` (de 0.5 en 0.5), `null` si están vacíos; las tareas antiguas se completan con `null` en `cargar()`. Dificultad como 5 puntos (verde 1-2, amarillo 3, rojo 4-5) y horas "2 h" en cada tarea (no en las casillas del calendario, sí en su panel del día). Cada sección de "Hoy / Esta semana" muestra el total de horas. Botón "Editar": reutiliza el formulario de arriba en modo edición (`idEditando`, `empezarEdicion()`, `salirDeEdicion()`).
- **Paso 5 (hecho):** apartado plegable "Datos" al final de la página. "Exportar datos" descarga `gestor-hugo-AAAA-MM-DD.json` con `{ app: "gestor-hugo", version: VERSION_DATOS (1), exportado, tareas }`. "Importar datos" lee un .json, lo valida (`errorEnCopia()` / `problemaEnTarea()`) y, tras `confirm()`, reemplaza todas las tareas; si hay cualquier error muestra un mensaje y no toca los datos. `completarCampos()` pone a `null` los campos opcionales que falten (al cargar y al importar).
- **Paso 6 (hecho):** rediseño visual, móvil primero. La app se llama **"Al Día"** en pantalla; los nombres internos (`gestor-hugo-tareas`, `app: "gestor-hugo"` de las copias) no se cambian para no perder datos. Colores en variables CSS de `:root` y modo oscuro automático (`prefers-color-scheme`). Móvil: pestañas en barra fija abajo, controles de 44px, calendario con barritas de color en vez de títulos. Desde 600px tareas en una fila; desde 900px pestañas en la cabecera y dos columnas (formulario + Datos a la izquierda, vista a la derecha). La regla `[hidden] { display: none !important }` es necesaria porque app.js oculta elementos con `hidden`.

- **Paso 7 (hecho):** PWA instalable. `manifest.webmanifest` (rutas relativas `./`), iconos en `icons/` (`icono.svg` es la fuente; `icon-180/192/512.png` y `favicon.ico` (16/32/48) generados a partir de él), etiquetas de iOS en `index.html` y `sw.js`. El service worker usa red primero y caché si no hay conexión; se registra al final de `app.js` solo si la página va por http(s). **Subir `CACHE` en `sw.js` (al-dia-v1 → v2...) cuando se añadan, quiten o renombren archivos de la lista `ARCHIVOS`.** En iPhone, la app instalada tiene su propio localStorage, separado del de Safari.

## Estructura de app.js

- Un único array `tareas` es la fuente de verdad. Cada acción sigue el patrón: cambiar el array → `guardar()` → `pintar()`.
- `pintar()` redibuja todas las vistas (`pintarSemana()`, `pintarCalendario()` y `pintarTodas()`); las listas usan `crearElementoTarea()`.
- Las fechas se manejan como texto `"AAAA-MM-DD"` en hora local y se comparan directamente. Para pasar de Date a texto usar `aTexto()`, y de texto a Date `desdeTexto()`. Nunca `toISOString()` ni `new Date("AAAA-MM-DD")`, que usan UTC y desfasan un día.

## Publicación

- La web está publicada con GitHub Pages desde la rama `main` (carpeta raíz): https://hugogps2002-cpu.github.io/gestor-hugo/
- El repositorio es público. Para actualizar la web basta con hacer commit y `git push` a `main`; se republica sola en 1-2 minutos.
- Los commits usan el email privado de GitHub (`...@users.noreply.github.com`), configurado en este repositorio. No usar el email personal ni el de la universidad.
- `.gitignore` excluye los `.json` (copias exportadas con tareas reales): nunca subirlos.

## Cómo probarlo

Abrir `index.html` directamente en el navegador (doble clic). No hace falta servidor.
