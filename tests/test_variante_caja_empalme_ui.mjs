// Modelo/tamaño real de "Caja de empalme" (BACKLOG.md item 1, usuario
// 2026-12-07) — selector con las variantes de catálogo confirmadas
// (dimensión + entradas + Ø tubo + fabricante, ver modules/plano/
// variantesCajaEmpalme.ts). Puramente documental, gateado a IEC_ES
// (REBT): el catálogo en pulgadas para NEC/CIEN todavía no está
// investigado, así que bajo esas normativas el selector no se ofrece
// en vez de inventar equivalencias.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
function selectTipoEquipoPlano() {
  return panelPlano.locator("select").filter({ has: page.locator('option:has-text("Caja de empalme")') });
}
async function puntoPantallaDesdeImagen(puntoImagen) {
  const svg = panelPlano.locator("svg").last();
  const box = await svg.boundingBox();
  const transformAttr = await panelPlano.locator("svg > g").last().getAttribute("transform");
  const m = transformAttr.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}

// --- 1. Plano: cargar imagen, calibrar, colocar 1 caja de empalme (normativa por defecto: NEC) ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

await page.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
let p = await puntoPantallaDesdeImagen({ x: 100, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(100);
p = await puntoPantallaDesdeImagen({ x: 500, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: 5").fill("5");
await page.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
await selectTipoEquipoPlano().selectOption({ label: "Caja de empalme" });
await page.getByPlaceholder("Nombre (opcional)").first().fill("CE-1");
p = await puntoPantallaDesdeImagen({ x: 400, y: 300 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(300);
assert((await page.getByText(/Equipos en el plano \(1\)/).count()) >= 1, "Se creó 1 marcador de 'Caja de empalme'");

assert((await page.getByText("Modelo/tamaño:").count()) === 0, "Bajo NEC (normativa por defecto), el selector de Modelo/tamaño NO aparece (catálogo solo confirmado en REBT/mm)");

// --- 2. Cambiar normativa a IEC (REBT) ---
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

// --- 3. Volver al Plano: el marcador "CE-1" sigue ahí, ahora con el selector ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);

assert((await page.locator('input[value="CE-1"]').count()) >= 1, "El marcador 'CE-1' sigue existiendo tras cambiar de normativa");
const selectModelo = page.locator("label, span", { hasText: "Modelo/tamaño:" }).locator("xpath=following-sibling::select[1]");
assert((await selectModelo.count()) === 1, "Bajo REBT (IEC_ES), el selector de Modelo/tamaño SÍ aparece");
assert((await selectModelo.inputValue()) === "", "Por defecto, 'Sin especificar' (no se fuerza ninguna variante)");

// --- 4. Elegir una variante real del catálogo confirmado ---
await selectModelo.selectOption({ label: "100×100×45 — 12×Ø25 — genérico (Obramat)" });
await page.waitForTimeout(150);
assert((await selectModelo.inputValue()) === "generico_100x100x45", "La variante elegida queda guardada en el marcador");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
