-- 010 · perfil alimentar guardado na conta (opcional). Pode conter dado de saúde (LGPD art. 11): só é gravado com
-- consentimento específico, marcado pela pessoa; sem isso o perfil fica apenas no navegador.
CREATE TABLE IF NOT EXISTS os_perfil_alimentar(
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  dados jsonb NOT NULL,
  consentido_em timestamptz NOT NULL DEFAULT now(),
  atualizado timestamptz NOT NULL DEFAULT now());
