/**
 * ValidacionMediator
 * Dependencias: MotorCalculoMediator, NormativaMediator, DataProvider.
 * Módulos: consistencia del proyecto, formularios, advertencias eléctricas.
 */
import {
  obtenerListaIntegridad,
  obtenerDetalleElectrico,
  resumenIntegridad,
  validarCircuito,
  formularioACircuito,
  circuitoAFormulario,
  validarEquipo,
  formularioAEquipo,
  equipoAFormulario,
  migrarProteccionFalla,
  ESTADOS,
} from "../../modules/validacion/index.ts";
import type { Circuito, Equipo, Tablero, FuenteEnergia, Transformador, Diferencial, NodoDiagrama, MarcadorEquipoPlano, RutaConductorPlano, Proyecto, ResultadoCalculoLaxo } from "../../modules/validacion/tipos.ts";
import { NormativaMediator } from "./NormativaMediator.ts";
import { DataProvider } from "../services/DataProvider.ts";

type ArgsIntegridad = [
  proyecto: Proyecto | null | undefined,
  circuitos: Circuito[] | undefined,
  equipos: Equipo[] | undefined,
  tableros: Tablero[] | undefined,
  fuentesEnergia: FuenteEnergia[] | undefined,
  nodosDiagrama: NodoDiagrama[] | undefined,
  transformadores: Transformador[] | undefined,
  marcadoresEquipoPlano: MarcadorEquipoPlano[] | undefined,
  diferenciales: Diferencial[] | undefined,
  rutasConductorPlano: RutaConductorPlano[] | undefined,
  // Familia de la normativa activa ("IEC"/"NEC"/"CIEN") — opcional, cae a
  // DataProvider.getNormativaActivaId() si se omite (usuario, 2026-12-11:
  // gatea la advertencia de "curva B + motor" a IEC, ver referencial.ts).
  familiaNormativa?: string | null,
];

interface OpcionesDetalleElectrico {
  proyecto?: Proyecto | null;
  circuitos?: Circuito[];
  equipos?: Equipo[];
  normativaId?: string | null;
  resultadoCalculo?: ResultadoCalculoLaxo;
}

export const ValidacionMediator = {
  ESTADOS,

  listaIntegridad(...[proyecto, circuitos, equipos, tableros, fuentesEnergia, nodosDiagrama, transformadores, marcadoresEquipoPlano, diferenciales, rutasConductorPlano, familiaNormativa]: ArgsIntegridad) {
    return obtenerListaIntegridad(
      proyecto ?? DataProvider.getProyecto(),
      circuitos ?? DataProvider.getCircuitos(),
      equipos ?? DataProvider.getEquipos(),
      tableros ?? DataProvider.getTableros(),
      fuentesEnergia ?? DataProvider.getFuentesEnergia(),
      nodosDiagrama ?? DataProvider.getNodosDiagrama(),
      transformadores ?? DataProvider.getTransformadores(),
      marcadoresEquipoPlano ?? [],
      diferenciales ?? DataProvider.getDiferenciales(),
      rutasConductorPlano ?? [],
      familiaNormativa ?? NormativaMediator.obtener(DataProvider.getNormativaActivaId())?.familia ?? null
    );
  },

  resumen(...[proyecto, circuitos, equipos, tableros, fuentesEnergia, nodosDiagrama, transformadores, marcadoresEquipoPlano, diferenciales, rutasConductorPlano, familiaNormativa]: ArgsIntegridad) {
    return resumenIntegridad(
      proyecto ?? DataProvider.getProyecto(),
      circuitos ?? DataProvider.getCircuitos(),
      equipos ?? DataProvider.getEquipos(),
      tableros ?? DataProvider.getTableros(),
      fuentesEnergia ?? DataProvider.getFuentesEnergia(),
      nodosDiagrama ?? DataProvider.getNodosDiagrama(),
      transformadores ?? DataProvider.getTransformadores(),
      marcadoresEquipoPlano ?? [],
      diferenciales ?? DataProvider.getDiferenciales(),
      rutasConductorPlano ?? [],
      familiaNormativa ?? NormativaMediator.obtener(DataProvider.getNormativaActivaId())?.familia ?? null
    );
  },

  detalleElectrico(id: string, opts: OpcionesDetalleElectrico = {}) {
    const proyecto = opts.proyecto ?? DataProvider.getProyecto();
    const circuitos = opts.circuitos ?? DataProvider.getCircuitos();
    const equipos = opts.equipos ?? DataProvider.getEquipos();
    const normativaId = opts.normativaId ?? DataProvider.getNormativaActivaId();
    const resultadoCalculo =
      opts.resultadoCalculo ?? DataProvider.getResultado(id) ?? undefined;

    return obtenerDetalleElectrico(id, proyecto, circuitos, equipos, {
      resultadoCalculo,
      normativaEngine: {
        verificarCircuito: (circuito: Circuito, ctx: { corriente: number; breaker: number | string | null; calibre: string | null; equipos: Equipo[] }) =>
          NormativaMediator.verificarCircuito(normativaId, circuito, ctx),
      },
    });
  },

  // --- Validación de formularios (entrada de UI) ---
  validarFormularioCircuito: validarCircuito,
  formularioACircuito,
  circuitoAFormulario,
  validarFormularioEquipo: validarEquipo,
  formularioAEquipo,
  equipoAFormulario,
  migrarProteccionFalla,
};
