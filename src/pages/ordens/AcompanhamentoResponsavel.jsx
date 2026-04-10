import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useOrdensServico } from "./hooks/useOrdensServico";

export default function AcompanhamentoResponsavel() {
  const { getEtapasPorResponsavel } = useOrdensServico({ autoLoad: false });

  const [funcionarios, setFuncionarios] = useState([]);
  const [funcionarioId, setFuncionarioId] = useState("");
  const [etapas, setEtapas] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase
      .from("funcionarios")
      .select("id, nome")
      .eq("ativo", true)
      .order("nome")
      .then(({ data }) => setFuncionarios(data || []));
  }, []);

  useEffect(() => {
    if (!funcionarioId) {
      setEtapas([]);
      return;
    }

    setLoading(true);
    getEtapasPorResponsavel(funcionarioId)
      .then(setEtapas)
      .finally(() => setLoading(false));
  }, [funcionarioId]);

  return (
    <div>
      <h1>Acompanhamento por Responsável</h1>

      <div style={{ marginBottom: 16 }}>
        <select
          value={funcionarioId}
          onChange={(e) => setFuncionarioId(e.target.value)}
          style={{ padding: 8, minWidth: 260 }}
        >
          <option value="">Selecione um funcionário...</option>
          {funcionarios.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>Carregando etapas...</p>}

      {!loading && etapas.length === 0 && funcionarioId && (
        <p>Nenhuma etapa pendente para este responsável.</p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {etapas.map((e) => (
          <div
            key={e.id}
            style={{
              border: "1px solid #E5E7EB",
              borderRadius: 8,
              padding: 12,
            }}
          >
            <strong>OS #{e.ordens_servico.numero_os}</strong>
            <div>{e.nome_etapa}</div>
            <small>Status da OS: {e.ordens_servico.status}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
