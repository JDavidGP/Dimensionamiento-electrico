// "Importar equipos por texto" auto-crea el nodo del Diagrama unifilar
// del tablero destino cuando todavía no tenía uno (ver confirmarImportacionEquipos,
// useCircuitos.ts) — hasta ahora SIEMPRE lo conectaba a un nodo genérico
// "Red eléctrica local", sin mirar tableroPadreId. Un sub-tablero industrial
// alimentado por un Transformador (o por un Generador/Batería) quedaba
// mostrado en el diagrama como si colgara directo de la red pública.
// Encontrado 2026-12-12 armando a mano un ejemplo industrial completo.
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

// --- 0. Comercial/Industrial (gate de Transformadores) ---
await page.getByRole("button", { name: "Normativa", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Comercial / Industrial", exact: true }).click();
await page.waitForTimeout(150);

// --- 1. Transformador real, y un tablero cuyo origen ES ese transformador ---
await page.getByRole("button", { name: "Tableros", exact: true }).click();
await page.waitForTimeout(300);

await page.getByRole("button", { name: "+ Nuevo transformador" }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder("Ej: Transformador reductor 480V→240V").fill("TR-ORIGEN-TEST");
await page.getByRole("button", { name: "Tri", exact: true }).first().click();
await page.getByPlaceholder("Ej: 480").fill("480");
await page.getByPlaceholder("Ej: 240").fill("240");
await page.getByRole("button", { name: "+ Crear transformador" }).click();
await page.waitForTimeout(200);

await page.getByRole("button", { name: "+ Nuevo tablero" }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Tablero principal, Subpanel cocina").fill("Sub TR");
await page
  .locator("label")
  .filter({ hasText: /^Fuente de energía — Principal/ })
  .locator("xpath=following-sibling::select[1]")
  .selectOption({ label: "TR-ORIGEN-TEST (tri · 480V→240V)" });
await page.getByRole("button", { name: "+ Crear tablero" }).click();
await page.waitForTimeout(200);

// --- 2. Un circuito sobre ese tablero (sin equipos todavía) ---
await page.getByRole("button", { name: "Circuitos y resultados", exact: true }).click();
await page.waitForTimeout(200);
await page.getByPlaceholder("Ej: Iluminación cocina").fill("Circuito import");
await page.locator("label", { hasText: "Distancia (m)" }).locator("xpath=following-sibling::input[1]").fill("10");
await page.getByRole("button", { name: "+ Crear circuito" }).click();
await page.waitForTimeout(200);
await page.getByLabel("Tablero de Circuito import").selectOption({ label: "Sub TR" });
await page.waitForTimeout(150);

// --- 3. Importar equipos por texto — dispara la auto-creación del
//     nodo del tablero (todavía no existía ningún nodo de diagrama) ---
await page.getByRole("button", { name: /Importar equipos por texto/ }).click();
await page.waitForTimeout(150);
await page.locator("textarea").fill("C1\n1 Motor importado 750W");
await page.getByRole("button", { name: "Previsualizar", exact: true }).click();
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Importar 1 equipo", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByText("1 equipo importado.").count()) === 1, "Aviso de confirmación: 1 equipo importado");

// --- 4. Verificar en Directorio que el nodo auto-creado de "Sub TR"
//     está vinculado AL TRANSFORMADOR, no a una Acometida genérica ---
await page.getByRole("button", { name: "Directorio", exact: true }).click();
await page.waitForTimeout(300);
const panelDirectorio = page.getByText("Directorio — tableros, diagrama y plano desde un solo lugar", { exact: true }).locator("xpath=..");

// Cada fila del diagrama es <span>Tipo (uppercase por CSS)</span> +
// <input nombre> + <span>↳ entidad vinculada</span> — matcheamos por el
// texto REAL del DOM (sin el text-transform visual).
assert((await panelDirectorio.locator("span").filter({ hasText: /^Transformador$/ }).count()) === 1, "El Directorio tiene un nodo de tipo Transformador en el diagrama");
assert((await panelDirectorio.getByText("↳ TR-ORIGEN-TEST", { exact: true }).count()) === 1, "Ese nodo Transformador está vinculado al transformador real TR-ORIGEN-TEST");
assert((await panelDirectorio.getByText("↳ Sub TR", { exact: true }).count()) === 1, "Hay un nodo Tablero eléctrico vinculado a 'Sub TR' (auto-creado por la importación)");

// El nodo "Acometida" NO debe existir para este caso — antes del fix,
// SIEMPRE se creaba un nodo Acometida extra como origen genérico, incluso
// cuando el tablero real cuelga de un Transformador.
const filasAcometida = await panelDirectorio.locator("span").filter({ hasText: /^Acometida$/ }).count();
assert(filasAcometida === 0, `No se crea ningún nodo Acometida de más cuando el origen real es un transformador (encontrados: ${filasAcometida})`);

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/diagrama_importar_equipos_origen.png", fullPage: true });
await browser.close();
