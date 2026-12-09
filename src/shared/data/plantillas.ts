import type { FormularioCircuito, FormularioEquipo } from "../../modules/validacion/formularios.ts";

// Un CIRCUITO es lo que tiene un breaker físico: voltaje, fases,
// material, distancia — son propiedades del cableado, no de cada
// aparato conectado a él (por eso ya no viven en el equipo).
//
// La continuidad (1.25) ya NO vive aquí: se marca por equipo
// (esCargaContinua), según NEC 210.19 / 215.2.
export const CIRCUITO_VACIO: FormularioCircuito = {
  nombre: "",
  // Código corto/visible (ej. "TD1-C3") + descripción funcional —
  // sistema de etiquetado, pedido explícito del usuario (2026-11-20).
  // Ver modules/etiquetado/index.js: la etiqueta se autosugiere al
  // abrir el formulario de un circuito NUEVO (ver useCircuitos.js),
  // pero es editable, nunca forzada.
  etiqueta: "",
  funcion: "",
  // Dónde conviene representar este circuito — ver REPRESENTACION_CIRCUITO
  // en shared/constants/constantes.ts para el porqué completo. Default
  // "ambos": no cambia el comportamiento de ningún proyecto existente.
  representacion: "ambos", // "diagrama" | "plano" | "ambos" | "ninguno"
  tipo: "mixto", // "dedicado" | "mixto"
  fases: "mono", // "mono" | "bi" | "tri"
  voltaje: "120",
  voltajeManual: false,
  material: "cobre",
  distancia: "",
  temp: "30",
  // Solo informativo; NUNCA alimenta el dimensionamiento.
  // Visible en UI solo si tipo=mixto y hay >1 equipo.
  // A propósito SIN tabla por normativa (no es un campo pendiente,
  // es una decisión investigada) — ver el comentario completo en
  // modules/motor/factorDemanda.js.
  factorSimultaneidadManual: "", // "" | "0.0"–"1.0"
  // Dato relacional puro (Fase 3) — a qué tablero pertenece. null =
  // sin asignar todavía. NO tiene UI propia todavía; se gestiona vía
  // TableroMediator. Ver ARCHITECTURE.md.
  tableroId: null,
  // Idem — se asigna vía DiferencialMediator (asignarCircuitoADiferencial),
  // no desde este formulario. REBT ITC-BT-25.
  diferencialId: null,
  // Tipo de protección contra falla (GFCI/AFCI/Dual) — usuario,
  // 2026-12-09. Consolida los 2 campos sueltos que había antes
  // (Circuito.proteccionAFCI + Equipo.proteccionGFCI, ver migración en
  // formularios.ts). Gateado a NEC/CIEN en la UI. "" = sin elegir
  // todavía; dispara advertencia si algún equipo de este circuito cae
  // en un ambiente donde se exige GFCI y/o AFCI (ver
  // modules/plano/proteccionGFCI.ts / proteccionAFCI.ts).
  proteccionFalla: "",
  // Curva de disparo del breaker/PIA (IEC 60898) — usuario, 2026-12-06.
  // "" = sin elegir todavía, no se fuerza un valor.
  curvaDisparo: "",
  // Capacidad de interrupción (Icu, kA) del breaker de este circuito —
  // usuario, 2026-12-08. "" = sin cargar todavía, no se fuerza un valor.
  capacidadInterrupcionKA: "",
  // A qué línea(s) del tablero está conectado ("L1"/"L2"/"L3", según
  // cuántas tenga disponibles su tablero) — para balance de fases.
  // [] = sin asignar todavía, el circuito NO participa en el balance
  // (no se inventa una línea por defecto). Cantidad de líneas =
  // cantidad de líneas físicas de este circuito (1 para mono, 2 para
  // bi, 3 —todas— para tri) — no es libre, la valida balanceFases.
  // NO tiene UI propia todavía. Ver modules/motor/balanceFases.js.
  lineas: [],
};

