// src/modules/plano/variantesCajaEmpalme.ts
//
// Catálogo de variantes reales de "Caja de empalme" — BACKLOG.md item
// 1, investigación de catálogo verificada por el usuario (2026-12-03)
// contra al menos 2 fuentes independientes por fila (fabricante
// incluido en varios casos). Puramente DOCUMENTAL: el instalador elige
// acá qué caja física tiene pensado usar, pero esto NO valida todavía
// contra la cantidad real de conductores que pasan por ese punto del
// Plano (eso depende de poder vincular varios circuitos a una misma
// ruta de ducto — ver BACKLOG.md item 6, Parte A, todavía sin hacer).
// Mismo patrón que tipoAmbiente.ts: un campo opcional en
// MarcadorEquipoPlano (`modeloCajaEmpalme`) con una lista de opciones
// fija, en vez de un segundo catálogo de símbolos de Plano.
//
// Solo REBT/mm por ahora — el equivalente en pulgadas para NEC/CIEN
// todavía no está investigado/confirmado (ver BACKLOG.md item 1), así
// que esta lista no se ofrece bajo esas normativas en vez de inventar
// equivalencias (ver PlanoInteligente.tsx, gateado a normativaActiva
// === "IEC_ES").
//
// Pendiente suelto, documentado en BACKLOG.md: la Seavi 450×215×65 no
// tiene confirmación puntual de "enlazable" (sí la serie en general), y
// faltan las entradas de 16/20mm (las más comunes en circuitos
// interiores chicos de vivienda).

export interface GrupoEntradasCajaEmpalme {
  cantidad: number;
  diametroMm: number;
}

export interface VarianteCajaEmpalme {
  id: string;
  /** Dimensión/forma tal como la publica el fabricante (ej. "Ø60×40" o "100×100×45"). */
  dimensionMm: string;
  /** Casi siempre 1 grupo (misma entrada en toda la caja); 2 grupos cuando el fabricante mezcla diámetros (ej. 450×215×65). */
  entradas: GrupoEntradasCajaEmpalme[];
  fabricanteRef: string;
}

export const VARIANTES_CAJA_EMPALME_REBT: VarianteCajaEmpalme[] = [
  { id: "solera_513", dimensionMm: "Ø60×40", entradas: [{ cantidad: 7, diametroMm: 16 }], fabricanteRef: "Solera 513" },
  { id: "solera_515", dimensionMm: "Ø100×50", entradas: [{ cantidad: 6, diametroMm: 32 }], fabricanteRef: "Solera 515" },
  { id: "generico_100x100x45", dimensionMm: "100×100×45", entradas: [{ cantidad: 12, diametroMm: 25 }], fabricanteRef: "genérico (Obramat)" },
  { id: "solera_563", dimensionMm: "160×100×50", entradas: [{ cantidad: 16, diametroMm: 25 }], fabricanteRef: "Solera 563 / Obramat" },
  { id: "solera_223_623", dimensionMm: "150×150×50", entradas: [{ cantidad: 12, diametroMm: 32 }], fabricanteRef: "Solera 223/623" },
  { id: "generico_200x130x60", dimensionMm: "200×130×60", entradas: [{ cantidad: 20, diametroMm: 32 }], fabricanteRef: "genérico (Obramat)" },
  { id: "generico_200x200x65", dimensionMm: "200×200×65", entradas: [{ cantidad: 16, diametroMm: 40 }], fabricanteRef: "genérico (Obramat)" },
  { id: "solera_5502gw", dimensionMm: "300×200×60", entradas: [{ cantidad: 20, diametroMm: 40 }], fabricanteRef: "Solera 5502GW" },
  { id: "generico_250x250x60", dimensionMm: "250×250×60", entradas: [{ cantidad: 20, diametroMm: 40 }], fabricanteRef: "genérico (Obramat)" },
  { id: "solera_5506_5507", dimensionMm: "300×500×60", entradas: [{ cantidad: 50, diametroMm: 40 }], fabricanteRef: "Solera 5506HGW/5507" },
  { id: "solera_5540", dimensionMm: "400×160×70", entradas: [{ cantidad: 30, diametroMm: 40 }], fabricanteRef: "Solera 5540" },
  {
    id: "seavi_23324_23219",
    dimensionMm: "450×215×65",
    entradas: [
      { cantidad: 12, diametroMm: 40 },
      { cantidad: 16, diametroMm: 32 },
    ],
    fabricanteRef: "Seavi ref. 23324 (empotrar) / 23219 (pladur)",
  },
  {
    id: "solera_5550",
    dimensionMm: "500×160×70",
    entradas: [
      { cantidad: 12, diametroMm: 40 },
      { cantidad: 18, diametroMm: 50 },
    ],
    fabricanteRef: "Solera 5550",
  },
];

function formatearEntradas(entradas: GrupoEntradasCajaEmpalme[]): string {
  return entradas.map((g) => `${g.cantidad}×Ø${g.diametroMm}`).join(" + ");
}

export function etiquetaVarianteCajaEmpalme(variante: VarianteCajaEmpalme): string {
  return `${variante.dimensionMm} — ${formatearEntradas(variante.entradas)} — ${variante.fabricanteRef}`;
}

export function obtenerVarianteCajaEmpalme(id: string | null | undefined): VarianteCajaEmpalme | null {
  if (!id) return null;
  return VARIANTES_CAJA_EMPALME_REBT.find((v) => v.id === id) ?? null;
}

export const OPCIONES_VARIANTE_CAJA_EMPALME: { valor: string; label: string }[] = [
  { valor: "", label: "Sin especificar" },
  ...VARIANTES_CAJA_EMPALME_REBT.map((v) => ({ valor: v.id, label: etiquetaVarianteCajaEmpalme(v) })),
];
