// Clave con la que guardamos las tareas en localStorage
const CLAVE = "gestor-hugo-tareas";

// Referencias a los elementos del HTML que vamos a usar
const form = document.getElementById("form-tarea");
const inputTitulo = document.getElementById("titulo");
const inputFecha = document.getElementById("fecha");
const inputAsignatura = document.getElementById("asignatura");
const inputDificultad = document.getElementById("dificultad");
const inputHoras = document.getElementById("horas");
const botonGuardar = document.getElementById("boton-guardar");
const botonCancelar = document.getElementById("boton-cancelar");
const lista = document.getElementById("lista-tareas");
const mensajeVacio = document.getElementById("vacio");
const contenedorSecciones = document.getElementById("secciones");
const mensajeNadaPendiente = document.getElementById("nada-pendiente");
const pestanas = document.querySelectorAll(".pestana");
const vistas = document.querySelectorAll(".vista");
const tituloMes = document.getElementById("titulo-mes");
const cuadricula = document.getElementById("cal-cuadricula");
const panelDia = document.getElementById("panel-dia");
const panelTitulo = document.getElementById("panel-titulo");
const panelLista = document.getElementById("panel-lista");
const panelVacio = document.getElementById("panel-vacio");

// Nombres en español (nuestros propios arrays, así no dependemos del idioma del navegador)
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
  "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]; // orden de getDay()

// Máximo de tareas que se ven dentro de una casilla del calendario
const MAX_TAREAS_CASILLA = 3;

// Array con todas las tareas. Cada tarea es:
// { id, titulo, fecha: "AAAA-MM-DD", asignatura, completada,
//   dificultad: 1-5 o null, horas: número o null }
let tareas = cargar();

// Id de la tarea que se está editando, o null si el formulario está en modo "crear"
let idEditando = null;

// ¿Está desplegada la sección "Más adelante"? Empieza plegada.
let plegadaAbierta = false;

// Mes que se ve en el calendario (mes: 0 = enero ... 11 = diciembre) y día pulsado
let anioVisible = new Date().getFullYear();
let mesVisible = new Date().getMonth();
let diaSeleccionado = null; // texto "AAAA-MM-DD" o null si no hay ninguno

// --- Guardado en el navegador ---

// localStorage solo guarda texto, así que convertimos el array a JSON
function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(tareas));
}

