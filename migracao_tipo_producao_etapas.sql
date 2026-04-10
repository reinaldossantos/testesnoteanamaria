-- ============================================================
-- MIGRAÇÃO: tipo_producao em etapas_servico + is_retrabalho em os_itens
-- Execute no SQL Editor do Supabase
-- ============================================================

-- 1. Campo tipo_producao nas etapas de serviço
ALTER TABLE etapas_servico
  ADD COLUMN IF NOT EXISTS tipo_producao VARCHAR(20) DEFAULT 'ambas';

-- Atualiza todas as etapas existentes para 'ambas'
UPDATE etapas_servico
SET tipo_producao = 'ambas'
WHERE tipo_producao IS NULL;

-- Adiciona constraint CHECK após popular
ALTER TABLE etapas_servico
  DROP CONSTRAINT IF EXISTS etapas_servico_tipo_producao_check;
ALTER TABLE etapas_servico
  ADD CONSTRAINT etapas_servico_tipo_producao_check
  CHECK (tipo_producao IN ('interna', 'externa', 'ambas'));

-- 2. Campo is_retrabalho em os_itens
ALTER TABLE os_itens
  ADD COLUMN IF NOT EXISTS is_retrabalho BOOLEAN DEFAULT false;

-- 3. Campo tipo_producao na OS (caso não exista ainda)
ALTER TABLE ordens_servico
  ADD COLUMN IF NOT EXISTS tipo_producao VARCHAR(50);

-- 4. Índices
CREATE INDEX IF NOT EXISTS idx_etapas_tipo_producao ON etapas_servico(tipo_producao);
CREATE INDEX IF NOT EXISTS idx_os_itens_retrabalho ON os_itens(is_retrabalho) WHERE is_retrabalho = true;

-- 5. Verifica
SELECT
  e.column_name, e.data_type
FROM information_schema.columns e
WHERE e.table_name IN ('etapas_servico', 'os_itens', 'ordens_servico')
  AND e.column_name IN ('tipo_producao', 'is_retrabalho')
ORDER BY e.table_name, e.column_name;
