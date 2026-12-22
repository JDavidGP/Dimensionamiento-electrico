import { useState, useRef, type ReactNode, type RefObject } from "react";
import Header from "./components/Header.tsx";
import BarraProyecto from "./components/BarraProyecto.tsx";
import FormularioCircuito from "./components/FormularioCircuito.tsx";
import FormularioEquipo from "./components/FormularioEquipo.tsx";
import ImportarEquiposTexto from "./components/ImportarEquiposTexto.tsx";
import CalcularIluminacionGeneral from "./components/CalcularIluminacionGeneral.tsx";
import ImportarProyectoPDF from "./components/ImportarProyectoPDF.tsx";
import Metrica from "./components/Metrica.tsx";
import TablaResultados from "./components/TablaResultados.tsx";
import PanelBreakers from "./components/PanelBreakers.tsx";
import PanelTableros from "./components/PanelTableros.tsx";
import PanelFuentesEnergia from "./components/PanelFuentesEnergia.tsx";
import PanelTransformadores from "./components/PanelTransformadores.tsx";
import PanelDiferenciales from "./components/PanelDiferenciales.tsx";
import SelectorNormativa from "./components/SelectorNormativa.tsx";
import DiagramaUnifilar from "./components/DiagramaUnifilar.tsx";
import InformeTecnico from "./components/InformeTecnico.tsx";
import PanelDirectorio from "./components/PanelDirectorio.tsx";
import PlanoInteligente from "./components/PlanoInteligente.tsx";
import VistaCombinadaEsquemas from "./components/VistaCombinadaEsquemas.tsx";
import DiagramaMultifilar from "./components/DiagramaMultifilar.tsx";
import TabsViewPager from "./components/TabsViewPager.tsx";
import SubTabs from "./components/SubTabs.tsx";
import { useCircuitos } from "./hooks/useCircuitos.ts";
import { useCuenta } from "./hooks/useCuenta.ts";
import { colores, fuentes } from "./styles/colores.ts";
import { OPCIONES_TIPO_INSTALACION, TIPOS_INSTALACION } from "./shared/constants/constantes.ts";

// Decisión de producción (usuario, 2026-12-03): "decide no incluir la
// IA por el momento para agilizar el desarrollo... en una futura
// actualización agregar la IA" — para llegar a publicar en el plazo
// prometido, la importación de PDF con IA local queda OCULTA de la UI
// en esta ronda. El componente, el hook y modules/iaLocal/ quedan
// intactos (nunca se tocan ni se borran) — esto solo deja de OFRECERLA;
// se reactiva cambiando este booleano. Ver BACKLOG.md → "Rumbo a publicación".
const MOSTRAR_IMPORTAR_PDF_IA = false;

// "Diagrama sobre plano" (VistaCombinadaEsquemas: conexiones ABSTRACTAS
// del diagrama unifilar superpuestas sobre el plano) queda OCULTA —
// usuario, 2026-12-20, BACKLOG.md item 20: "vamos con ocultar Diagrama
// sobre plano y poner multifilar en su lugar" (retoma la idea
// original: Diagrama unifilar → Diagrama multifilar → Plano). En su
// lugar, esa sub-pestaña ahora muestra DiagramaMultifilar (cableado
// FÍSICO real ya trazado en el Plano, coloreado por conductor — ver
// App.plano.conductoresPorSegmento). El componente viejo, su hook y su
// prueba quedan intactos (nunca se tocan ni se borran) — esto solo deja
// de OFRECERLO; se reactiva cambiando este booleano. Mismo patrón que
// MOSTRAR_IMPORTAR_PDF_IA arriba.
const MOSTRAR_DIAGRAMA_SOBRE_PLANO = false;

// Sección plegable detrás de un botón — mismo patrón ya usado por
// ImportarEquiposTexto/CalcularIluminacionGeneral ("plegado por
// defecto, no estorba a quien no lo usa"), extendido ahora a los 2
// formularios de "Circuitos y resultados" (usuario, 2026-12-03,
// pensando el mobile de esa pestaña: "2 botones, los de formularios
// donde ingresas datos" — la lista/resultados se queda SIEMPRE
// mostrada a propósito, no detrás de un botón: es lo que se consulta
// todo el tiempo mientras se trabaja, no algo que se llena una vez).
// Desmonta el contenido al cerrar (ninguno de los 2 formularios tiene
// estado propio ni efectos — sus valores viven en el hook, arriba —
// así que no se pierde nada al plegar).
interface SeccionFormularioProps {
  titulo: string;
  abierto: boolean;
  onToggle: () => void;
  children: ReactNode;
  // Para el botón flotante de abajo ("+ Circuito"/"+ Equipo", usuario
  // 2026-12-12: "tedioso bajar... y volver a subir") — le da al botón
  // flotante un punto concreto adónde hacer scroll, sin que esta
  // sección necesite saber nada de quién la llama.
  contenedorRef?: RefObject<HTMLDivElement>;
}
function SeccionFormulario({ titulo, abierto, onToggle, children, contenedorRef }: SeccionFormularioProps) {
  return (
    <div ref={contenedorRef} style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: abierto ? 18 : "10px 18px" }}>
      <button
        type="button"
        onClick={onToggle}
        style={{ background: "none", border: "none", color: colores.copper, fontWeight: 700, fontSize: 12.5, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", gap: 6, width: "100%" }}
      >
        <span style={{ fontSize: 10 }}>{abierto ? "▾" : "▸"}</span>
        {titulo}
      </button>
      {abierto && <div style={{ marginTop: 12 }}>{children}</div>}
    </div>
  );
}

