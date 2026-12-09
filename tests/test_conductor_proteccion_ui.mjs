// Conductor de protección (tierra) por circuito, visible en la UI real
// — hueco encontrado en la auditoría de "puesta a tierra" (usuario,
// 2026-12-08). Bajo REBT (IEC_ES), "Circuitos y resultados" y el
// Informe técnico muestran la sección del conductor de protección en
// mm² (ITC-BT-19 §2.3, Tabla 2) junto a la sección de fase; bajo NEC
// (2026-12-09, Tabla 250.122 ya verificada) muestran lo mismo pero en
// AWG, por amperaje del breaker en vez de por sección de fase.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Bajo NEC (normativa por defecto): un circuito con equipo, con "PE=14 AWG" (Tabla 250.122, breaker 15A) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito PE");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Refrigerador").fill("Tomacorriente PE");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("1500");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(300);

assert((await page.getByText(/PE=14 AWG/).count()) === 1, "Bajo NEC, 'Circuitos y resultados' muestra 'PE=14 AWG' (breaker 15A, Tabla 250.122)");

// --- 1b. Informe técnico bajo NEC: "(PE 14 AWG)" junto al calibre ---
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
const filaInformeNEC = page.locator("#tabla-informe-circuitos tr", { hasText: "Circuito PE" });
assert((await filaInformeNEC.getByText(/\(PE 14 AWG\)/).count()) === 1, "El Informe técnico (NEC) muestra '(PE 14 AWG)' en la columna Calibre");

// --- 2. Cambiar a REBT (IEC) ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(200);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) {
  await botonContinuar.click();
  await page.waitForTimeout(200);
}

// --- 3. Ahora SÍ debe mostrar PE= en Circuitos y resultados ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText(/PE=1\.5 mm²/).count()) === 1, "Bajo REBT, el circuito chico (fase 1.5mm²) muestra 'PE=1.5 mm²' junto a la sección");

// --- 4. Informe técnico: la tabla de circuitos muestra "(PE ... )" junto al calibre ---
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
const filaInforme = page.locator("#tabla-informe-circuitos tr", { hasText: "Circuito PE" });
assert((await filaInforme.getByText(/\(PE 1\.5 mm²\)/).count()) === 1, "El Informe técnico muestra '(PE 1.5 mm²)' en la columna Calibre");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
