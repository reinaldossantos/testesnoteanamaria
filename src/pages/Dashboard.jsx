// ⚠️ VERSÃO CORRIGIDA — ERRO DE FUNÇÃO NULA ELIMINADO

import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { StatusBadge, PrioridadeBadge, Modal } from "../components/components";
import { fmt, fmtDate, isAtrasada, isHoje, STATUS_CONFIG } from "../constants/constants";
import OSDetalhe from "./ordens/OSDetalhe";

import {
  FileText, PlayCircle, Clock, AlertTriangle, AlertCircle, Calendar,
  TrendingUp, CheckCircle2, XCircle, DollarSign, BarChart3,
  RefreshCw, Wrench, Factory, Truck, Scissors, RotateCcw, Tv, X
} from "lucide-react";

export default function Dashboard() {
  const { usuario } = useAuth();
  const [all, setAll] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalFiltro, setModalFiltro] = useState(null);
  const [ultimaOS, setUltimaOS] = useState(null);
  const [tvMode, setTvMode] = useState(false);

  const cardDrag = useRef({ startX: 0, startY: 0, moved: false });

  const onCardMouseDown = (e) => {
    cardDrag.current = { startX: e.clientX, startY: e.clientY, moved: false };
  };

  const onCardMouseMove = (e) => {
    if (
      Math.abs(e.clientX - cardDrag.current.startX) > 6 ||
      Math.abs(e.clientY - cardDrag.current.startY) > 6
    ) {
      cardDrag.current.moved = true;
    }
  };

  const guardClick = (fn) => (e) => {
    if (cardDrag.current.moved) return;
    if (typeof fn === "function") fn(e);
  };

  const abrirFiltro = (title, filtroFn) => {
    const fn = typeof filtroFn === "function" ? filtroFn : () => true;
    setModalFiltro({
      title,
      ordens: (all || []).filter(fn),
    });
  };

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    const hoje = new Date().toISOString().split("T")[0];

    const { data: osData } = await supabase
      .from("ordens_servico")
      .select("*, clientes(nome)")
      .order("created_at", { ascending: false });

    const lista = osData || [];
    setAll(lista);

    setStats({
      total: lista.length,
      em_aberto: lista.filter(o => o.status === "em_aberto").length,
      em_producao: lista.filter(o => ["em_producao","producao_interna","producao_externa"].includes(o.status)).length,
      atrasadas: lista.filter(isAtrasada).length,
      hoje: lista.filter(o => isHoje(o)).length,
      concluida: lista.filter(o => o.status === "concluida").length,
      retrabalho: lista.filter(o => o.status === "retrabalho").length,
      valorTotal: lista.reduce((s,o) => s + (o.valor_total || 0), 0),
    });

    setLoading(false);
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#6B7280" }}>
        Carregando Dashboard...
      </div>
    );
  }

  if (!stats) return null;

  const cards = [
    { label: "Total de OS", value: stats.total, Icon: FileText, filtroFn: () => true },
    { label: "Em Produção", value: stats.em_producao, Icon: PlayCircle, filtroFn: o => ["em_producao","producao_interna","producao_externa"].includes(o.status) },
    { label: "Atrasadas", value: stats.atrasadas, Icon: AlertTriangle, filtroFn: isAtrasada },
    { label: "Para Hoje", value: stats.hoje, Icon: Calendar, filtroFn: isHoje },
    { label: "Concluídas", value: stats.concluida, Icon: CheckCircle2, filtroFn: o => o.status === "concluida" },
    { label: "Retrabalho", value: stats.retrabalho, Icon: RotateCcw, filtroFn: o => o.status === "retrabalho" },
  ];

  return (
    <div>
      <h1>Dashboard</h1>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 14 }}>
        {cards.map(({ label, value, Icon, filtroFn }) => (
          <div
            key={label}
            onMouseDown={onCardMouseDown}
            onMouseMove={onCardMouseMove}
            onClick={guardClick(() => abrirFiltro(label, filtroFn))}
            style={{
              background: "#EEF2FF",
              borderRadius: 14,
              padding: 20,
              cursor: "pointer",
            }}
          >
            <Icon size={24} />
            <div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
            <div style={{ fontSize: 12 }}>{label}</div>
          </div>
        ))}
      </div>

      {modalFiltro && (
        <Modal title={modalFiltro.title} onClose={() => setModalFiltro(null)} size="lg">
          {(modalFiltro.ordens || []).map(os => (
            <div key={os.id} onClick={() => setUltimaOS(os)} style={{ cursor: "pointer", padding: 10 }}>
              #{os.numero_os} — {os.titulo}
            </div>
          ))}
        </Modal>
      )}

      {ultimaOS && (
        <Modal
          title={`O.S. #${ultimaOS.numero_os}`}
          onClose={() => setUltimaOS(null)}
          size="lg"
        >
          <OSDetalhe os={ultimaOS} />
        </Modal>
      )}
    </div>
  );
}
