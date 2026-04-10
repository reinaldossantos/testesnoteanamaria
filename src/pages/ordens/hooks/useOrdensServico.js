import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../../lib/supabase";

/**
 * Hook central das Ordens de Serviço
 * Fonte única de verdade
 */
export function useOrdensServico({ autoLoad = true } = {}) {
  const [ordens, setOrdens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* ─────────────────────────────
     LISTAGEM GERAL
  ───────────────────────────── */

  const carregarOrdens = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("ordens_servico")
      .select(`
        *,
        clientes(nome),
        tipos_os(codigo, nome),
        usuarios!usuario_lancamento_id(funcionarios(nome)),
        resp_instalacao:responsavel_instalacao_id(nome),
        horario_instalacao
      `)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error);
      setOrdens([]);
    } else {
      setOrdens(data || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    if (autoLoad) carregarOrdens();
  }, [autoLoad, carregarOrdens]);

  /* ─────────────────────────────
     DETALHES DA OS
  ───────────────────────────── */

  const getDetalhesOS = async (osId) => {
    const [
      { data: os },
      { data: etapas },
      { data: historico },
      { data: itens },
    ] = await Promise.all([
      supabase
        .from("ordens_servico")
        .select(`
          *,
          clientes(nome),
          resp_instalacao:responsavel_instalacao_id(nome),
          usuarios!usuario_lancamento_id(funcionarios(nome))
        `)
        .eq("id", osId)
        .single(),

      supabase
        .from("os_etapas")
        .select("*, funcionarios(nome)")
        .eq("os_id", osId)
        .order("ordem"),

      supabase
        .from("os_historico")
        .select("*, usuarios(funcionarios(nome))")
        .eq("os_id", osId)
        .order("created_at", { ascending: true }),

      supabase.from("os_itens").select("*").eq("os_id", osId),
    ]);

    return {
      os,
      etapas: etapas || [],
      historico: historico || [],
      itens: itens || [],
    };
  };

  /* ─────────────────────────────
     TIMELINE UNIFICADA
  ───────────────────────────── */

  const getTimelineOS = async (osId) => {
    const { data: historico } = await supabase
      .from("os_historico")
      .select("*, usuarios(funcionarios(nome))")
      .eq("os_id", osId);

    const { data: etapas } = await supabase
      .from("os_etapas")
      .select("*, funcionarios(nome)")
      .eq("os_id", osId);

    const eventosHistorico = (historico || []).map((h) => ({
      tipo: "status",
      data: h.created_at,
      titulo: "Evento de Status",
      descricao: h.descricao,
      usuario: h.usuarios?.funcionarios?.nome || "Sistema",
    }));

    const eventosEtapas = (etapas || [])
      .filter((e) => e.data_conclusao)
      .map((e) => ({
        tipo: "etapa",
        data: e.data_conclusao,
        titulo: "Etapa Concluída",
        descricao: e.nome_etapa,
        usuario: e.funcionarios?.nome || "—",
      }));

    return [...eventosHistorico, ...eventosEtapas].sort(
      (a, b) => new Date(a.data) - new Date(b.data)
    );
  };

  /* ─────────────────────────────
     PASSO B — ACOMPANHAMENTO POR RESPONSÁVEL
  ───────────────────────────── */

  const getEtapasPorResponsavel = async (funcionarioId) => {
    const { data } = await supabase
      .from("os_etapas")
      .select(`
        *,
        ordens_servico(
          id,
          numero_os,
          titulo,
          status,
          data_entrega_prevista
        )
      `)
      .eq("funcionario_id", funcionarioId)
      .eq("concluida", false)
      .order("ordem");

    return data || [];
  };

  const getOSPorResponsavel = async (funcionarioId) => {
    const { data } = await supabase
      .from("os_etapas")
      .select(`
        os_id,
        ordens_servico(
          id,
          numero_os,
          titulo,
          status
        )
      `)
      .eq("funcionario_id", funcionarioId)
      .eq("concluida", false);

    const map = {};
    (data || []).forEach((row) => {
      if (row.ordens_servico) {
        map[row.os_id] = row.ordens_servico;
      }
    });

    return Object.values(map);
  };

  const concluirEtapa = async (etapaId, concluida) => {
    await supabase
      .from("os_etapas")
      .update({
        concluida,
        data_conclusao: concluida ? new Date().toISOString() : null,
      })
      .eq("id", etapaId);
  };

  return {
    ordens,
    loading,
    error,
    refresh: carregarOrdens,

    getDetalhesOS,
    getTimelineOS,

    // PASSO B
    getEtapasPorResponsavel,
    getOSPorResponsavel,

    concluirEtapa,
  };
}
``