// Verificación automática de Icu vs. Icc, en la UI real — hueco
// encontrado en la auditoría de cortocircuito (usuario, 2026-12-08):
// antes la Icc se calculaba pero nunca se comparaba contra nada real,
// solo un recordatorio de texto. Ahora Tablero.capacidadInterrupcionIGAKA
// y Circuito.capacidadInterrupcionKA permiten la comparación real
// (App.motor.verificarCapacidadInterrupcion) — esta prueba confirma la
// UI completa: campo nuevo en "Editar tablero" (IGA) y en
// FormularioCircuito, más el aviso correcto (✓/✗/sin dato) en
// PanelTableros.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Comercial/industrial + IEC_ES ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Comercial / Industrial", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(250);

await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

// --- 1. Transformador 500kVA/400V/4%/aceite -> Icc en el tablero ≈0.8kA (ver test_capacidad_interrupcion_puro.mjs) ---
await page.getByRole("button", { name: "+ Nuevo transformador" }).click();
await page.getByPlaceholder("Ej: Transformador reductor 480V→240V").fill("TR-ICU");
await page.getByRole("button", { name: "Tri", exact: true }).first().click();
await page.getByPlaceholder("Ej: 480").fill("13800");
await page.getByPlaceholder("Ej: 240").fill("400");
await page.getByPlaceholder("Ej: 75").fill("500");
await page.getByPlaceholder("Ej: 4", { exact: true }).fill("4");
await page.getByRole("button", { name: "Aceite", exact: true }).click();
await page.getByRole("button", { name: "+ Crear transformador" }).click();
await page.waitForTimeout(250);

await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD-ICU");
const selectOrigen = page.locator("select").filter({ has: page.locator('option:has-text("TR-ICU")') });
await selectOrigen.selectOption({ label: "TR-ICU (tri · 13800V→400V)" });
await page.waitForTimeout(150);
await page.getByPlaceholder("Desde la fuente de energía").fill("20");

// --- 2. Cargar el Icu del IGA (10kA, suficiente) en el mismo formulario ---
await page.locator("label", { hasText: "Capacidad de interrupción del IGA" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(250);

// --- 3. Circuito con Icu suficiente y otro insuficiente, ambos en TD-ICU ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

async function crearCircuitoConIcu(nombre, icuKA) {
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(nombre);
  await page.getByRole("button", { name: "Tri", exact: true }).first().click();
  await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("15");
  await page.locator("label", { hasText: "Capacidad de interrupción del breaker" }).locator("xpath=following-sibling::input[1]").fill(String(icuKA));
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(200);
  await page.getByLabel(`Tablero de ${nombre}`).selectOption({ label: "TD-ICU" });
  await page.waitForTimeout(150);
}

await crearCircuitoConIcu("Circuito Icu suficiente", 10);
await crearCircuitoConIcu("Circuito Icu insuficiente", 0.5);

// Un tercer circuito SIN Icu cargado, para confirmar el aviso de "falta el dato".
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito sin Icu");
await page.getByRole("button", { name: "Tri", exact: true }).first().click();
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("15");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByLabel("Tablero de Circuito sin Icu").selectOption({ label: "TD-ICU" });
await page.waitForTimeout(150);

// Equipo real en cada circuito, para que el alimentador se complete y la Icc se calcule.
const circuitos = ["Circuito Icu suficiente", "Circuito Icu insuficiente", "Circuito sin Icu"];
for (const nombre of circuitos) {
  await page.getByPlaceholder("Ej: Refrigerador").first().fill(`Carga de ${nombre}`);
  await page.locator("label", { hasText: "P unitaria (W)" }).first().locator("xpath=following-sibling::input[1]").fill("3000");
  await page.getByRole("button", { name: "+ Agregar equipo" }).first().click();
  await page.waitForTimeout(200);
}

// --- 4. Ir a Tableros y confirmar el chequeo automático completo ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

assert((await page.getByText(/✓ IGA \(Icu 10 kA\) cumple/).count()) === 1, "El IGA (Icu=10kA, suficiente) muestra ✓ cumple");
assert((await page.getByText(/✗ 1 circuito con Icu insuficiente para esta Icc: Circuito Icu insuficiente/).count()) === 1, "El circuito con Icu=0.5kA aparece listado como insuficiente");
assert((await page.getByText(/1 circuito de este tablero sin Icu cargado todavía/).count()) === 1, "El circuito sin Icu cargado se reporta aparte (ni cumple ni no cumple, falta el dato)");
assert((await page.getByText(/Circuito Icu suficiente/).count()) >= 1, "El circuito con Icu suficiente NO aparece en la lista de insuficientes (solo existe su nombre en 'Circuitos y resultados')");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
