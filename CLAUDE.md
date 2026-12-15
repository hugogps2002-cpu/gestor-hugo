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

## Cómo probarlo

Abrir `index.html` directamente en el navegador (doble clic). No hace falta servidor.
