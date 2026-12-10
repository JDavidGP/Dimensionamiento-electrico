// Etiqueta DERIVADA de una ruta de conductor, en la UI real — usuario,
// 2026-12-10 (BACKLOG.md item 4): "las cajas de empalme [son] un
// referente entre el panel ... y los equipos [con los] que estan
// vinculados". Traza un solo ducto continuo Tablero → Caja de empalme
// → Luminaria (la caja EN EL MEDIO del camino, el caso real más común
// confirmado con el usuario) y verifica que "Rutas de conductor"
// muestra la etiqueta derivada junto al nombre libre de la ruta — sin
// pisarlo. Ver PlanoMediator.etiquetaRuta para la capa pura.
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

// --- 1. Tablero "Tablero principal" (etiqueta auto "TD1", primer tablero) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("Tablero principal etiqueta");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(200);

// --- 2. Circuito (etiqueta auto "C1", sin tablero asignado) + equipo "Luz etiqueta" (luminaria por nombre) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito etiqueta");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Luz etiqueta");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("15");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 3. Plano: imagen + calibración (400px = 5m) ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
const svgPlano = panelPlano.locator("svg").last();
const REGEX_PAN_ZOOM = /translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/;
async function grupoPanZoomPlano() {
  const grupos = await panelPlano.locator("svg > g").all();
  for (const g of grupos) {
    const t = await g.getAttribute("transform");
    if (t && REGEX_PAN_ZOOM.test(t)) return g;
  }
  throw new Error("No se encontró el grupo de pan/zoom del Plano.");
}
async function puntoPantallaDesdeImagen(puntoImagen) {
  const grupo = await grupoPanZoomPlano();
  const box = await svgPlano.boundingBox();
  const t = await grupo.getAttribute("transform");
  const m = t.match(REGEX_PAN_ZOOM);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}
async function click(puntoImagen) {
  const p = await puntoPantallaDesdeImagen(puntoImagen);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(100);
}

await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
await click({ x: 100, y: 100 });
await click({ x: 500, y: 100 });
await panelPlano.getByPlaceholder("Ej: 5").fill("5");
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

// --- 4. Colocar los 3 marcadores: Tablero, Caja de empalme, Luminaria ---
const PANEL_PT = { x: 100, y: 300 };
const CAJA_PT = { x: 200, y: 300 };
const LUZ_PT = { x: 300, y: 300 };

await panelPlano.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
const selectTipoEquipo = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Tablero eléctrico")') });
await selectTipoEquipo.selectOption({ label: "Tablero eléctrico" });
await page.waitForTimeout(100);
const selectVincularTablero = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Vincular a")') });
await selectVincularTablero.selectOption({ label: "Tablero principal etiqueta" });
await click(PANEL_PT);
await page.waitForTimeout(200);

const selectTipoEquipo2 = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Caja de empalme")') });
await selectTipoEquipo2.selectOption({ label: "Caja de empalme" });
await panelPlano.getByPlaceholder("Nombre (opcional)").first().fill("Caja etiqueta");
await click(CAJA_PT);
await page.waitForTimeout(200);

const selectEquipoYaIngresado = panelPlano.locator("select", { hasText: "¿Equipo ya ingresado?" });
await selectEquipoYaIngresado.selectOption({ label: await selectEquipoYaIngresado.locator("option").filter({ hasText: "Luz etiqueta" }).textContent() });
await click(LUZ_PT);
await page.waitForTimeout(200);

assert((await page.getByText(/Equipos en el plano \(3\)/).count()) >= 1, "Los 3 marcadores quedaron colocados (tablero + caja + luminaria)");

// --- 5. Trazar UN SOLO ducto continuo: panel → caja → luminaria (la caja EN EL MEDIO) ---
await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(150);
for (const punto of [PANEL_PT, CAJA_PT, LUZ_PT]) await click(punto);
await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("dialog").locator("input").fill("Ducto etiqueta");
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(250);

assert((await panelPlano.getByText("Rutas de conductor (1)").count()) === 1, "Se trazó un único ducto con los 3 puntos");

// --- 6. La etiqueta derivada muestra el camino completo: Tablero → Caja → equipo (id corto), sin pisar el nombre libre "Ducto etiqueta" ---
assert((await panelPlano.locator('input[value="Ducto etiqueta"]').count()) === 1, "El nombre libre de la ruta sigue siendo \"Ducto etiqueta\" (nunca se pisa)");
assert(
  (await panelPlano.getByText(/TD1 → Caja etiqueta → C1-E1/).count()) === 1,
  "La etiqueta derivada muestra el camino completo: Tablero (TD1) → Caja (Caja etiqueta) → equipo (id corto C1-E1)"
);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
