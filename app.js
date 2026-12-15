// Clave con la que guardamos las tareas en localStorage
const CLAVE = "gestor-hugo-tareas";

// Referencias a los elementos del HTML que vamos a usar
const form = document.getElementById("form-tarea");
const inputTitulo = document.getElementById("titulo");
const inputFecha = document.getElementById("fecha");
const inputAsignatura = document.getElementById("asignatura");
const lista = document.getElementById("lista-tareas");
const mensajeVacio = document.getElementById("vacio");
const contenedorSecciones = document.getElementById("secciones");
const mensajeNadaPendiente = document.getElementById("nada-pendiente");
const pestanas = document.querySelectorAll(".pestana");
const vistas = document.querySelectorAll(".vista");

// Array con todas las tareas. Cada tarea es:
// { id, titulo, fecha: "AAAA-MM-DD", asignatura, completada }
let tareas = cargar();

// ¿Está desplegada la sección "Más adelante"? Empieza plegada.
let plegadaAbierta = false;

// --- Guardado en el navegador ---

// localStorage solo guarda texto, así que convertimos el array a JSON
function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(tareas));
}

// Recupera las tareas guardadas (o un array vacío si no hay nada)
function cargar() {
  const texto = localStorage.getItem(CLAVE);
  return texto ? JSON.parse(texto) : [];
}

// --- Fechas ---
// Trabajamos con fechas en texto "AAAA-MM-DD" (el formato del <input type="date">).
// En ese formato se pueden comparar directamente con < y >.

