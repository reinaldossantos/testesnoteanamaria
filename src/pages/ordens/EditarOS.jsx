import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";

import { FormField } from "../../components/components";

import {
  STATUS_CONFIG,
  PRIORIDADE_CONFIG,
  inputStyle,
  btnPrimary,
  btnSecondary,
  btnDanger,
} from "../../constants/constants";

const uuidOuNull = (v) =>
  v && String(v).trim() !== "" ? v : null;

// ─── EDITAR OS FORM ──────────────────────────────────────────
export default function EditarOS({ os, onSaved, onClose }) {
  const { usuario } = useAuth();
  const [form, setForm] = useState({
    titulo: os.titulo || "",
    descricao: os.descricao || "",
    observacoes_internas: os.observacoes_internas || "",
    numero_os_externo: os.numero_os_externo || "",
    cidade: os.cidade || "",
    estado: os.estado || "",
    desconto_valor: os.desconto_valor || "",
    desconto_percentual: os.desconto_percentual || "",
    _valor_bruto: os.valor_total || "",
    cliente_id: os.cliente_id || "",
    tipo_os_id: os.tipo_os_id || "",
    servico_id: os.servico_id || "",
    forma_pagamento_id: os.forma_pagamento_id || "",
    status: os.status || "em_aberto",
    prioridade: os.prioridade || "normal",
    data_entrega_prevista: os.data_entrega_prevista
      ? os.data_entrega_prevista.split("T")[0]
      : "",
    valor_total: os.valor_total || "",
  });
  const [refs, setRefs] = useState({
    clientes: [],
    tipos: [],
    servicos: [],
    pagamentos: [],
  });
  const [loading, setLoading] = useState(false);
  const sel = { ...inputStyle, appearance: "none" };

  useEffect(() => {
    Promise.all([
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
    ]).then(([{ data: c }, { data: t }, { data: s }, { data: p }]) =>
      setRefs({
        clientes: c || [],
        tipos: t || [],
        servicos: s || [],
        pagamentos: p || [],
      }),
    );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    };

    setLoading(true);
    try {
      await supabase.from("ordens_servico").update(payload).eq("id", os.id);
      if (form.status !== os.status) {
        await supabase.from("os_historico").insert({
          os_id: os.id,
          usuario_id: usuario?.id || null,
          tipo_evento: "status_alterado",
          descricao: `Status alterado: ${STATUS_CONFIG[os.status]?.label} → ${STATUS_CONFIG[form.status]?.label}`,
          valor_anterior: os.status,
          valor_novo: form.status,
        });
      }
      toast.success(`✅ O.S. atualizada!`);
      onSaved();
    } catch (err) {
      toast.error("⚠️ Erro ao salvar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div>
          <FormField label="Título" required>
            <input
              style={inputStyle}
              value={form.titulo}
              onChange={(e) =>
                setForm((f) => ({ ...f, titulo: e.target.value }))
              }
              required
            />
          </FormField>
          <FormField label="Cliente" required>
            <select
              style={sel}
              value={form.cliente_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, cliente_id: e.target.value }))
              }
              required
            >
              <option value="">Selecione...</option>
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
            <FormField label="Tipo de O.S.">
              <select
                style={sel}
                value={form.tipo_os_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tipo_os_id: e.target.value }))
                }
              >
                <option value="">Selecione...</option>
                {refs.tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.codigo}] {t.nome}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Forma de Pagamento">
              <select
                style={sel}
                value={form.forma_pagamento_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, forma_pagamento_id: e.target.value }))
                }
              >
                <option value="">Selecione...</option>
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
          <FormField label="Valor Total (R$)">
            <input
              type="number"
              style={{ ...inputStyle, fontWeight: 700 }}
              value={form.valor_total}
              onChange={(e) =>
                setForm((f) => ({ ...f, valor_total: e.target.value }))
              }
              min="0"
              step="0.01"
            />
          </FormField>
        </div>
        <div>
          <FormField label="Serviço Base">
            <select
              style={sel}
              value={form.servico_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, servico_id: e.target.value }))
              }
            >
              <option value="">Selecione...</option>
              {refs.servicos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Nº O.S. Externo">
            <input
              style={inputStyle}
              value={form.numero_os_externo}
              onChange={(e) =>
                setForm((f) => ({ ...f, numero_os_externo: e.target.value }))
              }
              placeholder="Ex: OP-2024-001"
            />
          </FormField>
          <FormField label="Descrição Detalhada">
            <textarea
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
              value={form.descricao}
              onChange={(e) =>
                setForm((f) => ({ ...f, descricao: e.target.value }))
              }
            />
          </FormField>
          <FormField label="Observações Internas">
            <textarea
              style={{
                ...inputStyle,
                minHeight: 60,
                resize: "vertical",
                background: "#FFFBEB",
              }}
              value={form.observacoes_internas}
              onChange={(e) =>
                setForm((f) => ({ ...f, observacoes_internas: e.target.value }))
              }
            />
          </FormField>
          <div
            style={{
              background: "#F5F3FF",
              borderRadius: 10,
              padding: 14,
              marginTop: 8,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#7C3AED",
                fontWeight: 600,
              }}
            >
              Para alterar os itens e as etapas, abra a Visualização (👁️) da OS.
            </p>
          </div>
        </div>
      </div>
      <div
        style={{
          borderTop: "1px solid #E5E7EB",
          paddingTop: 18,
          marginTop: 14,
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
        }}
      >
        <button type="button" onClick={onClose} style={btnSecondary}>
          Cancelar
        </button>
        <button type="submit" disabled={loading} style={btnPrimary}>
          Salvar Alterações
        </button>
      </div>
    </form>
  );
}