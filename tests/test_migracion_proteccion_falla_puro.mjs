// Migración de proteccionAFCI/proteccionGFCI -> Circuito.proteccionFalla
// (2026-12-09) — "pequeño formulario" al ingresar el circuito (usuario),
// consolidando 2 campos sueltos que había antes: Circuito.proteccionAFCI
// (boolean) y Equipo.proteccionGFCI (boolean, uno por cada equipo). Un
// proyecto guardado ANTES de este cambio trae esos 2 campos viejos en el
// JSON crudo — migrarProteccionFalla los combina UNA sola vez al abrir
// el proyecto (ver aplicarProyectoCargado en useCircuitos.ts). Prueba la
// capa PURA.
import { migrarProteccionFalla } from "../src/modules/validacion/index.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Solo AFCI (circuito), sin GFCI en ningún equipo -> "AFCI" ---
const c1 = { id: "c1", nombre: "Solo AFCI", proteccionAFCI: true };
const e1 = { id: "e1", circuitoId: "c1", proteccionGFCI: false };
const [m1] = migrarProteccionFalla([c1], [e1]);
assert(m1.proteccionFalla === "AFCI", `Solo proteccionAFCI=true -> "AFCI" (real: ${m1.proteccionFalla})`);

// --- 2. Solo GFCI (en un equipo), sin AFCI en el circuito -> "GFCI" ---
const c2 = { id: "c2", nombre: "Solo GFCI" };
const e2 = { id: "e2", circuitoId: "c2", proteccionGFCI: true };
const [m2] = migrarProteccionFalla([c2], [e2]);
assert(m2.proteccionFalla === "GFCI", `Solo un equipo con proteccionGFCI=true -> "GFCI" (real: ${m2.proteccionFalla})`);

// --- 3. AMBOS (AFCI en el circuito + GFCI en un equipo suyo) -> "DUAL" ---
const c3 = { id: "c3", nombre: "Ambos", proteccionAFCI: true };
const e3 = { id: "e3", circuitoId: "c3", proteccionGFCI: true };
const [m3] = migrarProteccionFalla([c3], [e3]);
assert(m3.proteccionFalla === "DUAL", `AFCI + GFCI -> "DUAL" (real: ${m3.proteccionFalla})`);

// --- 4. Ninguno de los 2 -> "" (no se inventa un valor) ---
const c4 = { id: "c4", nombre: "Ninguno" };
const e4 = { id: "e4", circuitoId: "c4" };
const [m4] = migrarProteccionFalla([c4], [e4]);
assert(m4.proteccionFalla === "", `Sin ningún campo viejo -> "" (real: "${m4.proteccionFalla}")`);

// --- 5. Un circuito que YA tiene proteccionFalla (proyecto guardado post-migración) no se toca, aunque traiga también el campo viejo ---
const c5 = { id: "c5", nombre: "Ya migrado", proteccionFalla: "GFCI", proteccionAFCI: true };
const [m5] = migrarProteccionFalla([c5], []);
assert(m5.proteccionFalla === "GFCI", `proteccionFalla ya presente no se recalcula desde el campo viejo (real: ${m5.proteccionFalla})`);

// --- 6. Varios equipos del mismo circuito, solo UNO con GFCI -> igual consolida a "GFCI" ---
const c6 = { id: "c6", nombre: "Varios equipos" };
const equiposC6 = [
  { id: "e6a", circuitoId: "c6", proteccionGFCI: false },
  { id: "e6b", circuitoId: "c6", proteccionGFCI: true },
  { id: "e6c", circuitoId: "c6", proteccionGFCI: false },
];
const [m6] = migrarProteccionFalla([c6], equiposC6);
assert(m6.proteccionFalla === "GFCI", `Con al menos 1 equipo con GFCI entre varios -> "GFCI" (real: ${m6.proteccionFalla})`);

// --- 7. El GFCI de un equipo de OTRO circuito no debe filtrarse a este ---
const c7a = { id: "c7a", nombre: "Circuito A", proteccionAFCI: true };
const c7b = { id: "c7b", nombre: "Circuito B" };
const equiposMezclados = [
  { id: "e7a", circuitoId: "c7a", proteccionGFCI: false },
  { id: "e7b", circuitoId: "c7b", proteccionGFCI: true },
];
const [m7a, m7b] = migrarProteccionFalla([c7a, c7b], equiposMezclados);
assert(m7a.proteccionFalla === "AFCI", `Circuito A (solo AFCI propio, sin GFCI de equipos de OTRO circuito) -> "AFCI" (real: ${m7a.proteccionFalla})`);
assert(m7b.proteccionFalla === "GFCI", `Circuito B (GFCI de su propio equipo) -> "GFCI" (real: ${m7b.proteccionFalla})`);

console.log("\nTodas las pruebas completadas.");
