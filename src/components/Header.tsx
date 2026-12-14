import { colores, fuentes } from "../styles/colores.ts";
import MenuOpciones, { type PropsCuenta } from "./MenuOpciones.tsx";

interface HeaderProps extends PropsCuenta {
  umbralDesbalanceFasesPct: number;
  setUmbralDesbalanceFasesPct: (valor: number | string) => void;
}

// Compactado (usuario, 2026-12-14: "mucho espacio libre que no me
// gusta... quiero ver todo completo a pantalla sin tener que moverte
// abajo") — antes eran 3 líneas de texto (título + 2 párrafos
// descriptivos) en su propia franja con borde propio, separada de
// BarraProyecto por otro borde más. Ahora es UNA fila: el ícono real
// de la app (antes solo texto "DEC", nunca había logo en pantalla) +
// título + la única línea que de verdad importa mantener (el aviso de
// "orientativo", por seguridad — el resto de la explicación ya vive en
// el menú "Ayuda"). El menú ⋮ pasa de position:absolute a formar parte
// del mismo flex row, para no depender de un contenedor con altura fija.
export default function Header({ umbralDesbalanceFasesPct, setUmbralDesbalanceFasesPct, ...propsCuenta }: HeaderProps) {
  return (
    <div style={{ padding: "14px 24px 10px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img
          src={`${import.meta.env.BASE_URL}icon-512.png`}
          alt=""
          width={40}
          height={40}
          style={{ borderRadius: 9, flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontFamily: fuentes.condensada,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.02em",
              margin: 0,
              color: colores.textMain,
            }}
          >
            DEC
          </h1>
          <p style={{ color: colores.warn, fontSize: 11.5, margin: "2px 0 0 0" }}>
            ⚠ Resultados orientativos — verificar antes de instalar.
          </p>
        </div>
        <MenuOpciones
          umbralDesbalanceFasesPct={umbralDesbalanceFasesPct}
          setUmbralDesbalanceFasesPct={setUmbralDesbalanceFasesPct}
          {...propsCuenta}
        />
      </div>
    </div>
  );
}
