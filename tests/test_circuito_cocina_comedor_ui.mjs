// Circuitos dedicados de tomacorrientes de cocina/comedor (NEC
// 210.11(C)(1)/210.52(B)) — usuario, 2026-12-11, proyecto real: un
// circuito "cocina" mezclaba iluminación con tomacorrientes en un solo
// circuito de 15A. Prueba la UI real: un circuito con una luminaria Y
// un tomacorriente, ambos ubicados en un ambiente "Cocina" del Plano,
// avisa la mezcla en "Circuitos y resultados" (NEC 210.52(B)) y,
// mientras no haya 2 circuitos dedicados de 20A, el banner agregado de
// 210.11(C)(1). Mismo patrón de Plano que test_proteccion_gfci_ui.mjs.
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

// --- 1. Circuito con una luminaria y un tomacorriente ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito Cocina");
await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Luminaria cocina");
await page.locator("label:has-text('P unitaria (W)')").locator("..").locator("input").fill("15");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Tomacorriente cafetera");
await page.locator("label:has-text('P unitaria (W)')").locator("..").locator("input").fill("650");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 2. Plano: calibrar + crear un ambiente "Cocina 1" ---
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

await panelPlano.getByRole("button", { name: "Calibrar por perímetro", exact: true }).click();
await page.waitForTimeout(150);
await panelPlano.locator("label", { hasText: "Asistencia de bordes" }).locator('input[type="checkbox"]').uncheck();
await page.waitForTimeout(80);
for (const punto of [{ x: 100, y: 100 }, { x: 500, y: 100 }, { x: 500, y: 500 }, { x: 100, y: 500 }]) {
  await click(punto);
}
await panelPlano.getByPlaceholder("Ej: 60").fill("32");
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

await panelPlano.getByRole("button", { name: "Generar ambiente", exact: true }).click();
await page.waitForTimeout(150);
await panelPlano.getByPlaceholder("Nombre (ej. Habitación #1)").fill("Cocina 1");
await panelPlano.getByPlaceholder("Ancho (m)").fill("2");
await panelPlano.getByPlaceholder("Largo (m)").fill("2");
await click({ x: 300, y: 300 });
await page.waitForTimeout(200);
assert((await panelPlano.getByText("Ambientes (1)").count()) === 1, "El ambiente 'Cocina 1' quedó creado");

const selectTipoAmbiente = panelPlano.locator("span", { hasText: "Tipo de ambiente:" }).locator("xpath=following-sibling::select[1]");
await selectTipoAmbiente.selectOption({ label: "Cocina" });
await page.waitForTimeout(150);

// --- 3. Ubicar AMBOS equipos dentro de "Cocina 1" ---
await page.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
const selectEquipoYaIngresado = panelPlano.locator("select", { hasText: "¿Equipo ya ingresado?" });

await selectEquipoYaIngresado.selectOption({ label: await selectEquipoYaIngresado.locator("option").filter({ hasText: "Luminaria cocina" }).textContent() });
await click({ x: 280, y: 280 });
await page.waitForTimeout(150);

await selectEquipoYaIngresado.selectOption({ label: await selectEquipoYaIngresado.locator("option").filter({ hasText: "Tomacorriente cafetera" }).textContent() });
await click({ x: 320, y: 320 });
await page.waitForTimeout(200);

// --- 4. "Circuitos y resultados": avisa la mezcla (210.52(B)) y el banner de mínimo 2 circuitos (210.11(C)(1)) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
assert(
  (await page.getByText(/Mezcla iluminación con un tomacorriente de cocina\/comedor/).count()) === 1,
  "Avisa la mezcla de iluminación + tomacorriente de cocina en el mismo circuito (NEC 210.52(B))"
);
assert(
  (await page.getByText(/menos de 2 circuitos de 20A dedicados exclusivamente/).count()) === 1,
  "Banner: faltan los 2 circuitos dedicados de 20A exigidos (NEC 210.11(C)(1))"
);
await page.screenshot({ path: "/tmp/claude-0/s/906102268636/scratchpad/aviso_cocina_comedor.png", fullPage: true });

// --- 5. Bajo REBT (IEC_ES) no debería avisar nunca (concepto propio de NEC/CIEN) ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "NEC ▾" }).click();
await page.getByRole("button", { name: "IEC", exact: true }).click();
await page.getByRole("button", { name: "Validar", exact: true }).click();
await page.waitForTimeout(250);
const botonContinuar = page.getByRole("button", { name: "Continuar y recalcular", exact: true });
if (await botonContinuar.count()) { await botonContinuar.click(); await page.waitForTimeout(200); }

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText(/Mezcla iluminación con un tomacorriente de cocina\/comedor/).count()) === 0, "Bajo REBT no avisa la mezcla (concepto propio de NEC/CIEN)");
assert((await page.getByText(/menos de 2 circuitos de 20A dedicados exclusivamente/).count()) === 0, "Bajo REBT tampoco muestra el banner de mínimo 2 circuitos");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
