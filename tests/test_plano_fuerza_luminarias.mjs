// Filtro "Plano de fuerza" / "Plano de luminarias" (BACKLOG.md item 20,
// usuario 2026-12-20: "separar plano de fuerza y plano de
// luminarias... dibujar el plano, colocar el panel eléctrico y las
// cajas de empalme en su lugar, y a partir de ahí separar"). Prueba a
// nivel ApplicationMediator: App.plano.categoriaEquipoDeMarcador y
// App.plano.categoriaSegmentosPorRuta.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// --- 1. categoriaEquipoDeMarcador: equipos "carga" ---
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "luminaria" }) === "luminarias", "luminaria -> 'luminarias'");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "luminaria_conmutada" }) === "luminarias", "luminaria_conmutada -> 'luminarias'");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "luminaria_cascada" }) === "luminarias", "luminaria_cascada -> 'luminarias'");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "contacto" }) === "fuerza", "contacto (tomacorriente) -> 'fuerza'");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "motor" }) === "fuerza", "motor -> 'fuerza'");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "aire_acondicionado" }) === "fuerza", "aire_acondicionado -> 'fuerza'");

// --- 2. categoriaEquipoDeMarcador: panel/tableros/cajas de empalme/arquitectura SIEMPRE null (compartido) ---
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "tablero_electrico" }) === null, "tablero_electrico -> null (infraestructura compartida)");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "caja_empalme" }) === null, "caja_empalme -> null (infraestructura compartida)");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "interruptor_termomagnetico" }) === null, "interruptor_termomagnetico (protección, no interruptor de pared) -> null");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "puerta" }) === null, "puerta (arquitectura) -> null");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "acometida" }) === null, "acometida (fuente) -> null");

// --- 3. categoriaEquipoDeMarcador: interruptor de pared sigue a su luminaria vía controlaMarcadorIds ---
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "interruptor", controlaMarcadorIds: [] }) === null, "interruptor SIN vínculo todavía -> null (sin clasificar)");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "interruptor", controlaMarcadorIds: ["m-luminaria-1"] }) === "luminarias", "interruptor CON vínculo -> 'luminarias' (controlaMarcadorIds solo referencia luminarias)");
assert(App.plano.categoriaEquipoDeMarcador({ tipo: "interruptor_conmutado", controlaMarcadorIds: ["m1"] }) === "luminarias", "interruptor_conmutado (3 vías) con vínculo -> 'luminarias'");

// --- 4. categoriaSegmentosPorRuta: circuito con equipos de UNA sola categoría ---
const equipoLuminaria = { id: "eq-lum", circuitoId: "c-lum" };
const equipoContacto = { id: "eq-con", circuitoId: "c-fuerza" };
const equipoMixto1 = { id: "eq-mix-1", circuitoId: "c-mixto" };
const equipoMixto2 = { id: "eq-mix-2", circuitoId: "c-mixto" };

const marcadores = [
  { id: "m-lum", tipo: "luminaria", entidadId: "eq-lum", controlaMarcadorIds: [] },
  { id: "m-con", tipo: "contacto", entidadId: "eq-con", controlaMarcadorIds: [] },
  { id: "m-mix-1", tipo: "luminaria", entidadId: "eq-mix-1", controlaMarcadorIds: [] },
  { id: "m-mix-2", tipo: "contacto", entidadId: "eq-mix-2", controlaMarcadorIds: [] },
];
const equipos = [equipoLuminaria, equipoContacto, equipoMixto1, equipoMixto2];

const rutaLuminaria = App.plano.vincularRutaConductor(
  App.plano.crearRutaConductor(["n1", "n2"], [{ id: "n1", punto: { x: 0, y: 0 } }, { id: "n2", punto: { x: 1, y: 0 } }]),
  "c-lum",
  "circuito"
);
const rutaFuerza = App.plano.vincularRutaConductor(
  App.plano.crearRutaConductor(["n2", "n3"], [{ id: "n2", punto: { x: 1, y: 0 } }, { id: "n3", punto: { x: 2, y: 0 } }]),
  "c-fuerza",
  "circuito"
);
const rutaMixta = App.plano.vincularRutaConductor(
  App.plano.crearRutaConductor(["n3", "n4"], [{ id: "n3", punto: { x: 2, y: 0 } }, { id: "n4", punto: { x: 3, y: 0 } }]),
  "c-mixto",
  "circuito"
);
const rutaSinVinculo = App.plano.crearRutaConductor(["n4", "n5"], [{ id: "n4", punto: { x: 3, y: 0 } }, { id: "n5", punto: { x: 4, y: 0 } }]);

const categorias = App.plano.categoriaSegmentosPorRuta({
  rutas: [rutaLuminaria, rutaFuerza, rutaMixta, rutaSinVinculo],
  equipos,
  marcadores,
});

const clave = (a, b) => [a, b].sort().join("|");
assert(categorias[clave("n1", "n2")] === "luminarias", "Tramo del circuito 100% luminarias -> 'luminarias'");
assert(categorias[clave("n2", "n3")] === "fuerza", "Tramo del circuito 100% tomas/motores -> 'fuerza'");
assert(categorias[clave("n3", "n4")] === undefined, "Tramo de un circuito con equipos MIXTOS -> sin clasificar (siempre visible)");
assert(categorias[clave("n4", "n5")] === undefined, "Tramo de una ruta sin vínculo -> sin clasificar (siempre visible)");

// --- 5. Vínculo a un TABLERO (alimentador compartido) -> sin clasificar, aunque "parezca" claro ---
const tablero1 = App.tablero.crear({ nombre: "TD-filtro" });
const rutaTablero = App.plano.vincularRutaConductor(
  App.plano.crearRutaConductor(["n5", "n6"], [{ id: "n5", punto: { x: 4, y: 0 } }, { id: "n6", punto: { x: 5, y: 0 } }]),
  tablero1.id,
  "tablero"
);
const categoriasConTablero = App.plano.categoriaSegmentosPorRuta({ rutas: [rutaTablero], equipos: [], marcadores: [] });
assert(categoriasConTablero[clave("n5", "n6")] === undefined, "Tramo vinculado a un TABLERO -> sin clasificar (su alimentador reparte a circuitos mixtos)");

console.log("\nTodas las pruebas completadas.");
