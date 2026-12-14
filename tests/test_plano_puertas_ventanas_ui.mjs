// Puerta/Ventana en el Plano — pedido explícito del usuario (2026-12-12,
// "puedes añadir agregar puertas y ventanas"), confirmado como puramente
// visual/decorativo (como un equipo más, sin entidadId, sin efecto en
// ningún cálculo eléctrico) — mismo criterio ya usado para "Caja de
// empalme"/"Fuente de agua" (entidadVinculada: null, soloPlano: true).
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. "Puerta"/"Ventana" NO deben ofrecerse en el Diagrama unifilar
//     (soloPlano: true) — no tienen ningún provecho en la topología
//     eléctrica, a diferencia de un tablero o un circuito. ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "+ Agregar", exact: true }).click();
await page.waitForTimeout(150);
const selectTipoDiagrama = page.locator("select").filter({ has: page.locator('option[value="acometida"]') }).first();
assert((await selectTipoDiagrama.locator('option[value="puerta"]').count()) === 0, "'Puerta' NO aparece en el catálogo del Diagrama unifilar");
assert((await selectTipoDiagrama.locator('option[value="ventana"]').count()) === 0, "'Ventana' NO aparece en el catálogo del Diagrama unifilar");

// --- 1. Armar un plano simple y colocar una Puerta y una Ventana ---
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "+ Crear plano sin imagen" }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: 10").fill("3");
await page.getByPlaceholder("Ej: 8").fill("3");
await page.getByRole("button", { name: "+ Crear marco" }).click();
await page.waitForTimeout(300);

// Mismo truco de siempre: TODOS los sub-tabs de Esquemas quedan montados
// a la vez, así que ubicamos el panel real por el texto EXACTO de su
// encabezado (el visual "PLANO INTELIGENTE" es solo CSS text-transform —
// el texto real del DOM es "Plano inteligente").
const panelPlano = page.locator("div").filter({ hasText: /^Plano inteligente$/ }).locator("xpath=../..");

await page.getByRole("button", { name: "Generar ambiente", exact: true }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Nombre (ej. Habitación #1)").fill("Cuarto");
await page.getByPlaceholder("Ancho (m)").fill("2.5");
await page.getByPlaceholder("Largo (m)").fill("2.5");
const svgCanvas = panelPlano.locator("svg").first();
const box = await svgCanvas.boundingBox();
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await page.waitForTimeout(300);

await page.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
const selectTipoPlano = panelPlano.locator("select").filter({ has: page.locator('option[value="puerta"]') }).first();

await selectTipoPlano.selectOption("puerta");
await page.waitForTimeout(100);
// Sin vincular a ninguna entidad: "puerta" no tiene entidadVinculada, el
// selector "Vincular a" no debe aparecer para este tipo.
assert((await panelPlano.locator("text=— Sin vincular —").count()) === 0, "'Puerta' no ofrece ningún selector de vincular (no tiene entidadVinculada)");
await page.mouse.click(box.x + box.width / 2 - 60, box.y + box.height / 2);
await page.waitForTimeout(200);

await selectTipoPlano.selectOption("ventana");
await page.waitForTimeout(100);
await page.mouse.click(box.x + box.width / 2 + 60, box.y + box.height / 2);
await page.waitForTimeout(200);

// --- 2. La leyenda del plano reconoce los 2 tipos nuevos ---
assert((await panelPlano.getByText("Puerta", { exact: true }).count()) >= 1, "La leyenda del plano muestra 'Puerta'");
assert((await panelPlano.getByText("Ventana", { exact: true }).count()) >= 1, "La leyenda del plano muestra 'Ventana'");

// --- 3. Directorio: aparecen como equipos del plano, sin romper nada ---
await page.getByRole("button", { name: "Directorio", exact: true }).click();
await page.waitForTimeout(300);
const panelDirectorio = page.getByText("Directorio — tableros, diagrama y plano desde un solo lugar", { exact: true }).locator("xpath=..");
assert((await panelDirectorio.getByText(/Equipos en el plano \(2\)/).count()) === 1, "Directorio cuenta las 2 marcas (Puerta + Ventana) en 'Equipos en el plano'");
// El tipo se muestra en un <span> (uppercase solo por CSS) — el texto REAL
// del DOM respeta mayúsculas/minúsculas, mismo criterio ya usado para las
// filas del Diagrama unifilar.
assert((await panelDirectorio.locator("span").filter({ hasText: /^Puerta$/ }).count()) === 1, "'Puerta' aparece en el árbol del Directorio");
assert((await panelDirectorio.locator("span").filter({ hasText: /^Ventana$/ }).count()) === 1, "'Ventana' aparece en el árbol del Directorio");

// --- 4. No afectan ningún cálculo: el proyecto sigue sin circuitos ni
//     totales, 100% consistente con ser un elemento puramente visual ---
assert((await panelDirectorio.getByText(/Tableros, circuitos y equipos \(0\)/).count()) === 1, "Puerta/Ventana NO crean ningún circuito/equipo eléctrico (siguen en 0)");

// --- 5. Persistencia: guardar y reabrir conserva ambas marcas ---
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.waitForTimeout(100);
const [descarga] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "↓ Guardar (.pdf)" }).click(),
]);
const rutaDescargada = DIR + "tmp/plano_puertas_ventanas.pdf";
await descarga.saveAs(rutaDescargada);
await page.waitForTimeout(200);

await page.reload({ waitUntil: "networkidle" });
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.locator("label", { hasText: "Abrir" }).locator('input[type="file"]').setInputFiles(rutaDescargada);
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Directorio", exact: true }).click();
await page.waitForTimeout(300);
const panelDirectorio2 = page.getByText("Directorio — tableros, diagrama y plano desde un solo lugar", { exact: true }).locator("xpath=..");
assert((await panelDirectorio2.getByText(/Equipos en el plano \(2\)/).count()) === 1, "Puerta y Ventana persisten tras guardar y reabrir el proyecto");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/plano_puertas_ventanas.png", fullPage: true });
await browser.close();
