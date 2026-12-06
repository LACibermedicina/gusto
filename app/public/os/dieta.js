// GUSTO · perfil alimentar: classificação automática das receitas pelos ingredientes e compatibilidade com o perfil · by m3d.pro
// Módulo puro (sem DOM): usado pelo servidor (marca as fichas) e pelo navegador (compara com o perfil escolhido).
// Alergênicos conforme a lista da ANVISA (RDC 26/2015): trigo/centeio/cevada/aveia, crustáceos, ovos, peixes,
// amendoim, soja, leites, castanhas e nozes — mais moluscos e gergelim, comuns em cozinha profissional.
// É uma triagem por palavras dos ingredientes: não substitui rótulo, nutricionista ou médico.

export const PERFIS = ["tudo", "vegetariano", "vegano", "sem_lactose", "sem_gluten", "fitness", "diabetico", "hipertenso", "alergias"];
export const ALERGENOS = ["leite", "ovo", "trigo", "amendoim", "castanhas", "soja", "peixe", "crustaceos", "moluscos", "gergelim"];

const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const R = (...p) => new RegExp(`(^|[^a-z])(${p.join("|")})`, "");

// Cada regra: chave, padrão, exceção opcional e "talvez" (não dá para afirmar só pelo nome).
const REGRAS = [
  { chave: "carne", re: R("carne", "boi", "bovin", "vitela", "vaca", "porco", "suin", "bacon", "presunto", "pancetta", "lingui[cs]a", "salsicha", "frango", "galinha", "peru\\b", "pato", "magret", "cordeiro", "carneiro", "cabrito", "coelho", "tutano", "ossos?\\b", "banha", "toucinho", "gelatina", "demi-?glace", "foie", "chouri[cs]o", "salame", "mortadela", "figado", "fundo escuro", "fundo de (ave|vitela|frango)") },
  { chave: "carne", talvez: true, nota: "caldo/fundo sem origem informada", re: R("caldo", "fundo\\b", "fond\\b"), nao: R("legumes", "vegetal", "vegetais", "cogumelo", "peixe", "dashi") },
  { chave: "peixe", re: R("peixe", "salmao", "atum", "bacalhau", "anchova", "aliche", "sardinha", "tilapia", "robalo", "linguado", "truta", "pescada", "merluza", "dashi", "katsuobushi", "molho de peixe") },
  { chave: "crustaceos", re: R("camarao", "camaroes", "lagosta", "lagostim", "caranguejo", "siri", "crustace") },
  { chave: "moluscos", re: R("lula", "polvo", "marisco", "mexilh", "ostra", "vieira", "vongole", "berbigao") },
  { chave: "ovo", re: R("ovos?\\b", "gemas?\\b", "claras?\\b", "maionese", "merengue", "dorure") },
  { chave: "leite", re: R("leite", "manteiga", "creme de leite", "nata\\b", "queijo", "parmesao", "parmigiano", "grana padano", "pecorino", "mussarela", "mucarela", "ricota", "requeijao", "iogurte", "coalhada", "chantilly", "soro de leite", "whey", "ghee", "cream cheese", "mascarpone", "burrata", "gorgonzola", "gruyere", "emmental", "brie", "camembert", "beurrage"), nao: R("leite de (coco|amendoa|aveia|soja|castanha|arroz)", "manteiga de (amendoim|cacau|karite|garrafa vegetal)") },
  { chave: "lactose", re: R("leite", "manteiga", "creme de leite", "nata\\b", "queijo", "mussarela", "mucarela", "ricota", "requeijao", "iogurte", "coalhada", "chantilly", "soro de leite", "whey", "cream cheese", "mascarpone", "burrata", "brie", "camembert", "leite condensado", "beurrage"), nao: R("sem lactose", "zero lactose", "leite de (coco|amendoa|aveia|soja|castanha|arroz)", "manteiga de (amendoim|cacau|karite)", "clarificad", "ghee") },
  { chave: "lactose", talvez: true, nota: "teor de lactose muito baixo (queijo curado ou manteiga clarificada)", re: R("parmesao", "parmigiano", "grana padano", "pecorino", "gruyere", "emmental", "manteiga clarificad", "clarificad", "ghee") },
  { chave: "gluten", re: R("trigo", "farinha", "semolina", "semola", "cevada", "centeio", "malte", "cuscuz marroquino", "bulgur", "pao\\b", "paes", "massa folhada", "massa fresca", "massa(?! de (tomate|mandioca|pastel de arroz))\\b", "macarrao", "espaguete", "lasanha", "nhoque", "panko", "farinha de rosca", "cerveja", "seitan", "detrempe"),
    nao: R("farinha de (arroz|milho|mandioca|amendoa|coco|grao|castanha|banana|tapioca)", "sem gluten") },
  { chave: "gluten", talvez: true, nota: "pode conter trigo ou contaminação", re: R("aveia", "shoyu", "molho de soja", "molho ingles") },
  { chave: "amendoim", re: R("amendoim") },
  { chave: "castanhas", re: R("amendoa", "avela", "castanha", "caju", "nozes", "noz\\b", "macadamia", "pecan", "peca\\b", "pistache", "pinoli", "pinhole", "praline", "marzipan", "frangipane"), nao: R("castanha d[ae] agua") },
  { chave: "soja", re: R("soja", "shoyu", "tofu", "misso", "miso\\b", "edamame", "tempeh") },
  { chave: "gergelim", re: R("gergelim", "tahine", "tahini", "sesamo") },
  { chave: "mel", re: R("mel\\b") },
  { chave: "coalho", talvez: true, nota: "queijo de tradição feito com coalho animal", re: R("parmesao", "parmigiano", "grana padano", "pecorino", "gorgonzola", "gruyere", "emmental") }
];
// Atenção para perfis de saúde (não excluem a receita).
const ALERTAS = [
  { chave: "sodio", re: R("shoyu", "molho de soja", "bacon", "presunto", "pancetta", "anchova", "aliche", "alcaparra", "azeitona", "caldo em (cubo|tablete|po)", "tempero pronto", "salame", "lingui[cs]a", "parmesao", "parmigiano", "grana padano", "pecorino", "misso", "molho ingles", "glutamato", "bacalhau", "carne seca", "charque", "extrato de tomate") },
  { chave: "acucar", re: R("acucar", "mel\\b", "xarope", "glucose", "melado", "rapadura", "leite condensado", "chocolate", "calda", "doce de leite", "geleia") },
  { chave: "carboidrato", re: R("arroz", "farinha", "massa folhada", "massa fresca", "macarrao", "espaguete", "batata", "mandioca", "fuba", "pao\\b", "amido", "maisena", "nhoque", "cuscuz", "polenta") },
  { chave: "gordura", re: R("manteiga", "creme de leite", "nata\\b", "banha", "toucinho", "bacon", "maionese", "fritura", "magret", "pele", "queijo", "grana padano", "parmesao", "beurrage", "oleo para fritar") },
  { chave: "proteina", re: R("carne", "vitela", "frango", "pato", "magret", "peixe", "salmao", "atum", "ovos?\\b", "gemas?\\b", "tofu", "tempeh", "grao-de-bico", "lentilha", "feijao", "queijo", "iogurte") }
];

