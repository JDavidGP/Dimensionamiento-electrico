// "Colocar equipo" filtrado a lo que un electricista de verdad ubica
// en planta — usuario, 2026-11-27: "ya definimos que lo necesario para
// un electricista es saber tablero o tableros eléctricos, puesta
// tierra que se me olvidó, caja de empalme, toma corriente y los
// puntos de luz con sus interruptores" + motores/carga especial
// confirmados aparte. Prueba la capa PURA:
// componentesPorCategoriaPlano (bibliotecaComponentes.js).
import {
  CATALOGO_COMPONENTES,
  obtenerComponente,
  componentesPorCategoria,
  componentesPorCategoriaDiagrama,
  componentesPorCategoriaPlano,
} from "../src/shared/data/bibliotecaComponentes.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

function idsDe(mapaPorCategoria) {
  return Object.values(mapaPorCategoria).flat().map((c) => c.id);
}

const idsPlano = idsDe(componentesPorCategoriaPlano());

// --- 1. Los 12 tipos esenciales (+ extras ya acordados) están todos ---
// "circuito" (PIA) y "diferencial" (ID) mudados al Diagrama unifilar
// (usuario, 2026-12-03: "ahí tiene más provecho esos símbolos") — ya
// NO están acá, ver sección 2/7 más abajo.
const ESENCIALES = [
  "tablero_electrico",
  "puesta_tierra",
  "caja_empalme",
  "fuente_agua",
  "contacto",
  "interruptor",
  "interruptor_doble",
  "interruptor_conmutado",
  "interruptor_conmutado_transitorio",
  "luminaria",
  "motor",
  "carga_especial",
  "calefactor",
  "termotanque",
  "aire_acondicionado",
  // Puerta/ventana (usuario, 2026-12-12) — referencia arquitectónica
  // puramente visual, mismo criterio que caja_empalme/fuente_agua.
  "puerta",
  "ventana",
];
for (const id of ESENCIALES) {
  assert(idsPlano.includes(id), `'${id}' está en el selector del Plano`);
}
assert(idsPlano.length === ESENCIALES.length, `El selector del Plano tiene EXACTAMENTE ${ESENCIALES.length} tipos, ni uno más (real: ${idsPlano.length})`);

// --- 2. Los tipos de topología eléctrica (solo Diagrama unifilar) NO aparecen en el Plano ---
// Incluye "circuito"/"diferencial" (mudados del Plano acá, 2026-12-03).
const SOLO_DIAGRAMA = ["medidor", "plc", "rele", "contactor", "bobina", "sensor", "transformador", "generador", "banco_baterias", "panel_fotovoltaico", "variador_frecuencia", "interruptor_principal", "interruptor_termomagnetico", "interruptor_diferencial", "spd", "fusible", "barra_distribucion", "acometida", "circuito", "diferencial"];
for (const id of SOLO_DIAGRAMA) {
  assert(!idsPlano.includes(id), `'${id}' (topología eléctrica, solo Diagrama unifilar) NO aparece en el selector del Plano`);
}

// --- 3. "Puesta a tierra" existe en el catálogo completo, sin entidad
//     vinculada — a diferencia de Caja de empalme/Fuente de agua, el
//     usuario pidió mantenerla en AMBOS formatos (2026-12-03), así que
//     NO es soloPlano. ---
const puestaTierra = obtenerComponente("puesta_tierra");
assert(puestaTierra !== null, "'Puesta a tierra' existe en el catálogo completo");
assert(puestaTierra.soloPlano === undefined, "'Puesta a tierra' NO es soloPlano — también vive en el Diagrama unifilar, a pedido explícito del usuario");
assert(puestaTierra.entidadVinculada === null, "'Puesta a tierra' nunca se vincula a ninguna entidad (puramente físico, igual criterio que Caja de empalme)");

// --- 4. "Puesta a tierra" SÍ aparece en el Diagrama unifilar (excepción
//     explícita, 2026-12-03) — "circuito"/"diferencial" TAMBIÉN, ahora
//     que viven ahí. Caja de empalme/Fuente de agua siguen solo en Plano. ---
const idsDiagrama = idsDe(componentesPorCategoriaDiagrama());
assert(idsDiagrama.includes("puesta_tierra"), "'Puesta a tierra' SÍ aparece en el selector del Diagrama unifilar (excepción a propósito)");
assert(idsDiagrama.includes("circuito"), "'Circuito (PIA)' aparece en el selector del Diagrama unifilar (mudado del Plano)");
assert(idsDiagrama.includes("diferencial"), "'Diferencial (ID)' aparece en el selector del Diagrama unifilar (mudado del Plano)");
assert(!idsDiagrama.includes("caja_empalme") && !idsDiagrama.includes("fuente_agua"), "'Caja de empalme'/'Fuente de agua' siguen sin aparecer en el Diagrama unifilar (puramente de Plano)");
assert(!idsDiagrama.includes("puerta") && !idsDiagrama.includes("ventana"), "'Puerta'/'Ventana' tampoco aparecen en el Diagrama unifilar (puramente de Plano, sin provecho en la topología eléctrica)");
assert(idsDiagrama.includes("transformador") && idsDiagrama.includes("medidor"), "El Diagrama unifilar SIGUE teniendo sus propios tipos de topología (sin tocar)");
assert(
  idsDiagrama.includes("calefactor") && idsDiagrama.includes("termotanque") && idsDiagrama.includes("aire_acondicionado"),
  "Calefactor/Termotanque/Aire acondicionado también aparecen en el Diagrama unifilar (mismo criterio que motor/contacto, sin soloPlano)"
);

// --- 5. El catálogo completo (componentesPorCategoria, sin filtrar) sigue trayendo TODO, cero cambio de comportamiento ---
const idsCompletos = idsDe(componentesPorCategoria());
assert(idsCompletos.length === CATALOGO_COMPONENTES.length, `componentesPorCategoria() (sin filtrar) sigue trayendo los ${CATALOGO_COMPONENTES.length} tipos completos (real: ${idsCompletos.length})`);
assert(idsCompletos.includes("medidor") && idsCompletos.includes("puesta_tierra") && idsCompletos.includes("contacto"), "El catálogo completo incluye de todo, sin ningún filtro");

// --- 6. "luminaria_conmutada"/"luminaria_cascada" (rediseño 2026-12-02:
// ahora cualquier interruptor vincula por ID a la(s) luminaria(s) que
// controla, vía controlaMarcadorIds — ya no hace falta un símbolo de
// luminaria especial) siguen en el catálogo completo (compat con
// proyectos viejos que ya colocaron una) pero NO se ofrecen para
// colocar un marcador nuevo ---
assert(!idsPlano.includes("luminaria_conmutada"), "'luminaria_conmutada' YA NO aparece en el selector del Plano (deprecado por el rediseño de interruptores)");
assert(!idsPlano.includes("luminaria_cascada"), "'luminaria_cascada' YA NO aparece en el selector del Plano (deprecado por el rediseño de interruptores)");
assert(idsCompletos.includes("luminaria_conmutada") && idsCompletos.includes("luminaria_cascada"), "'luminaria_conmutada'/'luminaria_cascada' siguen en el catálogo completo (compat con proyectos viejos)");

console.log("\nTodas las pruebas completadas.");
