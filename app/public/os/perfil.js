// GUSTO · camada OS · perfil alimentar escolhido antes da entrada (sem bloquear a navegação) · by m3d.pro
// Fica só neste navegador por padrão. Com login e consentimento específico, é guardado na conta (dado de saúde, LGPD art. 11).
import { api, pref, emit, on, h } from "./api.js";
import { t, aplicarEstatico } from "./i18n.js";
import { sessao } from "./sessao.js";
import { ALERGENOS, normalizarPerfil, perfilVazio } from "./dieta.js";

// Opções agrupadas para dar contexto: estilo de alimentação, restrições e saúde/objetivos.
const GRUPOS_PF = [["estilo", ["tudo", "vegetariano", "vegano"]], ["restricoes", ["sem_lactose", "sem_gluten", "alergias"]], ["saude", ["fitness", "diabetico", "hipertenso"]]];
// Prévia: o portal informa quantas receitas combinariam com um perfil ainda não aplicado.
let previa = null, recalcular = () => {};
export function definirPrevia(fn) { previa = fn; }

const ICONE = { tudo: "🍽", vegetariano: "🥕", vegano: "🌱", fitness: "💪", diabetico: "🩸", hipertenso: "❤", sem_lactose: "🥛", sem_gluten: "🌾", alergias: "⚠" };
let perfil = normalizarPerfil(pref.get("perfilAlimentar", null) || {});
let painel = null, chip = null, voltarFoco = null;

export const perfilAtual = () => perfil;
export const perguntado = () => pref.get("perfilPerguntado", false) === true;

function resumo() {
  if (perfilVazio(perfil)) return t("pf.chipTudo");
  const n = perfil.itens.map(k => k === "alergias" ? t("pf.alergiasN", { n: perfil.alergias.length }) : t("pf." + k));
  return n.length > 1 ? `${n[0]} +${n.length - 1}` : n[0];
}
function atualizarChip() {
  if (!chip) return;
  chip.querySelector("span").textContent = resumo();
  chip.classList.toggle("os-on", !perfilVazio(perfil));
  chip.setAttribute("aria-label", `${t("pf.titulo")}: ${perfilVazio(perfil) ? t("pf.tudo") : perfil.itens.map(k => t("pf." + k)).join(", ")}`);
}

async function salvar(novo, { sincronizar } = {}) {
  perfil = normalizarPerfil(novo);
  pref.set("perfilAlimentar", perfil); pref.set("perfilPerguntado", true);
  if (sincronizar !== undefined) pref.set("perfilSincronizar", !!sincronizar);
  atualizarChip(); emit("perfil:mudou", perfil);
  if (sessao.usuario && !sessao.usuario.trocarSenha) {
    if (pref.get("perfilSincronizar", false)) await api("/os-api/perfil-alimentar", { metodo: "PUT", corpo: { ...perfil, consentimento: true } }).catch(() => {});
    else if (sincronizar === false) await api("/os-api/perfil-alimentar", { metodo: "DELETE", corpo: {} }).catch(() => {});
  }
}

/** Chip discreto na barra (antes do login no cabeçalho público; depois, na barra de menus). */
export function criarChip() {
  chip = document.createElement("button");
  chip.type = "button"; chip.className = "os-perfil-chip";
  chip.innerHTML = `<i aria-hidden="true">🥗</i><span></span>`;
  chip.dataset.dicaTitulo = t("pf.titulo"); chip.dataset.dicaChave = "pf.dica";
  chip.addEventListener("click", () => (painel && !painel.hidden ? fecharPainel() : abrirPainel()));
  atualizarChip();
  return chip;
}

