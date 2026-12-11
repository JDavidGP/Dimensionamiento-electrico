// "Valores de las protecciones" — usuario, 2026-12-06: tras aclarar
// que AFCI/GFCI y la nomenclatura IGA/DPS/diferencial/PIA ya estaban
// bien separados, la duda real era que a cada protección le faltaban
// los DATOS que de verdad la dimensionan (no solo "¿la lleva sí/no?").
// Capa PURA de las 2 advertencias nuevas (diferencial tipo AC + motor,
// breaker curva B + motor) — sin UI, porque hoy no existe ningún
// selector de "Tipo de equipo (NEC)" en el formulario de equipo (ver
// BACKLOG.md: "Falta: UI para elegir tipoEquipoNEC manualmente" — sin
// eso, un equipo MOTOR solo se puede producir acá, construyendo el
// objeto directo, no clickeando en el navegador).
import { validarIntegridadReferencial } from "../src/modules/validacion/index.ts";

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

const proyecto = { id: "p1", nombre: "Prueba" };
const circuitoMotorCurvaB = {
  id: "c1",
  nombre: "Bomba de agua",
  tipo: "dedicado",
  fases: "mono",
  voltaje: 120,
  material: "cobre",
  distancia: 10,
  temp: 30,
  curvaDisparo: "B",
  diferencialId: "d1",
};
const equipoMotor = { id: "e1", circuitoId: "c1", nombre: "Bomba 1HP", tipoEquipoNEC: "MOTOR" };
const diferencialTipoAC = { id: "d1", nombre: "ID bomba", sensibilidadMA: 30, tipo: "AC" };

// --- 1. Breaker curva B + motor en el circuito → advertencia ---
const lista1 = validarIntegridadReferencial(proyecto, [circuitoMotorCurvaB], [equipoMotor], [], [], [], [], [], [diferencialTipoAC], [], "IEC");
const entradaCircuito1 = lista1.find((e) => e.tipo === "circuito" && e.id === "c1");
assert(entradaCircuito1.estado === "advertencia", `Circuito con curva B + motor queda en advertencia (real: ${entradaCircuito1.estado})`);
assert(
  entradaCircuito1.problemas.some((p) => p.includes("curva B") && p.includes("motor")),
  `El problema menciona la curva B y el motor (real: ${JSON.stringify(entradaCircuito1.problemas)})`
);

// --- 2. Diferencial tipo AC protegiendo ese mismo motor → advertencia propia ---
const entradaDiferencial1 = lista1.find((e) => e.tipo === "diferencial" && e.id === "d1");
assert(entradaDiferencial1.estado === "advertencia", `Diferencial tipo AC protegiendo un motor queda en advertencia (real: ${entradaDiferencial1.estado})`);
assert(
  entradaDiferencial1.problemas.some((p) => p.includes("Bomba 1HP") && p.includes("tipo AC")),
  `El problema del diferencial nombra el equipo y menciona el tipo AC (real: ${JSON.stringify(entradaDiferencial1.problemas)})`
);
assert(entradaDiferencial1.resumen.includes("Tipo AC"), `El resumen del diferencial incluye su tipo (real: "${entradaDiferencial1.resumen}")`);

// --- 3. Mismo circuito pero curva C (no B) → sin esa advertencia puntual ---
const circuitoMotorCurvaC = { ...circuitoMotorCurvaB, curvaDisparo: "C" };
const lista2 = validarIntegridadReferencial(proyecto, [circuitoMotorCurvaC], [equipoMotor], [], [], [], [], [], [diferencialTipoAC], [], "IEC");
const entradaCircuito2 = lista2.find((e) => e.tipo === "circuito" && e.id === "c1");
assert(!entradaCircuito2.problemas.some((p) => p.includes("curva B")), "Con curva C, no aparece la advertencia de curva B + motor");

// --- 4. Diferencial tipo F (no AC) protegiendo el mismo motor → sin esa advertencia puntual ---
const diferencialTipoF = { ...diferencialTipoAC, tipo: "F" };
const lista3 = validarIntegridadReferencial(proyecto, [circuitoMotorCurvaC], [equipoMotor], [], [], [], [], [], [diferencialTipoF], [], "IEC");
const entradaDiferencial3 = lista3.find((e) => e.tipo === "diferencial" && e.id === "d1");
assert(!entradaDiferencial3.problemas.some((p) => p.includes("tipo AC")), "Con tipo F, no aparece la advertencia de tipo AC + motor");
assert(entradaDiferencial3.resumen.includes("Tipo F"), `El resumen refleja el tipo F (real: "${entradaDiferencial3.resumen}")`);

// --- 5. Circuito sin motor (carga general) con curva B → sin advertencia (curva B es normal para iluminación/resistivo) ---
const equipoGeneral = { id: "e2", circuitoId: "c1", nombre: "Luces", tipoEquipoNEC: "CARGA_GENERAL" };
const lista4 = validarIntegridadReferencial(proyecto, [circuitoMotorCurvaB], [equipoGeneral], [], [], [], [], [], [diferencialTipoAC], [], "IEC");
const entradaCircuito4 = lista4.find((e) => e.tipo === "circuito" && e.id === "c1");
assert(!entradaCircuito4.problemas.some((p) => p.includes("curva B")), "Sin motor en el circuito, curva B no dispara ninguna advertencia");

console.log("\nTodas las pruebas de valores de protecciones terminaron.");
