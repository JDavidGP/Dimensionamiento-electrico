// Conductores físicos por conexión del Diagrama unifilar (fase/neutro/
// tierra, con color real de la normativa activa) — diagrama MULTIFILAR
// REHECHO para reusar el MISMO grafo de Diagrama unifilar (BACKLOG.md
// item 20, usuario 2026-12-21: "el diagrama multifilar es similar que
// el unifilar solo que se ve la cantidad de conductores y cómo están
// conectado... no es necesario tener plano"). Prueba a nivel
// ApplicationMediator: App.diagrama.conductoresPorConexion.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

const circuitoMono = { id: "c1", nombre: "Tomas cocina", fases: "mono", conductoresNeutro: 1, conductoresTierra: 1 };
const circuitoTri = { id: "c2", nombre: "Alimentador bomba", fases: "tri", conductoresTierra: 1 };
const equipoSinCircuitoPropio = { id: "eq1", circuitoId: "c1" };
const tablero1 = App.tablero.crear({ nombre: "TD-sub1", fases: "bi" });

const nodoTablero = App.diagrama.crearNodo({ posicion: { x: 0, y: 0 }, tipo: "tablero_electrico", entidadId: tablero1.id, nombre: "TD-sub1" });
const nodoCircuitoMono = App.diagrama.crearNodo({ posicion: { x: 0, y: 100 }, tipo: "circuito", entidadId: "c1", nombre: "C1" });
const nodoCircuitoTri = App.diagrama.crearNodo({ posicion: { x: 0, y: 200 }, tipo: "circuito", entidadId: "c2", nombre: "C2" });
const nodoEquipo = App.diagrama.crearNodo({ posicion: { x: 0, y: 300 }, tipo: "contacto", entidadId: "eq1", nombre: "Toma" });
const nodoSuelto = App.diagrama.crearNodo({ posicion: { x: 200, y: 0 }, tipo: "rele", entidadId: null, nombre: "Relé suelto" });
const nodoSuelto2 = App.diagrama.crearNodo({ posicion: { x: 300, y: 0 }, tipo: "contactor", entidadId: null, nombre: "Contactor suelto" });

const conexionTableroMono = { id: "cx1", nodoOrigenId: nodoTablero.id, nodoDestinoId: nodoCircuitoMono.id, fases: "mono" };
const conexionTableroTri = { id: "cx2", nodoOrigenId: nodoTablero.id, nodoDestinoId: nodoCircuitoTri.id, fases: "mono" };
const conexionCircuitoEquipo = { id: "cx3", nodoOrigenId: nodoCircuitoMono.id, nodoDestinoId: nodoEquipo.id, fases: "mono" };
const conexionSuelta = { id: "cx4", nodoOrigenId: nodoSuelto.id, nodoDestinoId: nodoSuelto2.id, fases: "mono" };
const conexionTableroSolo = { id: "cx5", nodoOrigenId: nodoTablero.id, nodoDestinoId: nodoSuelto.id, fases: "tri" };

const nodosDiagrama = [nodoTablero, nodoCircuitoMono, nodoCircuitoTri, nodoEquipo, nodoSuelto, nodoSuelto2];
const circuitos = [circuitoMono, circuitoTri];
const equipos = [equipoSinCircuitoPropio];
const tableros = [tablero1];

// --- 1. Conexión tablero -> circuito MONO: resuelve por el CIRCUITO destino, no por conexion.fases ("mono" en ambos igual acá, pero confirma neutro/tierra) ---
const porConexionNEC = App.diagrama.conductoresPorConexion({
  conexionesDiagrama: [conexionTableroMono, conexionTableroTri, conexionCircuitoEquipo, conexionSuelta],
  nodosDiagrama,
  circuitos,
  equipos,
  tableros,
  normativaActiva: "NEC",
});

const cxMono = porConexionNEC["cx1"] ?? [];
assert(cxMono.length === 3, `Tablero->Circuito mono: 1 fase + 1 neutro + 1 tierra = 3 (real: ${cxMono.length})`);
assert(cxMono.some((c) => c.color === "Negro"), "Fase del circuito mono: Negro (L1, NEC)");
assert(cxMono.some((c) => c.color === "Blanco"), "Neutro del circuito mono (conductoresNeutro cargado): Blanco");
assert(cxMono.some((c) => c.color === "Verde"), "Tierra del circuito mono (conductoresTierra cargado): Verde");

const cxTri = porConexionNEC["cx2"] ?? [];
assert(cxTri.length === 4, `Tablero->Circuito trifásico: 3 fases + 1 tierra (sin neutro cargado) = 4 (real: ${cxTri.length})`);
assert(cxTri.filter((c) => ["Negro", "Rojo", "Azul"].includes(c.color)).length === 3, "Las 3 fases del circuito trifásico son Negro/Rojo/Azul");
assert(!cxTri.some((c) => c.color === "Blanco"), "Circuito trifásico sin conductoresNeutro cargado -> no se inventa un neutro");

const cxEquipo = porConexionNEC["cx3"] ?? [];
assert(cxEquipo.length === 3, `Circuito->Equipo: resuelve el circuito vía equipo.circuitoId, mismo resultado que el circuito mono (real: ${cxEquipo.length})`);

const cxSuelta = porConexionNEC["cx4"] ?? [];
assert(cxSuelta.length === 1 && cxSuelta[0].color === "Negro", "Conexión sin circuito/tablero en ningún extremo real -> cae a conexion.fases ('mono') para la fase, sin neutro/tierra");

// --- 2. Conexión directa tablero (solo fase, nunca neutro/tierra) ---
const porConexionTableroSolo = App.diagrama.conductoresPorConexion({
  conexionesDiagrama: [{ ...conexionTableroSolo, nodoDestinoId: nodoTablero.id, nodoOrigenId: nodoSuelto.id }],
  nodosDiagrama,
  circuitos: [],
  equipos: [],
  tableros,
  normativaActiva: "NEC",
});
const cxTableroSolo = porConexionTableroSolo["cx5"] ?? [];
assert(cxTableroSolo.length === 2, `Conexión resuelta solo por un TABLERO (bi): 2 fases, nunca neutro/tierra (real: ${cxTableroSolo.length})`);
assert(cxTableroSolo.every((c) => ["Negro", "Rojo"].includes(c.color)), "Las 2 fases del tablero bifásico son Negro/Rojo");

// --- 3. Normativa IEC_ES: colores distintos ---
const porConexionIEC = App.diagrama.conductoresPorConexion({
  conexionesDiagrama: [conexionTableroMono],
  nodosDiagrama,
  circuitos,
  equipos,
  tableros,
  normativaActiva: "IEC_ES",
});
const cxMonoIEC = porConexionIEC["cx1"] ?? [];
assert(cxMonoIEC.some((c) => c.color === "Marrón (L1)"), "Bajo IEC_ES, la fase es 'Marrón (L1)'");
assert(cxMonoIEC.some((c) => c.color === "Azul"), "Bajo IEC_ES, el neutro es 'Azul'");
assert(cxMonoIEC.some((c) => c.color === "Verde con franja amarilla"), "Bajo IEC_ES, la tierra es 'Verde con franja amarilla'");

// --- 4. Sin conexiones -> {} ---
assert(Object.keys(App.diagrama.conductoresPorConexion({ conexionesDiagrama: [], normativaActiva: "NEC" })).length === 0, "Sin conexiones -> mapa vacío");

console.log("\nTodas las pruebas completadas.");
