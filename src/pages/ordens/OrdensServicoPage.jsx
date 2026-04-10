import { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";
import { toast } from "react-hot-toast";

import NovaOS from "./NovaOS";
import EditarOS from "./EditarOS";
import OSDetalhe from "./OSDetalhe";

import { useOrdensServico } from "./hooks/useOrdensServico";



import {
  StatusBadge,
  PrioridadeBadge,
  Modal
} from "../../components/components";
import {
  STATUS_CONFIG,
  PRIORIDADE_CONFIG,
  fmt,
  fmtDate,
  isAtrasada,
  isHoje,
  inputStyle,
  btnPrimary,
  btnSecondary,
  btnDanger
} from "../../constants/constants";
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Layers,
  Trash2
} from "lucide-react";

/**
 * LISTAGEM DE ORDENS DE SERVIÇO
 * (copiada diretamente de OrdensServico.jsx no PASSO 3)
 */
export default function OrdensServicoPage() 
  /* ⬇️ COLE AQUI, SEM ALTERAR, O CONTEÚDO
     DO COMPONENTE OrdensServico()
     QUE VOCÊ COPIOU NO PASSO 3.1 */

   




// ----------------------------------------------



 {
  const { usuario } = useAuth();
  const [ordens, setOrdens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState({
    status: "",
    prioridade: "",
    busca: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [selectedOS, setSelectedOS] = useState(null);
  const [editOS, setEditOS] = useState(null);

  const [viewEtapasOS, setViewEtapasOS] = useState(null);
  const [viewEtapasLoading, setViewEtapasLoading] = useState(false);
  const [viewEtapasLista, setViewEtapasLista] = useState([]);

  useEffect(() => {
    loadOrdens();
  }, []);

  const loadOrdens = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("ordens_servico")
      .select(
        "*, clientes(nome), tipos_os(codigo, nome), usuarios!usuario_lancamento_id(funcionarios(nome)), resp_instalacao:responsavel_instalacao_id(nome), horario_instalacao",
      )
      .order("created_at", { ascending: false });
    setOrdens(data || []);
    setLoading(false);
  };

  const handleOpenRoteiro = async (os, e) => {
    e.stopPropagation();
    setViewEtapasOS(os);
    setViewEtapasLoading(true);
    const { data } = await supabase
      .from("os_etapas")
      .select("*, funcionarios(nome)")
      .eq("os_id", os.id)
      .order("ordem");
    setViewEtapasLista(data || []);
    setViewEtapasLoading(false);
  };

  const filtradas = ordens.filter((os) => {
    if (filtros.status && os.status !== filtros.status) return false;
    if (filtros.prioridade && os.prioridade !== filtros.prioridade)
      return false;
    if (filtros.busca) {
      const q = filtros.busca.toLowerCase();
      if (
        !os.titulo?.toLowerCase().includes(q) &&
        !String(os.numero_os).includes(q) &&
        !(os.clientes?.nome || "").toLowerCase().includes(q) &&
        !(os.numero_os_externo || "").toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  const updateStatus = async (osItem, novoStatus) => {
    if (novoStatus === osItem.status) return;
    const { error } = await supabase
      .from("ordens_servico")
      .update({
        status: novoStatus,
        ...(novoStatus === "concluida"
          ? { data_conclusao: new Date().toISOString() }
          : {}),
      })
      .eq("id", osItem.id);
    if (!error) {
      const anterior = STATUS_CONFIG[osItem.status]?.label || osItem.status;
      const novo = STATUS_CONFIG[novoStatus]?.label || novoStatus;
      await supabase.from("os_historico").insert({
        os_id: osItem.id,
        usuario_id: usuario?.id || null,
        tipo_evento: "status_alterado",
        descricao: `Status alterado: ${anterior} → ${novo}`,
        valor_anterior: osItem.status,
        valor_novo: novoStatus,
      });
      toast.success(`Status → "${novo}"`);
      loadOrdens();
    } else {
      toast.error("Erro: " + error.message);
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <h1
          style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#111827" }}
        >
          Ordens de Serviço
        </h1>
        <button onClick={() => setShowModal(true)} style={btnPrimary}>
          <Plus size={16} /> Nova O.S.
        </button>
      </div>

      <div
        style={{
          background: "#fff",
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
          border: "1px solid #E5E7EB",
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 200px" }}>
          <Search
            size={14}
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
              color: "#9CA3AF",
            }}
          />
          <input
            style={{ ...inputStyle, paddingLeft: 32 }}
            placeholder="Buscar por nº, cliente, título, OP externa..."
            value={filtros.busca}
            onChange={(e) =>
              setFiltros((f) => ({ ...f, busca: e.target.value }))
            }
          />
        </div>
        <select
          style={{ ...inputStyle, width: 170 }}
          value={filtros.status}
          onChange={(e) =>
            setFiltros((f) => ({ ...f, status: e.target.value }))
          }
        >
          <option value="">Todos os status</option>
          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <select
          style={{ ...inputStyle, width: 150 }}
          value={filtros.prioridade}
          onChange={(e) =>
            setFiltros((f) => ({ ...f, prioridade: e.target.value }))
          }
        >
          <option value="">Todas prioridades</option>
          {Object.entries(PRIORIDADE_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <span style={{ fontSize: 13, color: "#6B7280" }}>
          {filtradas.length} registros
        </span>
      </div>

      <div
        style={{
          background: "#fff",
          borderRadius: 14,
          border: "1px solid #E5E7EB",
          overflow: "hidden",
        }}
      >
        <div
          ref={(el) => {
            if (!el) return;
            const ds = {
              down: false,
              moved: false,
              startX: 0,
              startY: 0,
              scrollLeft: 0,
              scrollTop: 0,
            };
            el._ds = ds;

            el.onmousedown = (e) => {
              if (e.target.closest("button") || e.target.closest("select"))
                return;
              ds.down = true;
              ds.moved = false;
              ds.startX = e.clientX;
              ds.startY = e.clientY;
              ds.scrollLeft = el.scrollLeft;
              ds.scrollTop = el.scrollTop;
              el.style.cursor = "grabbing";
            };
            el.onmouseleave = () => {
              ds.down = false;
              el.style.cursor = "default";
            };
            el.onmouseup = () => {
              ds.down = false;
              el.style.cursor = "default";
            };
            el.onmousemove = (e) => {
              if (!ds.down) return;
              const dx = Math.abs(e.clientX - ds.startX);
              const dy = Math.abs(e.clientY - ds.startY);
              if (dx > 4 || dy > 4) {
                ds.moved = true;
                el.style.cursor = "grabbing";
                el.scrollLeft = ds.scrollLeft - (e.clientX - ds.startX);
                el.scrollTop = ds.scrollTop - (e.clientY - ds.startY);
              }
            };
          }}
          data-scroll-container="true"
          style={{
            overflowX: "auto",
            overflowY: "auto",
            maxHeight: "65vh",
            cursor: "default",
            touchAction: "pan-x pan-y",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        >
          <table
            style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
          >
            <thead>
              <tr
                style={{
                  background: "#F9FAFB",
                  borderBottom: "1px solid #E5E7EB",
                }}
              >
                {[
                  "Nº",
                  "Data",
                  "Cliente",
                  "Título",
                  "Tipo",
                  "Status",
                  "Prioridade",
                  "Entrega",
                  "Valor",
                  "Lançado por",
                  "Ações",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "11px 13px",
                      textAlign: "left",
                      fontWeight: 600,
                      color: "#6B7280",
                      whiteSpace: "nowrap",
                      fontSize: 12,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={11}
                    style={{
                      textAlign: "center",
                      padding: 40,
                      color: "#9CA3AF",
                    }}
                  >
                    Carregando...
                  </td>
                </tr>
              ) : filtradas.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    style={{
                      textAlign: "center",
                      padding: 40,
                      color: "#9CA3AF",
                    }}
                  >
                    Nenhuma OS encontrada
                  </td>
                </tr>
              ) : (
                filtradas.map((os, i) => (
                  <tr
                    key={os.id}
                    onClick={(e) => {
                      const container = e.currentTarget.closest(
                        "[data-scroll-container]",
                      );
                      if (container?._ds?.moved) return;
                      setSelectedOS(os);
                    }}
                    style={{
                      borderTop: "1px solid #F3F4F6",
                      background: isAtrasada(os)
                        ? "#FFF7F7"
                        : i % 2 === 0
                          ? "#fff"
                          : "#FAFAFA",
                      cursor: "pointer",
                      transition: "background 0.1s",
                    }}
                    onMouseEnter={(e) => {
                      if (
                        !e.currentTarget.closest("[data-scroll-container]")?._ds
                          ?.moved
                      )
                        e.currentTarget.style.background = "#F5F3FF";
                    }}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = isAtrasada(os)
                        ? "#FFF7F7"
                        : i % 2 === 0
                          ? "#fff"
                          : "#FAFAFA")
                    }
                  >
                    <td
                      style={{
                        padding: "11px 13px",
                        fontWeight: 700,
                        color: "#7C3AED",
                      }}
                    >
                      #{os.numero_os}
                      {os.numero_os_externo && (
                        <div
                          style={{
                            fontSize: 10,
                            color: "#9CA3AF",
                            marginTop: 1,
                          }}
                        >
                          ↳ {os.numero_os_externo}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "11px 13px",
                        color: "#6B7280",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {fmtDate(os.data_lancamento)}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      {os.clientes?.nome || "—"}
                      {os.cidade && (
                        <div style={{ fontSize: 11, color: "#9CA3AF" }}>
                          {os.cidade}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "11px 13px",
                        maxWidth: 160,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {os.titulo}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      {os.tipos_os && (
                        <span
                          style={{
                            background: "#F5F3FF",
                            color: "#7C3AED",
                            padding: "2px 7px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          {os.tipos_os.codigo}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <StatusBadge status={os.status} />
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <PrioridadeBadge prioridade={os.prioridade} />
                    </td>
                    <td
                      style={{
                        padding: "11px 13px",
                        color: isAtrasada(os) ? "#DC2626" : "#374151",
                        fontWeight: isAtrasada(os) ? 700 : 400,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {fmtDate(os.data_entrega_prevista)}
                      {isAtrasada(os) && (
                        <div style={{ fontSize: 10, color: "#DC2626" }}>
                          ⚠ ATRASADA
                        </div>
                      )}
                      {isHoje(os) && !isAtrasada(os) && (
                        <div style={{ fontSize: 10, color: "#D97706" }}>
                          📅 HOJE
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "11px 13px",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {fmt(os.valor_total)}
                    </td>
                    <td
                      style={{
                        padding: "11px 13px",
                        color: "#6B7280",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {os.usuarios?.funcionarios?.nome || "—"}
                    </td>

                    <td
                      style={{ padding: "11px 13px", whiteSpace: "nowrap" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: "flex", gap: 5 }}>
                        <button
                          title="Visualizar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOS(os);
                          }}
                          style={{
                            background: "#F5F3FF",
                            color: "#7C3AED",
                            border: "1px solid #DDD6FE",
                            padding: "5px 8px",
                            borderRadius: 7,
                            cursor: "pointer",
                            display: "inline-flex",
                          }}
                        >
                          <Eye size={12} />
                        </button>
                        <button
                          title="Ver Roteiro de Produção"
                          onClick={(e) => handleOpenRoteiro(os, e)}
                          style={{
                            background: "#EFF6FF",
                            color: "#1D4ED8",
                            border: "1px solid #BFDBFE",
                            padding: "5px 8px",
                            borderRadius: 7,
                            cursor: "pointer",
                            display: "inline-flex",
                          }}
                        >
                          <Layers size={12} />
                        </button>
                        <button
                          title="Editar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditOS(os);
                          }}
                          style={{
                            background: "#F0FDF4",
                            color: "#16A34A",
                            border: "1px solid #86EFAC",
                            padding: "5px 8px",
                            borderRadius: 7,
                            cursor: "pointer",
                            display: "inline-flex",
                          }}
                        >
                          <Edit2 size={12} />
                        </button>
                        <select
                          value={os.status}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateStatus(os, e.target.value);
                          }}
                          style={{
                            fontSize: 11,
                            padding: "4px 5px",
                            border: "1px solid #D1D5DB",
                            borderRadius: 6,
                            cursor: "pointer",
                            background: "#fff",
                            maxWidth: 120,
                          }}
                        >
                          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <Modal title="Nova O.S." onClose={() => setShowModal(false)} size="xl">
          <NovaOS
            onSaved={() => {
              setShowModal(false);
              loadOrdens();
            }}
          />
        </Modal>
      )}
      {selectedOS && (
        <Modal
          title={`O.S. #${selectedOS.numero_os} — ${selectedOS.titulo}`}
          onClose={() => setSelectedOS(null)}
          size="lg"
        >
          <OSDetalhe
            os={selectedOS}
            onClose={() => {
              setSelectedOS(null);
              loadOrdens();
            }}
          />
        </Modal>
      )}
      {editOS && (
        <Modal
          title={`Editar O.S. #${editOS.numero_os} — ${editOS.titulo}`}
          onClose={() => setEditOS(null)}
          size="xl"
        >
          <EditarOS
            os={editOS}
            onSaved={() => {
              setEditOS(null);
              loadOrdens();
            }}
            onClose={() => setEditOS(null)}
          />
        </Modal>
      )}

      {/* MODAL RAPIDO PARA VER AS ETAPAS DA LISTA */}
      {viewEtapasOS && (
        <Modal
          title={`Roteiro de Produção — OS #${viewEtapasOS.numero_os}`}
          onClose={() => setViewEtapasOS(null)}
          size="md"
        >
          {viewEtapasLoading ? (
            <p style={{ textAlign: "center", color: "#999", padding: 20 }}>
              Carregando etapas...
            </p>
          ) : viewEtapasLista.length === 0 ? (
            <div style={{ textAlign: "center", padding: 30, color: "#999" }}>
              <Layers size={30} style={{ opacity: 0.3, marginBottom: 10 }} />
              <p style={{ margin: 0 }}>Nenhuma etapa foi ancorada a esta OS.</p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                maxHeight: "60vh",
                overflowY: "auto",
              }}
            >
              {viewEtapasLista.map((et, i) => (
                <div
                  key={et.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: et.concluida ? "#F0FDF4" : "#F9FAFB",
                    border: `1px solid ${et.concluida ? "#86EFAC" : "#E2E8F0"}`,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 12 }}
                  >
                    {et.concluida ? (
                      <CheckSquare size={16} color="#16A34A" />
                    ) : (
                      <Square size={16} color="#9CA3AF" />
                    )}
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: et.concluida ? 500 : 600,
                        textDecoration: et.concluida ? "line-through" : "none",
                        color: et.concluida ? "#9CA3AF" : "#1E293B",
                      }}
                    >
                      {i + 1}. {et.nome_etapa}
                    </span>
                  </div>
                  {et.funcionarios?.nome ? (
                    <span
                      style={{
                        fontSize: 11,
                        color: "#7C3AED",
                        background: "#F5F3FF",
                        padding: "3px 10px",
                        borderRadius: 6,
                        fontWeight: 700,
                      }}
                    >
                      👤 Resp: {et.funcionarios.nome}
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: 11,
                        color: "#9CA3AF",
                        fontStyle: "italic",
                      }}
                    >
                      Sem responsável
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
