// Neutro como conductor portador de corriente por carga no lineal —
// usuario, 2026-12-06, investigando armónicos (THD, "triplen") tras un
// documento compartido y la cita confirmada de NEC 2026 310.15(E):
// un trifásico de 4 hilos cuenta el neutro como CCC cuando la MAYOR
// PARTE de la carga (por potencia real, no por presencia) es no
// lineal — electrónica, LED, variadores de frecuencia, fuentes
// conmutadas. Antes de este cambio, `conductoresPortadoresCorriente`
// SIEMPRE asumía carga balanceada (nunca contaba el neutro en
// trifásico) — ver nota en ajusteAgrupamientoNEC.ts. Capa PURA, sin UI.
import { calcularCircuito, conductoresPortadoresCorriente, mayoriaCargaNoLineal } from "../src/modules/motor/index.ts";
import { NEC } from "../src/modules/normativa/nec.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// --- 1. conductoresPortadoresCorriente: comportamiento ya existente intacto ---
assert(conductoresPortadoresCorriente("mono") === 2, "Monofásico: 2 CCC, sin tocar el default");
assert(conductoresPortadoresCorriente("bi") === 2, "Bifásico: 2 CCC, sin tocar el default");
assert(conductoresPortadoresCorriente("tri") === 3, "Trifásico sin marcar nada: 3 CCC (comportamiento previo intacto)");
assert(conductoresPortadoresCorriente("tri", false) === 3, "Trifásico, cargaNoLinealMayoritaria=false: 3 CCC");

// --- 2. conductoresPortadoresCorriente: el gap que cierra este cambio ---
assert(conductoresPortadoresCorriente("tri", true) === 4, "Trifásico con mayoría de carga no lineal: 4 CCC (el neutro SÍ cuenta, NEC 310.15(E)(1)(3))");
assert(conductoresPortadoresCorriente("mono", true) === 2, "Monofásico con cargaNoLinealMayoritaria=true: sigue 2 (ese neutro ya contaba, el flag no aplica)");

// --- 3. mayoriaCargaNoLineal: "mayor parte" es por POTENCIA, no por presencia ---
const circuitoTri = { id: "c1", nombre: "Oficinas", tipo: "mixto", fases: "tri", material: "cobre", voltaje: 208, distancia: 10, temp: 30 };

const mayoriaNoLineal = [
  { nombre: "Rack de computadoras", modoEntrada: "potencia", valor: 1200, cosPhi: 0.95, cargaNoLineal: true },
  { nombre: "Luminaria incandescente", modoEntrada: "potencia", valor: 300, cosPhi: 1, cargaNoLineal: false },
];
assert(mayoriaCargaNoLineal(mayoriaNoLineal, circuitoTri) === true, "1200W no lineal vs 300W lineal: SÍ es mayoría no lineal (1200 > 1500/2)");

const mayoriaLineal = [
  { nombre: "Calefactor resistivo", modoEntrada: "potencia", valor: 1200, cosPhi: 1, cargaNoLineal: false },
  { nombre: "Balastro electrónico", modoEntrada: "potencia", valor: 300, cosPhi: 0.9, cargaNoLineal: true },
];
assert(mayoriaCargaNoLineal(mayoriaLineal, circuitoTri) === false, "1200W lineal vs 300W no lineal: NO es mayoría no lineal, aunque SÍ haya un equipo no lineal presente (no es 'presencia', es 'mayoría')");

const empatado = [
  { nombre: "A", modoEntrada: "potencia", valor: 500, cosPhi: 1, cargaNoLineal: true },
  { nombre: "B", modoEntrada: "potencia", valor: 500, cosPhi: 1, cargaNoLineal: false },
];
assert(mayoriaCargaNoLineal(empatado, circuitoTri) === false, "Exactamente 50/50: NO es mayoría (hace falta MÁS de la mitad, no la mitad exacta)");

assert(mayoriaCargaNoLineal([], circuitoTri) === false, "Sin equipos: false (caso borde, no debería llegar acá en la práctica)");

// --- 4. Integración: calcularCircuito() calcula cargaNoLinealMayoritaria solo para "tri" ---
const resultadoTri = calcularCircuito(circuitoTri, mayoriaNoLineal, NEC);
assert(resultadoTri.ok === true, "El circuito trifásico de prueba se dimensiona sin error");
assert(resultadoTri.cargaNoLinealMayoritaria === true, "calcularCircuito() propaga cargaNoLinealMayoritaria=true cuando corresponde");

const circuitoMono = { ...circuitoTri, fases: "mono", voltaje: 120 };
const resultadoMono = calcularCircuito(circuitoMono, mayoriaNoLineal, NEC);
assert(resultadoMono.ok === true, "El circuito monofásico de prueba se dimensiona sin error");
assert(resultadoMono.cargaNoLinealMayoritaria === false, "calcularCircuito() nunca marca cargaNoLinealMayoritaria=true fuera de trifásico (mono/bi ya cuentan el neutro de por sí)");

console.log("\nTodas las pruebas de neutro/armónicos terminaron.");
