// Conductores físicos por segmento (fase/neutro/tierra, con color real
// de la normativa activa) — diagrama MULTIFILAR sobre el Plano
// existente (BACKLOG.md item 20, usuario 2026-12-20: "se representa el
// panel eléctrico... y de ahí como se conecta los circuitos con sus
// equipos"). Prueba a nivel ApplicationMediator: App.plano.conductoresPorSegmento.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

const nodos = [
  { id: "n1", punto: { x: 0, y: 0 } },
  { id: "n2", punto: { x: 3, y: 0 } },
  { id: "n3", punto: { x: 6, y: 0 } },
];

const circuitoMono = { id: "c1", nombre: "Tomas cocina", fases: "mono", distancia: 5, conductoresNeutro: 1, conductoresTierra: 1 };
const circuitoTri = { id: "c2", nombre: "Alimentador bomba", fases: "tri", distancia: 8, conductoresTierra: 1 };
const tablero1 = App.tablero.crear({ nombre: "TD-sub1", fases: "bi" });

const ruta1 = App.plano.crearRutaConductor(["n1", "n2"], nodos, "Ruta 1");
const ruta2 = App.plano.crearRutaConductor(["n2", "n3"], nodos, "Ruta 2");
const rutaSinVinculo = App.plano.crearRutaConductor(["n1", "n3"], nodos, "Ruta suelta");

const ruta1ConVinculos = App.plano.vincularRutaConductor(App.plano.vincularRutaConductor(ruta1, "c1", "circuito"), tablero1.id, "tablero");
const ruta2ConVinculo = App.plano.vincularRutaConductor(ruta2, "c2", "circuito");

const claveSegmento = (nodoAId, nodoBId) => [nodoAId, nodoBId].sort().join("|");

// --- 1. Circuito mono: 1 fase + 1 neutro + 1 tierra, colores NEC ---
const porSegmentoNEC = App.plano.conductoresPorSegmento({
  rutas: [ruta1ConVinculos, ruta2ConVinculo, rutaSinVinculo],
  circuitos: [circuitoMono, circuitoTri],
  tableros: [tablero1],
  normativaActiva: "NEC",
});

const clave1 = claveSegmento("n1", "n2");
const clave2 = claveSegmento("n2", "n3");
const conductoresTramo1 = porSegmentoNEC[clave1] ?? [];
// c1 (mono): 1 fase + 1 neutro + 1 tierra = 3. tablero1 (bi): 2 fases. Total 5.
assert(conductoresTramo1.length === 5, `Tramo 1 (c1 mono + tablero bi) trae 5 conductores (real: ${conductoresTramo1.length})`);
assert(conductoresTramo1.filter((c) => c.color === "Negro").length === 1 + 1, "Tramo 1: 1 fase de c1 (Negro, L1) + 1 fase de tablero1 (Negro, L1) = 2 'Negro'");
assert(conductoresTramo1.filter((c) => c.color === "Rojo").length === 1, "Tramo 1: la 2ª fase del tablero (bi) usa 'Rojo' (L2)");
assert(conductoresTramo1.some((c) => c.color === "Blanco"), "Tramo 1: el neutro cargado de c1 aparece como 'Blanco' (NEC 200.6)");
assert(conductoresTramo1.some((c) => c.color === "Verde"), "Tramo 1: la tierra cargada de c1 aparece como 'Verde' (NEC 250.119, 1ª opción)");

const conductoresTramo2 = porSegmentoNEC[clave2] ?? [];
// c2 (tri): 3 fases + 1 tierra (sin neutro cargado) = 4.
assert(conductoresTramo2.length === 4, `Tramo 2 (c2 trifásico, sin neutro cargado) trae 4 conductores (real: ${conductoresTramo2.length})`);
assert(conductoresTramo2.filter((c) => ["Negro", "Rojo", "Azul"].includes(c.color)).length === 3, "Tramo 2: las 3 fases de c2 son Negro/Rojo/Azul (L1/L2/L3 NEC)");
assert(!conductoresTramo2.some((c) => c.color === "Blanco"), "Tramo 2: c2 no tiene conductoresNeutro cargado -> no se inventa un neutro");

assert(porSegmentoNEC[claveSegmento("n1", "n3")] === undefined, "Ruta sin vínculos: su segmento no aparece en el mapa (no se dibuja nada ahí)");

// --- 2. Mismo circuito, normativa IEC_ES: colores distintos (todos exigidos por norma) ---
const porSegmentoIEC = App.plano.conductoresPorSegmento({
  rutas: [ruta1ConVinculos],
  circuitos: [circuitoMono],
  tableros: [tablero1],
  normativaActiva: "IEC_ES",
});
const tramo1IEC = porSegmentoIEC[clave1] ?? [];
assert(tramo1IEC.some((c) => c.color === "Marrón (L1)"), "Bajo IEC_ES, la fase de c1 usa 'Marrón (L1)' (IEC 60445), no 'Negro'");
assert(tramo1IEC.some((c) => c.color === "Azul"), "Bajo IEC_ES, el neutro de c1 usa 'Azul' (IEC 60445)");
assert(tramo1IEC.some((c) => c.color === "Verde con franja amarilla"), "Bajo IEC_ES, la tierra de c1 usa 'Verde con franja amarilla' (única opción IEC 60445)");

// --- 3. Sin rutas -> {} ---
assert(Object.keys(App.plano.conductoresPorSegmento({ rutas: [], circuitos: [circuitoMono], tableros: [], normativaActiva: "NEC" })).length === 0, "Sin rutas -> mapa vacío");

console.log("\nTodas las pruebas completadas.");
