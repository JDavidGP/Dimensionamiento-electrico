import { colores, fuentes } from "../styles/colores.ts";
import MenuOpciones, { type PropsCuenta } from "./MenuOpciones.tsx";

interface HeaderProps extends PropsCuenta {
  umbralDesbalanceFasesPct: number;
  setUmbralDesbalanceFasesPct: (valor: number | string) => void;
}

// Logo del header — historial de rondas (usuario, 2026-12-14/20):
// ícono PNG fijo -> 3 símbolos del catálogo al lado del título -> los
// mismos símbolos apilados debajo -> "bornera" por letra (como
// icon-512.png). Última ronda, 2026-12-21, viendo esa versión: "quita
// los símbolos solo deja DEC separado dentro del programa no me gustó
// como se vio" — de vuelta a texto solo, sin símbolos.
export default function Header({ umbralDesbalanceFasesPct, setUmbralDesbalanceFasesPct, ...propsCuenta }: HeaderProps) {
  return (
    <div style={{ padding: "14px 24px 10px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              fontFamily: fuentes.condensada,
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: "0.02em",
              margin: 0,
              lineHeight: 1,
              color: colores.textMain,
            }}
          >
            DEC
          </h1>
          <p style={{ color: colores.warn, fontSize: 11.5, margin: "4px 0 0 0" }}>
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
