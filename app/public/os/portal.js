// GUSTO · portal público (antes do login): fichas de receitas em estilo portal de notícias · by m3d.pro
import { api, h, on, emit } from "./api.js";
import { t } from "./i18n.js";
import { mostrarStories, ligarVideos } from "./videos.js";
import { compatibilidade, ordemNivel, perfilVazio, itensPorNivel } from "./dieta.js";
import { perfilAtual, montarPainel, abrirPainel, rotuloChave, definirPrevia } from "./perfil.js";
import { renderFicha, ligarFicha, localizar, nivel } from "./infografico.js";
import { iconeCozinha as ic } from "./icones-cozinha.js";
import { cenaSVG } from "./cena.js";

let raiz = null, cartoes = null;
// Prévia do painel de perfil: quantas receitas não "contêm" nada que o perfil exclui.
definirPrevia(p => cartoes?.length ? { n: cartoes.filter(c => !c.dieta || compatibilidade(p, c.dieta).nivel !== "contem").length, total: cartoes.length } : null);

// ---- perfil alimentar: selo no card e aviso na ficha ----
const compat = c => compatibilidade(perfilAtual(), c.dieta);
function listaMotivos(motivos, niveis) {
  const ks = [...new Set(motivos.filter(m => niveis.includes(m.nivel)).map(m => m.chave))];
  return ks.map(rotuloChave).join(", ");
}
function seloDieta(c) {
  if (perfilVazio(perfilAtual()) || !c.dieta) return "";
  const r = compat(c);
  if (r.nivel === "ok") return `<p class="pt-dieta pt-dieta-ok"><span aria-hidden="true">✓</span> ${t("pf.combina")}</p>`;
  if (r.nivel === "atencao") return `<p class="pt-dieta pt-dieta-at"><span aria-hidden="true">!</span> ${t("pf.atencao")}: ${h(listaMotivos(r.motivos, ["atencao"]))}</p>`;
  return `<p class="pt-dieta pt-dieta-no"><span aria-hidden="true">✕</span> ${t("pf.contem")}: ${h(listaMotivos(r.motivos, ["contem"]))}</p>`;
}
/** Aviso no topo da ficha: o que conflita com o perfil, os itens e dicas de adaptação. */
function avisoFicha(caixa, d) {
  if (perfilVazio(perfilAtual()) || !d.dieta) return;
  const r = compat(d), alvo = caixa.querySelector(".fe-res") || caixa.querySelector(".fx, .ig");
  if (!alvo) return;
  const linhas = r.motivos.map(m => `<li class="fd-${m.nivel}"><b>${h(rotuloChave(m.chave))}</b>${m.itens?.length ? `: ${h(m.itens.slice(0, 4).join("; "))}` : ""}${m.nota ? ` <small>(${h(m.nota)})</small>` : ""}</li>`).join("");
  const dicas = [...new Set(r.motivos.map(m => m.perfil.startsWith("alergia:") ? "alergia" : m.perfil))].map(k => t("pf.dica." + k)).filter(x => !x.startsWith("pf.dica."));
  const box = document.createElement("section");
  box.className = `fe-dieta fe-dieta-${r.nivel}`; box.setAttribute("aria-label", t("pf.titulo"));
  box.innerHTML = `<p class="fe-dieta-tit"><span aria-hidden="true">${r.nivel === "ok" ? "✓" : r.nivel === "atencao" ? "!" : "✕"}</span> ${t(r.nivel === "ok" ? "pf.fichaOk" : r.nivel === "atencao" ? "pf.fichaAtencao" : "pf.fichaContem")}</p>
    ${linhas ? `<ul>${linhas}</ul>` : ""}${dicas.length ? `<p class="fe-dieta-dica">${dicas.map(h).join(" ")}</p>` : ""}
    <p class="fe-dieta-aviso">${t("pf.avisoCurto")} <button type="button" class="fe-dieta-mudar">${t("pf.mudar")}</button></p>`;
  alvo.after(box);
  marcarIngredientes(caixa, d, r);
  box.querySelector(".fe-dieta-mudar").addEventListener("click", () => { document.querySelector(".ig-modal")?.remove(); abrirPainel(); });
}

