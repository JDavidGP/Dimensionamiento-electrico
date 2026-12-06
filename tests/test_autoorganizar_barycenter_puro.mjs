// Orden de hermanos en autoorganizarNodos() — heurística de "centro de
// gravedad" (barycenter, una sola pasada) agregada 2026-12-06 a partir
// de un caso real del usuario (tablero → 4 circuitos → equipos, ver
// el proyecto "PRUEBA DE DIAGRAMAS" que compartió): antes, los
// equipos de un mismo nivel quedaban en el orden de creación, SIN
// relación con cuál era su circuito padre — con varios circuitos esto
// entrelazaba los equipos de uno y otro, generando conexiones en
// zigzag que el usuario describió como "autoorganizar horizontal
// colapsa todo" (en vertical el síntoma era el mismo, solo que con
// menos nodos en pantalla se notaba menos — por eso tenía que
// reordenar a mano después de cada Autoorganizar).
import { autoorganizarNodos } from "../src/modules/diagrama/index.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// Tablero -> C1 (3 equipos), C2 (1 equipo), C3 (2 equipos) -- a
// propósito con equipos agregados FUERA de orden (C3 antes que C2,
// mezclados) para probar que el orden de CREACIÓN no es lo que
// decide la posición final, el parentesco sí.
const nodos = [
  { id: "tablero" },
  { id: "c1" },
  { id: "c2" },
  { id: "c3" },
  { id: "c3-e1" },
  { id: "c1-e1" },
  { id: "c3-e2" },
  { id: "c1-e2" },
  { id: "c2-e1" },
  { id: "c1-e3" },
];
const conexiones = [
  { nodoOrigenId: "tablero", nodoDestinoId: "c1" },
  { nodoOrigenId: "tablero", nodoDestinoId: "c2" },
  { nodoOrigenId: "tablero", nodoDestinoId: "c3" },
  { nodoOrigenId: "c1", nodoDestinoId: "c1-e1" },
  { nodoOrigenId: "c1", nodoDestinoId: "c1-e2" },
  { nodoOrigenId: "c1", nodoDestinoId: "c1-e3" },
  { nodoOrigenId: "c2", nodoDestinoId: "c2-e1" },
  { nodoOrigenId: "c3", nodoDestinoId: "c3-e1" },
  { nodoOrigenId: "c3", nodoDestinoId: "c3-e2" },
];

const posiciones = autoorganizarNodos(nodos, conexiones, { orientacion: "vertical" });

// --- 1. Los 3 equipos de C1 quedan CONTIGUOS (mismo criterio: sin huecos entre ellos) ---
const xC1 = ["c1-e1", "c1-e2", "c1-e3"].map((id) => posiciones[id].x).sort((a, b) => a - b);
assert(xC1[1] - xC1[0] === 150 && xC1[2] - xC1[1] === 150, `Los equipos de C1 quedan contiguos entre sí, sin otro equipo intercalado (x reales: ${xC1.join(", ")})`);

// --- 2. El equipo de C2 NO queda intercalado entre los de C1 ---
const xC2 = posiciones["c2-e1"].x;
assert(xC2 < xC1[0] || xC2 > xC1[2], `El equipo de C2 (x=${xC2}) queda FUERA del rango de los de C1 (${xC1[0]}-${xC1[2]}), no intercalado entre ellos`);

// --- 3. Los 2 equipos de C3 también quedan contiguos entre sí ---
const xC3 = ["c3-e1", "c3-e2"].map((id) => posiciones[id].x).sort((a, b) => a - b);
assert(xC3[1] - xC3[0] === 150, `Los equipos de C3 quedan contiguos entre sí (x reales: ${xC3.join(", ")})`);

// --- 4. El bloque de C3 tampoco se mete en medio del de C1 (ni viceversa): los 3 bloques quedan separados ---
const bloques = [
  { nombre: "C1", min: xC1[0], max: xC1[2] },
  { nombre: "C2", min: xC2, max: xC2 },
  { nombre: "C3", min: xC3[0], max: xC3[1] },
];
let sinSuperposicion = true;
for (let i = 0; i < bloques.length; i++) {
  for (let j = i + 1; j < bloques.length; j++) {
    const a = bloques[i];
    const b = bloques[j];
    if (a.min <= b.max && b.min <= a.max) sinSuperposicion = false;
  }
}
assert(sinSuperposicion, "Los 3 bloques de equipos (C1/C2/C3) quedan en rangos separados, sin superponerse entre sí");

// --- 5. Orientación horizontal: mismo agrupamiento, ahora en el eje Y ---
const posicionesHorizontal = autoorganizarNodos(nodos, conexiones, { orientacion: "horizontal" });
const yC1 = ["c1-e1", "c1-e2", "c1-e3"].map((id) => posicionesHorizontal[id].y).sort((a, b) => a - b);
assert(yC1[1] - yC1[0] === 150 && yC1[2] - yC1[1] === 150, "En horizontal, los equipos de C1 también quedan contiguos entre sí (mismo agrupamiento, otro eje)");

console.log("\nTodas las pruebas de orden por barycenter terminaron.");