// Tab layout + ViewPager2 (pedido del usuario, retomado 2026-11-19):
// 7 pestañas, escalonadas por el ORDEN en que se van ingresando los
// datos — Normativa (lo primero que se configura) → Tableros (incluye
// fuentes de energía) → Circuitos y resultados (el grueso de la carga
// de datos + su feedback inmediato, por eso van juntos, no separados:
// la tabla de resultados reacciona en vivo mientras se cargan
// circuitos/equipos) → Diagrama unifilar → Informe técnico → Directorio
// (sistema de etiquetado) → Plano (plano inteligente, Fase 1:
// calibración + trazado manual — ver PLANO_INTELIGENTE_DISENO.md,
// modules/plano/, modules/geometria/). Ver TabsViewPager.jsx para el
// mecanismo de swipe.
export default function App() {
  const {
    proyecto,
    setProyecto,
    avisoArchivo,
    guardarProyecto,
    guardarProyectoComoJson,
    armarDatosProyecto,
    abrirProyecto,
    aplicarProyectoCargado,
    nuevoProyecto,
    circuitos,
    equipos,
    resultados,
    resultadosParaTabla,
    totales,
    normativaActiva,
    setNormativaActiva,
    tipoInstalacion,
    setTipoInstalacion,
    umbralDesbalanceFasesPct,
    setUmbralDesbalanceFasesPct,
    formCircuito,
    setFormCircuito,
    errorCircuito,
    editandoCircuitoId,
    circuitoActivoId,
    setCircuitoActivoId,
    cambiarFasesCircuito,
    guardarCircuito,
    iniciarEdicionCircuito,
    cancelarEdicionCircuito,
    eliminarCircuito,
    editarEtiquetaFuncionCircuito,
    resetPasoCircuito,
    formEquipo,
    setFormEquipo,
    errorEquipo,
    editandoEquipoId,
    guardarEquipo,
    iniciarEdicionEquipo,
    cancelarEdicionEquipo,
    eliminarEquipo,
    editarEtiquetaFuncionEquipo,
    resetPasoEquipo,
    crearCircuitoIluminacionGeneral,
    previsualizarImportacionEquipos,
    confirmarImportacionEquipos,
    confirmarImportacionProyectoPDF,
    equiposDe,
    tableros,
    crearTablero,
    editarTablero,
    eliminarTablero,
    sincronizarCadenaProteccionREBT,
    asignarCircuitoATablero,
    asignarLineasCircuito,
    circuitosDeTablero,
    circuitosSinTablero,
    alimentadores,
    balancesFases,
    fuentesEnergia,
    crearFuenteEnergia,
    editarFuenteEnergia,
    eliminarFuenteEnergia,
    transformadores,
    crearTransformador,
    editarTransformador,
    eliminarTransformador,
    diferenciales,
    crearDiferencial,
    editarDiferencial,
    eliminarDiferencial,
    asignarCircuitoADiferencial,
    nodosDiagrama,
    crearNodoDiagrama,
    crearNodoDiagramaConPadre,
    editarNodoDiagrama,
    eliminarNodoDiagrama,
    autoorganizarDiagrama,
    conexionesDiagrama,
    crearConexionDiagrama,
    eliminarConexionDiagrama,
    planoImagen,
    cargarImagenPlano,
    quitarImagenPlano,
    restablecerPlano,
    deshacerPlano,
    puedeDeshacerPlano,
    iniciarArrastrePlano,
    planoCalibracion,
    calibrarPlano,
    calibrarPlanoPorPerimetro,
    alturaTechoPlanoM,
    establecerAlturaTechoPlano,
    nodosPlano,
    segmentosPlano,
    agregarNodoPlano,
    agregarSegmentoPlano,
    eliminarNodoPlano,
    eliminarSegmentoPlano,
    editarSegmentoPlano,
    habitacionesPlano,
    cerrarHabitacionPlano,
    detectarAmbientesPlano,
    eliminarHabitacionPlano,
    renombrarHabitacionPlano,
    editarAlturaHabitacionPlano,
    editarExteriorHabitacionPlano,
    editarTipoAmbienteHabitacionPlano,
    generarHabitacionPlano,
    generarHabitacionPorArrastre,
    moverHabitacionPlano,
    rutasConductorPlano,
    cerrarRutaConductorPlano,
    eliminarRutaConductorPlano,
    renombrarRutaConductorPlano,
    editarTramoComercialRutaConductorPlano,
    vincularRutaConductorPlano,
    desvincularRutaConductorPlano,
    generarRutasAutomaticasCircuito,
    aplicarLongitudRutaPlano,
    longitudesConAlturaRutas,
    marcadoresEquipoPlano,
    agregarMarcadorEquipoPlano,
    editarMarcadorEquipoPlano,
    eliminarMarcadorEquipoPlano,
    moverMarcadorEquipoPlano,
    moverNodoPlano,
    generarGrupoMarcadoresEquipoPlano,
    generarCircuitoMarcadoresEquipoPlano,
    corregirPerspectivaPlano,
    crearPlanoSinImagen,
    exportarDXFPlano,
    listaIntegridad,
    desincronizacionRutas,
    entidadesPorCajaEmpalme,
    etiquetasRutasConductor,
    advertenciasGFCI,
    advertenciasAFCI,
    avisosCircuitosCocina,
    advertenciasDesvioConmutado,
    advertenciasVolumenBano,
    advertenciasDiferencialREBT,
  } = useCircuitos();

  const {
    baseUrl: baseUrlCuenta,
    setBaseUrl: setBaseUrlCuenta,
    token: tokenCuenta,
    usuario: usuarioCuenta,
    cargando: cargandoCuenta,
    error: errorCuenta,
    proyectosRemotos,
    proyectoRemotoVinculadoId,
    registrarCuenta,
    iniciarSesionCuenta,
    cerrarSesion: cerrarSesionCuenta,
    desvincularProyectoRemoto,
    refrescarProyectosRemotos,
    guardarProyectoEnNube,
    abrirProyectoDesdeNube,
    borrarProyectoEnNube,
  } = useCuenta();

  const circuitoActivo = circuitos.find((c) => c.id === circuitoActivoId) ?? null;
  const opcionTipoInstalacionActiva = OPCIONES_TIPO_INSTALACION.find((o) => o.valor === tipoInstalacion) ?? null;

  // Abrir un archivo local o empezar de cero desvincula el proyecto que
  // estuviera sincronizado con la nube (ver useCuenta.ts) — si no,
  // "Guardar en la nube" después sobreescribiría el proyecto remoto
  // anterior con datos de un proyecto completamente distinto.
  function abrirProyectoLocal(archivo: File) {
    desvincularProyectoRemoto();
    abrirProyecto(archivo);
  }

  function empezarProyectoNuevo() {
    desvincularProyectoRemoto();
    nuevoProyecto();
  }

  function abrirDesdeNube(id: string) {
    abrirProyectoDesdeNube(id).then((cargado) => {
      if (cargado) aplicarProyectoCargado(cargado);
    });
  }

  // Sub-pestaña activa dentro de "Esquemas" (Diagrama unifilar / Plano)
  // — agrupados bajo un mismo apartado a pedido del usuario (2026-11-20),
  // sin fusionar sus lienzos (ver SubTabs.jsx). Puramente de presentación,
  // nunca se persiste (mismo criterio que `modo` en PlanoInteligente).
  const [subTabEsquemas, setSubTabEsquemas] = useState(0);
  // Posición real de cada sub-pestaña derivada/de solo lectura dentro
  // de "Esquemas" — orden usuario 2026-12-22: "primero unifilar luego
  // multifilar y por último plano". "diagrama" (0) y "multifilar" (1)
  // son fijos; "plano" no depende del índice (editor con estado propio,
  // siempre montado); "combinada" solo existe cuando
  // MOSTRAR_DIAGRAMA_SOBRE_PLANO está prendida (ver esa constante
  // arriba), y queda al final (después de "plano" en el array, antes
  // del cierre) — nunca hardcodear el índice en el JSX.
  const indiceMultifilar = 1;
  const indiceCombinada = MOSTRAR_DIAGRAMA_SOBRE_PLANO ? 3 : -1;

  // Plegado de "Nuevo circuito"/"Agregar equipo" en "Circuitos y
  // resultados" (ver SeccionFormulario arriba) — ABIERTOS por defecto
  // a propósito (a diferencia de ImportarEquiposTexto/
  // CalcularIluminacionGeneral, que son herramientas opcionales): son
  // el flujo PRINCIPAL de la pestaña, plegarlos de entrada empeoraría
  // el primer uso (pestaña vacía con 2 botones y nada para llenar).
  // Igual se pueden plegar a mano cuando ya no hacen falta — el pedido
  // del usuario era poder ocultarlos, no que arranquen ocultos. Se
  // auto-REabren al editar/elegir un circuito si se habían plegado
  // (usuario, 2026-12-03, elegido entre 2 opciones vía
  // AskUserQuestion: "se abre solo" en vez de requerir siempre tocar
  // el botón a mano) para no romper el flujo de "tocar editar en la
  // lista y ya ver el formulario".
  const [mostrarFormCircuito, setMostrarFormCircuito] = useState(true);
  const [mostrarFormEquipo, setMostrarFormEquipo] = useState(true);
  // "Panel de circuitos" (PanelBreakers) colapsable en celular (usuario,
  // 2026-12-22, confirmado vía AskUserQuestion: "Sí, colapsándolo") —
  // mismo patrón que Tableros/Fuentes de energía: arranca ABIERTO (nada
  // que hoy se ve desaparece de entrada), se puede plegar a mano cuando
  // ya no hace falta, para achicar el scroll con varios circuitos cargados.
  const [mostrarPanelCircuitos, setMostrarPanelCircuitos] = useState(true);
  // "Un formulario a la vez, a pantalla completa" en celular (usuario,
  // 2026-12-22: "mostrar un formulario a la vez... una vez guardado se
  // encoge como una pequeña pestaña... quiero que cada formulario llene
  // la pantalla"). Deriva de los 2 booleanos de arriba, sin agregar
  // estado nuevo ni tocarlos: si colapsás el que no estás usando, el
  // otro queda "solo" — ahí se ocultan (celular, media query, nunca
  // desktop) la columna de resultados y la herramienta del OTRO tipo de
  // dato (Importar equipos / Calcular iluminación, ver más abajo), para
  // que ese formulario sea lo único en pantalla.
  const soloCircuitoAbierto = mostrarFormCircuito && !mostrarFormEquipo;
  const soloEquipoAbierto = mostrarFormEquipo && !mostrarFormCircuito;
  // Con los 2 COLAPSADOS (usuario, 2026-12-22, con captura: "una imagen
  // habla mejor del problema" — plegó ambos para ver los resultados y
  // seguía habiendo que bajar para llegar a ellos) tampoco hace falta
  // ninguna de las 2 herramientas de carga (Importar equipos/Calcular
  // iluminación) — ninguna aporta nada si no estás editando ni Circuito
  // ni Equipo ahora mismo. La columna de resultados (Métricas/Tabla/
  // Panel de circuitos) NUNCA se oculta acá — sigue el criterio ya
  // establecido de que la lista de resultados queda SIEMPRE visible
  // (nunca detrás de un botón), lo que quede de scroll ahí es contenido
  // real (circuitos/equipos cargados), no relleno de formulario.
  const ningunFormularioAbierto = !mostrarFormCircuito && !mostrarFormEquipo;

  // Pestaña "Tableros" (usuario, 2026-12-14: "estéticamente no se ve
  // bien que se baje hasta abajo... llenando datos") — mismo problema
  // ya resuelto en Circuitos (ver mostrarFormCircuito/mostrarFormEquipo
  // arriba) reaparece acá: 4 bloques independientes (Tablero/Fuentes de
  // energía/Transformadores/Diferenciales) apilados sin parar. Mismo
  // SeccionFormulario de siempre, un booleano por bloque. Los 4
  // arrancan ABIERTOS (igual que se veían siempre hasta ahora — nunca
  // escondido algo que antes estaba a la vista) — lo nuevo es que
  // ahora SE PUEDEN colapsar los que no se estén usando, en vez de
  // quedar obligatoriamente apilados los 4 a la vez.
  const [mostrarTablero, setMostrarTablero] = useState(true);
  const [mostrarFuentesEnergia, setMostrarFuentesEnergia] = useState(true);
  const [mostrarTransformadores, setMostrarTransformadores] = useState(true);
  const [mostrarDiferenciales, setMostrarDiferenciales] = useState(true);

  // Botón flotante "+ Circuito"/"+ Equipo" (usuario, 2026-12-12: "tedioso
  // bajar hasta abajo y volver a subir... botones que despliegue los
  // formularios... para no estar bajando y subiendo"): necesita (1) saber
  // si la pestaña activa es "circuitos" — ningún otro lugar lo necesita
  // ("normativa" es el primer panel, igual que el estado inicial de
  // TabsViewPager.jsx, así que arrancan de acuerdo sin hacer falta un
  // efecto) — y (2) un punto concreto adónde hacer scroll en cada
  // formulario, sin que ninguno de los 2 necesite saber que existe.
  const [pestanaActiva, setPestanaActiva] = useState("normativa");
  const refFormCircuito = useRef<HTMLDivElement>(null);
  const refFormEquipo = useRef<HTMLDivElement>(null);

  return (
    <div
      id="dec-app-raiz"
      style={{
        background: colores.bg,
        minHeight: "100vh",
        color: colores.textMain,
        fontFamily: fuentes.display,
        overflowX: "hidden",
        // Zonas seguras (usuario, 2026-12-14, APK: "que se vea bien
        // centrado") — viewport-fit=cover (index.html) ya le pide al
        // WebView que dibuje de borde a borde, pero sin esto el
        // contenido quedaba pegado DEBAJO de la barra de estado/notch
        // arriba y de la barra de gestos abajo, en vez de respetarlas.
        // env(safe-area-inset-*) resuelve a 0 en navegadores/pantallas
        // sin esas zonas (desktop, celulares sin notch) — no hace
        // falta ninguna detección de plataforma.
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <style>{`
        input, select { font-family: inherit; }
        input:focus, select:focus, button:focus { outline: 2px solid ${colores.copper}; outline-offset: 1px; }

        /* Bug visual reportado por el usuario (celular, captura adjunta,
           2026-11-19): en pantallas angostas, la grilla de 2 columnas de
           "Circuitos y resultados" (minmax(280px,...) + 1fr) no entra en
           el ancho disponible — la columna de resultados se desborda
           visualmente más allá del borde del panel, y se alcanza a ver
           contenido de la pestaña Diagrama "sangrando" al lado (el
           overflow:hidden de TabsViewPager no alcanza a contenerlo del
           todo en algunos navegadores/celulares). Abajo de 680px, apila
           en una sola columna — dos valores fijos de 280/340px simplemente
           no caben en un celular angosto (~360-400px de ancho real).
           overflowX:hidden en la raíz de arriba es una red de seguridad
           adicional: ningún contenido debería poder "escaparse"
           horizontalmente de la app, pase lo que pase adentro. */
        @media (max-width: 680px) {
          .circuitos-grid { grid-template-columns: 1fr !important; }
        }

        /* Lista de circuitos con su propio scroll acotado en celular
           (usuario, 2026-12-03: "la lista... que tal hacerlo como una
           lista que se desplaza... en vez de cargar toda la lista") —
           cada circuito YA es un acordeón colapsado por defecto (ver
           TablaResultados.tsx), el problema real es que la PÁGINA
           entera crece sin límite con muchos circuitos. Acá se le da a
           la lista su propia "cajita" con scroll interno, como una
           lista nativa — nada cambia en desktop, donde sobra espacio
           vertical y no hace falta. */
        @media (max-width: 680px) {
          .circuitos-lista-scroll { max-height: 60vh; overflow-y: auto; }
        }

        /* Formularios de Circuito/Equipo como PASOS en celular (usuario,
           2026-12-21: "que no se tenga que bajar para alcanzar otras
           opciones... el formulario se mueve en flujo, ingresa los
           datos, lo guardas, sigue al siguiente, y una burbuja para
           volver a un paso anterior" — ver FormularioCircuito.tsx/
           FormularioEquipo.tsx, BurbujasPaso/BotonSiguientePaso).
           SOLO en celular: en desktop sobra espacio vertical y ya hay
           una columna de resultados aparte (mismo criterio que
           .circuitos-lista-scroll arriba) — los 3 grupos del
           formulario (Identificación/Características/Protección, o los
           de Equipo) se siguen mostrando TODOS a la vez, como siempre,
           sin esto. Por eso el ocultamiento de un paso NO
           gateado es un className condicional en JS (nunca se
           desmonta), sino una clase CSS que solo actúa bajo el media
           query — así ningún test de escritorio (la gran mayoría de la
           suite, viewport ancho) necesita tocarse: ahí esta clase no
           hace nada y los 3 grupos siguen siempre visibles, igual que
           antes de este cambio. */
        .formulario-paso-oculto-movil { }
        .formulario-paso-controles-movil { display: none; }
        @media (max-width: 680px) {
          /* !important (usuario, 2026-12-22, ronda "un formulario a
             pantalla completa" en Circuitos y resultados): esta clase
             ahora también se usa en divs que YA traen su propio
             display:flex inline (la columna de resultados) — sin
             !important, ese inline gana y el div nunca se oculta. Las
             demás apariciones (pasos de Circuito/Equipo/Tablero) son
             <div> sin ningún style propio, así que esto no les cambia
             nada. */
          .formulario-paso-oculto-movil { display: none !important; }
          .formulario-paso-controles-movil { display: flex; }
        }

        /* "Datos del circuito"/"Datos del equipo" con scroll PROPIO
           acotado (.circuitos-form-scroll, 70vh) — intentado usuario,
           2026-12-14, para el pedido "una vez llenado x dato tengo que
           volver a subir hasta arriba... arruina el ritmo de trabajo",
           eligió "pantalla completa cada formulario". Revertido,
           usuario, 2026-12-21: generaba un bug visual real (la barra
           resumen fija de abajo, position:fixed en coordenadas de
           VENTANA, no se movía junto con el contenido de esta cajita
           — que scrollea en sus propias coordenadas, independientes de
           la página — así que el texto del formulario pasaba por
           DEBAJO de la barra sin ningún margen, se veía cortado a
           mitad de scroll) y, aparte del bug, no le gustaba la
           sensación de doble-scroll ("se ve en todos los formularios
           que puedo bajar"). Ahora el formulario fluye en el alto
           normal de la página (como el resto de la app) — la barra
           resumen de abajo sigue fija, pero ahora es la PÁGINA entera
           la que se desplaza debajo suyo (mismo comportamiento de
           cualquier barra fija: se nota al principio por el padding-top
           de .circuitos-grid, nunca a mitad de un box con su propio
           scroll interno). .circuitos-lista-scroll (la LISTA de
           circuitos, no los formularios) no se tocó — ese pedido era
           puntual a los formularios. */

        /* Sin scroll de VENTANA en celular, en ningún lado (usuario,
           2026-12-22, bug real reportado con capturas: el contenido
           llegaba hasta arriba tapado por la barra de estado, en más
           de una pestaña — sospecha confirmada en conversación:
           position:fixed no es confiable durante el scroll en el
           WebView de Android). Reemplaza el intento anterior de "clavar
           el encabezado con position:fixed + padding-top calculado a
           mano" — ese intento sí funcionaba en navegador de escritorio
           (Playwright) pero el bug seguía en la APK real, así que el
           diagnóstico correcto no era "la altura está mal calculada"
           sino "position:fixed en sí mismo no es confiable acá".

           La idea ahora: la VENTANA nunca scrollea (ni falta que hace
           fijar nada con position:fixed). #dec-app-raiz pasa a ser una
           columna flex de alto FIJO (100vh): el encabezado
           (.app-header-movil) y la fila de pestañas
           (.tabs-viewpager-tabbar) son flex:0 0 auto (su alto natural,
           en flujo normal, nunca position:fixed); el resto
           (.tabs-viewpager-contenedor, dentro de TabsViewPager.tsx) es
           flex:1 — ocupa todo el alto que queda. Cada pestaña
           individual (un hijo directo de .tabs-viewpager-strip) scrollea
           SOLA puertas adentro (overflow-y:auto, alto:100%) — nunca la
           ventana. Mismo resultado visual que antes (encabezado siempre
           visible, nunca tapado) pero sin un solo position:fixed de por
           medio para el encabezado. En desktop esto no hace nada (sin
           media query que lo toque) — la página sigue creciendo y
           scrolleando como siempre. */
        @media (max-width: 680px) {
          #dec-app-raiz {
            height: 100vh;
            /* box-sizing:border-box — bug real encontrado DESPUÉS de lo
               de arriba (usuario, capturas de la APK real: seguía
               habiendo un desplazamiento chico, revelando contenido de
               la propia pestaña activa por ENCIMA del encabezado al
               bajar un poco). Causa: #dec-app-raiz YA traía
               paddingTop/paddingBottom:env(safe-area-inset-*) inline
               (para la zona segura — notch/barra de gestos), y sin
               box-sizing:border-box ese padding se SUMA a los 100vh de
               alto en vez de restarse de él (box-sizing por defecto de
               CSS es content-box) — el alto real terminaba siendo
               100vh + las 2 zonas seguras, desbordando la ventana real
               por esa diferencia; <html>/<body> scrolleaban esa
               diferencia de más para poder mostrarlo todo. Invisible en
               Playwright/escritorio porque ahí env(safe-area-inset-*)
               siempre resuelve a 0 (sin notch/gestos que simular) —
               solo se nota en un equipo real con esas zonas. */
            box-sizing: border-box;
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }
          .app-header-movil { flex: 0 0 auto; }
          .tabs-viewpager-raiz { flex: 1; min-height: 0; display: flex; flex-direction: column; }
          .tabs-viewpager-tabbar { flex: 0 0 auto; }
          .tabs-viewpager-contenedor { flex: 1; min-height: 0; }
          .tabs-viewpager-strip { height: 100%; }
          .tabs-viewpager-strip > div {
            overflow-x: hidden !important;
            overflow-y: auto !important;
            height: 100% !important;
            -webkit-overflow-scrolling: touch;
          }
        }

        /* Barra resumen de "Circuitos y resultados" en celular (usuario,
           2026-12-14, eligió esta opción sobre "espiar la tabla" o
           "dejar un resto visible"): mientras se llena un formulario
           largo, esta franja con los mismos 3 números que ya muestran
           las <Metrica> de la columna de resultados (Circuitos/Demanda/
           Corriente) queda pegada arriba de ESA pestaña — así se sigue
           viendo que los datos se van sumando bien sin necesidad de
           bajar hasta la tabla completa. Oculta en desktop (ahí la
           columna de resultados ya está siempre a la vista, sería un
           duplicado).

           position:sticky (no fixed) — y ahora SÍ funciona: antes se
           había probado sticky y fallaba porque la pestaña scrolleaba
           como parte de la VENTANA completa, nunca de un contenedor
           propio (ver el bug de arriba). Ahora que cada pestaña tiene
           su PROPIO overflow-y:auto (.tabs-viewpager-strip > div, arriba),
           esa es justo la "contenedor de scroll" que sticky necesita —
           se renderiza como el PRIMER hijo del contenido de la pestaña
           "circuitos" (ver su propiedad contenido en el arreglo de
           paneles más abajo), nunca afuera de TabsViewPager. Sin padding-top que
           calcular a mano en ningún lado: al ser un elemento normal del
           flujo (sticky nunca lo saca del flujo, a diferencia de fixed),
           el resto del contenido ya se acomoda solo debajo. */
        .circuitos-resumen-sticky { display: none; }
        @media (max-width: 680px) {
          .circuitos-resumen-sticky {
            display: flex;
            position: sticky;
            top: 0;
            z-index: 15;
            gap: 10px;
            padding: 8px 24px;
            background: ${colores.bg};
            border-bottom: 1px solid ${colores.border};
          }
        }

        /* Mismo bug, mismo arreglo, pestaña Plano (usuario, celular,
           captura adjunta, 2026-11-25: "En móvil se ve bastante
           recortado y estirado") — la grilla de PlanoInteligente.jsx
           (1fr + 280px fijo) nunca había recibido el className/media
           query que sí se le puso a "Circuitos y resultados" en la
           misma ronda de 2026-11-19: en un celular angosto el lienzo
           del plano quedaba apretado contra una columna lateral fija,
           viéndose recortado y estirado en vez de apilarse debajo. */
        @media (max-width: 680px) {
          .plano-grid { grid-template-columns: 1fr !important; }
        }

        /* Mismo bug de nuevo, esta vez DENTRO de los pasos de Circuito/
           Equipo/Tablero (usuario, 2026-12-22, con capturas: "se corta
           la pantalla" — texto y botones cortados en el borde derecho,
           ej. "Baja desde el techo"/"Sube desde el piso" en el paso
           "Instalación y cargas especiales" de Equipo, o "Fase/Neutro/
           Tierra" en "Protección y materiales" de Circuito). Estas
           grillas de 2-3 columnas (altura+referencia, fases+tensión,
           etc.) son ANTERIORES al stepper (item 10, secciones
           agrupadas) y nunca habían recibido el className/media query
           que sí tienen .circuitos-grid/.plano-grid — antes quedaban
           enterradas en medio de un scroll largo y el recorte pasaba
           más desapercibido; ahora que cada paso es lo ÚNICO visible en
           pantalla, se nota directo. Una sola clase compartida
           (.campo-grid-movil) para las 10 grillas repartidas entre
           FormularioCircuito/FormularioEquipo/PanelTableros — mismo
           criterio de siempre: en celular se apilan en 1 columna, en
           desktop no cambia nada (ahí ya entraban bien). */
        @media (max-width: 680px) {
          .campo-grid-movil { grid-template-columns: 1fr !important; }
        }

        /* Placeholder de "sin plano cargado" (PlanoCanvas.jsx): 480px fijos
           de alto se ven proporcionados en escritorio, pero en un celular
           angosto son un bloque negro que ocupa la mayor parte de la
           pantalla con apenas una línea de texto adentro (usuario,
           2026-12-11, captura: "un rectángulo negro... se ve sospechoso").
           Se achica solo en este estado (ver className en PlanoCanvas.jsx). */
        @media (max-width: 680px) {
          .plano-canvas-vacio { height: 220px !important; }
        }

        /* La fila de pestañas (TabsViewPager.jsx) ya se podía scrollear
           horizontalmente en un celular angosto (6 pestañas no entran en
           ~390px), pero sin ninguna pista visual — se veía "cortada" a
           mitad de una pestaña, igual que el bug de las grillas de
           arriba pero sin ningún arreglo todavía (usuario, 2026-11-26,
           "layout mobile general"). El fundido (mask-image) solo se
           activa bajo 680px — en desktop, donde las 6 pestañas ya entran
           sin overflow, no tiene sentido y no se aplica. */
        @media (max-width: 680px) {
          .tabs-viewpager-tabbar {
            -webkit-mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
            mask-image: linear-gradient(to right, black calc(100% - 28px), transparent 100%);
          }
        }

        /* Informe técnico (InformeTecnico.jsx): al imprimir/"Guardar como PDF",
           mostrar SOLO el informe, sin importar qué pestaña está activa en
           pantalla (TabsViewPager monta todas las pestañas siempre, solo
           las desplaza fuera de vista con transform — display:none ahí no
           alcanza; visibility sí atraviesa eso). */
        @media print {
          /* Bug real encontrado en revisión visual del PDF (usuario,
             2026-12-11): "visibility:hidden" apaga el contenido de cada
             elemento, pero NUNCA el fondo oscuro de <body> en sí (está
             en un style="" inline en index.html, "body *" no lo toca
             porque no es un descendiente de sí mismo) ni la altura
             reservada por #dec-app-raiz (minHeight:100vh, también
             inline — sigue ocupando ese alto aunque sea invisible). El
             resultado real: la página impresa/el PDF quedaba con todo
             el fondo oscuro de la app alrededor del informe Y una
             página 2 entera en blanco/oscuro de puro padding — justo
             lo que el propio diseño de esta vista dice evitar ("imprimir
             un fondo oscuro desperdicia tinta"). Los !important hacen
             falta porque ambos estilos originales son inline (mayor
             especificidad que una regla de hoja de estilos sin eso).
          */
          html, body { background: #fff !important; }
          #dec-app-raiz { min-height: 0 !important; height: auto !important; }
          body * { visibility: hidden; }
          #informe-memoria-tecnica, #informe-memoria-tecnica * { visibility: visible; }
          #informe-memoria-tecnica { position: absolute; top: 0; left: 0; width: 100%; }
          #informe-memoria-tecnica-boton-imprimir { display: none; }
          /* El bug de arriba no se arreglaba solo con min-height:0 en la
             raíz: visibility:hidden no saca a un elemento del flujo
             normal, así que TabsViewPager seguía reservando el alto
             COMPLETO de su pestaña más alta (ej. Plano, con todos sus
             paneles) detrás del informe, aunque invisible — de ahí la
             página 2 en blanco. Probado primero con height:0+overflow:
             hidden en .tabs-viewpager-contenedor/-strip — ESO rompía
             el informe entero (quedaba en blanco): overflow:hidden en
             un ANCESTRO recorta visualmente a un descendiente
             position:absolute igual, aunque su "contenedor de
             posicionamiento" real esté más arriba (no es lo mismo
             escapar del layout que escapar del recorte). La solución
             real es sacar del flujo a los OTROS paneles (Circuitos/
             Tableros/Plano/Diagrama/Directorio), nunca al que SÍ
             contiene el informe — con display:none (que sí se puede
             usar en un HERMANO, nunca en un ancestro del informe). */
          .tabs-viewpager-tabbar { display: none !important; }
          .tabs-viewpager-strip > div:not(:has(#informe-memoria-tecnica)) { display: none !important; }
          /* Resumen OK/advertencia/error de integridad (InformeTecnico.tsx):
             en pantalla es clickeable (despliega UNA categoría a la vez);
             en papel no hay click, así que se imprime la versión con las
             3 categorías siempre abiertas en vez de la interactiva. */
          #informe-integridad-interactivo { display: none; }
          #informe-integridad-impresion { display: block; }
          /* El transform de TabsViewPager vuelve a .tabs-viewpager-strip el
             "contenedor de posicionamiento" de cualquier descendiente con
             position:absolute (CSS: un ancestro con transform SIEMPRE lo
             es) — sin anularlo acá, #informe-memoria-tecnica (arriba)
             queda posicionado relativo a esa tira desplazada en vez de a
             la página, y termina fuera de pantalla al imprimir. */
          .tabs-viewpager-strip { transform: none !important; }
        }
      `}</style>

      <div className="app-header-movil">
        <Header
          umbralDesbalanceFasesPct={umbralDesbalanceFasesPct}
          setUmbralDesbalanceFasesPct={setUmbralDesbalanceFasesPct}
          baseUrl={baseUrlCuenta}
          setBaseUrl={setBaseUrlCuenta}
          token={tokenCuenta}
          usuario={usuarioCuenta}
          cargando={cargandoCuenta}
          error={errorCuenta}
          proyectosRemotos={proyectosRemotos}
          proyectoRemotoVinculadoId={proyectoRemotoVinculadoId}
          registrarCuenta={registrarCuenta}
          iniciarSesionCuenta={iniciarSesionCuenta}
          cerrarSesion={cerrarSesionCuenta}
          refrescarProyectosRemotos={refrescarProyectosRemotos}
          borrarProyectoEnNube={borrarProyectoEnNube}
          nombreProyectoActual={proyecto.nombre ?? "Proyecto sin nombre"}
          onGuardarEnNube={(nombre) => guardarProyectoEnNube(nombre, armarDatosProyecto())}
          onAbrirDesdeNube={abrirDesdeNube}
        />
        <div style={{ padding: "0 24px 12px 24px", borderBottom: `1px solid ${colores.border}` }}>
          <BarraProyecto
            proyecto={proyecto}
            setProyecto={setProyecto}
            avisoArchivo={avisoArchivo}
            onGuardar={guardarProyecto}
            onGuardarJson={guardarProyectoComoJson}
            onAbrir={abrirProyectoLocal}
            onNuevo={empezarProyectoNuevo}
          />
        </div>
      </div>

      <TabsViewPager
        onCambiarPanel={setPestanaActiva}
        paneles={[
          {
            id: "normativa",
            label: "Normativa",
            contenido: (
              <div style={{ padding: "20px 24px", maxWidth: 560 }}>
                <SelectorNormativa
                  normativaActiva={normativaActiva}
                  setNormativaActiva={setNormativaActiva}
                  circuitos={circuitos}
                  tipoInstalacion={tipoInstalacion}
                  setTipoInstalacion={setTipoInstalacion}
                />
              </div>
            ),
          },
          {
            id: "tableros",
            label: "Tableros",
            contenido: (
              <div style={{ padding: "20px 24px", maxWidth: 640 }}>
                <SeccionFormulario titulo="Tableros" abierto={mostrarTablero} onToggle={() => setMostrarTablero(!mostrarTablero)}>
                  <PanelTableros
                    tableros={tableros}
                    circuitos={circuitos}
                    resultados={resultadosParaTabla}
                    circuitosDeTablero={circuitosDeTablero}
                    circuitosSinTablero={circuitosSinTablero}
                    alimentadores={alimentadores}
                    balancesFases={balancesFases}
                    listaIntegridad={listaIntegridad}
                    desincronizacionRutas={desincronizacionRutas}
                    crearTablero={crearTablero}
                    editarTablero={editarTablero}
                    eliminarTablero={eliminarTablero}
                    sincronizarCadenaProteccionREBT={sincronizarCadenaProteccionREBT}
                    normativaActiva={normativaActiva}
                    tipoInstalacion={tipoInstalacion}
                    fuentesEnergia={fuentesEnergia}
                    transformadores={transformadores}
                    crearTransformador={crearTransformador}
                  />
                </SeccionFormulario>

                <div style={{ marginTop: 12 }}>
                  <SeccionFormulario titulo="Fuentes de energía" abierto={mostrarFuentesEnergia} onToggle={() => setMostrarFuentesEnergia(!mostrarFuentesEnergia)}>
                    <PanelFuentesEnergia
                      fuentesEnergia={fuentesEnergia}
                      crearFuenteEnergia={crearFuenteEnergia}
                      editarFuenteEnergia={editarFuenteEnergia}
                      eliminarFuenteEnergia={eliminarFuenteEnergia}
                      listaIntegridad={listaIntegridad}
                    />
                  </SeccionFormulario>
                </div>

                {MOSTRAR_IMPORTAR_PDF_IA && (
                  <div style={{ marginTop: 16 }}>
                    <ImportarProyectoPDF onConfirmar={confirmarImportacionProyectoPDF} normativaActiva={normativaActiva} />
                  </div>
                )}

                {/* Transformador: origen seleccionable SOLO en instalación
                    industrial (ver TIPOS_ORIGEN.TRANSFORMADOR en
                    modules/origen/index.js) — su lista propia sigue el
                    mismo gateo. */}
                {tipoInstalacion === TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL && (
                  <div style={{ marginTop: 12 }}>
                    <SeccionFormulario titulo="Transformadores" abierto={mostrarTransformadores} onToggle={() => setMostrarTransformadores(!mostrarTransformadores)}>
                      <PanelTransformadores
                        transformadores={transformadores}
                        crearTransformador={crearTransformador}
                        editarTransformador={editarTransformador}
                        eliminarTransformador={eliminarTransformador}
                        listaIntegridad={listaIntegridad}
                        normativaActiva={normativaActiva}
                      />
                    </SeccionFormulario>
                  </div>
                )}

                {/* Diferencial (ID): REBT ITC-BT-25 únicamente — NEC/CIEN
                    no tienen este concepto de agrupación (GFCI/AFCI van
                    por circuito, no por bloque de 5 PIA), mismo gateo que
                    el resto de los bloques REBT (BloqueSimultaneidadREBT, etc.). */}
                {normativaActiva === "IEC_ES" && (
                  <div style={{ marginTop: 12 }}>
                    <SeccionFormulario titulo="Diferenciales (ID)" abierto={mostrarDiferenciales} onToggle={() => setMostrarDiferenciales(!mostrarDiferenciales)}>
                      <PanelDiferenciales
                        diferenciales={diferenciales}
                        crearDiferencial={crearDiferencial}
                        editarDiferencial={editarDiferencial}
                        eliminarDiferencial={eliminarDiferencial}
                        listaIntegridad={listaIntegridad}
                      />
                    </SeccionFormulario>
                  </div>
                )}
              </div>
            ),
          },
          {
            id: "circuitos",
            label: "Circuitos y resultados",
            contenido: (
              <>
              {/* Franja resumen fija SOLO en celular — ver su propio
                  comentario (.circuitos-resumen-sticky, en el <style>
                  de arriba) para el porqué de vivir ACÁ (primer hijo de
                  esta pestaña, nunca afuera de TabsViewPager) y de usar
                  position:sticky en vez de fixed. */}
              <div className="circuitos-resumen-sticky">
                <span style={{ fontSize: 11.5, color: colores.textDim }}>
                  <strong style={{ color: colores.textMain }}>{circuitos.length}</strong> circuito{circuitos.length === 1 ? "" : "s"}
                </span>
                <span style={{ fontSize: 11.5, color: colores.textDim }}>
                  <strong style={{ color: colores.textMain }}>{totales.potenciaTotal.toFixed(0)}</strong> W
                </span>
                <span style={{ fontSize: 11.5, color: colores.textDim }}>
                  <strong style={{ color: colores.textMain }}>{totales.corrienteTotal.toFixed(2)}</strong> A
                </span>
              </div>
              <div className="circuitos-grid" style={{ padding: "20px 24px", display: "grid", gap: 20, gridTemplateColumns: "minmax(280px, 340px) 1fr", alignItems: "start" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <SeccionFormulario
                      titulo={editandoCircuitoId ? "Editando circuito" : "Datos del circuito"}
                      abierto={mostrarFormCircuito}
                      onToggle={() => setMostrarFormCircuito(!mostrarFormCircuito)}
                      contenedorRef={refFormCircuito}
                    >
                      <FormularioCircuito
                        form={formCircuito}
                        setForm={setFormCircuito}
                        onGuardar={guardarCircuito}
                        onCancelar={cancelarEdicionCircuito}
                        error={errorCircuito}
                        editando={editandoCircuitoId}
                        normativaActiva={normativaActiva}
                        tipoInstalacion={tipoInstalacion}
                        onCambiarFases={cambiarFasesCircuito}
                        resetPaso={resetPasoCircuito}
                      />
                    </SeccionFormulario>

                    <SeccionFormulario
                      titulo={editandoEquipoId ? "Editando equipo" : "Datos del equipo"}
                      abierto={mostrarFormEquipo}
                      onToggle={() => setMostrarFormEquipo(!mostrarFormEquipo)}
                      contenedorRef={refFormEquipo}
                    >
                      <FormularioEquipo
                        form={formEquipo}
                        setForm={setFormEquipo}
                        onGuardar={guardarEquipo}
                        onCancelar={cancelarEdicionEquipo}
                        error={errorEquipo}
                        editando={editandoEquipoId}
                        circuitoActivo={circuitoActivo}
                        normativaActiva={normativaActiva}
                        resetPaso={resetPasoEquipo}
                      />
                    </SeccionFormulario>

                    <div className={soloCircuitoAbierto || ningunFormularioAbierto ? "formulario-paso-oculto-movil" : undefined}>
                      <ImportarEquiposTexto
                        onPrevisualizar={previsualizarImportacionEquipos}
                        onConfirmar={confirmarImportacionEquipos}
                      />
                    </div>

                    <div className={soloEquipoAbierto || ningunFormularioAbierto ? "formulario-paso-oculto-movil" : undefined}>
                      <CalcularIluminacionGeneral normativaActiva={normativaActiva} onCrear={(areaM2) => crearCircuitoIluminacionGeneral(areaM2, normativaActiva)} />
                    </div>
                  </div>

                  <div className={soloCircuitoAbierto || soloEquipoAbierto ? "formulario-paso-oculto-movil" : undefined} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <Metrica label="Circuitos" valor={circuitos.length} />
                      <Metrica label="Demanda" valor={`${totales.potenciaTotal.toFixed(0)} W`} />
                      <Metrica label="Corriente diseño" valor={`${totales.corrienteTotal.toFixed(2)} A`} />
                    </div>

                    <TablaResultados
                    circuitos={circuitos}
                    resultados={resultadosParaTabla}
                    equiposDe={equiposDe}
                    circuitoActivoId={circuitoActivoId}
                    onSeleccionarCircuito={(id) => {
                      setCircuitoActivoId(id);
                      // Elegir un circuito para agregarle equipo auto-abre
                      // ese formulario (ver nota de mostrarFormEquipo arriba)
                      // — nunca al DEScolapsar (id === null), eso no lo pidió nadie.
                      // El auto-scroll (usuario, 2026-12-12: "bajar... y
                      // volver a subir") completa el gesto: antes el
                      // formulario se abría arriba pero había que ir a
                      // buscarlo a mano después de elegir el circuito acá abajo.
                      if (id) {
                        setMostrarFormEquipo(true);
                        refFormEquipo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }}
                    onEditarCircuito={(id) => {
                      iniciarEdicionCircuito(id);
                      setMostrarFormCircuito(true);
                      refFormCircuito.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    onEliminarCircuito={eliminarCircuito}
                    onEditarEquipo={(id) => {
                      iniciarEdicionEquipo(id);
                      setMostrarFormEquipo(true);
                      refFormEquipo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    onEliminarEquipo={eliminarEquipo}
                    tableros={tableros}
                    onAsignarTablero={asignarCircuitoATablero}
                    onAsignarLineas={asignarLineasCircuito}
                    diferenciales={normativaActiva === "IEC_ES" ? diferenciales : []}
                    onAsignarDiferencial={normativaActiva === "IEC_ES" ? asignarCircuitoADiferencial : undefined}
                    listaIntegridad={listaIntegridad}
                    desincronizacionRutas={desincronizacionRutas}
                    advertenciasGFCI={advertenciasGFCI}
                    advertenciasAFCI={advertenciasAFCI}
                    avisosCircuitosCocina={avisosCircuitosCocina}
                    advertenciasDesvioConmutado={advertenciasDesvioConmutado}
                    advertenciasVolumenBano={advertenciasVolumenBano}
                    advertenciasDiferencialREBT={advertenciasDiferencialREBT}
                  />

                  <SeccionFormulario
                    titulo="Panel de circuitos"
                    abierto={mostrarPanelCircuitos}
                    onToggle={() => setMostrarPanelCircuitos(!mostrarPanelCircuitos)}
                  >
                    <PanelBreakers resultados={resultados} />
                  </SeccionFormulario>
                </div>
              </div>
              </>
            ),
          },
          {
            id: "esquemas",
            label: "Esquemas",
            contenido: (
              <div style={{ padding: "20px 24px" }}>
                <SubTabs
                  activo={subTabEsquemas}
                  onCambiar={setSubTabEsquemas}
                  paneles={[
                    {
                      id: "diagrama",
                      label: "Diagrama unifilar",
                      contenido: (
                        <DiagramaUnifilar
                          nodosDiagrama={nodosDiagrama}
                          crearNodoDiagrama={crearNodoDiagrama}
                          crearNodoDiagramaConPadre={crearNodoDiagramaConPadre}
                          editarNodoDiagrama={editarNodoDiagrama}
                          eliminarNodoDiagrama={eliminarNodoDiagrama}
                          autoorganizarDiagrama={autoorganizarDiagrama}
                          conexionesDiagrama={conexionesDiagrama}
                          crearConexionDiagrama={crearConexionDiagrama}
                          eliminarConexionDiagrama={eliminarConexionDiagrama}
                          tableros={tableros}
                          equipos={equipos}
                          circuitos={circuitos}
                          diferenciales={diferenciales}
                          fuentesEnergia={fuentesEnergia}
                          transformadores={transformadores}
                          normativaActiva={normativaActiva}
                        />
                      ),
                    },
                    {
                      id: "multifilar",
                      label: "Diagrama multifilar",
                      // Mismo criterio de montaje perezoso que "combinada" más
                      // abajo (solo lectura, puramente derivada del grafo de
                      // Diagrama unifilar, ver App.diagrama.conductoresPorConexion).
                      // Orden de sub-pestañas, usuario 2026-12-22: "en esquema
                      // primero unifilar luego multifilar y por último plano"
                      // — retoma el orden original de BACKLOG.md item 20
                      // (Diagrama unifilar → Diagrama multifilar → Plano).
                      contenido:
                        subTabEsquemas === indiceMultifilar ? (
                          <DiagramaMultifilar
                            nodosDiagrama={nodosDiagrama}
                            conexionesDiagrama={conexionesDiagrama}
                            circuitos={circuitos}
                            equipos={equipos}
                            tableros={tableros}
                            fuentesEnergia={fuentesEnergia}
                            transformadores={transformadores}
                            diferenciales={diferenciales}
                            normativaActiva={normativaActiva}
                          />
                        ) : null,
                    },
                    {
                      id: "plano",
                      label: "Plano",
                      contenido: (
                        <PlanoInteligente
                          planoImagen={planoImagen}
                          cargarImagenPlano={cargarImagenPlano}
                          quitarImagenPlano={quitarImagenPlano}
                          restablecerPlano={restablecerPlano}
                          deshacerPlano={deshacerPlano}
                          puedeDeshacerPlano={puedeDeshacerPlano}
                          iniciarArrastrePlano={iniciarArrastrePlano}
                          planoCalibracion={planoCalibracion}
                          calibrarPlano={calibrarPlano}
                          calibrarPlanoPorPerimetro={calibrarPlanoPorPerimetro}
                          alturaTechoPlanoM={alturaTechoPlanoM}
                          establecerAlturaTechoPlano={establecerAlturaTechoPlano}
                          nodosPlano={nodosPlano}
                          segmentosPlano={segmentosPlano}
                          agregarNodoPlano={agregarNodoPlano}
                          agregarSegmentoPlano={agregarSegmentoPlano}
                          eliminarNodoPlano={eliminarNodoPlano}
                          eliminarSegmentoPlano={eliminarSegmentoPlano}
                          editarSegmentoPlano={editarSegmentoPlano}
                          habitacionesPlano={habitacionesPlano}
                          cerrarHabitacionPlano={cerrarHabitacionPlano}
                          detectarAmbientesPlano={detectarAmbientesPlano}
                          eliminarHabitacionPlano={eliminarHabitacionPlano}
                          renombrarHabitacionPlano={renombrarHabitacionPlano}
                          editarAlturaHabitacionPlano={editarAlturaHabitacionPlano}
                          editarExteriorHabitacionPlano={editarExteriorHabitacionPlano}
                          editarTipoAmbienteHabitacionPlano={editarTipoAmbienteHabitacionPlano}
                          generarHabitacionPlano={generarHabitacionPlano}
                          generarHabitacionPorArrastre={generarHabitacionPorArrastre}
                          moverHabitacionPlano={moverHabitacionPlano}
                          rutasConductorPlano={rutasConductorPlano}
                          cerrarRutaConductorPlano={cerrarRutaConductorPlano}
                          eliminarRutaConductorPlano={eliminarRutaConductorPlano}
                          renombrarRutaConductorPlano={renombrarRutaConductorPlano}
                          editarTramoComercialRutaConductorPlano={editarTramoComercialRutaConductorPlano}
                          vincularRutaConductorPlano={vincularRutaConductorPlano}
                          desvincularRutaConductorPlano={desvincularRutaConductorPlano}
                          generarRutasAutomaticasCircuito={generarRutasAutomaticasCircuito}
                          entidadesPorCajaEmpalme={entidadesPorCajaEmpalme}
                          etiquetasRutasConductor={etiquetasRutasConductor}
                          aplicarLongitudRutaPlano={aplicarLongitudRutaPlano}
                          marcadoresEquipoPlano={marcadoresEquipoPlano}
                          agregarMarcadorEquipoPlano={agregarMarcadorEquipoPlano}
                          editarMarcadorEquipoPlano={editarMarcadorEquipoPlano}
                          eliminarMarcadorEquipoPlano={eliminarMarcadorEquipoPlano}
                          moverMarcadorEquipoPlano={moverMarcadorEquipoPlano}
                          moverNodoPlano={moverNodoPlano}
                          generarGrupoMarcadoresEquipoPlano={generarGrupoMarcadoresEquipoPlano}
                          generarCircuitoMarcadoresEquipoPlano={generarCircuitoMarcadoresEquipoPlano}
                          corregirPerspectivaPlano={corregirPerspectivaPlano}
                          crearPlanoSinImagen={crearPlanoSinImagen}
                          exportarDXFPlano={exportarDXFPlano}
                          tableros={tableros}
                          equipos={equipos}
                          circuitos={circuitos}
                          fuentesEnergia={fuentesEnergia}
                          transformadores={transformadores}
                          diferenciales={diferenciales}
                          advertenciasGFCI={advertenciasGFCI}
                          advertenciasAFCI={advertenciasAFCI}
                          advertenciasDesvioConmutado={advertenciasDesvioConmutado}
                          advertenciasVolumenBano={advertenciasVolumenBano}
                          normativaActiva={normativaActiva}
                        />
                      ),
                    },
                    // "Diagrama sobre plano" (VistaCombinadaEsquemas) queda OCULTA
                    // por defecto — ver MOSTRAR_DIAGRAMA_SOBRE_PLANO arriba — pero el
                    // componente/sub-pestaña siguen intactos, reactivables con ese
                    // booleano. "Diagrama multifilar" (abajo) ocupa su lugar.
                    ...(MOSTRAR_DIAGRAMA_SOBRE_PLANO
                      ? [
                          {
                            id: "combinada",
                            label: "Diagrama sobre plano",
                            // A diferencia de "diagrama"/"plano" (editores con estado
                            // propio que vale la pena conservar al cambiar de sub-pestaña,
                            // ver la nota de SubTabs.jsx), esta vista es de solo lectura y
                            // puramente derivada — no monta su <PlanoCanvas> (ni su <svg>)
                            // salvo que esté activa. Evita un <svg> extra siempre presente
                            // en el DOM que rompía selectores `svg.last()` de pruebas ya
                            // existentes de "Plano".
                            contenido:
                              subTabEsquemas === indiceCombinada ? (
                                <VistaCombinadaEsquemas
                                  planoImagen={planoImagen}
                                  planoCalibracion={planoCalibracion}
                                  nodosPlano={nodosPlano}
                                  segmentosPlano={segmentosPlano}
                                  habitacionesPlano={habitacionesPlano}
                                  marcadoresEquipoPlano={marcadoresEquipoPlano}
                                  nodosDiagrama={nodosDiagrama}
                                  conexionesDiagrama={conexionesDiagrama}
                                />
                              ) : null,
                          },
                        ]
                      : []),
                  ]}
                />
              </div>
            ),
          },
          {
            id: "informe",
            label: "Informe técnico",
            contenido: (
              <div style={{ padding: "20px 24px" }}>
                <InformeTecnico
                  proyecto={proyecto}
                  setProyecto={setProyecto}
                  normativaActiva={normativaActiva}
                  tipoInstalacion={opcionTipoInstalacionActiva
                    ? { id: tipoInstalacion, label: opcionTipoInstalacionActiva.label }
                    : null}
                  circuitos={circuitos}
                  equipos={equipos}
                  resultados={resultados}
                  tableros={tableros}
                  alimentadores={alimentadores}
                  fuentesEnergia={fuentesEnergia}
                  transformadores={transformadores}
                  listaIntegridad={listaIntegridad}
                  nodosDiagrama={nodosDiagrama}
                  conexionesDiagrama={conexionesDiagrama}
                  diferenciales={diferenciales}
                  rutasConductorPlano={rutasConductorPlano}
                  longitudesConAlturaRutas={longitudesConAlturaRutas}
                  etiquetasRutasConductor={etiquetasRutasConductor}
                />
              </div>
            ),
          },
          {
            id: "directorio",
            label: "Directorio",
            contenido: (
              <div style={{ padding: "20px 24px" }}>
                <PanelDirectorio
                  tableros={tableros}
                  editarTablero={editarTablero}
                  eliminarTablero={eliminarTablero}
                  circuitos={circuitos}
                  editarEtiquetaFuncionCircuito={editarEtiquetaFuncionCircuito}
                  eliminarCircuito={eliminarCircuito}
                  equipos={equipos}
                  editarEtiquetaFuncionEquipo={editarEtiquetaFuncionEquipo}
                  eliminarEquipo={eliminarEquipo}
                  nodosDiagrama={nodosDiagrama}
                  editarNodoDiagrama={editarNodoDiagrama}
                  eliminarNodoDiagrama={eliminarNodoDiagrama}
                  habitacionesPlano={habitacionesPlano}
                  renombrarHabitacionPlano={renombrarHabitacionPlano}
                  eliminarHabitacionPlano={eliminarHabitacionPlano}
                  rutasConductorPlano={rutasConductorPlano}
                  renombrarRutaConductorPlano={renombrarRutaConductorPlano}
                  eliminarRutaConductorPlano={eliminarRutaConductorPlano}
                  marcadoresEquipoPlano={marcadoresEquipoPlano}
                  editarMarcadorEquipoPlano={editarMarcadorEquipoPlano}
                  eliminarMarcadorEquipoPlano={eliminarMarcadorEquipoPlano}
                  fuentesEnergia={fuentesEnergia}
                  transformadores={transformadores}
                  diferenciales={diferenciales}
                />
              </div>
            ),
          },
        ]}
      />

      {/* Botón flotante de "Circuitos y resultados" (usuario, 2026-12-12:
          "tedioso bajar hasta abajo y volver a subir... botones que
          despliegue los formularios"). Se renderiza FUERA de
          TabsViewPager a propósito: el strip interno de esa pestaña
          tiene un transform permanente (ver su propia nota sobre el
          swipe) que convierte a cualquier descendiente en
          position:fixed en un elemento posicionado relativo a ESE
          transform, no a la ventana — acá afuera sí queda fijo de
          verdad. Sigue siendo position:fixed a propósito (usuario,
          2026-12-22: ver la nota grande de arriba sobre por qué el
          ENCABEZADO dejó de usar position:fixed) — acá no aplica el
          mismo riesgo: ya no hay NINGÚN scroll de ventana en celular
          (cada pestaña scrollea sola, puertas adentro), así que este
          botón nunca convive con un repintado de scroll real; sigue
          siendo la forma correcta de un botón flotante que debe
          alcanzarse sin importar cuánto se haya bajado dentro de una
          pestaña. */}
      {pestanaActiva === "circuitos" && (
        <div style={{ position: "fixed", bottom: "calc(20px + env(safe-area-inset-bottom))", right: "calc(20px + env(safe-area-inset-right))", display: "flex", flexDirection: "column", gap: 10, zIndex: 40 }}>
          <button
            type="button"
            onClick={() => {
              setMostrarFormEquipo(true);
              refFormEquipo.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            style={{ padding: "10px 16px", borderRadius: 24, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.3)" }}
          >
            + Equipo
          </button>
          <button
            type="button"
            onClick={() => {
              setMostrarFormCircuito(true);
              refFormCircuito.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            style={{ padding: "10px 16px", borderRadius: 24, border: `1px solid ${colores.copper}`, background: colores.panel, color: colores.copper, fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.3)" }}
          >
            + Circuito
          </button>
        </div>
      )}
    </div>
  );
}
