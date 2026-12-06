// GUSTO · camada OS · perfil alimentar dentro da interface base (depois do login) · by m3d.pro
// O perfil escolhido na entrada passa a valer também no app: as dietas do cliente (S.diet) são preenchidas
// e as receitas da base ganham selo nas Cartas, na lista e no detalhe, com os ingredientes envolvidos marcados.
// A interface base (public/index.html) não é alterada: tudo é aplicado depois de cada draw().
import { pref, h } from "./api.js";
import { t } from "./i18n.js";
import { perfilAtual } from "./perfil.js";
import { compatibilidade, classificarLista, perfilVazio, dietasBase, mesclarDietasBase, itensPorNivel } from "./dieta.js";

/* eslint-disable no-undef */ // S, rc, sv são globais do script da interface base
const receita = id => { try { return rc(id) || null; } catch { return null; } };
const estado = () => { try { return S; } catch { return null; } };
/* eslint-enable no-undef */

const cache = new Map();
function compat(r) {
  const k = `${r.id}|${(r.ing || []).join("|")}`;
  if (!cache.has(k)) cache.set(k, classificarLista(r.ing));
  return compatibilidade(perfilAtual(), cache.get(k));
}
const SIMBOLO = { ok: "✓", atencao: "!", contem: "✕" };
const motivos = (r, nivel) => [...new Set(r.motivos.filter(m => m.nivel === nivel).map(m => t("pf.k." + m.chave)))].join(", ");
function texto(r) {
  if (r.nivel === "ok") return t("pf.combina");
  return `${t(r.nivel === "contem" ? "pf.contem" : "pf.atencao")}: ${motivos(r, r.nivel)}`;
}

/**
 * Leva o perfil para as dietas do cliente na base. Troca só as etiquetas que vieram do perfil antes,
 * preservando as marcadas à mão (ex.: "low carb"). Devolve true se algo mudou.
 */
export function sincronizarDietas() {
  const S_ = estado(); if (!S_ || !Array.isArray(S_.diet)) return false;
  const novas = dietasBase(perfilAtual()), antigas = pref.get("perfilBaseTags", []);
  const final = mesclarDietasBase(S_.diet, antigas, novas);
  pref.set("perfilBaseTags", novas);
  if (JSON.stringify(final) === JSON.stringify(S_.diet)) return false;
  S_.diet = final;
  try { sv(); } catch { /* base indisponível */ } // eslint-disable-line no-undef
  return true;
}

/** Selos e marcações nas telas de receita da base. Chamada depois de cada draw(). */
export function decorarBase() {
  const v = document.getElementById("v"), S_ = estado();
  if (!v || !S_ || perfilVazio(perfilAtual())) return;

  // Cartas: selo pequeno no canto (a parte visível da carta empilhada) e o texto no nome acessível.
  v.querySelectorAll('.pc[data-k^="r"]').forEach(b => {
    const r = receita(+b.dataset.k.slice(1)); if (!r || b.dataset.pf) return;
    const c = compat(r); b.dataset.pf = c.nivel;
    b.insertAdjacentHTML("beforeend", `<span class="os-pc-dieta os-pc-${c.nivel}" aria-hidden="true" title="${h(texto(c))}">${SIMBOLO[c.nivel]}</span>`);
    b.setAttribute("aria-label", `${b.getAttribute("aria-label") || ""}, ${texto(c)}`);
  });

  // Lista de receitas: selo com texto ao lado do tempo e das calorias.
  v.querySelectorAll('.card.row[onclick^="S.sel="]').forEach(card => {
    const id = +(/S\.sel=(\d+)/.exec(card.getAttribute("onclick")) || [])[1];
    const r = receita(id), mu = card.querySelector(".mu"); if (!r || !mu || card.dataset.pf) return;
    const c = compat(r); card.dataset.pf = c.nivel;
    mu.insertAdjacentHTML("afterbegin", `<span class="os-bd-dieta os-bd-${c.nivel}"><span aria-hidden="true">${SIMBOLO[c.nivel]}</span> ${h(texto(c))}</span> `);
  });

  // Detalhe da receita: quadro com o que conflita e os ingredientes envolvidos marcados.
  if (S_.tab === "rec" && S_.sel) {
    const r = receita(S_.sel), card = v.querySelector(".card");
    const tit = card && [...card.querySelectorAll("h3")].find(x => /^ingredientes$/i.test(x.textContent.trim()));
    if (!r || !tit || card.querySelector(".os-base-dieta")) return;
    const c = compat(r), mapa = itensPorNivel(c);
    const linhas = c.motivos.filter(m => m.nivel !== "bom").map(m => `<li><b>${h(t("pf.k." + m.chave))}</b>: ${h(m.itens.join("; "))}</li>`).join("");
    const box = document.createElement("section");
    box.className = `os-base-dieta fe-dieta fe-dieta-${c.nivel}`; box.setAttribute("aria-label", t("pf.titulo"));
    box.innerHTML = `<p class="fe-dieta-tit"><span aria-hidden="true">${SIMBOLO[c.nivel]}</span> ${t(c.nivel === "ok" ? "pf.fichaOk" : c.nivel === "atencao" ? "pf.fichaAtencao" : "pf.fichaContem")}</p>
      ${linhas ? `<ul>${linhas}</ul>` : ""}<p class="fe-dieta-aviso">${t("pf.avisoCurto")} ${t("pf.mudarNaBarra")}</p>`;
    tit.before(box);
    for (let el = tit.nextElementSibling; el && el.tagName !== "H3"; el = el.nextElementSibling) {
      if (!el.classList.contains("tag")) continue;
      const m = mapa.get(el.textContent.trim()); if (!m || m.nivel === "bom") continue;
      const motivo = `${t(m.nivel === "contem" ? "pf.contem" : "pf.atencao")}: ${m.chaves.map(k => t("pf.k." + k)).join(", ")}`;
      el.classList.add("pf-ing", "pf-ing-" + m.nivel); el.title = motivo;
      el.insertAdjacentHTML("afterbegin", `<i class="pf-ing-ic" aria-hidden="true">${SIMBOLO[m.nivel]}</i>`);
      el.insertAdjacentHTML("beforeend", `<span class="os-sr"> (${h(motivo)})</span>`);
    }
  }
}
