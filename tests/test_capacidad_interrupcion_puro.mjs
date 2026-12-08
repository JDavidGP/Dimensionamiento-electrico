// Capacidad de interrupción (Icu) vs. Icc — hueco encontrado en la
// auditoría de cortocircuito (usuario, 2026-12-08): la Icc ya se
// calculaba (TableroMediator.cortocircuitoDesdeTablero) pero
// verificarCapacidadInterrupcion (modules/motor/cortocircuito.ts)
// nunca se llamaba desde la app real — el aviso solo le pedía al
// instalador que lo verificara a mano. Ahora Tablero.
// capacidadInterrupcionIGAKA y Circuito.capacidadInterrupcionKA
// permiten la comparación real. Decisión del usuario: el dato vive en
// AMBOS lugares (el IGA del tablero es un dispositivo físico distinto
// de cada breaker de circuito), ambos comparados contra la MISMA Icc
// del tablero (todos ven la misma falla).
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. verificarCapacidadInterrupcion: la función pura en sí ---
const cumple = App.motor.verificarCapacidadInterrupcion(818, 1); // 1kA = 1000A > 818A
assert(cumple.cumple === true, "Icu (1kA=1000A) > Icc (818A) -> cumple");
assert(cumple.margen === 1000 - 818, `margen = capacidadA - iccA (real: ${cumple.margen})`);

const noCumple = App.motor.verificarCapacidadInterrupcion(818, 0.5); // 0.5kA = 500A < 818A
assert(noCumple.cumple === false, "Icu (0.5kA=500A) < Icc (818A) -> NO cumple");

const limite = App.motor.verificarCapacidadInterrupcion(1000, 1); // exactamente igual
assert(limite.cumple === true, "Icu == Icc exactos -> cumple (el límite es <=, no <)");

// --- 2. Tablero/Circuito: el campo normaliza igual que polosIGA/curvaDisparo (documental, "" = sin cargar, no se fuerza) ---
const tableroConIcu = App.tablero.crear({ nombre: "TD-icu", capacidadInterrupcionIGAKA: "10" });
assert(tableroConIcu.capacidadInterrupcionIGAKA === 10, `crearTablero normaliza capacidadInterrupcionIGAKA a número (real: ${tableroConIcu.capacidadInterrupcionIGAKA})`);
const tableroSinIcu = App.tablero.crear({ nombre: "TD-sin-icu" });
assert(tableroSinIcu.capacidadInterrupcionIGAKA === "", "Sin cargar, capacidadInterrupcionIGAKA queda en '' (no se fuerza un valor)");

// --- 3. Integración real: escenario de test_cortocircuito_descendente.mjs (TD1, Icc≈818A) ---
const transformador = App.origen.crearTransformador({
  nombre: "TR-500", fases: "tri", tensionPrimariaV: "13800", tensionSecundariaV: "400", capacidadKVA: "500", impedanciaPct: "4", tipoRefrigeracion: "aceite",
});
const tablero = App.tablero.crear({
  nombre: "TD1", tableroPadreId: transformador.id, tensionAlimentacion: 400, longitudAlimentador: 20, materialAlimentador: "cobre", fases: "tri",
  capacidadInterrupcionIGAKA: "10",
});
const circuitoBien = { id: "c1", nombre: "Circuito con Icu suficiente", tableroId: tablero.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 15, temp: 30, capacidadInterrupcionKA: 10 };
const circuitoMal = { id: "c2", nombre: "Circuito con Icu insuficiente", tableroId: tablero.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 15, temp: 30, capacidadInterrupcionKA: 0.5 };
const equipos = [
  { id: "e1", circuitoId: "c1", nombre: "Carga", modoEntrada: "potencia", valor: 5000, cosPhi: 0.9, tipoEquipoNEC: "CARGA_GENERAL" },
  { id: "e2", circuitoId: "c2", nombre: "Carga", modoEntrada: "potencia", valor: 5000, cosPhi: 0.9, tipoEquipoNEC: "CARGA_GENERAL" },
];
const resC1 = App.motor.calcularCircuito(circuitoBien, equipos.filter((e) => e.circuitoId === "c1"), "IEC_ES");
const resC2 = App.motor.calcularCircuito(circuitoMal, equipos.filter((e) => e.circuitoId === "c2"), "IEC_ES");
assert(resC1.ok && resC2.ok, "Los 2 circuitos de prueba dimensionan correctamente");

const resultado = App.tablero.cortocircuitoDesdeTablero(tablero.id, {
  tableros: [tablero], circuitos: [circuitoBien, circuitoMal], resultados: [resC1, resC2], normativaId: "IEC_ES", transformadores: [transformador], fuentesEnergia: [],
});
assert(resultado.aplica && resultado.ok, "Icc del tablero se calcula correctamente");
const iccKA = resultado.iccA / 1000;
assert(iccKA > 0.5 && iccKA < 10, `Icc real (real: ${iccKA.toFixed(2)}kA) queda ENTRE los 2 Icu de prueba (0.5kA y 10kA) — necesario para que el escenario distinga cumple/no cumple`);

const chequeoIGA = App.motor.verificarCapacidadInterrupcion(resultado.iccA, Number(tablero.capacidadInterrupcionIGAKA));
assert(chequeoIGA.cumple === true, `IGA con Icu=10kA cumple contra la Icc real (${iccKA.toFixed(2)}kA)`);

const chequeoC1 = App.motor.verificarCapacidadInterrupcion(resultado.iccA, Number(circuitoBien.capacidadInterrupcionKA));
assert(chequeoC1.cumple === true, "Circuito con Icu=10kA cumple");
const chequeoC2 = App.motor.verificarCapacidadInterrupcion(resultado.iccA, Number(circuitoMal.capacidadInterrupcionKA));
assert(chequeoC2.cumple === false, `Circuito con Icu=0.5kA NO cumple contra la Icc real (${iccKA.toFixed(2)}kA)`);

console.log("\nTodas las pruebas completadas.");
