// Sugerencia automática de "carga no lineal" por palabras clave en el
// nombre/función del equipo (BACKLOG item 9) — usuario, 2026-12-06:
// "en futuras versiones quiero que se haga de manera automática, y
// con la confirmación de los datos con el electricista o instalador
// encargado". Decisión de alcance (AskUserQuestion, 2026-12-09):
// NUNCA marca la casilla sola — solo sugiere, un clic explícito del
// instalador confirma. Prueba la capa PURA: sugerirCargaNoLineal
// (modules/motor/deteccionCargaNoLineal.ts).
import { ApplicationMediator as App } from "../src/core/ApplicationMediator.ts";

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Palabras clave citadas explícitamente por el usuario ---
for (const nombre of ["Lámpara LED", "Variador de frecuencia bomba", "VFD motor 1", "Equipo electrónico", "Fuente conmutada 12V", "Inversor solar"]) {
  const r = App.motor.sugerirCargaNoLineal({ nombre });
  assert(r.sugiere === true, `"${nombre}" -> sugiere=true (real: ${JSON.stringify(r)})`);
  assert(typeof r.palabraClave === "string" && r.palabraClave.length > 0, `"${nombre}" -> informa la palabra clave que disparó la sugerencia (real: ${r.palabraClave})`);
}

// --- 2. Plural de "LED"/"electrónico" (bug conocido de \b roto por la "s" final, ver seleccionSimbolo.ts) ---
assert(App.motor.sugerirCargaNoLineal({ nombre: "Luces LEDs pasillo" }).sugiere === true, "Plural 'LEDs' también dispara la sugerencia");
assert(App.motor.sugerirCargaNoLineal({ nombre: "Equipos electrónicos oficina" }).sugiere === true, "Plural 'electrónicos' también dispara la sugerencia");

// --- 3. Nombre sin ninguna palabra clave -> no sugiere ---
const sinClave = App.motor.sugerirCargaNoLineal({ nombre: "Refrigerador cocina" });
assert(sinClave.sugiere === false && sinClave.palabraClave === null, `Sin palabra clave -> no sugiere, palabraClave null (real: ${JSON.stringify(sinClave)})`);

// --- 4. También busca en la función (no solo el nombre) ---
assert(App.motor.sugerirCargaNoLineal({ nombre: "Equipo 3", funcion: "Driver LED del letrero" }).sugiere === true, "La palabra clave en 'función' también dispara la sugerencia, no solo en 'nombre'");

// --- 5. Sin acentos/mayúsculas, sigue matcheando (normalización) ---
assert(App.motor.sugerirCargaNoLineal({ nombre: "ELECTRONICO de control" }).sugiere === true, "Mayúsculas no rompen la detección");
assert(App.motor.sugerirCargaNoLineal({ nombre: "equipo ELECTRÓNICO" }).sugiere === true, "Acentos no rompen la detección (normalize NFD)");

// --- 6. Una palabra clave DENTRO de otra palabra más larga no dispara (límite de palabra \b real) ---
assert(App.motor.sugerirCargaNoLineal({ nombre: "Televisor" }).sugiere === false, "'Televisor' no contiene ninguna palabra clave completa (no debe matchear por casualidad)");

console.log("\nTodas las pruebas completadas.");
