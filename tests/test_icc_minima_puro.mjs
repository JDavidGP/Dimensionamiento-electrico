// Icc MÍNIMA en el extremo de un circuito — BACKLOG item 13, hallazgo 2
// (encontrado en la auditoría de cortocircuito del 2026-12-08, pospuesto
// esa vez por decisión del usuario, resuelto el 2026-12-09). A diferencia
// de la Icc en la BARRA del tablero (caso MÁXIMO, c=1.0, ya resuelto —
// ver test_capacidad_interrupcion_puro.mjs), esto encadena ADEMÁS la
// impedancia PROPIA de un circuito hasta su punto más lejano (caso
// MÍNIMO, c≈0.95, IEC 60909) y compara contra el disparo magnético
// GARANTIZADO de la curva declarada (B/C/D, IEC 60898-1) — decisión del
// usuario vía AskUserQuestion: usar el multiplicador de la curva, no solo
// mostrar el número.
//
// Multiplicadores verificados (límite SUPERIOR de cada rango, no el
// inferior — ver comentario de MULTIPLICADOR_DISPARO_MAGNETICO en
// cortocircuito.ts): B=5×In, C=10×In, D=20×In.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. verificarDisparoMinimo: la función pura en sí, las 3 curvas + el límite exacto ---
const okB = App.motor.verificarDisparoMinimo(1000, "B", 100); // requerida = 5*100 = 500
assert(okB.corrienteDisparoRequeridaA === 500, `Curva B, breaker 100A: requerida = 5×100 = 500A (real: ${okB.corrienteDisparoRequeridaA})`);
assert(okB.cumple === true, "Icc mínima 1000A >= 500A requeridos (B) -> cumple");

const noB = App.motor.verificarDisparoMinimo(400, "B", 100);
assert(noB.cumple === false, "Icc mínima 400A < 500A requeridos (B) -> NO cumple");

const okC = App.motor.verificarDisparoMinimo(1000, "C", 100); // requerida = 10*100 = 1000, límite exacto
assert(okC.corrienteDisparoRequeridaA === 1000, `Curva C, breaker 100A: requerida = 10×100 = 1000A (real: ${okC.corrienteDisparoRequeridaA})`);
assert(okC.cumple === true, "Icc mínima == requerida exacta (C) -> cumple (el límite es >=, no >)");

const noC = App.motor.verificarDisparoMinimo(999, "C", 100);
assert(noC.cumple === false, "Icc mínima 999A < 1000A requeridos (C) -> NO cumple, 1A de diferencia");

const okD = App.motor.verificarDisparoMinimo(2000, "D", 100); // requerida = 20*100 = 2000
assert(okD.corrienteDisparoRequeridaA === 2000, `Curva D, breaker 100A: requerida = 20×100 = 2000A (real: ${okD.corrienteDisparoRequeridaA})`);
assert(okD.cumple === true, "Icc mínima == requerida exacta (D) -> cumple");

// --- 2. Integración real: mismo escenario base que test_capacidad_interrupcion_puro.mjs (TR-500, TD1) ---
const transformador = App.origen.crearTransformador({
  nombre: "TR-500", fases: "tri", tensionPrimariaV: "13800", tensionSecundariaV: "400", capacidadKVA: "500", impedanciaPct: "4", tipoRefrigeracion: "aceite",
});
const tablero = App.tablero.crear({
  nombre: "TD1", tableroPadreId: transformador.id, tensionAlimentacion: 400, longitudAlimentador: 20, materialAlimentador: "cobre", fases: "tri",
});
const circuitoSinCurva = { id: "c1", nombre: "Circuito sin curva declarada", tableroId: tablero.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 15, temp: 30, curvaDisparo: "" };
const equipos = [{ id: "e1", circuitoId: "c1", nombre: "Carga", modoEntrada: "potencia", valor: 5000, cosPhi: 0.9, tipoEquipoNEC: "CARGA_GENERAL" }];
const resC1 = App.motor.calcularCircuito(circuitoSinCurva, equipos, "IEC_ES");
assert(resC1.ok, "El circuito de prueba dimensiona correctamente");

// 2a. Sin curva declarada: se expone igual la Icc mínima, pero sin comparar (no se inventa una curva)
const rSinCurva = App.tablero.iccMinimaCircuito("c1", { tableros: [tablero], circuitos: [circuitoSinCurva], resultados: [resC1], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [] });
assert(rSinCurva.aplica === true && rSinCurva.ok === true, "iccMinimaCircuito aplica y calcula OK para este circuito");
assert(rSinCurva.iccMinA > 0, `Icc mínima calculada y positiva (real: ${rSinCurva.iccMinA.toFixed(1)}A)`);
assert(rSinCurva.cumple === null && rSinCurva.corrienteDisparoRequeridaA === null, "Sin curva declarada: cumple/corrienteDisparoRequeridaA quedan en null, no se inventa una curva");

// 2b. La Icc MÍNIMA (extremo del circuito, c≈0.95) debe ser SIEMPRE menor que la Icc MÁXIMA en la barra (c=1.0, sin el tramo propio del circuito) — relación física que debe sostenerse siempre, cualquiera sea el escenario numérico exacto
const busbarMax = App.tablero.cortocircuitoDesdeTablero(tablero.id, { tableros: [tablero], circuitos: [circuitoSinCurva], resultados: [resC1], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [] });
assert(busbarMax.aplica && busbarMax.ok, "Icc máxima en la barra se calcula correctamente (mismo escenario)");
assert(rSinCurva.iccMinA < busbarMax.iccA, `Icc mínima en el extremo del circuito (${rSinCurva.iccMinA.toFixed(1)}A) < Icc máxima en la barra (${busbarMax.iccA.toFixed(1)}A) — menor factor c + impedancia propia del circuito sumada`);

