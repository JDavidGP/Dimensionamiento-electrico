// Circuitos dedicados de tomacorrientes de cocina/comedor — NEC
// 210.11(C)(1)/210.52(B), cita de sección verificada con fuentes reales
// (ver la nota de cabecera en modules/plano/circuitoCocinaComedor.ts).
// Prueba la capa PURA: esAmbienteCocinaComedor + evaluarCircuitosCocinaComedor.
import { esAmbienteCocinaComedor, evaluarCircuitosCocinaComedor } from "../src/modules/plano/index.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// --- 1. esAmbienteCocinaComedor: solo cocina/comedor califican ---
assert(esAmbienteCocinaComedor("cocina") === true, "'cocina' califica");
assert(esAmbienteCocinaComedor("comedor") === true, "'comedor' califica");
assert(esAmbienteCocinaComedor("bano") === false, "'bano' NO califica (no es área de pequeños electrodomésticos)");
assert(esAmbienteCocinaComedor(null) === false, "null no revienta, no califica");
assert(esAmbienteCocinaComedor(undefined) === false, "undefined no revienta, no califica");

const breakerDe = (map) => (id) => map[id] ?? null;
const tipoDe = (map) => (id) => map[id] ?? null;

// --- 2. Un solo circuito "limpio" de 20A con toma de cocina -> cuenta como dedicado, pero faltan 2 ---
{
  const porCircuito = [{ circuitoId: "c1", tieneTomaCocinaComedor: true, tieneLuminaria: false }];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 20 }), tipoDe({ c1: "mixto" }));
  assert(r.mezclados.length === 0, "Sin luminaria mezclada -> 0 mezclados");
  assert(r.circuitosDedicados.length === 1 && r.circuitosDedicados[0].circuitoId === "c1", "1 circuito limpio de 20A cuenta como dedicado");
  assert(r.faltanCircuitos === true, "Solo 1 circuito dedicado (se exigen 2) -> faltanCircuitos=true");
}

// --- 3. 2 circuitos limpios de 20A con toma de cocina -> ya no faltan ---
{
  const porCircuito = [
    { circuitoId: "c1", tieneTomaCocinaComedor: true, tieneLuminaria: false },
    { circuitoId: "c2", tieneTomaCocinaComedor: true, tieneLuminaria: false },
  ];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 20, c2: 20 }), tipoDe({ c1: "mixto", c2: "mixto" }));
  assert(r.circuitosDedicados.length === 2, "2 circuitos limpios de 20A -> ambos cuentan");
  assert(r.faltanCircuitos === false, "Ya hay 2 circuitos dedicados -> faltanCircuitos=false");
}

// --- 4. Circuito que mezcla toma de cocina + luminaria -> va a 'mezclados', NUNCA cuenta como dedicado (aunque sea 20A) ---
{
  const porCircuito = [{ circuitoId: "c1", tieneTomaCocinaComedor: true, tieneLuminaria: true }];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 20 }), tipoDe({ c1: "mixto" }));
  assert(r.mezclados.length === 1 && r.mezclados[0].circuitoId === "c1", "Circuito mezclado (toma cocina + luminaria) -> aparece en 'mezclados'");
  assert(r.circuitosDedicados.length === 0, "Un circuito mezclado NUNCA cuenta como dedicado, aunque sea 20A");
  assert(r.faltanCircuitos === true, "Con 0 circuitos dedicados reales -> siguen faltando");
}

// --- 5. Circuito de 15A (no 20A) con toma de cocina, sin luminaria -> NO cuenta como dedicado (no cumple el amperaje mínimo) ---
{
  const porCircuito = [{ circuitoId: "c1", tieneTomaCocinaComedor: true, tieneLuminaria: false }];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 15 }), tipoDe({ c1: "mixto" }));
  assert(r.mezclados.length === 0, "15A sin luminaria -> no es un caso de mezcla");
  assert(r.circuitosDedicados.length === 0, "15A no alcanza el mínimo de 20A -> no cuenta como dedicado");
  assert(r.faltanCircuitos === true, "Sin ningún circuito de 20A real -> faltanCircuitos=true");
}

// --- 6. Circuito "dedicado" (ej. refrigerador propio) con toma de cocina -> NO cuenta hacia los 2 exigidos (210.11(C)(1) es sobre circuitos de uso general, "mixto") ---
{
  const porCircuito = [{ circuitoId: "c1", tieneTomaCocinaComedor: true, tieneLuminaria: false }];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 20 }), tipoDe({ c1: "dedicado" }));
  assert(r.circuitosDedicados.length === 0, "Circuito tipo 'dedicado' (ej. refrigerador) no cuenta hacia los 2 circuitos de uso general exigidos");
}

// --- 7. Ningún circuito con toma de cocina/comedor en el proyecto -> nunca dispara (la regla ni aplica) ---
{
  const porCircuito = [{ circuitoId: "c1", tieneTomaCocinaComedor: false, tieneLuminaria: true }];
  const r = evaluarCircuitosCocinaComedor(porCircuito, breakerDe({ c1: 15 }), tipoDe({ c1: "mixto" }));
  assert(r.faltanCircuitos === false, "Sin ningún tomacorriente de cocina/comedor en el proyecto -> la regla no aplica");
  assert(r.mezclados.length === 0 && r.circuitosDedicados.length === 0, "Ni mezclados ni dedicados si no hay tomas de cocina/comedor");
}

console.log("\nTodas las pruebas de circuitos de cocina/comedor terminaron.");
