// Bug real encontrado en auditoría (usuario, 2026-12-08, "sigamos con
// tablero/subtablero/alimentadores"): TableroMediator.
// calcularAlimentadorAgregado() ya bloqueaba correctamente cuando un
// TABLERO HIJO estaba incompleto ("hijoIncompleto"), pero un circuito
// PROPIO que no calculaba OK (sin equipos, distancia rota, ningún
// calibre cumple) se perdía en silencio — combinarResultadosCircuitos
// lo filtraba por su cuenta, así que el alimentador se dimensionaba
// IGNORANDO esa carga, sin avisar que el total ya no representa a
// todos los circuitos asignados a ese tablero. Mismo criterio "nunca
// sumar 0 y seguir como si no existiera" que ya se aplicaba para
// hijos, ahora también para circuitos propios.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

const NORM = "IEC_ES";

const tablero = App.tablero.crear({ nombre: "TD-incompleto", tensionAlimentacion: 400, fases: "tri", longitudAlimentador: 10, materialAlimentador: "cobre" });

const circuitoOk = { id: "c1", nombre: "Circuito con equipo", tableroId: tablero.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 10, temp: 30 };
const equipoOk = { id: "e1", circuitoId: "c1", nombre: "Carga", modoEntrada: "potencia", valor: 3000, cosPhi: 0.9, tipoEquipoNEC: "CARGA_GENERAL" };

// Circuito SIN equipos todavía -> calcularCircuito devuelve ok:false ("sin equipos asignados").
const circuitoRoto = { id: "c2", nombre: "Circuito sin equipos todavía", tableroId: tablero.id, tipo: "mixto", fases: "tri", material: "cobre", voltaje: 400, distancia: 10, temp: 30 };

const resultadoOk = App.motor.calcularCircuito(circuitoOk, [equipoOk], NORM);
const resultadoRoto = App.motor.calcularCircuito(circuitoRoto, [], NORM);
assert(resultadoOk.ok === true, "El circuito con equipo calcula OK");
assert(resultadoRoto.ok === false, "El circuito sin equipos NO calcula OK (esperado, es el caso de prueba)");

// --- 1. Con el circuito roto incluido: el alimentador debe BLOQUEARSE, no calcular con solo el circuito válido ---
const alimConRoto = App.tablero.calcularAlimentadorAgregado(tablero.id, {
  tableros: [tablero], circuitos: [circuitoOk, circuitoRoto], resultados: [resultadoOk, resultadoRoto], normativaId: NORM,
});
assert(alimConRoto.ok === false, "El alimentador NO calcula mientras un circuito propio no esté OK (antes se calculaba igual, ignorando esa carga)");
assert(/Circuito sin equipos todavía/.test(alimConRoto.motivo || ""), `El motivo menciona el circuito exacto que falta (real: '${alimConRoto.motivo}')`);

// --- 2. Arreglado el circuito (le agregamos un equipo): el alimentador YA calcula, con AMBOS circuitos sumados ---
const equipoRoto2 = { id: "e2", circuitoId: "c2", nombre: "Carga 2", modoEntrada: "potencia", valor: 3000, cosPhi: 0.9, tipoEquipoNEC: "CARGA_GENERAL" };
const resultadoArreglado = App.motor.calcularCircuito(circuitoRoto, [equipoRoto2], NORM);
assert(resultadoArreglado.ok === true, "Una vez con equipo, el circuito 'roto' calcula OK");

const alimArreglado = App.tablero.calcularAlimentadorAgregado(tablero.id, {
  tableros: [tablero], circuitos: [circuitoOk, circuitoRoto], resultados: [resultadoOk, resultadoArreglado], normativaId: NORM,
});
assert(alimArreglado.ok === true, "Con los 2 circuitos OK, el alimentador ya calcula");
assert(alimArreglado.cantidadCircuitos === 2, `cantidadCircuitos = 2 (los 2 circuitos, no solo 1) (real: ${alimArreglado.cantidadCircuitos})`);

// --- 3. Sanity: con un solo circuito OK desde el principio (sin ninguno roto), funciona igual que siempre ---
const alimSoloUno = App.tablero.calcularAlimentadorAgregado(tablero.id, {
  tableros: [tablero], circuitos: [circuitoOk], resultados: [resultadoOk], normativaId: NORM,
});
assert(alimSoloUno.ok === true && alimSoloUno.cantidadCircuitos === 1, "Sin ningún circuito roto de por medio, el alimentador calcula normal (sin regresión)");

console.log("\nTodas las pruebas completadas.");