// 2c. Con curva declarada: corrienteDisparoRequeridaA = multiplicador × breaker, y cumple es coherente con esa comparación — curva D (20×) exige 4× más que curva B (5×), misma Icc mínima y breaker en ambos casos (la curva no cambia la física, solo el umbral)
const circuitoCurvaB = { ...circuitoSinCurva, curvaDisparo: "B" };
const circuitoCurvaD = { ...circuitoSinCurva, curvaDisparo: "D" };
const rCurvaB = App.tablero.iccMinimaCircuito("c1", { tableros: [tablero], circuitos: [circuitoCurvaB], resultados: [resC1], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [] });
const rCurvaD = App.tablero.iccMinimaCircuito("c1", { tableros: [tablero], circuitos: [circuitoCurvaD], resultados: [resC1], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [] });
assert(rCurvaB.aplica && rCurvaB.ok && rCurvaD.aplica && rCurvaD.ok, "Ambas variantes (curva B y D) calculan OK");
assert(rCurvaB.iccMinA === rCurvaD.iccMinA && rCurvaB.breakerA === rCurvaD.breakerA, "La curva declarada NO cambia la física (misma Icc mínima, mismo breaker) — solo el umbral de comparación");
assert(rCurvaB.corrienteDisparoRequeridaA === 5 * rCurvaB.breakerA, `Curva B: requerida = 5×breaker (real: ${rCurvaB.corrienteDisparoRequeridaA}, breaker: ${rCurvaB.breakerA})`);
assert(rCurvaD.corrienteDisparoRequeridaA === 20 * rCurvaD.breakerA, `Curva D: requerida = 20×breaker (real: ${rCurvaD.corrienteDisparoRequeridaA}, breaker: ${rCurvaD.breakerA})`);
assert(rCurvaD.corrienteDisparoRequeridaA === 4 * rCurvaB.corrienteDisparoRequeridaA, "Curva D exige exactamente 4× lo que exige curva B (20/5) para el mismo breaker");
assert(rCurvaB.cumple === (rCurvaB.iccMinA >= rCurvaB.corrienteDisparoRequeridaA), "cumple (curva B) coherente con Icc mínima vs. requerida");
assert(rCurvaD.cumple === (rCurvaD.iccMinA >= rCurvaD.corrienteDisparoRequeridaA), "cumple (curva D) coherente con Icc mínima vs. requerida");

// 2d. Gateado a IEC (2026-12-09): bajo NEC/CIEN, aunque el circuito tenga curva declarada, NO se compara — los
// multiplicadores B=5/C=10/D=20×In son IEC 60898, no verificados para breakers NEC/CIEN (que ni siquiera suelen
// llevar curva). iccMinA (física pura) sigue calculándose igual.
const resC1NEC = App.motor.calcularCircuito({ ...circuitoCurvaD, voltaje: 480 }, equipos, "NEC");
assert(resC1NEC.ok, "El mismo circuito dimensiona bajo NEC también");
const rCurvaDNEC = App.tablero.iccMinimaCircuito("c1", { tableros: [tablero], circuitos: [{ ...circuitoCurvaD, voltaje: 480 }], resultados: [resC1NEC], normativaId: "NEC", transformadores: [transformador], fuentesEnergia: [] });
assert(rCurvaDNEC.aplica === true && rCurvaDNEC.ok === true, "iccMinimaCircuito aplica y calcula OK bajo NEC también");
assert(rCurvaDNEC.iccMinA > 0, `Icc mínima se calcula igual bajo NEC (real: ${rCurvaDNEC.iccMinA.toFixed(1)}A)`);
assert(rCurvaDNEC.cumple === null && rCurvaDNEC.corrienteDisparoRequeridaA === null, "Bajo NEC, aunque el circuito declaró curva D, cumple/corrienteDisparoRequeridaA quedan en null (multiplicadores IEC no verificados para NEC/CIEN)");

// --- 3. No aplica: cuando la cadena NO termina en un transformador propio (acometida/sin origen) ---
const tableroSinTrafo = App.tablero.crear({ nombre: "TD-sin-origen", fases: "tri" });
const circuitoSinTrafo = { id: "c2", nombre: "Circuito sin transformador propio aguas arriba", tableroId: tableroSinTrafo.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 10, temp: 30 };
const rSinTrafo = App.tablero.iccMinimaCircuito("c2", { tableros: [tableroSinTrafo], circuitos: [circuitoSinTrafo], resultados: [], normativaId: "IEC_ES", transformadores: [], fuentesEnergia: [] });
assert(rSinTrafo.aplica === false, "Sin transformador propio aguas arriba: aplica=false, no se inventa un dato de impedancia de fuente");

// --- 4. No aplica: circuito que no existe ---
const rInexistente = App.tablero.iccMinimaCircuito("no-existe", { tableros: [tablero], circuitos: [circuitoSinCurva], resultados: [resC1], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [] });
assert(rInexistente.aplica === false, "Circuito inexistente: aplica=false");

console.log("\nTodas las pruebas completadas.");