/** Painel em linha, antes das receitas: não é modal; as receitas seguem navegáveis logo abaixo. */
export function montarPainel(antesDe) {
  painel = document.createElement("section");
  painel.className = "os-perfil"; painel.setAttribute("aria-labelledby", "os-pf-t"); painel.hidden = true;
  antesDe.parentNode.insertBefore(painel, antesDe);
  if (perguntado()) return;
  // Na 1ª visita abre já na chegada; espera o dicionário do idioma para não mostrar chaves cruas.
  if (t("pf.titulo") !== "pf.titulo") abrirPainel({ primeiraVez: true });
  else { const off = on("i18n:idioma", () => { off(); if (!perguntado()) abrirPainel({ primeiraVez: true }); }); }
}

function desenhar(primeiraVez) {
  const sel = new Set(perfil.itens), al = new Set(perfil.alergias);
  const logado = !!(sessao.usuario && !sessao.usuario.trocarSenha);
  painel.innerHTML = `<form class="pf-form">
    <h2 id="os-pf-t" tabindex="-1">${t(primeiraVez ? "pf.boasVindas" : "pf.titulo")}</h2>
    <p class="pf-sub">${t("pf.sub")}</p>
    <div class="pf-grupos">${GRUPOS_PF.map(([g, ks]) => `<fieldset class="pf-grupo" aria-describedby="os-pf-gd-${g}"><legend>${t("pf.g." + g)}</legend>
      <p class="pf-gd" id="os-pf-gd-${g}">${t("pf.gd." + g)}</p>
      <div class="pf-chips">${ks.map(k => `<label class="pf-chip"><input type="checkbox" name="perfil" value="${k}"${sel.has(k) ? " checked" : ""}${k === "alergias" ? ` aria-controls="os-pf-al" aria-expanded="${sel.has("alergias")}"` : ""}>
        <span><i aria-hidden="true">${ICONE[k]}</i>${t("pf." + k)}</span></label>`).join("")}</div>
    </fieldset>`).join("")}</div>
    <fieldset class="pf-alergias" id="os-pf-al"${sel.has("alergias") ? "" : " hidden"}><legend>${t("pf.quaisAlergias")}</legend>
      ${ALERGENOS.map(a => `<label class="pf-chip pf-mini"><input type="checkbox" name="alergeno" value="${a}"${al.has(a) ? " checked" : ""}><span>${t("pf.al." + a)}</span></label>`).join("")}
    </fieldset>
    ${logado ? `<label class="pf-sync"><input type="checkbox" name="sync"${pref.get("perfilSincronizar", false) ? " checked" : ""}> <span>${t("pf.sync")}</span></label>` : `<p class="pf-local">${t("pf.local")}</p>`}
    <p class="pf-previa" aria-live="polite" aria-atomic="true"></p>
    <p class="pf-aviso">${t("pf.aviso")}</p>
    <div class="pf-acoes"><button type="button" class="pf-pular">${t(primeiraVez ? "pf.verTodas" : "pf.fechar")}</button><button class="pf-aplicar">${t("pf.aplicar")}</button></div>
    <p class="pf-status" role="status" aria-live="polite"></p>
  </form>`;
  const f = painel.querySelector("form");
  const caixas = [...f.querySelectorAll("input[name=perfil]")];
  const marcar = (k, v) => { const c = caixas.find(x => x.value === k); if (c) c.checked = v; };
  const alergiasBox = f.querySelector(".pf-alergias");
  f.addEventListener("change", e => {
    const c = e.target; if (c.name !== "perfil") return;
    if (c.value === "tudo" && c.checked) caixas.forEach(x => { if (x !== c) x.checked = false; });
    else if (c.checked) marcar("tudo", false);
    if (c.value === "vegano" && c.checked) marcar("vegetariano", true);
    if (c.value === "vegetariano" && !c.checked) marcar("vegano", false);
    const temAl = caixas.find(x => x.value === "alergias").checked;
    alergiasBox.hidden = !temAl; caixas.find(x => x.value === "alergias").setAttribute("aria-expanded", String(temAl));
    if (c.value === "alergias" && c.checked) alergiasBox.querySelector("input")?.focus();
    if (!caixas.some(x => x.checked)) marcar("tudo", true);
    mostrarPrevia();
  recalcular = mostrarPrevia;
  });
  f.querySelector(".pf-alergias").addEventListener("change", () => mostrarPrevia());
  // Prévia ao vivo: quantas receitas combinariam com as escolhas ainda não aplicadas.
  function mostrarPrevia() {
    const el = f.querySelector(".pf-previa"); if (!previa) { el.textContent = ""; return; }
    const prov = normalizarPerfil({ itens: caixas.filter(x => x.checked).map(x => x.value), alergias: [...f.querySelectorAll("input[name=alergeno]:checked")].map(x => x.value) });
    const r = previa(prov); if (!r?.total) { el.textContent = ""; return; }
    el.textContent = perfilVazio(prov) ? t("pf.previaTodas", { total: r.total }) : t("pf.previa", { n: r.n, total: r.total });
  }
  mostrarPrevia();
  f.querySelector(".pf-pular").addEventListener("click", () => {
    if (primeiraVez) salvar({ itens: ["tudo"] });
    fecharPainel();
  });
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const itens = caixas.filter(x => x.checked).map(x => x.value);
    const alergias = [...f.querySelectorAll("input[name=alergeno]:checked")].map(x => x.value);
    if (itens.includes("alergias") && !alergias.length) { f.querySelector(".pf-status").textContent = t("pf.escolhaAlergia"); alergiasBox.querySelector("input")?.focus(); return; }
    const sync = f.querySelector("input[name=sync]");
    await salvar({ itens, alergias }, sync ? { sincronizar: sync.checked } : {});
    fecharPainel(t("pf.aplicado"));
  });
  aplicarEstatico(painel);
}

