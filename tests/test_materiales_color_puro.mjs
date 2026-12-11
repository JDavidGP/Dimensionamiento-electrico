// Materiales — conductores por color y calibre (usuario, 2026-12-10/11):
// hueco encontrado en "Materiales — metros de conductor por calibre"
// (2026-11-26): esa sección suma la distancia UNA SOLA VEZ por
// circuito, sin multiplicar por fase/neutro/tierra reales. Esta ronda
// agrega el conteo real + el color por normativa, verificado antes de
// escribir nada (nunca inventar una cita normativa):
//   - NEC/CIEN: solo neutro (200.6) y tierra (250.119) son EXIGENCIA
//     del código — la fase (negro/rojo/azul) es CONVENCIÓN habitual.
//   - IEC/REBT: todo el esquema (IEC 60445) es exigencia del código.
// Prueba la capa PURA: cantidadFasesDe/sugerirConductoresRol
// (modules/motor/cantidadConductores.ts) + resumenMaterialesPorColor
// (vía App.documento.memoriaTecnica, igual que test_memoria_tecnica.mjs).
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. cantidadFasesDe: estructural, nunca ambiguo ---
assert(App.motor.cantidadFasesDe("mono") === 1, "mono -> 1 fase");
assert(App.motor.cantidadFasesDe("bi") === 2, "bi -> 2 fases");
assert(App.motor.cantidadFasesDe("tri") === 3, "tri -> 3 fases");

// --- 2. sugerirConductoresRol: sugerencia editable, criterio documentado ---
assert(JSON.stringify(App.motor.sugerirConductoresRol("mono", "NEC", false, true)) === JSON.stringify({ neutro: 1, tierra: 1 }), "mono NEC -> neutro:1, tierra:1 (siempre lleva neutro)");
assert(JSON.stringify(App.motor.sugerirConductoresRol("bi", "NEC", false, true)) === JSON.stringify({ neutro: 0, tierra: 1 }), "bi NEC -> neutro:0 (240V puro, sin neutro por defecto), tierra:1");
assert(JSON.stringify(App.motor.sugerirConductoresRol("tri", "NEC", false, true)) === JSON.stringify({ neutro: 0, tierra: 1 }), "tri NEC sin carga no lineal mayoritaria -> neutro:0");
assert(JSON.stringify(App.motor.sugerirConductoresRol("tri", "NEC", true, true)) === JSON.stringify({ neutro: 1, tierra: 1 }), "tri NEC CON carga no lineal mayoritaria -> neutro:1 (mismo criterio que conductoresPortadoresCorriente)");
assert(JSON.stringify(App.motor.sugerirConductoresRol("tri", "IEC", false, true)) === JSON.stringify({ neutro: 1, tierra: 1 }), "tri IEC/REBT -> neutro:1 por defecto (instalación trifásica europea típica deriva 230V del neutro)");
assert(JSON.stringify(App.motor.sugerirConductoresRol("mono", "NEC", false, false)) === JSON.stringify({ neutro: 1, tierra: 0 }), "tieneSeccionProteccion=false -> tierra:0, nunca inventado");

const { CIRCUITO_VACIO, EQUIPO_VACIO } = App.data.tablas.plantillas();

function circuitoCalculado(normativaId, fases, conductoresNeutro, conductoresTierra, distancia = "10") {
  const circuito = App.validacion.formularioACircuito(
    { ...CIRCUITO_VACIO, nombre: `Circuito ${fases}`, fases, voltaje: String(normativaId === "IEC_ES" ? (fases === "tri" ? 400 : 230) : fases === "tri" ? 208 : fases === "bi" ? 240 : 120), distancia, conductoresNeutro: String(conductoresNeutro), conductoresTierra: String(conductoresTierra) },
    null
  );
  const equipo = App.validacion.formularioAEquipo({ ...EQUIPO_VACIO, nombre: "Carga", valor: "500" }, circuito.id, null);
  return { circuito, equipo };
}

