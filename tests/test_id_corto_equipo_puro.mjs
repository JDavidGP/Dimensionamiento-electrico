// ID corto de equipo "C1-E1" (BACKLOG item 7, Parte A) — usuario,
// 2026-12-06: selector rápido en el Plano en vez de elegir de una
// lista larga. A diferencia de `Equipo.etiqueta` (sugerencia fija al
// crear, puede quedar vieja si el circuito se renombra después), este
// ID se recalcula SIEMPRE al vuelo a partir de la etiqueta ACTUAL del
// circuito + la posición del equipo en su array — nunca un campo
// nuevo. Prueba la capa PURA: idCortoEquipo (modules/etiquetado/index.ts).
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

const c1 = { id: "c1", etiqueta: "C1" };
const e1 = { id: "e1", circuitoId: "c1" };
const e2 = { id: "e2", circuitoId: "c1" };

// --- 1. Primer y segundo equipo del circuito -> "C1-E1"/"C1-E2" ---
assert(App.etiquetado.idCorto(e1, [c1], [e1, e2]) === "C1-E1", `Primer equipo del circuito -> "C1-E1" (real: ${App.etiquetado.idCorto(e1, [c1], [e1, e2])})`);
assert(App.etiquetado.idCorto(e2, [c1], [e1, e2]) === "C1-E2", `Segundo equipo del circuito -> "C1-E2" (real: ${App.etiquetado.idCorto(e2, [c1], [e1, e2])})`);

// --- 2. Circuito sin etiqueta (vacía o ausente) -> null, no se inventa un prefijo "C?" ---
const sinEtiqueta = { id: "c2", etiqueta: "" };
assert(App.etiquetado.idCorto({ id: "e3", circuitoId: "c2" }, [sinEtiqueta], [{ id: "e3", circuitoId: "c2" }]) === null, "Circuito sin etiqueta -> null, no se inventa un prefijo");

// --- 3. Equipo cuyo circuito no existe en la lista -> null ---
assert(App.etiquetado.idCorto({ id: "e4", circuitoId: "no-existe" }, [c1], [e1, e2]) === null, "Circuito inexistente -> null");

// --- 4. Renombrar el circuito DESPUÉS de crear sus equipos: el ID refleja la etiqueta NUEVA (a diferencia de Equipo.etiqueta, que queda fija) ---
const c1Renombrado = { ...c1, etiqueta: "Cocina" };
assert(App.etiquetado.idCorto(e1, [c1Renombrado], [e1, e2]) === "Cocina-E1", `Tras renombrar el circuito a "Cocina", el ID se recalcula -> "Cocina-E1" (real: ${App.etiquetado.idCorto(e1, [c1Renombrado], [e1, e2])})`);

// --- 5. Equipos de OTRO circuito no interfieren en el índice (filtrado correcto por circuitoId) ---
const c2 = { id: "c2", etiqueta: "C2" };
const otroEquipoC2 = { id: "e5", circuitoId: "c2" };
assert(App.etiquetado.idCorto(e2, [c1, c2], [e1, otroEquipoC2, e2]) === "C1-E2", `El orden de otro circuito intercalado en el array no afecta el índice de este circuito (real: ${App.etiquetado.idCorto(e2, [c1, c2], [e1, otroEquipoC2, e2])})`);
assert(App.etiquetado.idCorto(otroEquipoC2, [c1, c2], [e1, otroEquipoC2, e2]) === "C2-E1", `El equipo del otro circuito es su propio E1 (real: ${App.etiquetado.idCorto(otroEquipoC2, [c1, c2], [e1, otroEquipoC2, e2])})`);

// --- 6. Equipo que no aparece en el array de equipos pasado -> null (no inventa un índice) ---
assert(App.etiquetado.idCorto({ id: "no-esta", circuitoId: "c1" }, [c1], [e1, e2]) === null, "Equipo ausente del array de equipos -> null");

console.log("\nTodas las pruebas completadas.");