/** Lista de ingredientes (texto) de uma ficha: card simples + cena + ficha técnica. */
export function ingredientesDe(d) {
  const lista = [];
  (d?.simples?.ingredientes || []).forEach(i => lista.push(i.item || ""));
  // Sem card simples, usa os nomes curtos da ilustração (evita duplicar "manteiga" e "manteiga sem sal").
  if (!lista.length) (d?.cena?.ingredientes || []).forEach(i => lista.push(String(i)));
  (d?.c?.insumos || d?.insumos || []).forEach(i => lista.push(typeof i === "string" ? i : (i.item || i.nome || "")));
  return lista.filter(Boolean);
}

/** Classifica uma ficha: {contem:{chave:[itens]}, talvez:{chave:[{item,nota}]}, alertas:{chave:[itens]}}. */
export function classificarDieta(d) {
  const itens = ingredientesDe(d);
  const contem = {}, talvez = {}, alertas = {};
  const add = (alvo, k, v) => { (alvo[k] ||= []); if (!alvo[k].some(x => (x.item || x) === (v.item || v))) alvo[k].push(v); };
  for (const bruto of itens) {
    const t = norm(bruto);
    for (const r of REGRAS) {
      if (!r.re.test(t) || (r.nao && r.nao.test(t))) continue;
      if (r.talvez) add(talvez, r.chave, { item: bruto, nota: r.nota }); else add(contem, r.chave, bruto);
    }
    for (const a of ALERTAS) if (a.re.test(t)) add(alertas, a.chave, bruto);
  }
  for (const k of Object.keys(talvez)) if (contem[k]) delete talvez[k];   // já confirmado por outro ingrediente
  if (contem.leite && !contem.lactose && !talvez.lactose) talvez.lactose = contem.leite.map(item => ({ item, nota: "derivado de leite" }));
  return { contem, talvez, alertas };
}

/** Normaliza o perfil salvo. */
export function normalizarPerfil(p) {
  const itens = [...new Set((p?.itens || []).filter(x => PERFIS.includes(x)))];
  const alergias = [...new Set((p?.alergias || []).filter(x => ALERGENOS.includes(x)))];
  if (itens.includes("tudo") || !itens.length) return { itens: ["tudo"], alergias: [] };
  const final = itens.filter(x => x !== "alergias" || alergias.length);
  if (!final.length) return { itens: ["tudo"], alergias: [] };
  return { itens: final, alergias: final.includes("alergias") ? alergias : [] };
}
export const perfilVazio = p => normalizarPerfil(p).itens[0] === "tudo";

const ALERGIA_PARA_CHAVE = { leite: "leite", ovo: "ovo", trigo: "gluten", amendoim: "amendoim", castanhas: "castanhas", soja: "soja", peixe: "peixe", crustaceos: "crustaceos", moluscos: "moluscos", gergelim: "gergelim" };

