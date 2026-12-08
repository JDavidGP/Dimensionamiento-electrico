// Vínculo de una ruta de conductor a uno o varios circuitos/tableros +
// autocompletar distancia — usuario, 2026-11-22, "sigamos con la
// autocompletar distancia desde el plano"; generalizado a VARIOS
// vínculos por ruta (usuario, 2026-12-08, BACKLOG.md item 6 Parte A:
// varios circuitos que comparten físicamente el mismo tramo de ducto).
// Prueba a nivel ApplicationMediator: vincularRutaConductor,
// desvincularRutaConductor, candidatosEntidadRuta (exclusión SOLO de lo
// ya vinculado a la MISMA ruta), resolverEntidadesRuta.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

const circuito1 = { id: "c1", nombre: "Tomas cocina", distancia: 5 };
const circuito2 = { id: "c2", nombre: "Iluminación sala", distancia: 8 };
const tablero1 = App.tablero.crear({ nombre: "TD-sub1" });

// --- 1. crearRutaConductor: vinculos arranca en [] ---
const nodos = [
  { id: "n1", punto: { x: 0, y: 0 } },
  { id: "n2", punto: { x: 3, y: 4 } },
];
const ruta = App.plano.crearRutaConductor(["n1", "n2"], nodos, "Ruta test");
assert(Array.isArray(ruta.vinculos) && ruta.vinculos.length === 0, "Ruta recién creada: sin vínculos ([])");
assert(Math.abs(ruta.longitudM - 5) < 1e-9, "Longitud 3-4-5 = 5m (sanity check)");

// --- 2. vincularRutaConductor / desvincularRutaConductor ---
const rutaVinculada = App.plano.vincularRutaConductor(ruta, "c1", "circuito");
assert(rutaVinculada.vinculos.length === 1 && rutaVinculada.vinculos[0].entidadId === "c1" && rutaVinculada.vinculos[0].entidadTipo === "circuito", "vincularRutaConductor agrega el vínculo");
assert(ruta.vinculos.length === 0, "vincularRutaConductor NO muta la ruta original");

const rutaConDosVinculos = App.plano.vincularRutaConductor(rutaVinculada, "c2", "circuito");
assert(rutaConDosVinculos.vinculos.length === 2, "Se puede vincular UN SEGUNDO circuito a la MISMA ruta (tramo compartido)");

const rutaSinDuplicar = App.plano.vincularRutaConductor(rutaConDosVinculos, "c1", "circuito");
assert(rutaSinDuplicar.vinculos.length === 2, "Vincular un id YA vinculado a esa ruta no lo duplica");

const rutaDesvinculada = App.plano.desvincularRutaConductor(rutaConDosVinculos, "c1");
assert(rutaDesvinculada.vinculos.length === 1 && rutaDesvinculada.vinculos[0].entidadId === "c2", "desvincularRutaConductor quita SOLO ese vínculo, el otro queda");

// --- 3. candidatosEntidadRuta: excluye SOLO lo ya vinculado a la PROPIA ruta, no globalmente ---
const ruta2 = App.plano.crearRutaConductor(["n1", "n2"], nodos, "Ruta 2");
const rutaVinculadaAC1 = App.plano.vincularRutaConductor(ruta, "c1", "circuito");
const listaRutas = [rutaVinculadaAC1, ruta2];

const candidatosParaRuta2 = App.plano.candidatosEntidadRuta({ circuitos: [circuito1, circuito2], tableros: [tablero1], rutas: listaRutas, rutaId: ruta2.id });
assert(candidatosParaRuta2.circuitos.length === 2, "Ruta2 (sin vínculos propios) ve TODOS los circuitos como candidatos, incluido c1 (ya no hay exclusión global)");
assert(candidatosParaRuta2.tableros.length === 1 && candidatosParaRuta2.tableros[0].id === tablero1.id, "Ruta2: el tablero también es candidato");

// La ruta YA vinculada a c1 NO vuelve a ofrecer c1 (evita duplicar el mismo vínculo), pero sí c2.
const candidatosParaRuta1 = App.plano.candidatosEntidadRuta({ circuitos: [circuito1, circuito2], tableros: [tablero1], rutas: listaRutas, rutaId: rutaVinculadaAC1.id });
assert(!candidatosParaRuta1.circuitos.some((c) => c.id === "c1"), "La propia ruta vinculada a c1 NO lo vuelve a listar como candidato (ya está)");
assert(candidatosParaRuta1.circuitos.some((c) => c.id === "c2"), "Pero sí puede agregar c2 a la MISMA ruta (tramo compartido)");

// --- 4. resolverEntidadesRuta ---
const entidadesResueltas = App.plano.resolverEntidadesRuta(rutaConDosVinculos, { circuitos: [circuito1, circuito2], tableros: [tablero1] });
assert(entidadesResueltas.length === 2 && entidadesResueltas.map((e) => e.id).sort().join(",") === "c1,c2", `resolverEntidadesRuta devuelve AMBOS circuitos vinculados (real: ${entidadesResueltas.map((e) => e.id)})`);

const rutaVinculadaATablero = App.plano.vincularRutaConductor(ruta2, tablero1.id, "tablero");
const entidadTableroResuelta = App.plano.resolverEntidadesRuta(rutaVinculadaATablero, { circuitos: [circuito1, circuito2], tableros: [tablero1] });
assert(entidadTableroResuelta.length === 1 && entidadTableroResuelta[0].id === tablero1.id, "resolverEntidadesRuta devuelve el tablero vinculado cuando entidadTipo='tablero'");

const rutaSinVinculo = App.plano.crearRutaConductor(["n1", "n2"], nodos);
assert(App.plano.resolverEntidadesRuta(rutaSinVinculo, { circuitos: [circuito1], tableros: [tablero1] }).length === 0, "Sin vínculos -> resolverEntidadesRuta devuelve []");

// Un vínculo a una entidad que ya no existe (fue borrada) se omite en silencio, el resto se resuelve igual.
const rutaConVinculoMuerto = App.plano.vincularRutaConductor(rutaVinculada, "id-inexistente", "circuito");
const resueltasConMuerto = App.plano.resolverEntidadesRuta(rutaConVinculoMuerto, { circuitos: [circuito1], tableros: [] });
assert(resueltasConMuerto.length === 1 && resueltasConMuerto[0].id === "c1", "Vínculo a un id que ya no existe se omite (no revienta); el vínculo vivo sigue resolviendo");

console.log("\nTodas las pruebas completadas.");