// --- 3. Circuito mono bajo NEC: fase (convención) + neutro (exigido) + tierra (exigido), cada uno con sus metros reales ---
const { circuito: cMono, equipo: eMono } = circuitoCalculado("NEC", "mono", 1, 1, "10");
const resultadosMono = App.motor.calcularTodos([cMono], [eMono], "NEC");
const informeMono = App.documento.memoriaTecnica({
  proyecto: { nombre: "Prueba mono" },
  normativaActiva: "NEC",
  circuitos: [cMono],
  equipos: [eMono],
  resultados: resultadosMono,
  tableros: [],
});
const fasesMono = informeMono.materialesColor.filter((m) => m.rol === "fase");
const neutroMono = informeMono.materialesColor.find((m) => m.rol === "neutro");
const tierraMono = informeMono.materialesColor.find((m) => m.rol === "tierra");
assert(fasesMono.length === 1 && fasesMono[0].color === "Negro" && fasesMono[0].exigidoPorNorma === false, `mono NEC -> 1 sola fase, "Negro", marcada como convención (real: ${JSON.stringify(fasesMono)})`);
assert(Math.abs(fasesMono[0].metrosTotal - 10) < 0.01, "La fase suma los 10m reales del circuito");
assert(neutroMono && neutroMono.color === "Blanco" && neutroMono.exigidoPorNorma === true, `mono NEC -> neutro "Blanco", exigido por norma (real: ${JSON.stringify(neutroMono)})`);
assert(Math.abs(neutroMono.metrosTotal - 10) < 0.01, "El neutro suma los 10m (1 conductor de neutro declarado)");
assert(tierraMono && tierraMono.exigidoPorNorma === true, `mono NEC -> tierra exigida por norma (real: ${JSON.stringify(tierraMono)})`);
assert(informeMono.coloresConductorNota && informeMono.coloresConductorNota.includes("NEC"), "La nota cita NEC 200.6/250.119");

// --- 4. Circuito trifásico bajo IEC_ES: 3 fases DISTINTAS (marrón/negro/gris), cada una exigida por norma ---
const { circuito: cTri, equipo: eTri } = circuitoCalculado("IEC_ES", "tri", 1, 1, "20");
const resultadosTri = App.motor.calcularTodos([cTri], [eTri], "IEC_ES");
const informeTri = App.documento.memoriaTecnica({
  proyecto: { nombre: "Prueba tri" },
  normativaActiva: "IEC_ES",
  circuitos: [cTri],
  equipos: [eTri],
  resultados: resultadosTri,
  tableros: [],
});
const fasesTri = informeTri.materialesColor.filter((m) => m.rol === "fase").sort((a, b) => a.indiceFase - b.indiceFase);
assert(fasesTri.length === 3, `tri IEC_ES -> 3 filas de fase, una por L1/L2/L3 (real: ${fasesTri.length})`);
assert(fasesTri[0].color.includes("Marrón") && fasesTri[1].color.includes("Negro") && fasesTri[2].color.includes("Gris"), `Colores L1/L2/L3 = Marrón/Negro/Gris, IEC 60445 (real: ${fasesTri.map((f) => f.color).join(", ")})`);
assert(fasesTri.every((f) => f.exigidoPorNorma === true), "Bajo IEC/REBT, el color de fase SÍ es exigido por norma (a diferencia de NEC)");
const neutroTri = informeTri.materialesColor.find((m) => m.rol === "neutro");
assert(neutroTri && neutroTri.color === "Azul", `tri IEC_ES -> neutro "Azul" (real: ${JSON.stringify(neutroTri)})`);

// --- 5. Circuito SIN conductoresNeutro/Tierra declarado (anterior a este campo) -> sigue apareciendo en FASE (estructural), pero SIN filas de neutro/tierra (nunca inventadas) ---
const cViejo = App.validacion.formularioACircuito({ ...CIRCUITO_VACIO, nombre: "Circuito viejo", fases: "mono", voltaje: "120", distancia: "15" }, null);
delete cViejo.conductoresNeutro;
delete cViejo.conductoresTierra;
const eViejo = App.validacion.formularioAEquipo({ ...EQUIPO_VACIO, nombre: "Carga", valor: "300" }, cViejo.id, null);
const resultadosViejo = App.motor.calcularTodos([cViejo], [eViejo], "NEC");
const informeViejo = App.documento.memoriaTecnica({
  proyecto: { nombre: "Prueba viejo" },
  normativaActiva: "NEC",
  circuitos: [cViejo],
  equipos: [eViejo],
  resultados: resultadosViejo,
  tableros: [],
});
assert(informeViejo.materialesColor.some((m) => m.rol === "fase"), "Circuito sin conductoresNeutro/Tierra -> SÍ aparece su fase (dato estructural, no inventado)");
assert(!informeViejo.materialesColor.some((m) => m.rol === "neutro" || m.rol === "tierra"), "...pero NUNCA aparece neutro/tierra sin que el circuito lo haya declarado — no se inventa un conteo");

console.log("\nTodas las pruebas completadas.");
