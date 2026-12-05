// Leyenda fija en el lienzo del Plano (usuario, 2026-12-05, mirando 8
// referencias reales de planos eléctricos: "la mayoría tiene un cuadro
// de leyenda siempre visible" — hasta ahora DEC no tenía ninguna
// leyenda en ninguna parte). Se arma SOLO con los tipos de equipo que
// de verdad están colocados en el plano (no el catálogo completo),
// dedup por tipo (varios marcadores del mismo tipo cuentan 1 sola
// vez), alfabético por nombre. Vive en la esquina superior izquierda
// (arriba-derecha ya tiene "Pantalla completa", abajo-derecha ya tiene
// el zoom) y es colapsable. Si no hay ningún equipo colocado, o se
// apaga la capa "Equipos", no se dibuja ningún cuadro (vacío no tiene
// sentido).
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

const panelPlano = page.locator('div[style*="grid-template-columns: 1fr 280px"]').first();
const svg = panelPlano.locator("svg").last();
async function puntoPantallaDesdeImagen(puntoImagen) {
  const box = await svg.boundingBox();
  const transformAttr = await panelPlano.locator("svg > g").last().getAttribute("transform");
  const m = transformAttr.match(/translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)/);
  const panX = parseFloat(m[1]), panY = parseFloat(m[2]), zoom = parseFloat(m[3]);
  return { x: box.x + puntoImagen.x * zoom + panX, y: box.y + puntoImagen.y * zoom + panY };
}
async function colocarEquipo(tipoNombre, puntoImagen) {
  await panelPlano.getByRole("button", { name: "Colocar equipo", exact: true }).click();
  await page.waitForTimeout(100);
  const select = panelPlano.locator("select").filter({ has: page.locator(`option:has-text("${tipoNombre}")`) });
  await select.selectOption({ label: tipoNombre });
  const p = await puntoPantallaDesdeImagen(puntoImagen);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(150);
}

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Plano", exact: true }).click();
await page.waitForTimeout(300);
await page.locator('input[type="file"][accept="image/*,application/pdf"]').setInputFiles(DIR + "fixtures/plano_test.png");
await page.waitForTimeout(400);

// El botón de la leyenda incluye un ícono ▾/▸ ADEMÁS del texto, dentro
// del mismo <button> (mismo patrón que "Datos del circuito"/"Datos del
// equipo") — por eso se busca por rol con una regex SIN anclar al
// inicio (el nombre accesible real empieza con el ícono, no con
// "Leyenda"), nunca con getByText(exact) sobre ese botón puntual.
const botonLeyendaCualquiera = () => panelPlano.getByRole("button", { name: /Leyenda \(/ });

// --- 1. Sin calibrar/sin equipos: ninguna leyenda ---
assert((await botonLeyendaCualquiera().count()) === 0, "Sin ningún equipo colocado, no se dibuja ningún cuadro de leyenda");

await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).click();
await page.waitForTimeout(150);
let p = await puntoPantallaDesdeImagen({ x: 100, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(100);
p = await puntoPantallaDesdeImagen({ x: 500, y: 100 });
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(150);
await panelPlano.getByPlaceholder("Ej: 5").fill("5");
await panelPlano.getByRole("button", { name: "Calibrar", exact: true }).last().click();
await page.waitForTimeout(200);

// El botón de la leyenda tiene un ícono ▾/▸ ADEMÁS del texto "Leyenda
// (N)" dentro del mismo <button> (mismo patrón ya usado en
// "Datos del circuito"/"Datos del equipo") — por eso se matchea por
// rol sin "exact" (el nombre accesible real incluye el ícono), nunca
// con getByText(exact) sobre ese botón puntual.
const botonLeyenda = (n) => panelPlano.getByRole("button", { name: `Leyenda (${n})` });

// --- 2. Colocar 'Luminaria': aparece la leyenda con 1 entrada ---
await colocarEquipo("Luminaria", { x: 150, y: 150 });
assert((await botonLeyenda(1).count()) === 1, "Al colocar el primer equipo, aparece 'Leyenda (1)'");
assert((await panelPlano.getByText("Luminaria", { exact: true }).count()) >= 1, "La leyenda lista 'Luminaria'");

// --- 3. Colocar OTRO 'Luminaria' (mismo tipo): la leyenda NO duplica (dedup por tipo) ---
await colocarEquipo("Luminaria", { x: 250, y: 150 });
assert((await botonLeyenda(1).count()) === 1, "2 marcadores del MISMO tipo siguen contando como 1 sola entrada en la leyenda");

// --- 4. Colocar un tipo DISTINTO: la leyenda suma una entrada, orden alfabético ---
await colocarEquipo("Contacto (tomacorriente)", { x: 350, y: 150 });
assert((await botonLeyenda(2).count()) === 1, "Un tipo nuevo suma una entrada: 'Leyenda (2)'");
const filasLeyenda = botonLeyenda(2).locator("xpath=following-sibling::div[1]").locator("> div");
assert((await filasLeyenda.nth(0).innerText()).includes("Contacto"), "Orden alfabético: 'Contacto (tomacorriente)' antes que 'Luminaria'");
assert((await filasLeyenda.nth(1).innerText()).includes("Luminaria"), "...y 'Luminaria' después");

// --- 5. Cada entrada de la leyenda trae su propio punto de color (mismo color que el símbolo real en el lienzo) ---
const colorContacto = await filasLeyenda.nth(0).locator("span").first().evaluate((el) => getComputedStyle(el).backgroundColor);
assert(!!colorContacto && colorContacto !== "rgba(0, 0, 0, 0)", "'Contacto' trae su punto de color propio (no transparente)");

// Acotado al cuadro de la leyenda en sí (el <div> padre del botón) —
// "Contacto (tomacorriente)" también existe como texto en otros
// lugares de este panel (ej. el <select> de tipo de equipo, la lista
// lateral "Equipos en el plano"), así que buscarlo en TODO panelPlano
// daría falsos positivos al verificar que la leyenda se plegó.
const cajaLeyenda = botonLeyenda(2).locator("xpath=..");

// --- 6. Colapsar la leyenda: el botón sigue mostrando el conteo, pero la lista se oculta ---
await botonLeyenda(2).click();
await page.waitForTimeout(100);
assert((await botonLeyenda(2).count()) === 1, "El botón de la leyenda sigue visible, colapsada");
assert((await cajaLeyenda.getByText("Contacto (tomacorriente)", { exact: true }).count()) === 0, "...pero la lista de símbolos ya no se ve");

// --- 7. Reabrirla vuelve a mostrar la lista ---
await botonLeyenda(2).click();
await page.waitForTimeout(100);
assert((await cajaLeyenda.getByText("Contacto (tomacorriente)", { exact: true }).count()) === 1, "Tocar de nuevo el botón reabre la lista");

// --- 8. Apagar la capa 'Equipos' oculta también la leyenda (sin equipos dibujados, no hay nada que listar) ---
await panelPlano.locator("label", { hasText: "Equipos" }).locator('input[type="checkbox"]').uncheck();
await page.waitForTimeout(150);
assert((await botonLeyendaCualquiera().count()) === 0, "Apagar la capa 'Equipos' también oculta el cuadro de leyenda");

// --- 9. Volver a encenderla trae la leyenda de nuevo ---
await panelPlano.locator("label", { hasText: "Equipos" }).locator('input[type="checkbox"]').check();
await page.waitForTimeout(150);
assert((await botonLeyenda(2).count()) === 1, "Reactivar la capa 'Equipos' trae la leyenda de nuevo, con el mismo conteo");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