/** Marca, na lista de ingredientes (chips da apresentação e mise en place), os que conflitam com o perfil. */
function marcarIngredientes(caixa, d, r) {
  const mapa = itensPorNivel(r), ings = d.simples?.ingredientes || [];
  if (!mapa.size || !ings.length) return;
  const chips = caixa.querySelectorAll(".fe-chip");
  ings.forEach((ing, k) => {
    const m = mapa.get(ing.item); if (!m || m.nivel === "bom") return;
    const motivo = `${t(m.nivel === "contem" ? "pf.contem" : "pf.atencao")}: ${m.chaves.map(rotuloChave).join(", ")}`;
    const marcar = el => {
      if (!el || el.dataset.pf) return;
      el.dataset.pf = m.nivel; el.classList.add("pf-ing", "pf-ing-" + m.nivel); el.title = motivo;
      el.insertAdjacentHTML("afterbegin", `<i class="pf-ing-ic" aria-hidden="true">${m.nivel === "contem" ? "✕" : "!"}</i>`);
      el.insertAdjacentHTML("beforeend", `<span class="os-sr"> (${h(motivo)})</span>`);
    };
    marcar(chips[k]);
    marcar(caixa.querySelector(`.fx-ing input[data-k="${k}"]`)?.closest("label"));
  });
}

function cartao(c, grande = false) {
  c = localizar(c);
  return `<article class="pt-card${grande ? " pt-hero" : ""}" tabindex="0" role="link" data-slug="${h(c.slug)}" aria-label="${h(t("pub.ver"))} ${h(c.titulo)}">
    <div class="pt-img">${cenaSVG(c.cena, `Ilustração: ${h(c.titulo)}`)}${c.tempo ? `<span class="pt-tempo">⏱ ${h(c.tempo)}</span>` : ""}</div>
    <div class="pt-faixa"><h3>${h(c.titulo.toUpperCase())}</h3><small>| ${h(t("ig.ficha"))}</small></div>
    <div class="pt-txt">${seloDieta(c)}<p class="pt-cat">${h(c.categoria)}</p><p class="pt-res">${h(c.resumo)}</p>
      ${grande && c.historia ? `<p class="pt-hist"><b>${t("pub.historia")}.</b> ${h(c.historia.split(". ").slice(0, 2).join(". ").replace(/\.?$/, "."))}</p>` : ""}
      <p class="pt-meta">${c.tempo ? `⏱ ${h(c.tempo)}` : ""}${c.nivel ? ` · ${h(nivel(c.nivel))}` : ""}${c.contextoAlvo ? ` · ${h(c.contextoAlvo)}` : ""}</p>
      <p class="pt-modos"><span>📖 ${t("pub.historia")}</span><span>🧾 ${t("pub.preparo")}</span><span>⚙ ${t("pub.avancados")}</span></p>
      <span class="pt-ler">${t("pub.ver")}</span></div>
  </article>`;
}

