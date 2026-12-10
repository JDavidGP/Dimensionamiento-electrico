// Desvío físico del interruptor conmutado (BACKLOG item 10) —
// usuario, 2026-12-07: "panel → interruptor → luminaria" es un
// desvío real que DEC solo mide si la ruta trazada pasa literalmente
// por el interruptor. Decisión del usuario (AskUserQuestion,
// 2026-12-10): solo un aviso/recordatorio (sin detectar geometría) —
// dispara siempre que un interruptor controla una luminaria
// (Marcador.controlaMarcadorIds), universal (no depende de la
// normativa). Prueba la UI real: el aviso aparece junto al marcador
// de la luminaria en el Plano Y junto al equipo en "Circuitos y
// resultados" en cuanto se vincula el interruptor, y desaparece si se
// quita el vínculo.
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

// --- 1. Circuito + equipo "Lámpara LED pasillo" (tipo de marcador se autodetecta como luminaria por el nombre) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito desvío");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

await page.getByPlaceholder("Ej: Refrigerador").fill("Lámpara LED pasillo");
await page.locator("label", { hasText: "P unitaria (W)" }).locator("xpath=following-sibling::input[1]").fill("15");
await page.getByRole("button", { name: "+ Agregar equipo" }).click();
await page.waitForTimeout(200);

// --- 2. Plano: cargar imagen y colocar la luminaria + un interruptor conmutado ---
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
await panelPlano.getByPlaceholder("Ej: 60").fill("32"); // 1600px de perímetro -> 0.02 m/px
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "Colocar equipo", exact: true }).click();
await page.waitForTimeout(150);
const selectEquipoYaIngresado = panelPlano.locator("select", { hasText: "¿Equipo ya ingresado?" });
await selectEquipoYaIngresado.selectOption({ label: await selectEquipoYaIngresado.locator("option").filter({ hasText: "Lámpara LED pasillo" }).textContent() });
await click({ x: 200, y: 200 });
await page.waitForTimeout(200);

// Tras colocar la luminaria, "¿Equipo ya ingresado?" queda sin opciones (ya se colocó su única unidad) — hay que
// cambiar el TIPO a mano para el interruptor (no es un "equipo ya ingresado", no tiene entidad real).
const selectTipoEquipo = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Interruptor conmutado")') });
await selectTipoEquipo.selectOption({ label: "Interruptor conmutado (3 vías)" });
await click({ x: 400, y: 400 });
await page.waitForTimeout(200);

// --- 3. Sin vincular todavía: ningún aviso de desvío ---
assert((await panelPlano.getByText(/controla un interruptor conmutado/).count()) === 0, "Sin vincular el interruptor, no aparece ningún aviso de desvío");

// --- 4. Vincular el interruptor a la luminaria ("Controla la luminaria") ---
const selectControla = panelPlano.locator("select").filter({ has: page.locator('option:has-text("Controla:")') });
await selectControla.selectOption({ label: await selectControla.locator("option").filter({ hasText: "Lámpara LED pasillo" }).textContent() });
await page.waitForTimeout(200);

// --- 5. Ahora sí: aviso junto al marcador de la luminaria en el Plano ---
assert((await panelPlano.getByText(/Esta luminaria la controla un interruptor conmutado/).count()) === 1, "Tras vincular, aparece el aviso de desvío junto al marcador de la luminaria");

// --- 6. La misma advertencia aparece en "Circuitos y resultados", junto al equipo ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByText(/Circuito desvío · mixto/).click();
await page.waitForTimeout(150);
assert((await page.getByText(/Esta luminaria la controla un interruptor conmutado/).count()) === 1, "La misma advertencia aparece en 'Circuitos y resultados', junto al equipo");

// --- 7. Quitar el vínculo: el aviso desaparece en los 2 lados ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await panelPlano.getByRole("button", { name: "Quitar vínculo", exact: true }).click();
await page.waitForTimeout(200);
assert((await panelPlano.getByText(/controla un interruptor conmutado/).count()) === 0, "Tras quitar el vínculo, el aviso desaparece en el Plano");

await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText(/controla un interruptor conmutado/).count()) === 0, "...y también en 'Circuitos y resultados'");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
