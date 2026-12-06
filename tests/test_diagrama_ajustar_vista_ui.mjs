// Botón "Ajustar" del Diagrama unifilar (usuario, 2026-12-06, probando
// en su PC: "todavía tengo el problema del espacio en el diagrama
// unifilar... a partir de 5 [circuitos] no puedo alcanzar ver todos...
// tengo que alejarlo y se ve pequeño"). Mismo criterio que el botón
// "Ajustar" del Plano: calcula el zoom MÁS GRANDE que entra TODO el
// diagrama en el lienzo actual (cajaEnvolvente + ajustarAVentana, ver
// DiagramaUnifilar.jsx) — a diferencia de "Restablecer" (zoom fijo en
// 100%, puede no alcanzar) o de alejar a mano (deja todo chico aunque
// sobre espacio). "Autoorganizar" también llama a esto ahora, en vez
// de solo restablecer.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);

const panelDiagrama = page.getByRole("button", { name: "⇅ Autoorganizar" }).locator("xpath=ancestor::div[2]");
const svgDiagrama = panelDiagrama.locator("svg").last();
const grupoVista = svgDiagrama.locator("g").first();

async function leerTransformVista() {
  const t = await grupoVista.getAttribute("transform");
  const m = t.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  return { panX: parseFloat(m[1]), panY: parseFloat(m[2]), zoom: parseFloat(m[3]) };
}

async function agregarNodo(tipo, nombre) {
  await panelDiagrama.locator("select").first().selectOption({ label: tipo });
  await page.getByPlaceholder("Nombre (ej. Q1, TD-01)").fill(nombre);
  await page.getByRole("button", { name: "+ Agregar", exact: true }).click();
  await page.waitForTimeout(120);
}

// --- 1. "Ajustar" deshabilitado sin ningún nodo ---
const botonAjustar = panelDiagrama.getByRole("button", { name: "Ajustar", exact: true });
assert(await botonAjustar.isDisabled(), "Sin ningún nodo, 'Ajustar' está deshabilitado");

// --- 2. Un tablero + 12 circuitos — a zoom 100% esto desborda
//     claramente el ancho del lienzo (12 × 150px de celda > 1200px) ---
await agregarNodo("Acometida", "RED");
await agregarNodo("Tablero eléctrico", "TD1");
for (let i = 1; i <= 12; i++) await agregarNodo("Interruptor diferencial", "C" + i);

await page.getByRole("button", { name: "Conectar", exact: true }).click();
await page.waitForTimeout(100);
async function clickNodoPorTexto(texto) {
  await panelDiagrama.locator("svg text", { hasText: texto }).first().click();
  await page.waitForTimeout(80);
}
async function conectar(a, b) { await clickNodoPorTexto(a); await clickNodoPorTexto(b); }
await conectar("RED", "TD1");
for (let i = 1; i <= 12; i++) await conectar("TD1", "C" + i);

// --- 3. Autoorganizar YA deja todo a la vista (zoom reducido para que entre) ---
await panelDiagrama.getByRole("button", { name: "⇅ Autoorganizar" }).click();
await page.waitForTimeout(250);
assert(await botonAjustar.isEnabled(), "Con nodos ya creados, 'Ajustar' está habilitado");
const trasAutoorganizar = await leerTransformVista();
assert(trasAutoorganizar.zoom < 1, `"Autoorganizar" (con 12 circuitos) ya reduce el zoom para que entren todos, sin un click aparte en 'Ajustar' (real: zoom=${trasAutoorganizar.zoom})`);

// --- 4. Acercar mucho a mano "esconde" la mayoría de los circuitos ---
const box = await svgDiagrama.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, -200); await page.waitForTimeout(30); }
await page.waitForTimeout(100);
const trasAcercarManual = await leerTransformVista();
assert(trasAcercarManual.zoom > trasAutoorganizar.zoom, `Acercar a mano aumenta el zoom por encima del ajuste automático (real: ${trasAcercarManual.zoom})`);

// --- 5. "Ajustar" recupera un zoom que vuelve a mostrar TODO (como el de Autoorganizar) ---
await botonAjustar.click();
await page.waitForTimeout(200);
const trasAjustar = await leerTransformVista();
assert(Math.abs(trasAjustar.zoom - trasAutoorganizar.zoom) < 0.01, `"Ajustar" vuelve a calcular el mismo zoom que ya mostraba todo (real: ${trasAjustar.zoom}, esperado ≈${trasAutoorganizar.zoom})`);

// --- 6. Con ese zoom, el último circuito (C12) cae DENTRO del lienzo visible ---
const posC12 = await (async () => {
  const g = panelDiagrama.locator("svg g").filter({ has: page.locator("text", { hasText: "C12" }) }).last();
  const t = await g.getAttribute("transform");
  const m = t.match(/translate\(([-\d.]+), ?([-\d.]+)\)/);
  return { x: parseFloat(m[1]), y: parseFloat(m[2]) };
})();
const xEnPantalla = trasAjustar.panX + posC12.x * trasAjustar.zoom;
assert(xEnPantalla >= 0 && xEnPantalla <= box.width, `'C12' (el último circuito) cae dentro del ancho visible del lienzo tras 'Ajustar' (x en pantalla: ${xEnPantalla.toFixed(0)}, ancho lienzo: ${box.width.toFixed(0)})`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página durante todo el flujo");

await browser.close();