async function abrirFicha(slug) {
  fichaAberta = slug;
  const m = document.createElement("div");
  m.className = "ig-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="ig-modal-caixa"><button class="ig-fechar" aria-label="${h(t("pub.fechar"))}">×</button><p class="os-mu">${t("pub.carregando")}</p></div>`;
  document.body.appendChild(m);
  const fechar = () => { m.remove(); fichaAberta = null; removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") fechar(); };
  addEventListener("keydown", esc);
  m.addEventListener("click", e => { if (e.target === m || e.target.closest(".ig-fechar")) fechar(); });
  try {
    const d = await api(`/os-api/publico/infograficos/${encodeURIComponent(slug)}`);
    const caixa = m.querySelector(".ig-modal-caixa");
    caixa.innerHTML = `<button class="ig-fechar" aria-label="${h(t("pub.fechar"))}">×</button>${renderFicha(d)}`;
    ligarFicha(caixa);
    avisoFicha(caixa, d);
    ligarVideos(caixa, slug);
    m.querySelector(".ig-fechar").focus();
  } catch (e) { m.querySelector(".ig-modal-caixa p").textContent = e.message; }
}

export async function mostrarPortal() {
  if (!raiz) {
    raiz = document.createElement("section");
    raiz.id = "os-portal"; raiz.setAttribute("aria-label", "Fichas técnicas públicas");
    const main = document.getElementById("v");
    (main?.parentNode || document.body).insertBefore(raiz, main ? main.nextSibling : null);
    montarPainel(raiz);
    raiz.addEventListener("click", e => { const c = e.target.closest(".pt-card"); if (c) abrirFicha(c.dataset.slug); });
    raiz.addEventListener("change", e => { if (e.target.matches(".pt-so")) { soCombina = e.target.checked; desenharCartoes(cartoes); raiz.querySelector(".pt-so")?.focus(); } });
    raiz.addEventListener("click", e => { if (e.target.closest(".pt-perfil-mudar")) abrirPainel(); });
    raiz.addEventListener("keydown", e => { const c = e.target.closest?.(".pt-card"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirFicha(c.dataset.slug); } });
  }
  raiz.hidden = false;
  if (cartoes) return;
  raiz.innerHTML = `<p class="os-mu pt-carregando">${t("pub.carregando")}</p>`;
  let lista;
  try { lista = await api("/os-api/publico/infograficos"); }
  catch { raiz.innerHTML = ""; return; }
  desenharCartoes(lista);
}

let soCombina = false, avisoPerfil = "";
function desenharCartoes(lista) {
  cartoes = lista;
  if (!cartoes.length) { raiz.innerHTML = ""; return; }
  const ativo = !perfilVazio(perfilAtual());
  // Com perfil: o que combina primeiro (ordem estável); o restante continua visível, a menos que se peça para ocultar.
  let ordem = cartoes.map((c, i) => ({ c, i, n: ativo ? ordemNivel[compat(c).nivel] : 0 })).sort((a, b) => a.n - b.n || a.i - b.i).map(x => x.c);
  const total = ordem.length, servem = ativo ? ordem.filter(c => compat(c).nivel !== "contem").length : total;
  if (ativo && soCombina) ordem = ordem.filter(c => compat(c).nivel !== "contem");
  const melhor = ordem[0] && (ativo ? compat(ordem[0]).nivel : "ok");
  const hero = ordem.find(c => c.destaque && (!ativo || compat(c).nivel === melhor)) || ordem[0];
  const resto = ordem.filter(c => c !== hero);
  const barra = ativo ? `<div class="pt-perfil" role="region" aria-label="${h(t("pf.titulo"))}">
      <span>${t("pf.resumo", { n: servem, total })}</span>
      <label><input type="checkbox" class="pt-so"${soCombina ? " checked" : ""}> ${t("pf.soCombina")}</label>
      <button type="button" class="pt-perfil-mudar">${t("pf.mudar")}</button>
      <span class="pt-perfil-aviso" role="status">${h(avisoPerfil)}</span></div>` : `<span class="pt-perfil-aviso os-sr" role="status">${h(avisoPerfil)}</span>`;
  avisoPerfil = "";
  raiz.innerHTML = `<header class="pt-cabeca"><span class="pt-selo">${t("pub.selo")}</span><h2>${t("pub.titulo")}</h2>
      <p>${t("pub.sub")}</p></header>
    <section class="pt-stories" hidden></section>
    ${barra}
    ${hero ? `<div class="pt-grade">${cartao(hero, true)}${resto.map(c => cartao(c)).join("")}</div>` : `<p class="pt-vazio">${t("pf.nenhuma")}</p>`}`;
  mostrarStories(raiz.querySelector(".pt-stories"));
  emit("portal:cartoes", cartoes.length);
}
on("perfil:mudou", () => { if (raiz && cartoes) desenharCartoes(cartoes); });
on("perfil:aviso", m => { avisoPerfil = m; if (raiz && cartoes) desenharCartoes(cartoes); });

// Troca de idioma: redesenha os cards e a ficha aberta.
let fichaAberta = null;
on("i18n:idioma", () => {
  if (raiz && cartoes) { const c = cartoes; cartoes = null; desenharCartoes(c); }
  const m = document.querySelector(".ig-modal"); if (m && fichaAberta) { m.remove(); abrirFicha(fichaAberta); }
});

export function esconderPortal() { if (raiz) raiz.hidden = true; document.querySelector(".ig-modal")?.remove(); }
export { abrirFicha };
