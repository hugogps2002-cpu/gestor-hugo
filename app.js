// Clave con la que guardamos las tareas en localStorage
const CLAVE = "gestor-hugo-tareas";

// Referencias a los elementos del HTML que vamos a usar
const form = document.getElementById("form-tarea");
const inputTitulo = document.getElementById("titulo");
const inputFecha = document.getElementById("fecha");
const inputAsignatura = document.getElementById("asignatura");
const lista = document.getElementById("lista-tareas");
const mensajeVacio = document.getElementById("vacio");

// Array con todas las tareas. Cada tarea es:
// { id, titulo, fecha: "AAAA-MM-DD", asignatura, completada }
let tareas = cargar();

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

// Devuelve la fecha de hoy como "AAAA-MM-DD" (hora local, igual que el <input type="date">)
function hoy() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Una tarea está atrasada si su fecha ya pasó y no está completada.
// Las fechas "AAAA-MM-DD" se pueden comparar directamente como texto.
function estaAtrasada(tarea) {
  return !tarea.completada && tarea.fecha < hoy();
}

// --- Dibujar la lista ---

// Vacía la lista y la vuelve a crear a partir del array "tareas"
function pintar() {
  lista.innerHTML = "";

  for (const tarea of tareas) {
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
    lista.appendChild(li);
  }

  // Mostrar el mensaje solo si no hay tareas
  mensajeVacio.hidden = tareas.length > 0;
}

// --- Acciones ---
// Cada acción cambia el array, lo guarda y vuelve a pintar la lista.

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
