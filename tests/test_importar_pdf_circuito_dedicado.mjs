// "Toma dedicada" al importar PDF con IA local — usuario, 2026-11-29,
// mismo PDF REBT: "a pesar que en la descripción señala que es un toma
// dedicado, la IA lo ingresa como mixto". El esquema que le pedimos a
// la IA ni siquiera tenía un campo para "tipo de circuito"
// (dedicado/mixto) — CIRCUITO_VACIO siempre caía en su default
// ("mixto") sin importar lo que diga el documento. Cubre la heurística
// determinística agregada en adaptador.ts (pareceCircuitoDedicado):
// por palabra clave en la descripción, no depende de que el modelo
// local la detecte solo.
import { adaptarParaImportar } from "../src/modules/iaLocal/adaptador.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

function tablero(circuitos) {
  return [{ nombre: "CGMP", tension_v: 230, fases: "mono", longitud_alimentador_m: null, circuitos }];
}

// --- 1. Caso real del PDF: "Cocina y horno eléctrico (toma dedicada 25 A)" ---
const r1 = adaptarParaImportar(
  tablero([{ descripcion: "Cocina y horno eléctrico (toma dedicada 25 A)", potencia_w: 5400, corriente_a: 25, voltaje_v: 230, fases: "mono" }]),
  "IEC_ES"
);
assert(r1[0].circuitos[0].form.tipo === "dedicado", `"toma dedicada" se importa como tipo "dedicado" (real: ${r1[0].circuitos[0].form.tipo})`);

// --- 2. "Exclusiva" también cuenta como dedicado ---
const r2 = adaptarParaImportar(
  tablero([{ descripcion: "Aire acondicionado (toma exclusiva)", potencia_w: 1500, corriente_a: null, voltaje_v: 230, fases: "mono" }]),
  "IEC_ES"
);
assert(r2[0].circuitos[0].form.tipo === "dedicado", `"toma exclusiva" también se importa como "dedicado" (real: ${r2[0].circuitos[0].form.tipo})`);

// --- 3. Un circuito normal (sin esas palabras) sigue cayendo en "mixto", el default de siempre. ---
const r3 = adaptarParaImportar(
  tablero([{ descripcion: "Puntos de iluminación (todos los ambientes)", potencia_w: 200, corriente_a: null, voltaje_v: 230, fases: "mono" }]),
  "IEC_ES"
);
assert(r3[0].circuitos[0].form.tipo === "mixto", `Un circuito común sigue siendo "mixto" por defecto (real: ${r3[0].circuitos[0].form.tipo})`);

// --- 4. "tomas individuales" (mismo PDF, C4: lavadora+lavavajillas+termo
//     COMPARTIENDO un circuito) NO debe disparar "dedicado" — "individual"
//     ahí describe cada toma física, no que el circuito sea de un solo equipo. ---
const r4 = adaptarParaImportar(
  tablero([{ descripcion: "Lavadora, lavavajillas y termo eléctrico (tomas individuales 16 A)", potencia_w: 3450, corriente_a: 20, voltaje_v: 230, fases: "mono" }]),
  "IEC_ES"
);
assert(r4[0].circuitos[0].form.tipo === "mixto", `"tomas individuales" (3 equipos compartiendo UN circuito) NO cuenta como "dedicado" (real: ${r4[0].circuitos[0].form.tipo})`);

console.log("\nPruebas completas.");
