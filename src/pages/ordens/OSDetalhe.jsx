import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { toast } from "react-hot-toast";

import { useOrdensServico } from "./hooks/useOrdensServico";

import {
  StatusBadge,
} from "../../components/components";

import {
  STATUS_CONFIG,
  fmt,
  fmtDate,
  fmtDateTime,
} from "../../constants/constants";

import {
  CheckSquare,
  Square,
  Layers,
} from "lucide-react";

export default function OSDetalhe({ os }) {
  const { usuario } = useAuth();
  const { getDetalhesOS, getTimelineOS, concluirEtapa } =
    useOrdensServico({ autoLoad: false });

  const [osAtual, setOsAtual] = useState(null);
  const [etapas, setEtapas] = useState([]);
  const [itens, setItens] = useState([]);
  const [timeline, setTimeline] = useState([]);

  useEffect(() => {
    if (!os?.id) return;

    const carregar = async () => {
      const detalhe = await getDetalhesOS(os.id);
      setOsAtual(detalhe.os);
      setEtapas(detalhe.etapas);
      setItens(detalhe.itens);

      const tl = await getTimelineOS(os.id);
      setTimeline(tl);
    };

    carregar();
  }, [os]);

  const toggleEtapa = async (et) => {
    await concluirEtapa(et.id, !et.concluida);
    const tl = await getTimelineOS(os.id);
    setTimeline(tl);

    const detalhe = await getDetalhesOS(os.id);
    setEtapas(detalhe.etapas);
  };

  if (!osAtual) return null;

  return (
    <div>
      <h3>Detalhes da O.S.</h3>

      <StatusBadge status={osAtual.status} size="lg" />

      {/* ETAPAS */}
      <h4 style={{ marginTop: 20 }}>Etapas de Produção</h4>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {etapas.map((e) => (
          <div
            key={e.id}
            style={{
              padding: 10,
              borderRadius: 8,
              border: "1px solid #E5E7EB",
              background: e.concluida ? "#F0FDF4" : "#fff",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <div
              onClick={() => toggleEtapa(e)}
              style={{ cursor: "pointer" }}
            >
              {e.concluida ? <CheckSquare /> : <Square />} {e.nome_etapa}
            </div>
            <span style={{ fontSize: 12 }}>
              {e.funcionarios?.nome || "—"}
            </span>
          </div>
        ))}
      </div>

      {/* TIMELINE */}
      <h4 style={{ marginTop: 30 }}>Timeline da O.S.</h4>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {timeline.map((t, i) => (
          <div
            key={i}
            style={{
              borderLeft:
                t.tipo === "etapa"
                  ? "4px solid #22C55E"
                  : "4px solid #6366F1",
              paddingLeft: 12,
              borderRadius: 6,
            }}
          >
            <div style={{ fontWeight: 700 }}>{t.titulo}</div>
            <div style={{ fontSize: 13 }}>{t.descricao}</div>
            <div style={{ fontSize: 11, color: "#6B7280" }}>
              {fmtDateTime(t.data)} · {t.usuario}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}