export function abrirPainel({ primeiraVez = false } = {}) {
  if (!painel) return;
  voltarFoco = document.activeElement;
  desenhar(primeiraVez);
  painel.hidden = false; chip?.setAttribute("aria-expanded", "true");
  painel.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  painel.querySelector("h2").focus({ preventScroll: true });
}
export function fecharPainel(msg) {
  if (!painel || painel.hidden) return;
  painel.hidden = true; chip?.setAttribute("aria-expanded", "false");
  if (msg) emit("perfil:aviso", msg);
  (voltarFoco && document.contains(voltarFoco) && voltarFoco !== document.body ? voltarFoco : chip)?.focus?.({ preventScroll: true });
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && painel && !painel.hidden && painel.contains(document.activeElement)) { if (!perguntado()) salvar({ itens: ["tudo"] }); fecharPainel(); } });

// Conta: traz o perfil guardado (se houver) ou envia o local quando a pessoa pediu para sincronizar.
on("sessao:mudou", async s => {
  if (!s.usuario || s.usuario.trocarSenha) return;
  const remoto = await api("/os-api/perfil-alimentar").catch(() => null);
  if (remoto && (!perguntado() || perfilVazio(perfil))) {
    perfil = normalizarPerfil(remoto); pref.set("perfilAlimentar", perfil); pref.set("perfilPerguntado", true); pref.set("perfilSincronizar", true);
    atualizarChip(); emit("perfil:mudou", perfil);
  } else if (!remoto && pref.get("perfilSincronizar", false) && !perfilVazio(perfil)) {
    api("/os-api/perfil-alimentar", { metodo: "PUT", corpo: { ...perfil, consentimento: true } }).catch(() => {});
  }
});
on("portal:cartoes", () => { if (painel && !painel.hidden) recalcular(); });
on("i18n:idioma", () => {
  atualizarChip();
  if (painel && !painel.hidden) { const focado = painel.contains(document.activeElement); desenhar(!perguntado()); if (focado) painel.querySelector("h2").focus({ preventScroll: true }); }
});

/** Texto curto de um motivo de compatibilidade, para cards e ficha. */
export function rotuloChave(k) { return t("pf.k." + k); }
export const escapar = h;
