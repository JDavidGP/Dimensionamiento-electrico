// Etiqueta DERIVADA de una ruta de conductor — usuario, 2026-12-10
// (BACKLOG.md item 4): "las cajas de empalme [son] un referente entre
// el panel ... y los equipos [con los] que estan vinculados". Formato
// acordado: "{extremoA} → {caja(s) intermedias} → {extremoB}" o
// "{extremoA} ↔ {extremoB}" si no hay ninguna caja en el medio. Prueba
// la capa PURA: PlanoMediator.etiquetaRuta/etiquetasDerivadasRutas.
// NUNCA toca ruta.nombre ni ruta.vinculos — ver esa función.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- Fixtures ---
// n1 (tablero) --- n2 (caja, en medio) --- n3 (equipo)
const n1 = { id: "n1", punto: { x: 0, y: 0 } };
const n2 = { id: "n2", punto: { x: 1, y: 0 } };
const n3 = { id: "n3", punto: { x: 2, y: 0 } };
// n4/n5: lejos de cualquier marcador (fuera del radio de snap) -> "sueltos"
const n4 = { id: "n4", punto: { x: 50, y: 50 } };
const n5 = { id: "n5", punto: { x: 51, y: 50 } };
const nodos = [n1, n2, n3, n4, n5];

const mTablero = { id: "m1", punto: { x: 0, y: 0 }, tipo: "tablero_electrico", entidadId: "t1", nombre: "", controlaMarcadorIds: [] };
const mCaja = { id: "m2", punto: { x: 1, y: 0 }, tipo: "caja_empalme", entidadId: null, nombre: "CE-1 cocina", controlaMarcadorIds: [] };
const mEquipo = { id: "m3", punto: { x: 2, y: 0 }, tipo: "luminaria", entidadId: "e1", nombre: "Luz pasillo", controlaMarcadorIds: [] };
// Marcador de equipo cuyo circuito no tiene etiqueta -> idCorto da null, cae al nombre del marcador.
const mEquipoSinEtiqueta = { id: "m4", punto: { x: 1, y: 5 }, tipo: "contacto", entidadId: "e2", nombre: "Tomacorriente cocina", controlaMarcadorIds: [] };
const n6 = { id: "n6", punto: { x: 1, y: 5 } };
nodos.push(n6);
const marcadores = [mTablero, mCaja, mEquipo, mEquipoSinEtiqueta];

const t1 = { id: "t1", etiqueta: "TD1", nombre: "Tablero principal" };
const tableros = [t1];
const c1 = { id: "c1", etiqueta: "TD1-C3", nombre: "Circuito cocina" };
const circuitos = [c1];
const e1 = { id: "e1", circuitoId: "c1", nombre: "Luz pasillo" };
const e2 = { id: "e2", circuitoId: "c2", nombre: "" }; // c2 no está en `circuitos` -> sin etiqueta
const equipos = [e1, e2];

function etiqueta(ruta) {
  return App.plano.etiquetaRuta(ruta, { nodos, marcadores, circuitos, tableros, equipos });
}

// --- 1. Caja EN EL MEDIO de un solo ducto continuo (panel → caja → equipo) ---
const r1 = { id: "r1", nodoIds: ["n1", "n2", "n3"], nombre: "Ruta 1", longitudM: 3, vinculos: [] };
assert(etiqueta(r1) === "TD1 → CE-1 cocina → TD1-C3-E1", `Caja en el medio -> "TD1 → CE-1 cocina → TD1-C3-E1" (real: ${etiqueta(r1)})`);

// --- 2. Mismos extremos, SIN pasar por la caja -> sin flecha intermedia ---
const r2 = { id: "r2", nodoIds: ["n1", "n3"], nombre: "Ruta 2", longitudM: 2, vinculos: [] };
assert(etiqueta(r2) === "TD1 ↔ TD1-C3-E1", `Sin caja intermedia -> "TD1 ↔ TD1-C3-E1" (real: ${etiqueta(r2)})`);

// --- 3. El mismo tramo partido en DOS rutas (panel↔caja y caja↔equipo por separado) ---
const rA = { id: "rA", nodoIds: ["n1", "n2"], nombre: "Ruta A", longitudM: 1, vinculos: [] };
const rB = { id: "rB", nodoIds: ["n2", "n3"], nombre: "Ruta B", longitudM: 1, vinculos: [] };
assert(etiqueta(rA) === "TD1 ↔ CE-1 cocina", `Panel hasta la caja -> "TD1 ↔ CE-1 cocina" (real: ${etiqueta(rA)})`);
assert(etiqueta(rB) === "CE-1 cocina ↔ TD1-C3-E1", `La caja como EXTREMO (no intermedia) no se repite -> "CE-1 cocina ↔ TD1-C3-E1" (real: ${etiqueta(rB)})`);

// --- 4. Ningún marcador cerca de ninguno de los dos extremos -> "(suelto)" en ambos, nunca inventado ---
const r4 = { id: "r4", nodoIds: ["n4", "n5"], nombre: "Ruta 4", longitudM: 1, vinculos: [] };
assert(etiqueta(r4) === "(suelto) ↔ (suelto)", `Sin marcador cerca -> "(suelto) ↔ (suelto)" (real: ${etiqueta(r4)})`);

// --- 5. Equipo vinculado cuyo circuito no tiene etiqueta -> cae al nombre del marcador (nunca "undefined" ni un id interno) ---
const r5 = { id: "r5", nodoIds: ["n1", "n6"], nombre: "Ruta 5", longitudM: 5, vinculos: [] };
assert(etiqueta(r5) === "TD1 ↔ Tomacorriente cocina", `Circuito sin etiqueta -> cae al nombre del marcador -> "TD1 ↔ Tomacorriente cocina" (real: ${etiqueta(r5)})`);

// --- 6. Nunca toca ruta.nombre ni ruta.vinculos ---
assert(r1.nombre === "Ruta 1" && Array.isArray(r1.vinculos) && r1.vinculos.length === 0, "etiquetaRuta no muta ruta.nombre ni ruta.vinculos");

// --- 7. etiquetasDerivadasRutas (plural) da el mismo resultado que etiquetaRuta, indexado por id ---
const rutas = [r1, r2, rA, rB, r4, r5];
const todas = App.plano.etiquetasDerivadasRutas({ rutas, nodos, marcadores, circuitos, tableros, equipos });
assert(
  rutas.every((r) => todas[r.id] === etiqueta(r)),
  "etiquetasDerivadasRutas coincide con etiquetaRuta para cada ruta, indexado por id"
);

console.log("\nTodas las pruebas completadas.");
