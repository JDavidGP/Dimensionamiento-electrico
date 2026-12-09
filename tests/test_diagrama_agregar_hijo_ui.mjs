// "+ Hijo": crear un nodo del Diagrama unifilar Y conectarlo a un
// padre existente en un solo paso (BACKLOG item 7, Parte B) — usuario,
// 2026-12-06: "reducir cuántos modos/clics hacen falta para armar
// tablero→circuito→protección→equipo". Antes eran 2 acciones
// separadas: "+ Agregar" (nodo suelto, sin padre) + modo "Conectar"
// (clic origen + clic destino). Ahora: modo "+ Hijo" → clic en el
// nodo padre → elegir tipo/nombre del hijo → "Crear y conectar" crea
// el nodo Y la conexión de una. Si el tipo elegido admite vincularse a
// una entidad real (ej. Tablero), encadena directo al paso de
// "Vincular" sin salir del flujo; si no (ej. un interruptor sin
// entidadVinculada), no aparece ese paso.
//
// Nota sobre el scope del panel: "Diagrama unifilar" se vuelve a
// dibujar (solo lectura) dentro de "Informe técnico" (ver
// InformeTecnico.tsx) — TabsViewPager monta TODAS las pestañas a la
// vez, así que CUALQUIER locator de <svg>/<line> sin acotar bien
// cuenta las 2 copias. Se acota al panel real buscando el <div> cuyo
// texto es EXACTAMENTE "Diagrama unifilar" (el rótulo propio del
// editor, en mayúsculas) y tomando su padre — el de Informe técnico
// usa un <h2>, no matchea. Para confirmar que la conexión se creó de
// verdad (sin contar líneas, ruidoso por los símbolos dibujados a
// mano) se intenta la MISMA conexión de nuevo en modo "Conectar": si
// ya existe, se rechaza como duplicada — esa rajazo prueba que la
// primera sí se creó.
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1300 } });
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

const panelDiagrama = page.locator("div").filter({ hasText: /^Diagrama unifilar$/ }).locator("xpath=..");
const selectTipoBarra = panelDiagrama.locator("select").filter({ has: page.locator('option:has-text("Acometida")') });
const inputNombreBarra = panelDiagrama.getByPlaceholder("Nombre (ej. Q1, TD-01)").first();

// --- 1. Nodo "RED" (Acometida) suelto, con el flujo de siempre ("+ Agregar") ---
await selectTipoBarra.selectOption({ label: "Acometida" });
await inputNombreBarra.fill("RED");
await panelDiagrama.getByRole("button", { name: "+ Agregar", exact: true }).click();
await page.waitForTimeout(150);
assert((await panelDiagrama.locator("svg text", { hasText: "RED" }).count()) === 1, "El nodo 'RED' quedó creado (una sola vez, en el panel real)");

// --- 2. Modo "+ Hijo": clic en RED lo fija como padre ---
await panelDiagrama.getByRole("button", { name: "+ Hijo", exact: true }).click();
await page.waitForTimeout(100);
await panelDiagrama.locator("svg text", { hasText: "RED" }).first().click();
await page.waitForTimeout(150);
assert((await panelDiagrama.getByText('+ Agregar hijo de "RED":').count()) === 1, "Clic en RED en modo '+ Hijo' abre el formulario fijando RED como padre");

// --- 3. Elegir "Tablero eléctrico" + nombre "TD-01" y confirmar: crea el nodo Y la conexión en un solo paso ---
const formHijo = panelDiagrama.locator("div", { hasText: '+ Agregar hijo de "RED":' }).last();
await formHijo.locator("select").selectOption({ label: "Tablero eléctrico" });
await formHijo.locator('input[placeholder="Nombre (ej. Q1, TD-01)"]').fill("TD-01");
await formHijo.getByRole("button", { name: "Crear y conectar", exact: true }).click();
await page.waitForTimeout(200);

assert((await panelDiagrama.locator("svg text", { hasText: "TD-01" }).count()) === 1, "El nodo 'TD-01' quedó creado");
assert((await panelDiagrama.getByText(/⚠/).count()) === 0, "Ningún aviso de error — la conexión RED→TD-01 se creó sin problemas en el mismo paso");

// --- 4. "Tablero eléctrico" tiene entidadVinculada: encadena directo al paso de "Vincular" para TD-01 ---
assert((await panelDiagrama.getByText('Vincular "TD-01" a:').count()) === 1, "Tras crear el hijo, se abre directo el paso de 'Vincular' (el tipo elegido admite entidad real)");
await panelDiagrama.getByRole("button", { name: "Cancelar", exact: true }).first().click();
await page.waitForTimeout(100);
assert((await panelDiagrama.getByText('Vincular "TD-01" a:').count()) === 0, "'Cancelar' cierra el paso de Vincular sin forzar ningún vínculo");

// --- 5. Confirmar que la conexión RED→TD-01 YA existe: en modo "Conectar", repetirla se rechaza como duplicada ---
await panelDiagrama.getByRole("button", { name: "Conectar", exact: true }).click();
await page.waitForTimeout(100);
await panelDiagrama.locator("svg text", { hasText: "RED" }).first().click();
await panelDiagrama.locator("svg text", { hasText: "TD-01" }).first().click();
await page.waitForTimeout(150);
assert((await panelDiagrama.getByText(/⚠/).count()) === 1, "Repetir RED→TD-01 en modo 'Conectar' se rechaza (ya existe) — prueba que '+ Hijo' SÍ la creó la primera vez");

// --- 6. Un tipo SIN entidadVinculada (ej. Interruptor termomagnético) no abre el paso de Vincular ---
await panelDiagrama.getByRole("button", { name: "+ Hijo", exact: true }).click();
await page.waitForTimeout(100);
await panelDiagrama.locator("svg text", { hasText: "TD-01" }).first().click();
await page.waitForTimeout(150);
const formHijo2 = panelDiagrama.locator("div", { hasText: '+ Agregar hijo de "TD-01":' }).last();
await formHijo2.locator("select").selectOption({ label: "Interruptor termomagnético" });
await formHijo2.locator('input[placeholder="Nombre (ej. Q1, TD-01)"]').fill("Q1");
await formHijo2.getByRole("button", { name: "Crear y conectar", exact: true }).click();
await page.waitForTimeout(200);

assert((await panelDiagrama.locator("svg text", { hasText: "Q1" }).count()) === 1, "El nodo 'Q1' quedó creado");
assert((await panelDiagrama.getByText(/Vincular "Q1"/).count()) === 0, "Un tipo sin entidadVinculada (interruptor) NO abre el paso de Vincular");

// --- 7. Confirmar también la conexión TD-01→Q1 (mismo criterio que el paso 5) ---
await panelDiagrama.getByRole("button", { name: "Conectar", exact: true }).click();
await page.waitForTimeout(100);
await panelDiagrama.locator("svg text", { hasText: "TD-01" }).first().click();
await panelDiagrama.locator("svg text", { hasText: "Q1" }).first().click();
await page.waitForTimeout(150);
assert((await panelDiagrama.getByText(/⚠/).count()) === 1, "Repetir TD-01→Q1 en modo 'Conectar' también se rechaza (ya existe)");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await browser.close();