// Un EQUIPO es un aparato conectado a un circuito.
// tipoEquipoNEC activa la regla de demanda del Art. 220/430/etc.
export const EQUIPO_VACIO: FormularioEquipo = {
  nombre: "",
  // Mismo sistema de etiquetado que CIRCUITO_VACIO — ver esa nota.
  etiqueta: "",
  funcion: "",
  cantidad: "1",
  modoEntrada: "potencia", // "potencia" | "corriente"
  valor: "",
  cosPhi: "1.0",
  tipoEquipoNEC: "CARGA_GENERAL",
  esCargaContinua: false, // Art. 210.19 — 125 % antes de agrupar
  // NEC 310.15(E)(1)(3) — nunca se infiere, siempre lo marca el
  // instalador a mano (ver nota larga en FormularioEquipo.tsx).
  cargaNoLineal: false,
  corrienteRotorBloqueado: "", // solo MOTOR; opcional
  // Altura real de instalación de la caja (tomacorriente, interruptor...)
  // — opcional, puramente física (ver modules/plano/alturaInstalacion.ts).
  // "" = no cargada, no se suma ningún extra de altura al trazar su
  // conductor en el Plano.
  alturaInstalacionM: "",
  referenciaAltura: "techo", // "techo" (default) | "piso"
};

/**
 * Estado crudo del formulario de tablero — todo texto (inputs de UI),
 * antes de convertir. Mismo criterio que FormularioCircuito/
 * FormularioEquipo (modules/validacion/formularios.ts), pero ese
 * módulo todavía no tiene su propio formularioATablero/tableroAFormulario
 * (PanelTableros.jsx sigue sin migrar a TS) — vive acá hasta que eso pase.
 */
export interface FormularioTablero {
  nombre: string;
  tensionAlimentacion: string;
  fases: string;
  tableroPadreId: string | null;
  longitudAlimentador: string;
  materialAlimentador: string;
  lineasAlimentador: unknown[];
  conmutacion: unknown | null;
  simultaneidadREBT: unknown | null;
  gradoElectrificacion: string | null;
}

// Un TABLERO es dato relacional puro (Fase 3): agrupa circuitos bajo
// una misma alimentación. CERO gráfico — eso es Fase 6 (esquema
// unifilar), una entidad distinta que consumirá este dato más adelante.
export const TABLERO_VACIO: FormularioTablero = {
  nombre: "",
  tensionAlimentacion: "120",
  fases: "mono", // del ALIMENTADOR — puede ser tri aunque sus circuitos sean mono
  // Tramo troncal (alimentador) — Fase 4. tableroPadreId=null significa
  // que el origen es la acometida principal, no otro tablero (single
  // source of truth, mismo criterio anti-doble-escritura que tableroId
  // en circuito). Sección NO se ingresa a mano: la calcula el motor
  // (calcularAlimentador) a partir de la demanda agregada de sus
  // circuitos — igual que ya pasa con un circuito derivado.
  tableroPadreId: null,
  longitudAlimentador: "",
  materialAlimentador: "cobre",
  // A qué línea(s) del tablero PADRE está conectado el alimentador de
  // ESTE tablero (mismo concepto que circuito.lineas, un nivel más
  // arriba) — para que balance de fases pueda agregar la demanda de
  // subtableros hacia el padre por la línea correcta. [] = sin asignar
  // (no participa en el balance del padre todavía). No aplica cuando
  // tableroPadreId es null (alimentado de la acometida, no hay "líneas
  // del padre" que elegir todavía — ver módulo origen).
  lineasAlimentador: [],
  // Esquema de conmutación entre fuentes de energía — DOCUMENTAL, no
  // alimenta ningún cálculo (ver modules/origen/conmutacion.js). null
  // = sin configurar.
  conmutacion: null,
  // Coeficiente de simultaneidad REBT ITC-BT-10 (España), SÍ alimenta
  // el cálculo real del alimentador de este tablero cuando activa=true
  // (ver modules/motor/simultaneidadREBT.js, TableroMediator.
  // calcularAlimentadorAgregado) — sus tableros HIJOS directos se
  // tratan como viviendas de un mismo edificio, agregadas con la Tabla
  // 1 (coeficiente según N° de viviendas) en vez de sumarse al 100%.
  // null = sin activar (comportamiento normal, sin cambios).
  simultaneidadREBT: null,
  // Grado de electrificación ("basica" | "elevada" | null) de ESTE
  // tablero cuando actúa como vivienda bajo el simultaneidadREBT de su
  // padre y todavía no tiene circuitos propios — ver nota en
  // modules/tablero/index.js.
  gradoElectrificacion: null,
};
