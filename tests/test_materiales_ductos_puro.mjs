// Materiales — tramos de tubo por ducto (usuario, 2026-12-10, "lista de
// materiales": "tiene que estar dentro del informe técnico... igual
// que la cantidad de conductores"). El tramo comercial de tubo varía
// según el tipo (liviano/EMT ≈3.05m, pesado ≈6.1m, u otro verificado en
// la ferretería local) — DEC NUNCA lo asume, el instalador lo ingresa a
// mano por ducto. Prueba la capa PURA:
// PlanoMediator.tramosNecesarios/materialesDuctos.
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. tramosNecesarios: redondea hacia ARRIBA (nunca se compra un tramo de más que lo que sobra sin usar, pero tampoco de menos) ---
assert(App.plano.tramosNecesarios(10, 3.05) === 4, `10m con tramos de 3.05m -> 4 tramos (real: ${App.plano.tramosNecesarios(10, 3.05)})`);
assert(App.plano.tramosNecesarios(6.1, 6.1) === 1, `Exactamente 1 tramo -> 1 (real: ${App.plano.tramosNecesarios(6.1, 6.1)})`);
assert(App.plano.tramosNecesarios(6.11, 6.1) === 2, `Apenas más de 1 tramo -> redondea a 2, nunca se queda corto (real: ${App.plano.tramosNecesarios(6.11, 6.1)})`);

// --- 2. Sin tramo comercial válido (vacío, 0, negativo, texto) -> null, NUNCA se inventa un valor para calcular ---
assert(App.plano.tramosNecesarios(10, "") === null, "Tramo vacío -> null, no se asume ningún valor");
assert(App.plano.tramosNecesarios(10, 0) === null, "Tramo 0 -> null");
assert(App.plano.tramosNecesarios(10, -3) === null, "Tramo negativo -> null");
assert(App.plano.tramosNecesarios(10, "abc") === null, "Tramo no numérico -> null");

// --- 3. Longitud total 0 (ducto sin trazado real) -> 0 tramos, no null (sí hay un tramo válido, solo no hace falta ninguno) ---
assert(App.plano.tramosNecesarios(0, 3.05) === 0, "Longitud 0 con tramo válido -> 0 tramos (no null)");

// --- 4. materialesDuctos: agrega por ruta y por longitud de tramo (nunca mezcla tramos de distinta longitud en una sola suma) ---
const rutaPanelCaja = { id: "r1", nombre: "Panel-Caja", longitudM: 10, vinculos: [], tramoComercialM: 3.05 };
const rutaCajaLuz = { id: "r2", nombre: "Caja-Luz", longitudM: 6.1, vinculos: [], tramoComercialM: 3.05 };
const rutaPesada = { id: "r3", nombre: "Alimentador pesado", longitudM: 12, vinculos: [], tramoComercialM: 6.1 };
const rutaSinIngresar = { id: "r4", nombre: "Ducto sin tramo", longitudM: 5, vinculos: [], tramoComercialM: "" };
const rutas = [rutaPanelCaja, rutaCajaLuz, rutaPesada, rutaSinIngresar];

const resultado = App.plano.materialesDuctos(rutas, {});

const porR1 = resultado.porRuta.find((r) => r.rutaId === "r1");
const porR2 = resultado.porRuta.find((r) => r.rutaId === "r2");
const porR3 = resultado.porRuta.find((r) => r.rutaId === "r3");
const porR4 = resultado.porRuta.find((r) => r.rutaId === "r4");

assert(porR1.tramosNecesarios === 4, `r1 (10m / 3.05m) -> 4 tramos (real: ${porR1.tramosNecesarios})`);
assert(porR2.tramosNecesarios === 2, `r2 (6.1m / 3.05m) -> 2 tramos (real: ${porR2.tramosNecesarios})`);
assert(porR3.tramosNecesarios === 2, `r3 (12m / 6.1m) -> 2 tramos (real: ${porR3.tramosNecesarios})`);
assert(porR4.tramosNecesarios === null && porR4.tramoComercialM === null, "r4 sin tramo ingresado -> null, aparece en 'porRuta' pero no suma a ningún total");

assert(resultado.totalesPorTramo.length === 2, `2 longitudes de tramo distintas (3.05m y 6.1m) -> 2 grupos (real: ${resultado.totalesPorTramo.length})`);
const grupo305 = resultado.totalesPorTramo.find((t) => t.tramoComercialM === 3.05);
const grupo61 = resultado.totalesPorTramo.find((t) => t.tramoComercialM === 6.1);
assert(grupo305.tramos === 6, `Tramos de 3.05m: 4 (r1) + 2 (r2) = 6 (real: ${grupo305.tramos})`);
assert(grupo305.rutas === 2, "Tramos de 3.05m: 2 ductos distintos aportan a este grupo");
assert(grupo61.tramos === 2, `Tramos de 6.1m: solo r3 -> 2 (real: ${grupo61.tramos})`);

// --- 5. Usa la longitud "con altura" del mapa cuando está disponible, en vez de solo ruta.longitudM (mismo criterio que "Usar esta longitud") ---
const resultadoConAltura = App.plano.materialesDuctos([rutaPanelCaja], { r1: 15.25 });
const porR1ConAltura = resultadoConAltura.porRuta.find((r) => r.rutaId === "r1");
assert(porR1ConAltura.longitudTotalM === 15.25, `Usa la longitud con cruces/altura del mapa (15.25m) en vez de longitudM (10m) cuando está disponible (real: ${porR1ConAltura.longitudTotalM})`);
assert(porR1ConAltura.tramosNecesarios === 5, `15.25m / 3.05m -> 5 tramos exactos (real: ${porR1ConAltura.tramosNecesarios})`);

// --- 6. Proyecto sin ningún ducto trazado -> listas vacías, sin reventar ---
const vacio = App.plano.materialesDuctos([], {});
assert(vacio.porRuta.length === 0 && vacio.totalesPorTramo.length === 0, "Sin rutas -> listas vacías, no falla");

console.log("\nTodas las pruebas completadas.");