// Recupera las tareas guardadas (o un array vacío si no hay nada)
function cargar() {
  const texto = localStorage.getItem(CLAVE);
  const guardadas = texto ? JSON.parse(texto) : [];
  // Las tareas creadas antes del paso 4 no tienen dificultad ni horas:
  // les ponemos null para que el resto del código no tenga que preocuparse.
  // (?? usa el valor de la derecha solo si el de la izquierda no existe)
  for (const t of guardadas) {
    t.dificultad = t.dificultad ?? null;
    t.horas = t.horas ?? null;
  }
  return guardadas;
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

// Convierte "AAAA-MM-DD" en un Date local.
// OJO: new Date("2026-12-15") lo interpretaría en UTC y podría dar el día anterior,
// por eso separamos los números y usamos new Date(año, mes, día), que es hora local.
function desdeTexto(texto) {
  const [anio, mes, dia] = texto.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

// Una tarea está atrasada si su fecha ya pasó y no está completada
function estaAtrasada(tarea) {
  return !tarea.completada && tarea.fecha < hoy();
}

// --- Dificultad y horas ---

// Texto de las horas: 2 → "2 h", 1.5 → "1.5 h"
function textoHoras(horas) {
  return `${horas} h`;
}

// Crea los 5 puntos de dificultad (por ejemplo ●●●○○), con color según el nivel:
// 1-2 verde (fácil), 3 amarillo (media), 4-5 rojo (difícil)
function crearDificultad(nivel) {
  const span = document.createElement("span");
  span.className = "dificultad";
  if (nivel <= 2) span.classList.add("facil");
  else if (nivel === 3) span.classList.add("media");
  else span.classList.add("dificil");
  span.title = `Dificultad ${nivel} de 5`;

  span.append("●".repeat(nivel)); // puntos rellenos
  const apagados = document.createElement("span");
  apagados.className = "apagado";
  apagados.textContent = "●".repeat(5 - nivel); // puntos vacíos, en gris
  span.append(apagados);
  return span;
}

// Suma las horas de una lista de tareas (las que no tienen horas no cuentan)
function sumarHoras(lista) {
  return lista.reduce((total, t) => total + (t.horas ?? 0), 0);
}

// --- Dibujar una tarea (lo usan todas las vistas) ---

// Crea el <li> de una tarea con su casilla, sus datos y los botones de editar y borrar
function crearElementoTarea(tarea) {
  const li = document.createElement("li");
  li.className = "tarea";
  if (tarea.completada) li.classList.add("completada");
  if (estaAtrasada(tarea)) li.classList.add("atrasada");
  if (tarea.id === idEditando) li.classList.add("en-edicion");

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
  // Las horas solo aparecen si la tarea las tiene
  let textoDetalles = `${tarea.asignatura} · ${tarea.fecha}`;
  if (tarea.horas !== null) textoDetalles += ` · ${textoHoras(tarea.horas)}`;
  detalles.textContent = textoDetalles;
  // Los puntos de dificultad, al final de los detalles y solo si la tiene
  if (tarea.dificultad !== null) detalles.append(crearDificultad(tarea.dificultad));
  info.append(titulo, detalles);

  // Botón para editar: carga la tarea en el formulario de arriba
  const botonEditar = document.createElement("button");
  botonEditar.className = "editar";
  botonEditar.textContent = "Editar";
  botonEditar.addEventListener("click", () => empezarEdicion(tarea.id));

  // Botón para borrar
  const botonBorrar = document.createElement("button");
  botonBorrar.className = "borrar";
  botonBorrar.textContent = "Borrar";
  botonBorrar.addEventListener("click", () => borrarTarea(tarea.id));

  li.append(check, info, botonEditar, botonBorrar);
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

  // Total de horas estimadas de la sección, solo si alguna tarea tiene horas
  const horas = sumarHoras(tareasSeccion);
  if (horas > 0) {
    const spanHoras = document.createElement("span");
    spanHoras.className = "horas-seccion";
    spanHoras.textContent = ` · ${textoHoras(horas)}`;
    cabecera.append(spanHoras);
  }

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

// --- Vista "Calendario" ---

// Color fijo para cada asignatura, calculado a partir de su nombre.
// Convertimos el nombre en un número (hash) y lo usamos como tono (0-360) del color.
// Así "Cálculo" sale siempre del mismo color sin tener que guardarlo.
function colorAsignatura(nombre) {
  const texto = nombre.trim().toLowerCase();
  if (!texto) return "#888"; // sin asignatura: gris
  let hash = 0;
  for (const letra of texto) {
    hash = (hash * 31 + letra.charCodeAt(0)) % 360;
  }
  return `hsl(${hash}, 60%, 42%)`;
}

// Devuelve las casillas del mes: un array con "AAAA-MM-DD" para cada día
// y null para los huecos vacíos de antes y después. Su longitud es múltiplo de 7.
function celdasDelMes(anio, mes) {
  const celdas = [];
  // getDay() da 0 = domingo; con (+6) % 7 pasamos a 0 = lunes ... 6 = domingo
  const huecosAntes = (new Date(anio, mes, 1).getDay() + 6) % 7;
  // El día 0 del mes siguiente es el último día de este mes
  const diasDelMes = new Date(anio, mes + 1, 0).getDate();

  for (let i = 0; i < huecosAntes; i++) celdas.push(null);
  for (let dia = 1; dia <= diasDelMes; dia++) celdas.push(aTexto(new Date(anio, mes, dia)));
  while (celdas.length % 7 !== 0) celdas.push(null); // completar la última semana
  return celdas;
}

// Tareas de un día concreto: primero las pendientes, luego las completadas
function tareasDelDia(fecha) {
  return tareas
    .filter((t) => t.fecha === fecha)
    .sort((a, b) => a.completada - b.completada);
}

function pintarCalendario() {
  tituloMes.textContent = `${MESES[mesVisible]} ${anioVisible}`;
  cuadricula.innerHTML = "";
  const fHoy = hoy();

  for (const fecha of celdasDelMes(anioVisible, mesVisible)) {
    const casilla = document.createElement("div");
    casilla.className = "cal-dia";

    // Hueco vacío (días que no son de este mes)
    if (fecha === null) {
      casilla.classList.add("vacio");
      cuadricula.appendChild(casilla);
      continue;
    }

    if (fecha === fHoy) casilla.classList.add("hoy");
    if (fecha === diaSeleccionado) casilla.classList.add("seleccionado");

    // Número del día
    const numero = document.createElement("div");
    numero.className = "cal-numero";
    numero.textContent = desdeTexto(fecha).getDate();
    casilla.appendChild(numero);

    // Las primeras tareas del día, como etiquetas pequeñas
    const delDia = tareasDelDia(fecha);
    for (const tarea of delDia.slice(0, MAX_TAREAS_CASILLA)) {
      const etiqueta = document.createElement("div");
      etiqueta.className = "cal-tarea";
      if (tarea.completada) etiqueta.classList.add("completada");
      if (estaAtrasada(tarea)) etiqueta.classList.add("atrasada");
      // El CSS usa esta variable para pintar la etiqueta con el color de la asignatura
      etiqueta.style.setProperty("--color", colorAsignatura(tarea.asignatura));
      etiqueta.textContent = tarea.titulo;
      etiqueta.title = `${tarea.titulo} (${tarea.asignatura})`; // texto completo al pasar el ratón
      casilla.appendChild(etiqueta);
    }

    // Si hay más de las que caben, avisamos con "+N más"
    if (delDia.length > MAX_TAREAS_CASILLA) {
      const mas = document.createElement("div");
      mas.className = "cal-mas";
      mas.textContent = `+${delDia.length - MAX_TAREAS_CASILLA} más`;
      casilla.appendChild(mas);
    }

    casilla.addEventListener("click", () => {
      diaSeleccionado = fecha;
      pintarCalendario();
    });

    cuadricula.appendChild(casilla);
  }

  pintarPanelDia();
}

// Muestra debajo del calendario la lista completa de tareas del día pulsado
function pintarPanelDia() {
  panelDia.hidden = diaSeleccionado === null;
  if (diaSeleccionado === null) return;

  const d = desdeTexto(diaSeleccionado);
  // Ejemplo: "martes 15 de diciembre de 2026"
  panelTitulo.textContent =
    `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;

  panelLista.innerHTML = "";
  const delDia = tareasDelDia(diaSeleccionado);
  for (const tarea of delDia) {
    panelLista.appendChild(crearElementoTarea(tarea));
  }
  panelVacio.hidden = delDia.length > 0;
}

// Cambia el mes visible sumando "cambio" meses (-1 = anterior, +1 = siguiente).
// new Date(año, mes, 1) ajusta solo los desbordes: el mes 12 pasa a enero del año siguiente.
function cambiarMes(cambio) {
  const d = new Date(anioVisible, mesVisible + cambio, 1);
  anioVisible = d.getFullYear();
  mesVisible = d.getMonth();
  diaSeleccionado = null; // al cambiar de mes cerramos el panel del día
  pintarCalendario();
}

document.getElementById("mes-anterior").addEventListener("click", () => cambiarMes(-1));
document.getElementById("mes-siguiente").addEventListener("click", () => cambiarMes(1));
document.getElementById("mes-hoy").addEventListener("click", () => {
  anioVisible = new Date().getFullYear();
  mesVisible = new Date().getMonth();
  diaSeleccionado = hoy(); // volvemos a hoy y mostramos sus tareas
  pintarCalendario();
});

// Redibuja todas las vistas (así siempre están al día, se vea la que se vea)
function pintar() {
  pintarSemana();
  pintarCalendario();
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

// "datos" trae { titulo, fecha, asignatura, dificultad, horas } leídos del formulario
function crearTarea(datos) {
  tareas.push({
    id: Date.now(), // número único basado en la hora actual
    ...datos, // copia aquí todos los campos de "datos"
    completada: false,
  });
  guardar();
  pintar();
}

// Sustituye los datos de una tarea existente (se mantienen su id y si está completada)
function editarTarea(id, datos) {
  const tarea = tareas.find((t) => t.id === id);
  Object.assign(tarea, datos); // copia los campos de "datos" encima de la tarea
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
  // Si borramos la tarea que se estaba editando, el formulario vuelve a modo "crear"
  if (id === idEditando) salirDeEdicion();
  tareas = tareas.filter((t) => t.id !== id);
  guardar();
  pintar();
}

// --- Formulario: crear y editar ---

// Lee los campos del formulario. Los opcionales vacíos se guardan como null.
function leerFormulario() {
  return {
    titulo: inputTitulo.value.trim(),
    fecha: inputFecha.value,
    asignatura: inputAsignatura.value.trim(),
    dificultad: inputDificultad.value === "" ? null : Number(inputDificultad.value),
    horas: inputHoras.value === "" ? null : Number(inputHoras.value),
  };
}

// Rellena el formulario con los datos de una tarea y lo pone en modo edición
function empezarEdicion(id) {
  const tarea = tareas.find((t) => t.id === id);
  idEditando = id;
  inputTitulo.value = tarea.titulo;
  inputFecha.value = tarea.fecha;
  inputAsignatura.value = tarea.asignatura;
  inputDificultad.value = tarea.dificultad ?? ""; // null → opción vacía
  inputHoras.value = tarea.horas ?? "";
  botonGuardar.textContent = "Guardar cambios";
  botonCancelar.hidden = false;
  form.classList.add("editando");
  pintar(); // para marcar la tarea que se está editando
  // Subimos al formulario (puede estar fuera de la pantalla) y ponemos el cursor en el título
  form.scrollIntoView({ behavior: "smooth" });
  inputTitulo.focus({ preventScroll: true });
}

// Vacía el formulario y lo devuelve al modo "crear"
function salirDeEdicion() {
  idEditando = null;
  form.reset();
  botonGuardar.textContent = "Añadir";
  botonCancelar.hidden = true;
  form.classList.remove("editando");
}

botonCancelar.addEventListener("click", () => {
  salirDeEdicion();
  pintar(); // para quitar la marca de la tarea que se estaba editando
});

// Al enviar el formulario: evitamos que la página se recargue y
// creamos una tarea nueva o guardamos los cambios, según el modo
form.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const datos = leerFormulario();
  if (idEditando === null) {
    crearTarea(datos);
  } else {
    const id = idEditando;
    salirDeEdicion(); // primero salimos, para que al pintar ya no salga marcada
    editarTarea(id, datos);
  }
  form.reset();
  inputTitulo.focus();
});

// Primer dibujado al abrir la página
pintar();
