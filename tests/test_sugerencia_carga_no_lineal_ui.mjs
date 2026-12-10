// Sugerencia automática de "carga no lineal" en la UI real (BACKLOG
// item 9) — escribir un nombre con una palabra clave (ej. "LED")
// muestra un aviso con un botón "Marcar"; la casilla NO se marca sola
// (nunca se fuerza sin un clic explícito del instalador), y clickear
// "Marcar" la marca y hace desaparecer el aviso.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito carga no lineal");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

const checkboxCargaNoLineal = page.locator("label", { hasText: "Carga no lineal" }).locator('input[type="checkbox"]');

// --- 1. Nombre SIN palabra clave: ninguna sugerencia, casilla sin marcar ---
await page.getByPlaceholder("Ej: Refrigerador").fill("Refrigerador cocina");
assert((await page.getByText(/Parece carga no lineal/).count()) === 0, "Sin palabra clave en el nombre, no aparece ninguna sugerencia");
assert(await checkboxCargaNoLineal.isChecked() === false, "La casilla sigue sin marcar");

// --- 2. Escribir un nombre con "LED": aparece la sugerencia, la casilla SIGUE sin marcar sola ---
await page.getByPlaceholder("Ej: Refrigerador").fill("Lámpara LED de escritorio");
await page.waitForTimeout(100);
assert((await page.getByText(/Parece carga no lineal por "led"/).count()) === 1, 'Con "LED" en el nombre, aparece la sugerencia citando la palabra clave');
assert(await checkboxCargaNoLineal.isChecked() === false, "La casilla NO se marca sola solo por mostrar la sugerencia — necesita el clic explícito");

// --- 3. Clic en "Marcar": ahora sí se marca, y la sugerencia desaparece (ya no tiene sentido seguir sugiriendo algo ya marcado) ---
await page.getByRole("button", { name: "Marcar", exact: true }).click();
await page.waitForTimeout(100);
assert(await checkboxCargaNoLineal.isChecked() === true, "Tras el clic en 'Marcar', la casilla queda marcada");
assert((await page.getByText(/Parece carga no lineal/).count()) === 0, "La sugerencia desaparece una vez marcada (ya no hace falta seguir ofreciéndola)");

// --- 4. Desmarcar a mano: la sugerencia vuelve a aparecer (el nombre sigue teniendo la palabra clave) ---
await checkboxCargaNoLineal.uncheck();
await page.waitForTimeout(100);
assert((await page.getByText(/Parece carga no lineal/).count()) === 1, "Al desmarcar la casilla, la sugerencia reaparece (el nombre sigue calificando)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
