// Materiales — conductores por color y calibre, en la UI real (usuario,
// 2026-12-10/11): el formulario de circuito sugiere (nunca fuerza) la
// cantidad de conductores de neutro/tierra, y el Informe técnico
// muestra el desglose real por color — marcando explícitamente cuándo
// el color es una EXIGENCIA del código (NEC 200.6/250.119) y cuándo es
// solo CONVENCIÓN (el color de fase bajo NEC, nunca una cita normativa
// inventada).
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Circuito mono (NEC por defecto) con distancia + equipo, para que calcule OK ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

// --- 2. Antes de crear: el formulario YA sugiere conductores de neutro/tierra (mono -> 1/1) ---
const bloqueConductores = page.locator("label", { hasText: "Conductores físicos" }).locator("..");
assert((await bloqueConductores.getByText("Fase:").count()) === 1, "El formulario muestra la fase estructural (solo lectura)");
const inputNeutro = bloqueConductores.locator("input").first();
const inputTierra = bloqueConductores.locator("input").nth(1);
assert((await inputNeutro.inputValue()) === "1", `Circuito mono -> sugiere 1 conductor de neutro (real: ${await inputNeutro.inputValue()})`);
assert((await inputTierra.inputValue()) === "1", `Sugiere 1 conductor de tierra (real: ${await inputTierra.inputValue()})`);

await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito color");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Carga color");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("500");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 3. Informe técnico: fase "Negro" marcada como convención, neutro "Blanco" y tierra exigidos por norma ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);

const seccionColor = page.locator("div").filter({ hasText: "Materiales — conductores por color y calibre" }).last();
assert((await seccionColor.getByText("Fase L1").count()) === 1, "Aparece la fila de Fase L1");
assert((await seccionColor.getByText(/Negro/).count()) >= 1, "Color de fase: Negro");
assert((await seccionColor.getByText(/convención, no es cita normativa/).count()) === 1, "La fase NEC está marcada explícitamente como convención, no como exigencia del código");
assert((await seccionColor.getByText("Neutro").count()) >= 1, "Aparece la fila de Neutro");
assert((await seccionColor.getByText("Blanco", { exact: true }).count()) >= 1, "Color de neutro: Blanco (SIN la nota de convención — el NEC sí lo exige)");
assert((await seccionColor.getByText("Tierra").count()) >= 1, "Aparece la fila de Tierra");
assert((await seccionColor.getByText("10.00 m").count()) >= 1, "Los metros reales (10.00 m) aparecen en al menos una fila");

// --- 4. Corregir el neutro a 0 (ej. el instalador sabe que este circuito no lleva neutro real) -> desaparece del informe, nunca inventado ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Editar circuito Circuito color" }).click();
await page.waitForTimeout(150);
const bloqueConductoresEdit = page.locator("label", { hasText: "Conductores físicos" }).locator("..");
await bloqueConductoresEdit.locator("input").first().fill("0");
await page.getByRole("button", { name: "Guardar cambios" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
const seccionColor2 = page.locator("div").filter({ hasText: "Materiales — conductores por color y calibre" }).last();
assert((await seccionColor2.getByText("Fase L1").count()) === 1, "La fase sigue apareciendo (estructural, no depende del neutro)");
assert((await seccionColor2.getByText("Blanco", { exact: true }).count()) === 0, "Tras corregir el neutro a 0, el color de neutro (Blanco) desaparece del informe");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
