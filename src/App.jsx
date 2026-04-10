import { useState } from "react";

/* PÁGINAS */
import Dashboard from "./pages/Dashboard";
import Agenda from "./pages/Agenda";

import OrdensServicoPage from "./pages/ordens/OrdensServicoPage";
import AcompanhamentoResponsavel from "./pages/ordens/AcompanhamentoResponsavel";

/* ESTILOS SIMPLES (caso já tenha, pode manter os seus) */
const menuItemStyle = (active) => ({
  padding: "12px 16px",
  cursor: "pointer",
  background: active ? "#EEF2FF" : "transparent",
  color: active ? "#3730A3" : "#1F2937",
  fontWeight: active ? 700 : 500,
  borderLeft: active ? "4px solid #4F46E5" : "4px solid transparent",
});

export default function App() {
  const [page, setPage] = useState("dashboard");

  const renderContent = () => {
    switch (page) {
      case "dashboard":
        return <Dashboard />;

      case "agenda":
        return <Agenda />;

      case "ordens_servico":
        return <OrdensServicoPage />;

      case "acompanhamento_responsavel":
        return <AcompanhamentoResponsavel />;

      default:
        return <Dashboard />;
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#F8FAFC" }}>
      {/* MENU LATERAL */}
      <aside
        style={{
          width: 260,
          background: "#FFFFFF",
          borderRight: "1px solid #E5E7EB",
          paddingTop: 20,
        }}
      >
        <div
          style={{
            padding: "0 16px 16px",
            fontSize: 14,
            fontWeight: 800,
            color: "#4F46E5",
          }}
        >
          SISTEMA O.S.
        </div>

        <div
          style={menuItemStyle(page === "dashboard")}
          onClick={() => setPage("dashboard")}
        >
          📊 Dashboard
        </div>

        <div
          style={menuItemStyle(page === "agenda")}
          onClick={() => setPage("agenda")}
        >
          🗓️ Agenda
        </div>

        <div
          style={menuItemStyle(page === "ordens_servico")}
          onClick={() => setPage("ordens_servico")}
        >
          🧾 Ordens de Serviço
        </div>

        {/* PASSO B — NOVO ITEM */}
        <div
          style={menuItemStyle(page === "acompanhamento_responsavel")}
          onClick={() => setPage("acompanhamento_responsavel")}
        >
          👤 Acompanhamento por Responsável
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <main
        style={{
          flex: 1,
          padding: 24,
          overflowY: "auto",
        }}
      >
        {renderContent()}
      </main>
    </div>
  );
}
