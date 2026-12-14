// "Profesional responsable" en el Informe técnico — pedido explícito
// del usuario (2026-12-13, el mismo día de publicar v1.0.0): "que
// separe de un apunte técnico a un documento profesional que puedo
// entregar". Decisión vía AskUserQuestion: solo texto + línea en
// blanco para firmar a mano (sin canvas de firma digital), y se
// recuerda como default de un proyecto a otro (localStorage).
import { chromium } from "playwright";
import { fileURLToPath } from "url";
const DIR = fileURLToPath(new URL(".", import.meta.url));

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
page.on("dialog", (d) => d.accept());
const errores = [];
page.on("pageerror", (e) => errores.push(String(e)));
await page.goto(process.env.BASE_URL || "http://localhost:4343", { waitUntil: "networkidle" });

function assert(cond, msg) {
  if (!cond) { console.error("FALLO:", msg); process.exitCode = 1; } else { console.log("OK:", msg); }
}

await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(200);

// --- 1. Sin completar, el bloque de firma NO aparece en el informe (nunca se inventa un firmante) ---
assert((await page.getByText("Firma del profesional responsable").count()) === 0, "Sin nombre completado, el informe NO muestra ningún bloque de firma");

// --- 2. Completar nombre + licencia y verificar que aparecen en el informe impreso ---
await page.getByPlaceholder("Nombre completo").fill("Josué David Gibson Pérez");
await page.getByPlaceholder("N° de licencia / colegiado (opcional)").fill("EL-12345");
await page.waitForTimeout(200);
const panelInforme = page.locator("#informe-memoria-tecnica");
assert((await panelInforme.getByText("Josué David Gibson Pérez", { exact: false }).count()) === 1, "El nombre del profesional aparece en el informe");
assert((await panelInforme.getByText("N° de licencia/colegiado: EL-12345", { exact: false }).count()) === 1, "El número de licencia aparece en el informe");
assert((await panelInforme.getByText("Firma del profesional responsable").count()) === 1, "Aparece la línea de firma en blanco");

// --- 3. Solo nombre, sin licencia (opcional de verdad) ---
await page.getByPlaceholder("N° de licencia / colegiado (opcional)").fill("");
await page.waitForTimeout(200);
assert((await panelInforme.getByText("Josué David Gibson Pérez", { exact: false }).count()) === 1, "Con la licencia vacía, el nombre solo sigue apareciendo");
assert((await panelInforme.getByText(/N° de licencia/).count()) === 0, "Sin licencia cargada, no se inventa ningún número — esa frase no aparece");

// --- 4. Se recuerda como default para el PRÓXIMO proyecto nuevo ---
await page.getByPlaceholder("N° de licencia / colegiado (opcional)").fill("EL-12345");
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.getByRole("button", { name: "+ Nuevo", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByPlaceholder("Nombre completo").inputValue()) === "Josué David Gibson Pérez", "Un proyecto NUEVO precarga el nombre del último profesional usado");
assert((await page.getByPlaceholder("N° de licencia / colegiado (opcional)").inputValue()) === "EL-12345", "Un proyecto NUEVO precarga también la licencia");

// --- 5. Persistencia: guardar y reabrir conserva los datos del profesional ---
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.waitForTimeout(100);
const [descarga] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "↓ Guardar (.pdf)" }).click(),
]);
const rutaDescargada = DIR + "tmp/profesional_responsable.pdf";
await descarga.saveAs(rutaDescargada);
await page.waitForTimeout(200);

await page.reload({ waitUntil: "networkidle" });
// Limpiar el default de localStorage ANTES de reabrir: si no, el
// assert de abajo pasaría igual por el default recordado, sin probar
// de verdad que el archivo .pdf/.json cargó su propio dato.
await page.evaluate(() => localStorage.clear());
await page.getByRole("button", { name: "Archivo ▾", exact: true }).click();
await page.locator("label", { hasText: "Abrir" }).locator('input[type="file"]').setInputFiles(rutaDescargada);
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Informe técnico", exact: true }).click();
await page.waitForTimeout(300);
assert((await page.getByPlaceholder("Nombre completo").inputValue()) === "Josué David Gibson Pérez", "El profesional persiste tras guardar y reabrir el proyecto");
assert((await page.getByPlaceholder("N° de licencia / colegiado (opcional)").inputValue()) === "EL-12345", "La licencia persiste tras guardar y reabrir el proyecto");

console.log("\nErrores de página:", errores);
assert(errores.length === 0, "Sin errores de página en todo el flujo");

await page.screenshot({ path: DIR + "tmp/profesional_responsable.png", fullPage: true });
await browser.close();
