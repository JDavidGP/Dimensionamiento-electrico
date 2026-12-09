// Conductor de protección (tierra) por circuito — hueco encontrado en
// la auditoría de "puesta a tierra" (usuario, 2026-12-08): el Circuito
// nunca calculaba ni mostraba este dato. ITC-BT-19 §2.3, Tabla 2 (texto
// oficial leído directo del BOE, edición consolidada actualizada a
// 3-sep-2025): S≤16→S, 16<S≤35→16, S>35→S/2.
//
// NEC/CIEN (2026-12-09): Tabla 250.122, por amperaje del breaker (no por
// sección de fase) — verificada contra 2 rondas independientes de
// búsqueda web cruzada (el docx que el usuario subió como referencia
// tenía errores reales en varias filas, ver comentario en nec.ts). CIEN
// la hereda automáticamente por el spread `{...NEC}` (cien.ts).
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. La función de la norma en sí, las 3 bandas de la Tabla 2 ---
const IEC_ES = App.normativa.obtener("IEC_ES");
assert(typeof IEC_ES.seccionConductorProteccion === "function", "IEC_ES define seccionConductorProteccion");

assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 2.5 }).areaMm2 === 2.5, "S=2.5mm² (≤16): protección = misma sección (2.5)");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 10 }).areaMm2 === 10, "S=10mm² (≤16): protección = misma sección (10)");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 16 }).areaMm2 === 16, "S=16mm² (límite exacto de la primera banda): protección = 16");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 25 }).areaMm2 === 16, "S=25mm² (16<S≤35): protección = 16 fijo, no la misma sección");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 35 }).areaMm2 === 16, "S=35mm² (límite exacto de la segunda banda): protección = 16");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 50 }).areaMm2 === 25, "S=50mm² (>35): protección = S/2 = 25 (banda no alcanzable con el catálogo actual, pero la fórmula es correcta)");
assert(IEC_ES.seccionConductorProteccion({ seccionFaseMm2: 70 }).areaMm2 === 35, "S=70mm² (>35): protección = S/2 = 35");

// --- NEC/CIEN: Tabla 250.122, por amperaje del breaker (no por sección) ---
const NEC = App.normativa.obtener("NEC");
const CIEN = App.normativa.obtener("CIEN");
assert(typeof NEC.seccionConductorProteccion === "function", "NEC define seccionConductorProteccion (Tabla 250.122)");
assert(typeof CIEN.seccionConductorProteccion === "function", "CIEN la hereda automáticamente (spread de NEC)");

assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 15, material: "cobre" }).seccion === "14", "Breaker 15A, cobre: EGC = 14 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 15, material: "aluminio" }).seccion === "12", "Breaker 15A, aluminio: EGC = 12 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 20, material: "cobre" }).seccion === "12", "Breaker 20A, cobre: EGC = 12 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 25, material: "cobre" }).seccion === "10", "Breaker 25A (entre filas): usa la fila 30A hacia arriba → EGC = 10 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 60, material: "cobre" }).seccion === "10", "Breaker 60A, cobre: EGC = 10 AWG (fila 60 = misma que 30/40)");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 100, material: "cobre" }).seccion === "8", "Breaker 100A, cobre: EGC = 8 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 100, material: "aluminio" }).seccion === "6", "Breaker 100A, aluminio: EGC = 6 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 200, material: "cobre" }).seccion === "6", "Breaker 200A, cobre: EGC = 6 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 200, material: "aluminio" }).seccion === "4", "Breaker 200A, aluminio: EGC = 4 AWG");
assert(NEC.seccionConductorProteccion({ seccionFaseMm2: 0 }) === null, "Sin breakerA: no se inventa un valor, queda en null");
assert(CIEN.seccionConductorProteccion({ seccionFaseMm2: 0, breakerA: 100, material: "cobre" }).seccion === "8", "CIEN reproduce el mismo resultado que NEC para el mismo breaker (heredado)");

// --- 2. Integración real: calcularCircuito/calcularTodos lo expone en el resultado ---
const circuitoChico = { id: "c1", nombre: "Tomas cocina", tipo: "mixto", fases: "mono", material: "cobre", voltaje: 230, distancia: 10, temp: 30 };
const equiposChico = [{ id: "e1", circuitoId: "c1", nombre: "Tomacorriente", modoEntrada: "potencia", valor: 1500, cosPhi: 1, tipoEquipoNEC: "CARGA_GENERAL" }];

const resultadoIEC = App.motor.calcularCircuito(circuitoChico, equiposChico, "IEC_ES");
assert(resultadoIEC.ok, "El circuito de prueba dimensiona correctamente bajo IEC_ES");
assert(resultadoIEC.seccionProteccion != null, `calcularCircuito expone seccionProteccion bajo IEC_ES (real: ${resultadoIEC.seccionProteccion})`);
assert(resultadoIEC.areaMm2Proteccion === resultadoIEC.areaMm2, `Circuito chico (fase ≤16mm², real: ${resultadoIEC.areaMm2}): protección = misma sección que la fase (real: ${resultadoIEC.areaMm2Proteccion})`);

const resultadoNEC = App.motor.calcularCircuito({ ...circuitoChico, voltaje: 120, material: "cobre" }, equiposChico, "NEC");
assert(resultadoNEC.ok, "El mismo circuito dimensiona bajo NEC también");
assert(resultadoNEC.seccionProteccion === "14", `Circuito chico bajo NEC (12.5A de diseño → breaker 15A): protección = 14 AWG (real: ${resultadoNEC.seccionProteccion})`);
assert(resultadoNEC.areaMm2Proteccion === 2.08, `areaMm2Proteccion coherente con 14 AWG (real: ${resultadoNEC.areaMm2Proteccion})`);

const todosIEC = App.motor.calcularTodos([circuitoChico], equiposChico, "IEC_ES");
assert(todosIEC[0]?.seccionProteccion === resultadoIEC.seccionProteccion, "calcularTodos también expone seccionProteccion, igual que calcularCircuito individual");

console.log("\nTodas las pruebas completadas.");
