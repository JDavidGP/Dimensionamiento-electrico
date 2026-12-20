// "Diagrama multifilar" — reemplaza a "Diagrama sobre plano" en la
// sub-pestaña de Esquemas (usuario, 2026-12-20, BACKLOG.md item 20:
// "vamos con ocultar Diagrama sobre plano y poner multifilar en su
// lugar"). Prueba end-to-end: "Diagrama sobre plano" ya NO aparece
// como botón; "Diagrama multifilar" sí, y dibuja conductores reales
// (no la línea genérica) sobre un tramo vinculado a un circuito real.
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto((process.env.BASE_URL || "http://localhost:4343"), { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) {
    console.error("FALLO:", msg);
    process.exitCode = 1;
  } else {
    console.log("OK:", msg);
  }
}

// --- 1. Crear un circuito mono (NEC por defecto: neutro=1 siempre, ver sugerirConductoresRol) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito multifilar");
await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("5");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);

// --- 2. Esquemas: "Diagrama sobre plano" ya NO existe; "Diagrama multifilar" sí ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
assert((await page.getByRole("button", { name: "Diagrama sobre plano", exact: true }).count()) === 0, "'Diagrama sobre plano' ya no aparece como botón (oculta por MOSTRAR_DIAGRAMA_SOBRE_PLANO)");
assert((await page.getByRole("button", { name: "Diagrama multifilar", exact: true }).count()) === 1, "'Diagrama multifilar' aparece en su lugar");

// --- 3. Plano: cargar imagen, calibrar, trazar un conductor y vincularlo al circuito ---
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
await panelPlano.getByPlaceholder("Ej: 60").fill("32"); // 1600px -> 0.02 m/px
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

await panelPlano.getByRole("button", { name: "Trazar conductor", exact: true }).click();
await page.waitForTimeout(100);
await click({ x: 100, y: 300 });
await click({ x: 350, y: 300 });
await panelPlano.getByRole("button", { name: /Terminar ruta/ }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(200);

await panelPlano.locator("select").filter({ hasText: "Vincular a" }).selectOption({ label: "Circuito multifilar" });
await page.waitForTimeout(150);

// --- 4. "Diagrama multifilar": el tramo vinculado dibuja conductores reales ---
await page.getByRole("button", { name: "Diagrama multifilar", exact: true }).click();
await page.waitForTimeout(300);

const panelMultifilar = page.getByText(/Cableado real del Plano/).locator("xpath=..");
const textoResumen = await panelMultifilar.textContent();
console.log("Texto resumen diagrama multifilar:", textoResumen);
assert(/1 tramo con cableado resuelto/.test(textoResumen), `El resumen informa 1 tramo con cableado resuelto (real: "${textoResumen}")`);

// El circuito mono aporta 1 fase (Negro, #2b2b2b bajo NEC) + 1 neutro
// (Blanco, #f2f2ec) — ver HEX_POR_NOMBRE_COLOR en PlanoCanvas.tsx.
// Cada conductor se dibuja con un halo (stroke=colores.bg) + la línea
// de color real encima, así que cada uno aporta 2 <line>, nunca 1 sola.
const lineasFase = panelMultifilar.locator('line[stroke="#2b2b2b"]');
const lineasNeutro = panelMultifilar.locator('line[stroke="#f2f2ec"]');
assert((await lineasFase.count()) >= 1, `Se dibuja al menos 1 línea de fase (Negro) (real: ${await lineasFase.count()})`);
assert((await lineasNeutro.count()) >= 1, `Se dibuja al menos 1 línea de neutro (Blanco) — el circuito mono siempre lleva neutro (real: ${await lineasNeutro.count()})`);

await page.screenshot({ path: DIR + "tmp/plano_multifilar.png", fullPage: true });

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