/**
 * Compara ficha × perfil. nivel: "ok" (combina), "atencao" (dá para adaptar ou confira) ou "contem" (não serve).
 * motivos: [{nivel, perfil, chave, itens, nota}]
 */
export function compatibilidade(perfilBruto, dieta) {
  const perfil = normalizarPerfil(perfilBruto);
  const motivos = [];
  if (!dieta || perfil.itens[0] === "tudo") return { nivel: "ok", motivos };
  const { contem = {}, talvez = {}, alertas = {} } = dieta;
  const exige = (perfilK, chaves, { talvezConta = true } = {}) => {
    for (const k of chaves) {
      if (contem[k]) motivos.push({ nivel: "contem", perfil: perfilK, chave: k, itens: contem[k] });
      else if (talvezConta && talvez[k]) motivos.push({ nivel: "atencao", perfil: perfilK, chave: k, itens: talvez[k].map(x => x.item), nota: talvez[k][0].nota });
    }
  };
  const p = new Set(perfil.itens);
  if (p.has("vegano")) exige("vegano", ["carne", "peixe", "crustaceos", "moluscos", "ovo", "leite", "mel", "coalho"]);
  else if (p.has("vegetariano")) exige("vegetariano", ["carne", "peixe", "crustaceos", "moluscos", "coalho"]);
  if (p.has("sem_lactose")) exige("sem_lactose", ["lactose"]);
  if (p.has("sem_gluten")) exige("sem_gluten", ["gluten"]);
  for (const a of perfil.alergias) exige("alergia:" + a, [ALERGIA_PARA_CHAVE[a]]);
  const alerta = (perfilK, chave) => { if (alertas[chave]) motivos.push({ nivel: "atencao", perfil: perfilK, chave, itens: alertas[chave] }); };
  if (p.has("hipertenso")) alerta("hipertenso", "sodio");
  if (p.has("diabetico")) { alerta("diabetico", "acucar"); alerta("diabetico", "carboidrato"); }
  if (p.has("fitness")) { alerta("fitness", "gordura"); if (alertas.proteina) motivos.push({ nivel: "bom", perfil: "fitness", chave: "proteina", itens: alertas.proteina }); }
  // Alergia em "talvez" sobe para atenção forte, mas não para "contém" (não temos certeza).
  const nivel = motivos.some(m => m.nivel === "contem") ? "contem" : motivos.some(m => m.nivel === "atencao") ? "atencao" : "ok";
  return { nivel, motivos };
}

/** Peso para ordenar os cards: o que combina primeiro. */
export const ordemNivel = { ok: 0, atencao: 1, contem: 2 };

/** Classifica uma lista simples de ingredientes (receitas da interface base: r.ing). */
export const classificarLista = ing => classificarDieta({ simples: { ingredientes: (ing || []).map(item => ({ item: String(item) })) } });

/** Itens (texto do ingrediente) envolvidos em cada nível, para marcar a lista de ingredientes. */
export function itensPorNivel(r) {
  const mapa = new Map(), peso = { bom: 0, atencao: 1, contem: 2 };
  for (const m of r?.motivos || []) for (const it of m.itens || []) {
    const atual = mapa.get(it);
    if (!atual || peso[m.nivel] > peso[atual.nivel]) mapa.set(it, { nivel: m.nivel, chaves: [m.chave] });
    else if (atual.nivel === m.nivel && !atual.chaves.includes(m.chave)) atual.chaves.push(m.chave);
  }
  return mapa;
}

// Etiquetas de dieta da interface base (S.diet / r.d) equivalentes ao perfil escolhido na entrada.
const PERFIL_PARA_BASE = { vegano: ["vegano", "vegetariano"], vegetariano: ["vegetariano"], sem_gluten: ["sem-gluten"], sem_lactose: ["sem lactose"], diabetico: ["low carb"] };
const ALERGIA_PARA_BASE = { trigo: ["sem-gluten"], leite: ["sem lactose"] };
export const ETIQUETAS_BASE = ["vegano", "vegetariano", "sem-gluten", "sem lactose", "low carb"];
/** Perfil → etiquetas da base, sem repetição e na ordem da base. */
export function dietasBase(perfilBruto) {
  const p = normalizarPerfil(perfilBruto), s = new Set();
  p.itens.forEach(k => (PERFIL_PARA_BASE[k] || []).forEach(x => s.add(x)));
  p.alergias.forEach(a => (ALERGIA_PARA_BASE[a] || []).forEach(x => s.add(x)));
  return ETIQUETAS_BASE.filter(x => s.has(x));
}
/** Junta as etiquetas escolhidas à mão na base com as do perfil, trocando só as que vieram do perfil antes. */
export function mesclarDietasBase(atuais, antigasDoPerfil, novasDoPerfil) {
  const fora = new Set(antigasDoPerfil || []);
  const manuais = (atuais || []).filter(x => !fora.has(x));
  return [...new Set([...manuais, ...(novasDoPerfil || [])])];
}
