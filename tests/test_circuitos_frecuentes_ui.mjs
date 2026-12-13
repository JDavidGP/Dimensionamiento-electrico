// "Circuitos frecuentes" (usuario, 2026-12-13, mismo patrón que
// "Equipos frecuentes") — biblioteca personal del electricista
// (localStorage, compartida entre proyectos). Guarda solo lo que
// describe el TIPO de circuito (tipo/fases/voltaje/material/temp/
// protección) — nunca nombre, etiqueta, distancia, tablero ni
// diferencial, propios de cada instalación puntual.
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

// --- 1. Arranca vacío ---
assert((await page.getByText(/📋 Circuitos frecuentes \(0\)/).count()) === 1, "La lista arranca vacía (0)");

// --- 2. Armar un circuito Dedicado/Bi/240V/Aluminio y guardarlo como frecuente ---
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("12");
await page.getByRole("button", { name: "Dedicado", exact: true }).click();
await page.getByRole("button", { name: "Bi", exact: true }).click();
await page.waitForTimeout(100);
await page.getByRole("button", { name: "aluminio", exact: true }).click();
await page.waitForTimeout(100);
await page.getByRole("button", { name: "☆ Guardar como circuito frecuente" }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/📋 Circuitos frecuentes \(1\)/).count()) === 1, "Tras guardar, la lista pasa a contar 1");

// --- 3. Guardar la MISMA combinación de nuevo (tras cambiar un dato que sí se guarda, ej. el material) actualiza en vez de duplicar ---
await page.getByRole("button", { name: "cobre", exact: true }).click();
await page.waitForTimeout(100);
await page.getByRole("button", { name: "☆ Guardar como circuito frecuente" }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/📋 Circuitos frecuentes \(1\)/).count()) === 1, "Guardar la misma plantilla (tipo+fases+voltaje) de nuevo actualiza (upsert), sigue en 1");

// --- 4. Crear OTRO circuito (valores default: Mixto/Mono) y usar la plantilla guardada ---
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B");
await page.getByRole("button", { name: /📋 Circuitos frecuentes/ }).click();
await page.waitForTimeout(150);
assert((await page.getByText("Dedicado", { exact: false }).count()) >= 1, "La plantilla guardada aparece listada");
await page.getByRole("button", { name: "Usar", exact: true }).click();
await page.waitForTimeout(150);
assert((await page.getByRole("button", { name: "Dedicado", exact: true }).getAttribute("style")).includes("copper"), "'Usar' deja 'Dedicado' activo (tipo precargado)");
assert((await page.getByRole("button", { name: "Bi", exact: true }).getAttribute("style")).includes("copper"), "'Usar' deja 'Bi' activo (fases precargadas)");
assert((await page.getByRole("button", { name: "cobre", exact: true }).getAttribute("style")).includes("copper"), "'Usar' deja 'Cobre' activo (material actualizado por el upsert)");
assert((await page.getByPlaceholder("Ej: Iluminación cocina").inputValue()) === "Circuito B", "'Usar' NO toca el nombre del circuito que se estaba escribiendo");

// --- 5. Persiste entre proyectos/sesiones (localStorage, no datos del proyecto) ---
await page.reload({ waitUntil: "networkidle" });
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
assert((await page.getByText(/📋 Circuitos frecuentes \(1\)/).count()) === 1, "Tras recargar la página (proyecto nuevo en memoria), el circuito frecuente SIGUE disponible");

// --- 6. Eliminar lo saca de la lista ---
await page.getByRole("button", { name: /📋 Circuitos frecuentes/ }).click();
await page.waitForTimeout(150);
await page.locator('button[title*="Eliminar"]').first().click();
await page.waitForTimeout(150);
assert((await page.getByText(/📋 Circuitos frecuentes \(0\)/).count()) === 1, "Eliminar saca el circuito de la lista (vuelve a 0)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/circuitos_frecuentes.png", fullPage: true });
await browser.close();
