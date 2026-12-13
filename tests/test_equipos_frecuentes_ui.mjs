// "Equipos frecuentes" (usuario, 2026-12-13, sugerencia propia después
// de la firma del profesional) — biblioteca personal del electricista
// (localStorage, compartida entre proyectos), para no tener que recargar
// a mano los mismos datos de un equipo que reusa seguido. Decisión vía
// AskUserQuestion: guarda solo lo que identifica al DISPOSITIVO
// (nombre/consumo/cos φ/flags técnicos) — nunca cantidad, etiqueta ni
// circuito; y un botón aparte para administrar la lista (no un selector
// inline arriba del formulario).
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
page.on("dialog", (d) => d.accept());
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(300);

// --- 1. Sin nombre cargado, "Guardar como frecuente" está deshabilitado ---
assert(await page.getByRole("button", { name: "☆ Guardar como equipo frecuente" }).isDisabled(), "Sin nombre completado, 'Guardar como frecuente' está deshabilitado");
assert((await page.getByText(/📋 Equipos frecuentes \(0\)/).count()) === 1, "La lista arranca vacía (0)");

// --- 2. Completar un equipo y guardarlo como frecuente ---
await page.getByPlaceholder("Ej: Refrigerador").fill("Luminaria LED 20W");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("20");
await page.locator("label", { hasText: "cos φ" }).locator("xpath=following-sibling::input[1]").fill("0.95");
await page.waitForTimeout(100);
await page.getByRole("button", { name: "☆ Guardar como equipo frecuente" }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/📋 Equipos frecuentes \(1\)/).count()) === 1, "Tras guardar, la lista pasa a contar 1");

// --- 3. Guardar el MISMO nombre de nuevo (corrigiendo un dato) actualiza en vez de duplicar ---
await page.locator("label", { hasText: "cos φ" }).locator("xpath=following-sibling::input[1]").fill("0.9");
await page.getByRole("button", { name: "☆ Guardar como equipo frecuente" }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/📋 Equipos frecuentes \(1\)/).count()) === 1, "Guardar el mismo nombre de nuevo actualiza (upsert), no duplica — sigue en 1");

// --- 4. Limpiar el formulario (otro nombre) y usar el equipo guardado — precarga nombre/valor/cosφ ---
await page.getByPlaceholder("Ej: Refrigerador").fill("Equipo temporal sin guardar");
await page.getByRole("button", { name: /📋 Equipos frecuentes/ }).click();
await page.waitForTimeout(150);
assert((await page.getByText("Luminaria LED 20W", { exact: false }).count()) >= 1, "El equipo guardado aparece en la lista con su nombre");
assert((await page.getByText("20W", { exact: false }).count()) >= 1, "La lista muestra un resumen del consumo (20W)");
await page.getByRole("button", { name: "Usar", exact: true }).click();
await page.waitForTimeout(150);
assert((await page.getByPlaceholder("Ej: Refrigerador").inputValue()) === "Luminaria LED 20W", "'Usar' precarga el nombre en el formulario");
assert((await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").inputValue()) === "20", "'Usar' precarga la potencia");
assert((await page.locator("label", { hasText: "cos φ" }).locator("xpath=following-sibling::input[1]").inputValue()) === "0.9", "'Usar' precarga el cos φ actualizado (el del upsert, no el original)");

// --- 5. Persiste entre proyectos/sesiones (localStorage, no datos del proyecto) ---
await page.reload({ waitUntil: "networkidle" });
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(300);
assert((await page.getByText(/📋 Equipos frecuentes \(1\)/).count()) === 1, "Tras recargar la página (proyecto nuevo en memoria), el equipo frecuente SIGUE disponible — vive en localStorage, no en el proyecto");

// --- 6. Eliminar lo saca de la lista ---
await page.getByRole("button", { name: /📋 Equipos frecuentes/ }).click();
await page.waitForTimeout(150);
await page.locator('button[title*="Eliminar"]').first().click();
await page.waitForTimeout(150);
assert((await page.getByText(/📋 Equipos frecuentes \(0\)/).count()) === 1, "Eliminar saca el equipo de la lista (vuelve a 0)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/equipos_frecuentes.png", fullPage: true });
await browser.close();