// Convierte un objeto Date a "AAAA-MM-DD" usando la hora local
function aTexto(d) {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Devuelve la fecha de dentro de "n" días (0 = hoy, 1 = mañana...)
function dentroDeDias(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return aTexto(d);
}

function hoy() {
  return dentroDeDias(0);
}

// Último día de esta semana (domingo). getDay() da 0 = domingo, 1 = lunes... 6 = sábado
function finDeSemana() {
  const diasHastaDomingo = (7 - new Date().getDay()) % 7;
  return dentroDeDias(diasHastaDomingo);
}

// Una tarea está atrasada si su fecha ya pasó y no está completada
function estaAtrasada(tarea) {
  return !tarea.completada && tarea.fecha < hoy();
}

// --- Dibujar una tarea (lo usan las dos vistas) ---

// Crea el <li> de una tarea con su casilla, sus datos y el botón de borrar
function crearElementoTarea(tarea) {
  const li = document.createElement("li");
  li.className = "tarea";
  if (tarea.completada) li.classList.add("completada");
  if (estaAtrasada(tarea)) li.classList.add("atrasada");

  // Casilla para marcar como completada
  const check = document.createElement("input");
  check.type = "checkbox";
  check.checked = tarea.completada;
  check.addEventListener("change", () => alternarCompletada(tarea.id));

  // Título y detalles (usamos textContent para que el texto no se interprete como HTML)
  const info = document.createElement("div");
  info.className = "info";
  const titulo = document.createElement("div");
  titulo.className = "titulo";
  titulo.textContent = tarea.titulo;
  const detalles = document.createElement("div");
  detalles.className = "detalles";
  detalles.textContent = `${tarea.asignatura} · ${tarea.fecha}`;
  info.append(titulo, detalles);

  // Botón para borrar
  const botonBorrar = document.createElement("button");
  botonBorrar.className = "borrar";
  botonBorrar.textContent = "Borrar";
  botonBorrar.addEventListener("click", () => borrarTarea(tarea.id));

  li.append(check, info, botonBorrar);
  return li;
}

// --- Vista "Todas" (la lista del paso 1) ---

function pintarTodas() {
  lista.innerHTML = "";
  for (const tarea of tareas) {
    lista.appendChild(crearElementoTarea(tarea));
  }
  // Mostrar el mensaje solo si no hay tareas
  mensajeVacio.hidden = tareas.length > 0;
}

// --- Vista "Hoy / Esta semana" ---

// Reparte las tareas pendientes en grupos según su fecha
function agruparPendientes() {
  const grupos = { atrasadas: [], hoy: [], manana: [], semana: [], despues: [] };
  const fHoy = hoy();
  const fManana = dentroDeDias(1);
  const fFinSemana = finDeSemana();

  // Solo pendientes, ordenadas por fecha. Así cada grupo queda ya ordenado.
  const pendientes = tareas
    .filter((t) => !t.completada)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  for (const t of pendientes) {
    if (t.fecha < fHoy) grupos.atrasadas.push(t);
    else if (t.fecha === fHoy) grupos.hoy.push(t);
    else if (t.fecha === fManana) grupos.manana.push(t);
    else if (t.fecha <= fFinSemana) grupos.semana.push(t);
    else grupos.despues.push(t);
  }
  return grupos;
}

// Crea una sección con su título y sus tareas.
// Si "plegada" es true usa <details>, que el navegador abre y cierra con un clic.
function crearSeccion(titulo, tareasSeccion, claseExtra, plegada) {
  const seccion = document.createElement(plegada ? "details" : "div");
  seccion.className = "seccion " + claseExtra;

  const cabecera = document.createElement(plegada ? "summary" : "h2");
  cabecera.textContent = `${titulo} (${tareasSeccion.length})`;

  const ul = document.createElement("ul");
  ul.className = "lista";
  for (const tarea of tareasSeccion) {
    ul.appendChild(crearElementoTarea(tarea));
  }

  // Recordamos si la sección plegada estaba abierta, para que no se cierre al redibujar
  if (plegada) {
    seccion.open = plegadaAbierta;
    seccion.addEventListener("toggle", () => (plegadaAbierta = seccion.open));
  }

  seccion.append(cabecera, ul);
  return seccion;
}

function pintarSemana() {
  const grupos = agruparPendientes();
  contenedorSecciones.innerHTML = "";

  // Las secciones en el orden en que deben aparecer
  const secciones = [
    { titulo: "Atrasadas", tareas: grupos.atrasadas, clase: "seccion-atrasadas" },
    { titulo: "Hoy", tareas: grupos.hoy, clase: "" },
    { titulo: "Mañana", tareas: grupos.manana, clase: "" },
    { titulo: "Resto de esta semana", tareas: grupos.semana, clase: "" },
    { titulo: "Más adelante", tareas: grupos.despues, clase: "", plegada: true },
  ];

  let total = 0;
  for (const s of secciones) {
    if (s.tareas.length === 0) continue; // las secciones vacías no se muestran
    contenedorSecciones.appendChild(crearSeccion(s.titulo, s.tareas, s.clase, s.plegada));
    total += s.tareas.length;
  }

  mensajeNadaPendiente.hidden = total > 0;
}

// Redibuja las dos vistas (así siempre están al día, se vea la que se vea)
function pintar() {
  pintarSemana();
  pintarTodas();
}

// --- Pestañas ---

// Al pulsar una pestaña, se muestra su vista y se ocultan las demás
for (const pestana of pestanas) {
  pestana.addEventListener("click", () => {
    for (const p of pestanas) p.classList.toggle("activa", p === pestana);
    for (const v of vistas) v.hidden = v.id !== pestana.dataset.vista;
  });
}

// --- Acciones ---
// Cada acción cambia el array, lo guarda y vuelve a pintar.

function crearTarea(titulo, fecha, asignatura) {
  tareas.push({
    id: Date.now(), // número único basado en la hora actual
    titulo,
    fecha,
    asignatura,
    completada: false,
  });
  guardar();
  pintar();
}

function alternarCompletada(id) {
  const tarea = tareas.find((t) => t.id === id);
  tarea.completada = !tarea.completada;
  guardar();
  pintar();
}

function borrarTarea(id) {
  tareas = tareas.filter((t) => t.id !== id);
  guardar();
  pintar();
}

// Al enviar el formulario: evitamos que la página se recargue y creamos la tarea
form.addEventListener("submit", (evento) => {
  evento.preventDefault();
  crearTarea(
    inputTitulo.value.trim(),
    inputFecha.value,
    inputAsignatura.value.trim()
  );
  form.reset();
  inputTitulo.focus();
});

// Primer dibujado al abrir la página
pintar();
