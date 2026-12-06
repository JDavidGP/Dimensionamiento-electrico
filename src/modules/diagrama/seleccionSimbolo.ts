// src/modules/diagrama/seleccionSimbolo.ts
//
// Elige automáticamente qué símbolo del catálogo (ver
// shared/data/bibliotecaComponentes.ts) representa mejor a un equipo,
// a partir de su nombre/función y tipoEquipoNEC — usado por el armado
// automático del diagrama tras importar (por PDF+IA o por texto, ver
// useCircuitos.js), para no dejar todo bajo "carga_especial" cuando
// el propio nombre ya dice de qué se trata. Puramente heurístico por
// palabras clave — nunca determina con certeza, por eso siempre cae
// a "carga_especial" (el símbolo ya existente para "no sé qué es
// exactamente, pero es una carga") en vez de adivinar mal.
//
// Módulo puro: strings adentro, string afuera. No sabe nada de React
// ni del resto del proyecto.

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, ""); // saca acentos (á→a, etc.) para no depender de cómo lo haya escrito el usuario/la IA
}

interface EquipoParaElegirSimbolo {
  nombre?: string;
  funcion?: string;
  tipoEquipoNEC?: string;
}

export function elegirSimboloEquipo(equipo: EquipoParaElegirSimbolo): string {
  const texto = normalizar(`${equipo.nombre ?? ""} ${equipo.funcion ?? ""}`);

  // Variantes de control de luminaria primero (más específico que
  // "es una luz" en general) — usuario, 2026-11-23.
  if (texto.includes("cascada")) return "luminaria_cascada";
  if (texto.includes("conmutad")) return "luminaria_conmutada"; // conmutado/conmutada/conmutador

  if (/\b(luz|luces|luminaria|luminarias|lampara|lamparas|bombillo|bombillos|foco|focos|reflector|reflectores)\b/.test(texto)) return "luminaria";

  // Electrodomésticos específicos (usuario, 2026-12-03) — más
  // específicos que "motor" en general, por eso van antes: un
  // "compresor del aire acondicionado" o el "motor del termotanque" no
  // deben caer en "motor" solo porque la palabra aparece de paso.
  if (/\b(termotanque|termotanques|calentador de agua|calentadores de agua|boiler|boilers|calentador solar|calentadores solares)\b/.test(texto)) return "termotanque";
  if (/\b(calefactor|calefactores|radiador electrico|radiadores electricos|estufa electrica|estufas electricas)\b/.test(texto)) return "calefactor";
  if (/\b(aire acondicionado|aires acondicionados|climatizador|climatizadores|minisplit|minisplits|mini split|mini splits|split|splits)\b/.test(texto)) return "aire_acondicionado";

  if (equipo.tipoEquipoNEC === "MOTOR" || /\b(motor|motores)\b/.test(texto)) return "motor";

  // "toma"/"tomacorriente" en singular y plural — bug reportado 2026-12-06
  // (usuario): "tomacorrientes" (plural) no matcheaba ninguna variante de
  // arriba por el límite de palabra \b después de la "s" final, así que
  // caía siempre a "carga_especial" con el símbolo genérico en vez del
  // de tomacorriente real.
  if (/\b(toma|tomas|tomacorriente|tomacorrientes|enchufe|enchufes|receptaculo|receptaculos)\b/.test(texto)) return "contacto";

  return "carga_especial";
}
