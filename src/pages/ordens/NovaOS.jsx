import { supabase } from "../../lib/supabase";
import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useAuth } from "../../contexts/AuthContext";
import {
  STATUS_CONFIG,
  PRIORIDADE_CONFIG,
  fmt,
  fmtDate,
  fmtDateTime,
  isAtrasada,
  isHoje,
  inputStyle,
  btnPrimary,
  btnSecondary,
  btnDanger,
} from "../../constants/constants";

import { Plus, Trash2 } from "lucide-react";


import { FormField } from "../../components/components";

const uuidOuNull = (v) =>
  v && String(v).trim() !== "" ? v : null;

// ─── NOVA OS FORM ─────────────────────────────────────────────
function NovaOS({ onSaved }) {
  const { usuario } = useAuth();
  const [form, setForm] = useState({
    titulo: "",
    descricao: "",
    observacoes_internas: "",
    cliente_id: "",
    tipo_os_id: "",
    servico_id: "",
    forma_pagamento_id: "",
    status: "em_aberto",
    prioridade: "normal",
    data_entrega_prevista: "",
    valor_total: "",
    numero_os_externo: "",
    cidade: "",
    estado: "",
    desconto_valor: "",
    desconto_percentual: "",
  });

  const [touched, setTouched] = useState({});
  const [etapasDisponiveis, setEtapasDisponiveis] = useState([]);
  const [itens, setItens] = useState([]);
  const [refs, setRefs] = useState({
    clientes: [],
    tipos: [],
    servicos: [],
    pagamentos: [],
    funcionarios: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRefs();
  }, []);

  const loadRefs = async () => {
    const [{ data: c }, { data: t }, { data: s }, { data: p }, { data: f }] =
      await Promise.all([
        supabase
          .from("clientes")
          .select("id, nome")
          .eq("ativo", true)
          .order("nome"),
        supabase
          .from("tipos_os")
          .select("id, codigo, nome")
          .eq("ativo", true)
          .order("codigo"),
        supabase
          .from("servicos")
          .select("id, nome, valor_base")
          .eq("ativo", true)
          .order("nome"),
        supabase
          .from("formas_pagamento")
          .select("id, nome")
          .eq("ativo", true)
          .order("nome"),
        supabase
          .from("funcionarios")
          .select("id, nome")
          .eq("ativo", true)
          .order("nome"),
      ]);
    setRefs({
      clientes: c || [],
      tipos: t || [],
      servicos: s || [],
      pagamentos: p || [],
      funcionarios: f || [],
    });
  };

  const handleServicoChange = async (servicoId) => {
    setForm((f) => ({ ...f, servico_id: servicoId }));
    if (!servicoId) {
      setEtapasDisponiveis([]);
      return;
    }
    // Puxa as etapas padrão do serviço selecionado
    const { data } = await supabase
      .from("etapas_servico")
      .select("*")
      .eq("servico_id", servicoId)
      .eq("ativo", true)
      .order("ordem");
    setEtapasDisponiveis(data || []);
  };

  const addItem = () =>
    setItens((prev) => [
      ...prev,
      { servico_id: "", descricao: "", quantidade: 1, valor_unitario: 0 },
    ]);

  const removeItem = (idx) => {
    setItens((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      const total = next.reduce(
        (s, it) =>
          s +
          (parseFloat(it.quantidade) || 0) *
            (parseFloat(it.valor_unitario) || 0),
        0,
      );
      setForm((f) => ({
        ...f,
        valor_total: total.toFixed(2),
        _valor_bruto: total.toFixed(2),
      }));
      return next;
    });
  };

  const updateItem = (idx, field, value) => {
    setItens((prev) => {
      const next = prev.map((it, i) => {
        if (i !== idx) return it;
        const updated = { ...it, [field]: value };
        if (field === "servico_id" && value) {
          const svc = refs.servicos.find((s) => s.id === value);
          if (svc) {
            updated.descricao = svc.nome;
            updated.valor_unitario = svc.valor_base;
          }
        }
        return updated;
      });
      const total = next.reduce(
        (s, it) =>
          s +
          (parseFloat(it.quantidade) || 0) *
            (parseFloat(it.valor_unitario) || 0),
        0,
      );
      setTimeout(
        () =>
          setForm((f) => ({
            ...f,
            valor_total: total.toFixed(2),
            _valor_bruto: total.toFixed(2),
          })),
        0,
      );
      return next;
    });
  };

  const touch = (field) => setTouched((t) => ({ ...t, [field]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ titulo: true, cliente: true });

    if (!form.titulo?.trim()) {
      toast.error("⚠️ Informe o título da O.S.");
      return;
    }
    if (!form.cliente_id) {
      toast.error("⚠️ Selecione um cliente.");
      return;
    }

    const payload = {
      titulo: form.titulo.trim(),
      descricao: form.descricao || null,
      observacoes_internas: form.observacoes_internas || null,
      numero_os_externo: form.numero_os_externo?.trim() || null,
      cidade: form.cidade?.trim() || null,
      estado: form.estado?.trim() || null,
      desconto_valor: parseFloat(form.desconto_valor) || 0,
      desconto_percentual: parseFloat(form.desconto_percentual) || 0,
      cliente_id: form.cliente_id,
      tipo_os_id: uuidOuNull(form.tipo_os_id),
      servico_id: uuidOuNull(form.servico_id),
      forma_pagamento_id: uuidOuNull(form.forma_pagamento_id),
      status: form.status,
      prioridade: form.prioridade,
      data_entrega_prevista: form.data_entrega_prevista || null,
      valor_total: parseFloat(form.valor_total) || 0,
      usuario_lancamento_id: usuario.id,
    };

    setLoading(true);
    try {
      const { data: os, error } = await supabase
        .from("ordens_servico")
        .insert(payload)
        .select()
        .single();
      
      if (error) throw error;

      // ANCORAGEM AUTOMÁTICA DE ETAPAS (Criando as etapas sem responsável inicial)
      if (etapasDisponiveis.length > 0) {
        const ep = etapasDisponiveis.map((e) => ({
          os_id: os.id,
          nome_etapa: e.nome,
          ordem: e.ordem,
          funcionario_id: null,
          concluida: false,
        }));

        const { error: errEtapas } = await supabase
          .from("os_etapas")
          .insert(ep);

        if (errEtapas) {
          console.error("Erro no Supabase ao inserir etapas:", errEtapas);
          toast.error(
            "OS Criada, mas falhou ao gerar as etapas: " + errEtapas.message,
          );
        }
      }

      if (itens.length > 0) {
        await supabase.from("os_itens").insert(
          itens.map((it) => ({
            os_id: os.id,
            servico_id: uuidOuNull(it.servico_id),
            descricao: it.descricao,
            quantidade: parseFloat(it.quantidade) || 1,
            valor_unitario: parseFloat(it.valor_unitario) || 0,
          })),
        );
      }

      await supabase
        .from("os_historico")
        .insert({
          os_id: os.id,
          usuario_id: usuario.id,
          tipo_evento: "criada",
          descricao: "OS criada",
        });

      toast.success(`✅ O.S. #${os.numero_os} criada com sucesso!`);
      onSaved && onSaved(os);
    } catch (err) {
      toast.error("⚠️ Erro ao criar O.S.: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const sel = { ...inputStyle, appearance: "none" };
  const errStyle = (cond) => ({
    ...inputStyle,
    borderColor: cond ? "#EF4444" : "#D1D5DB",
  });
  const errSel = (cond) => ({
    ...sel,
    borderColor: cond ? "#EF4444" : "#D1D5DB",
  });

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 13,
              fontWeight: 700,
              color: "#6B7280",
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            Dados Principais
          </h3>
          <FormField label="Título" required>
            <input
              style={errStyle(touched.titulo && !form.titulo?.trim())}
              value={form.titulo}
              onChange={(e) =>
                setForm((f) => ({ ...f, titulo: e.target.value }))
              }
              onBlur={() => touch("titulo")}
              placeholder="O que será feito?"
            />
          </FormField>
          <FormField label="Cliente" required>
            <select
              style={errSel(touched.cliente && !form.cliente_id)}
              value={form.cliente_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, cliente_id: e.target.value }))
              }
              onBlur={() => touch("cliente")}
            >
              <option value="">Selecione o cliente...</option>
              {refs.clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </FormField>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "150px 1fr",
              gap: 12,
            }}
          >
            <FormField label="Estado (UF)">
              <input
                style={inputStyle}
                value={form.estado}
                onChange={(e) =>
                  setForm((f) => ({ ...f, estado: e.target.value }))
                }
                placeholder="Ex: SP"
                maxLength={2}
              />
            </FormField>
            <FormField label="Cidade">
              <input
                style={inputStyle}
                value={form.cidade}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cidade: e.target.value }))
                }
                placeholder="Nome da cidade"
              />
            </FormField>
          </div>

          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <FormField label="Tipo OS">
              <select
                style={sel}
                value={form.tipo_os_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tipo_os_id: e.target.value }))
                }
              >
                <option value="">...</option>
                {refs.tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.codigo}] {t.nome}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Pagamento">
              <select
                style={sel}
                value={form.forma_pagamento_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, forma_pagamento_id: e.target.value }))
                }
              >
                <option value="">...</option>
                {refs.pagamentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Data de Entrega Prevista">
            <input
              type="date"
              style={inputStyle}
              value={form.data_entrega_prevista}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  data_entrega_prevista: e.target.value,
                }))
              }
            />
          </FormField>
          <FormField label="Nº O.S. Externo">
            <input
              style={inputStyle}
              value={form.numero_os_externo}
              onChange={(e) =>
                setForm((f) => ({ ...f, numero_os_externo: e.target.value }))
              }
              placeholder="Para rastreabilidade interna"
            />
          </FormField>
        </div>
        <div>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 13,
              fontWeight: 700,
              color: "#6B7280",
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            Serviço e Valores
          </h3>
          <FormField label="Serviço Base (Gera o roteiro de produção)">
            <select
              style={sel}
              value={form.servico_id}
              onChange={(e) => handleServicoChange(e.target.value)}
            >
              <option value="">Nenhum (OS sem roteiro automático)</option>
              {refs.servicos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </FormField>

          {/* Mensagem visual CLARA sobre o roteiro */}
          {etapasDisponiveis.length > 0 ? (
            <div
              style={{
                background: "#F0FDF4",
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
                border: "1px solid #86EFAC",
              }}
            >
              <p
                style={{
                  margin: "0",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#166534",
                }}
              >
                ✓ {etapasDisponiveis.length} etapas de produção serão ancoradas
                automaticamente.
              </p>
            </div>
          ) : (
            <div
              style={{
                background: "#FFFBEB",
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
                border: "1px solid #FDE68A",
              }}
            >
              <p
                style={{
                  margin: "0",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#D97706",
                }}
              >
                ⚠️ O Serviço Base não foi selecionado ou não possui etapas. Esta
                OS será criada sem roteiro.
              </p>
            </div>
          )}

          <h3
            style={{
              margin: "16px 0 10px",
              fontSize: 13,
              fontWeight: 700,
              color: "#6B7280",
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            Itens / Produtos
          </h3>

          {itens.map((item, i) => (
            <div
              key={i}
              style={{
                background: "#F9FAFB",
                borderRadius: 8,
                padding: 10,
                marginBottom: 8,
                border: "1px solid #E5E7EB",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "2fr 80px 100px auto",
                  gap: 6,
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <input
                  style={{ ...inputStyle, fontSize: 12 }}
                  value={item.descricao}
                  onChange={(e) => updateItem(i, "descricao", e.target.value)}
                  placeholder="Descrição do item"
                />
                <input
                  type="number"
                  style={{ ...inputStyle, fontSize: 12 }}
                  value={item.quantidade}
                  onChange={(e) => updateItem(i, "quantidade", e.target.value)}
                  placeholder="Qtd"
                  min="0.001"
                  step="0.001"
                />
                <input
                  type="number"
                  style={{ ...inputStyle, fontSize: 12 }}
                  value={item.valor_unitario}
                  onChange={(e) =>
                    updateItem(i, "valor_unitario", e.target.value)
                  }
                  placeholder="Valor unit."
                  min="0"
                  step="0.01"
                />
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  style={{ ...btnDanger, padding: "6px 8px" }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div
                style={{ textAlign: "right", fontSize: 11, color: "#6B7280" }}
              >
                Subtotal:{" "}
                {fmt(
                  (parseFloat(item.quantidade) || 0) *
                    (parseFloat(item.valor_unitario) || 0),
                )}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addItem}
            style={{ ...btnSecondary, fontSize: 12, marginBottom: 14 }}
          >
            <Plus size={13} /> Adicionar Item
          </button>

          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <FormField label="Desconto em R$">
              <input
                type="number"
                style={{ ...inputStyle, borderColor: "#FDE68A" }}
                value={form.desconto_valor}
                onChange={(e) => {
                  const dv = parseFloat(e.target.value) || 0;
                  const vb =
                    parseFloat(form._valor_bruto || form.valor_total) || 0;
                  const pct = vb > 0 ? ((dv / vb) * 100).toFixed(2) : "";
                  setForm((f) => ({
                    ...f,
                    desconto_valor: e.target.value,
                    desconto_percentual: pct,
                    _valor_bruto: vb || f._valor_bruto,
                    valor_total: Math.max(0, vb - dv).toFixed(2),
                  }));
                }}
                placeholder="0,00"
                min="0"
                step="0.01"
              />
            </FormField>
            <FormField label="Desconto em %">
              <input
                type="number"
                style={{ ...inputStyle, borderColor: "#FDE68A" }}
                value={form.desconto_percentual}
                onChange={(e) => {
                  const pct = parseFloat(e.target.value) || 0;
                  const vb =
                    parseFloat(form._valor_bruto || form.valor_total) || 0;
                  const dv = ((pct / 100) * vb).toFixed(2);
                  setForm((f) => ({
                    ...f,
                    desconto_percentual: e.target.value,
                    desconto_valor: dv,
                    _valor_bruto: vb || f._valor_bruto,
                    valor_total: Math.max(0, vb - parseFloat(dv)).toFixed(2),
                  }));
                }}
                placeholder="0,00"
                min="0"
                max="100"
                step="0.01"
              />
            </FormField>
          </div>

          <FormField label="Valor Total (R$)">
            <input
              type="number"
              style={{
                ...inputStyle,
                fontWeight: 700,
                fontSize: 15,
                background: "#F0FDF4",
                borderColor: "#86EFAC",
              }}
              value={form.valor_total}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  valor_total: e.target.value,
                  _valor_bruto: e.target.value,
                  desconto_valor: "",
                  desconto_percentual: "",
                }))
              }
              placeholder="0,00"
              min="0"
              step="0.01"
            />
          </FormField>
        </div>
      </div>
      <div
        style={{
          borderTop: "1px solid #E5E7EB",
          paddingTop: 18,
          marginTop: 8,
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
        }}
      >
        <button
          type="submit"
          disabled={loading}
          style={{ ...btnPrimary, padding: "12px 28px" }}
        >
          Criar Ordem de Serviço
        </button>
      </div>
    </form>
  );
}

export default NovaOS;