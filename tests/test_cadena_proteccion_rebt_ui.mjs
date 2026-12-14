// Cadena de protección en el Diagrama unifilar (bajo IEC_ES/REBT) —
// usuario, 2026-11-28: "quiero que también se vea reflejado esa
// jerarquía en el diagrama unifilar" (IGA → DPS → ID → circuitos,
// ITC-BT-17/23/25), discutido junto al bug de importación de PDF que
// confundía estos mismos dispositivos con circuitos. Botón explícito
// en "Tableros" ("↻ Armar/actualizar diagrama desde este tablero") —
// NO automático en cada edición, ver nota larga en hooks/useCircuitos.ts
// (sincronizarCadenaProteccionREBT). Cubre: creación de la cadena
// (IGA/Barra/DPS/diferencial), que reconecta los equipos que colgaban
// directo del tablero (uno con diferencial asignado, otro sin), y que
// correrlo de nuevo es idempotente (no duplica nada). Extendido a
// NEC/CIEN (usuario, 2026-12-12) — ver test_cadena_proteccion_nec_ui.mjs
// para esa variante (DPS/Diferencial se saltan solos, nodo "Breaker
// principal" en vez de "IGA").
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 0. Normativa IEC_ES (REBT) — esta cadena es exclusiva de esa normativa ---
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

// --- 1. Tablero CGMP, con DPS marcado ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("CGMP");
await page.getByText("¿Lleva protector contra sobretensiones (DPS)?", { exact: true }).click();
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(300);

// --- 2. Diferencial ID-1 ---
assert((await page.getByRole("button", { name: "Diferenciales (ID)" }).count()) === 1, "El panel de Diferenciales aparece bajo IEC_ES");
await page.getByRole("button", { name: "+ Nuevo diferencial" }).click();
await page.getByPlaceholder("Ej: ID planta baja").fill("ID-1");
await page.getByRole("button", { name: "+ Crear diferencial" }).click();
await page.waitForTimeout(200);

// --- 3. 2 circuitos (C1/C2), ambos en CGMP — SOLO C1 asignado a ID-1 ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

async function crearCircuito(nombre, etiqueta) {
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(nombre);
  await page.getByPlaceholder("Ej: TD1-C3", { exact: true }).fill(etiqueta);
  await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("8");
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(150);
  await page.getByLabel(`Tablero de ${nombre}`).selectOption({ label: "CGMP" });
  await page.waitForTimeout(150);
}
await crearCircuito("Iluminación", "C1");
await crearCircuito("Tomas", "C2");

await page.getByLabel("Diferencial de Iluminación").selectOption({ label: "ID-1" });
await page.waitForTimeout(150);

// --- 4. Equipos por texto a ambos circuitos (arma Acometida→CGMP→equipo solo) ---
await page.getByText("¿Preferís pegar una lista? Importar equipos por texto").click();
await page.waitForTimeout(150);
await page.locator("textarea").fill("C1\n1 Luz sencilla 60W\nC2\n1 Toma cocina 100W");
await page.getByRole("button", { name: "Previsualizar", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: /Importar \d+ equipos?/ }).click();
await page.waitForTimeout(300);

// --- 5. Botón de sincronización, en Tableros ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
const botonCadena = page.getByRole("button", { name: "↻ Armar/actualizar diagrama desde este tablero", exact: true });
// El tablero puede quedar abierto o cerrado al volver a esta pestaña
// (quedó abierto automáticamente al crearlo, ver setTableroActivoId en
// PanelTableros.tsx) — un solo click SIEMPRE lo cerraría si ya estaba
// abierto, por eso se chequea antes de clickear.
if ((await botonCadena.count()) === 0) {
  await page.getByText("CGMP", { exact: true }).first().click();
  await page.waitForTimeout(200);
}
await botonCadena.click();
await page.waitForTimeout(300);
assert(
  (await page.getByText(/se agregó\/completó la cadena IGA → DPS → diferencial/).count()) === 1,
  "Avisa que armó la cadena (con DPS, ya que el tablero lo tiene marcado)"
);

// --- 6. El diagrama ya la muestra: IGA, Barra, DPS, ID-1 (vinculado) ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);

const svg = page.locator("svg").last();
assert((await svg.getByText("Acometida").count()) === 1, "Un solo nodo Acometida");
assert((await svg.getByText(/^CGMP$/).count()) === 1, "Un solo nodo de tablero (CGMP)");
assert((await svg.getByText(/^IGA$/).count()) === 1, "Aparece el IGA (interruptor general), uno solo");
assert((await svg.getByText(/^Barra$/).count()) === 1, "Aparece la barra de distribución tras el IGA");
assert((await svg.getByText(/^DPS$/).count()) === 1, "Aparece el DPS (el tablero lo tiene marcado)");
assert((await svg.getByText("ID-1", { exact: true }).count()) === 1, "Aparece el nodo del diferencial ID-1, vinculado a la entidad real");

// --- 6b. Nodo "Circuito (PIA)" integrado a la sincronización (usuario,
//     2026-12-08, auditoría "diagrama unifilar automático") — uno por
//     cada Circuito real (etiqueta corta C1/C2), tanto para el que SÍ
//     tiene diferencial asignado (C1→ID-1) como el que no (C2→Barra
//     directo), nunca saltándose ese nodo. ---
assert((await svg.getByText("C1", { exact: true }).count()) === 1, "Aparece el nodo 'Circuito (PIA)' de C1 (con diferencial asignado)");
assert((await svg.getByText("C2", { exact: true }).count()) === 1, "Aparece el nodo 'Circuito (PIA)' de C2 (sin diferencial, cuelga directo de la Barra)");

// --- 7. Correrlo de nuevo es idempotente: ni duplica nodos ni los re-crea ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(200);
if ((await botonCadena.count()) === 0) {
  await page.getByText("CGMP", { exact: true }).first().click();
  await page.waitForTimeout(200);
}
await botonCadena.click();
await page.waitForTimeout(300);
assert(
  (await page.getByText(/ya tenía su cadena de protección al día/).count()) === 1,
  "La 2da corrida avisa que ya estaba al día (no reporta nodos nuevos)"
);

await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);
assert((await svg.getByText(/^IGA$/).count()) === 1, "Sigue habiendo UN SOLO IGA tras correrlo de nuevo (no se duplicó)");
assert((await svg.getByText(/^Barra$/).count()) === 1, "Sigue habiendo UNA SOLA barra tras correrlo de nuevo");
assert((await svg.getByText(/^DPS$/).count()) === 1, "Sigue habiendo UN SOLO DPS tras correrlo de nuevo");
assert((await svg.getByText("ID-1", { exact: true }).count()) === 1, "Sigue habiendo UN SOLO nodo de ID-1 tras correrlo de nuevo");
assert((await svg.getByText("C1", { exact: true }).count()) === 1, "Sigue habiendo UN SOLO nodo de C1 tras correrlo de nuevo");
assert((await svg.getByText("C2", { exact: true }).count()) === 1, "Sigue habiendo UN SOLO nodo de C2 tras correrlo de nuevo");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/cadena_proteccion_rebt.png", fullPage: true });
await browser.close();
