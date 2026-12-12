// Cadena de protección en el Diagrama unifilar, bajo NEC/CIEN — usuario,
// 2026-12-12: "sigue siendo un poco molesto estar ingresando los datos
// en diagrama unifilar". El botón "↻ Armar/actualizar diagrama desde
// este tablero" (hooks/useCircuitos.ts, sincronizarCadenaProteccionREBT)
// ya existía pero estaba gateado solo a IEC_ES/REBT — revisando el
// código, DPS/Diferencial YA eran pasos opcionales (solo si
// tablero.llevaDPS / circuito.diferencialId, ambos campos a su vez solo
// existentes bajo IEC_ES) así que bajo NEC/CIEN se saltan solos sin
// tocar nada — se extendió sacando el gateo y usando "Breaker
// principal" en vez de "IGA" para el nodo del interruptor principal
// (mismo criterio ya usado en PanelTableros.tsx, etiquetaIGA). Ver
// test_cadena_proteccion_rebt_ui.mjs para la variante IEC_ES completa
// (con DPS/Diferencial).
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1400 } });
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

// --- 1. Tablero (normativa por defecto: NEC) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("TD1");
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(300);

// --- 2. 2 circuitos, ambos en TD1 ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(300);

async function crearCircuito(nombre, etiqueta) {
  await page.getByPlaceholder("Ej: Iluminación cocina").fill(nombre);
  await page.getByPlaceholder("Ej: TD1-C3", { exact: true }).fill(etiqueta);
  await page.locator("label:has-text('Distancia (m)')").locator("..").locator("input").fill("8");
  await page.getByRole("button", { name: "+ Crear circuito" }).click();
  await page.waitForTimeout(150);
  await page.getByLabel(`Tablero de ${nombre}`).selectOption({ label: "TD1" });
  await page.waitForTimeout(150);
}
await crearCircuito("Iluminación", "C1");
await crearCircuito("Tomas", "C2");

// --- 3. Equipos por texto a ambos circuitos (arma Acometida→TD1→equipo solo) ---
await page.getByText("¿Preferís pegar una lista? Importar equipos por texto").click();
await page.waitForTimeout(150);
await page.locator("textarea").fill("C1\n1 Luz sencilla 60W\nC2\n1 Toma cocina 100W");
await page.getByRole("button", { name: "Previsualizar", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: /Importar \d+ equipos?/ }).click();
await page.waitForTimeout(300);

// --- 4. Botón de sincronización, SIN cambiar de normativa (sigue en NEC) ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);
const botonCadena = page.getByRole("button", { name: "↻ Armar/actualizar diagrama desde este tablero", exact: true });
assert((await botonCadena.count()) === 1, "El botón de armar diagrama YA aparece bajo NEC (antes solo existía bajo IEC_ES)");
await botonCadena.click();
await page.waitForTimeout(300);
assert(
  // El aviso en TEXTO (PanelTableros.tsx, etiquetaIGA) usa "breaker
  // principal" completo, en minúscula — distinto del nodo del diagrama
  // (useCircuitos.ts, etiquetaInterruptorPrincipal), que abrevia a
  // "Breaker ppal." para entrar en el límite de 16 caracteres del nodo.
  (await page.getByText(/se agregó\/completó la cadena breaker principal.*circuito\(s\) de "TD1"/).count()) === 1,
  "Avisa que armó la cadena, citando 'breaker principal' (no 'IGA') bajo NEC"
);

// --- 5. El diagrama ya la muestra: Acometida, TD1, Breaker ppal., Barra, C1/C2 — SIN DPS ni Diferencial ---
await page.getByRole("button", { name: "Esquemas", exact: true }).click();
await page.waitForTimeout(150);
await page.getByRole("button", { name: "Diagrama unifilar", exact: true }).click();
await page.waitForTimeout(300);

const svg = page.locator("svg").last();
assert((await svg.getByText("Acometida").count()) === 1, "Un solo nodo Acometida");
assert((await svg.getByText(/^TD1$/).count()) === 1, "Un solo nodo de tablero (TD1)");
assert((await svg.getByText(/^Breaker ppal\.$/).count()) === 1, "El interruptor principal se llama 'Breaker ppal.' bajo NEC (no 'IGA')");
assert((await svg.getByText(/^IGA$/).count()) === 0, "NUNCA aparece 'IGA' bajo NEC");
assert((await svg.getByText(/^Barra$/).count()) === 1, "Aparece la barra de distribución tras el breaker principal");
assert((await svg.getByText(/^DPS$/).count()) === 0, "Sin DPS bajo NEC (el tablero no tiene ese campo)");
assert((await svg.getByText("C1", { exact: true }).count()) === 1, "Aparece el nodo 'Circuito (Breaker)' de C1, directo de la Barra (sin Diferencial bajo NEC)");
assert((await svg.getByText("C2", { exact: true }).count()) === 1, "Aparece el nodo 'Circuito (Breaker)' de C2");

// --- 6. Correrlo de nuevo es idempotente ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(200);
if ((await botonCadena.count()) === 0) {
  await page.getByText("TD1", { exact: true }).first().click();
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
assert((await svg.getByText(/^Breaker ppal\.$/).count()) === 1, "Sigue habiendo UN SOLO 'Breaker ppal.' tras correrlo de nuevo (no se duplicó)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
