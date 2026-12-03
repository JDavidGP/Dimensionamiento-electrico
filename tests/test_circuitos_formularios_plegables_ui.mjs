// "Circuitos y resultados" — formularios plegables detrás de un botón
// (usuario, 2026-12-03, pensando el layout mobile de esta pestaña: "2
// botones, los de formularios donde ingresas datos" en vez de un
// tercero para la lista — "la lista... es lo que se consulta todo el
// tiempo, no algo que se llena una vez"). Arrancan ABIERTOS (no
// ocultos) a propósito: es el flujo principal de la pestaña, no una
// herramienta opcional como "Importar equipos por texto". Se auto-
// reabren al editar/elegir un circuito (elegido vía AskUserQuestion:
// "se abre solo").
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);

// --- 1. Arrancan abiertos (no hace falta tocar nada para ver los campos) ---
assert(await page.getByPlaceholder("Ej: Iluminación cocina").isVisible(), "'Datos del circuito' arranca abierto — el campo Nombre ya se ve");
assert((await page.getByText("Crea o selecciona un circuito arriba para poder agregarle equipos.", { exact: true }).count()) === 1, "'Datos del equipo' arranca abierto — muestra el aviso de 'crea un circuito primero'");

// --- 2. Se pliegan al tocar su propio botón ---
const botonSeccionCircuito = page.getByRole("button", { name: "Datos del circuito" });
await botonSeccionCircuito.click();
await page.waitForTimeout(150);
assert(!(await page.getByPlaceholder("Ej: Iluminación cocina").isVisible().catch(() => false)), "Tras tocar su botón, 'Datos del circuito' se pliega (el campo Nombre ya no está)");

// --- 3. Crear un circuito real para seguir probando (reabrir primero) ---
await botonSeccionCircuito.click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito A");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("8");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito B");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("8");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 4. Plegar "Datos del equipo" y elegir "Circuito A" en la lista —
//     debe REABRIRSE solo (no hace falta tocar su botón). ---
const botonSeccionEquipo = page.getByRole("button", { name: "Datos del equipo" });
await botonSeccionEquipo.click();
await page.waitForTimeout(150);
assert((await page.getByText("en: Circuito B", { exact: true }).count()) === 0, "'Datos del equipo' quedó plegado (ya no se ve 'en: Circuito B', auto-seleccionado al crearlo)");
await page.getByText("Circuito A", { exact: false }).first().click();
await page.waitForTimeout(150);
assert((await page.getByText("en: Circuito A", { exact: true }).count()) === 1, "Elegir 'Circuito A' en la lista reabre 'Datos del equipo' solo, ya con 'en: Circuito A'");

// --- 5. Plegar "Datos del circuito" y tocar "Editar circuito" en la
//     lista — debe REABRIRSE solo, con los datos cargados. ---
await page.getByRole("button", { name: "Datos del circuito" }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Editar circuito Circuito A" }).click();
await page.waitForTimeout(150);
assert((await page.locator('input[value="Circuito A"]').count()) >= 1, "'Editar circuito' reabre 'Datos del circuito' solo, con 'Circuito A' ya cargado en el campo Nombre");
assert((await page.getByRole("button", { name: "Editando circuito" }).count()) === 1, "El título de la sección cambia a 'Editando circuito' mientras se edita");

// --- 6. La lista de circuitos NUNCA estuvo detrás de ningún botón —
//     sigue ahí sea cual sea el estado de los otros 2. ---
assert((await page.getByText("Circuito A", { exact: false }).count()) >= 1, "La lista de circuitos (Circuito A) sigue visible sin tocar ningún botón de lista");
assert((await page.getByText("Circuito B", { exact: false }).count()) >= 1, "La lista de circuitos (Circuito B) también sigue visible");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
