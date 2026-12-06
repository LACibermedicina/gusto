// GUSTO · testes do perfil alimentar (classificação pelos ingredientes e compatibilidade) · node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classificarDieta, compatibilidade, normalizarPerfil, perfilVazio, PERFIS, ALERGENOS, classificarLista, itensPorNivel, dietasBase, mesclarDietasBase } from "../app/public/os/dieta.js";
import { SEMENTE } from "../app/os/infograficos-semente.js";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ficha = (...itens) => ({ simples: { ingredientes: itens.map(item => ({ item })) } });
const sem = slug => SEMENTE.find(d => d.slug === slug);

test("classifica as fichas semeadas", () => {
  assert.deepEqual(Object.keys(classificarDieta(sem("molho-bearnaise")).contem).sort(), ["leite", "ovo"]);
  assert.ok(classificarDieta(sem("molho-bearnaise")).talvez.lactose, "manteiga clarificada = lactose muito baixa");
  assert.deepEqual(Object.keys(classificarDieta(sem("massa-folhada-classica")).contem).sort(), ["gluten", "lactose", "leite", "ovo"]);
  assert.ok(classificarDieta(sem("magret-de-pato-sous-vide")).contem.carne);
  assert.ok(classificarDieta(sem("fundo-escuro-de-vitela")).contem.carne);
  const r = classificarDieta(sem("risotto-alla-milanese"));
  assert.ok(r.contem.carne && r.talvez.coalho && r.alertas.carboidrato);
});

test("exceções: leites vegetais, farinhas sem glúten, caldo de legumes", () => {
  const d = classificarDieta(ficha("leite de coco", "farinha de arroz", "caldo de legumes", "manteiga de amendoim"));
  assert.equal(d.contem.leite, undefined); assert.equal(d.contem.lactose, undefined);
  assert.equal(d.contem.gluten, undefined); assert.equal(d.contem.carne, undefined); assert.equal(d.talvez.carne, undefined);
  assert.ok(d.contem.amendoim);
  assert.ok(classificarDieta(ficha("caldo quente")).talvez.carne, "caldo sem origem = talvez");
  assert.ok(classificarDieta(ficha("shoyu")).talvez.gluten && classificarDieta(ficha("shoyu")).contem.soja);
  assert.ok(classificarDieta(ficha("Camarão-rosa", "Pão de fôrma")).contem.crustaceos);
});

test("compatibilidade por perfil", () => {
  const b = classificarDieta(sem("molho-bearnaise"));
  assert.equal(compatibilidade({ itens: ["tudo"] }, b).nivel, "ok");
  assert.equal(compatibilidade({ itens: ["vegetariano"] }, b).nivel, "ok");
  assert.equal(compatibilidade({ itens: ["vegano"] }, b).nivel, "contem");
  assert.equal(compatibilidade({ itens: ["sem_lactose"] }, b).nivel, "atencao");
  assert.equal(compatibilidade({ itens: ["sem_gluten"] }, b).nivel, "ok");
  assert.equal(compatibilidade({ itens: ["alergias"], alergias: ["ovo"] }, b).nivel, "contem");
  assert.equal(compatibilidade({ itens: ["alergias"], alergias: ["peixe"] }, b).nivel, "ok");
  const f = classificarDieta(sem("massa-folhada-classica"));
  assert.equal(compatibilidade({ itens: ["alergias"], alergias: ["trigo"] }, f).nivel, "contem");
  const m = compatibilidade({ itens: ["fitness"] }, classificarDieta(sem("magret-de-pato-sous-vide")));
  assert.equal(m.nivel, "atencao"); assert.ok(m.motivos.some(x => x.nivel === "bom" && x.chave === "proteina"));
  assert.equal(compatibilidade({ itens: ["hipertenso"] }, classificarDieta(ficha("bacon"))).motivos[0].chave, "sodio");
  assert.equal(compatibilidade({ itens: ["diabetico"] }, classificarDieta(ficha("açúcar refinado"))).nivel, "atencao");
});

test("perfil normalizado: 'tudo' exclusivo, alergias só com o item, valores estranhos descartados", () => {
  assert.deepEqual(normalizarPerfil({ itens: ["tudo", "vegano"] }), { itens: ["tudo"], alergias: [] });
  assert.deepEqual(normalizarPerfil({ itens: ["vegano", "x"], alergias: ["ovo"] }), { itens: ["vegano"], alergias: [] });
  assert.deepEqual(normalizarPerfil({ itens: ["alergias"], alergias: ["ovo", "<script>"] }), { itens: ["alergias"], alergias: ["ovo"] });
  assert.deepEqual(normalizarPerfil({ itens: ["alergias"], alergias: [] }), { itens: ["tudo"], alergias: [] });
  assert.ok(perfilVazio(null) && perfilVazio({ itens: [] }) && !perfilVazio({ itens: ["fitness"] }));
});

test("textos do perfil nos 5 idiomas", () => {
  const pt = JSON.parse(fs.readFileSync(path.join(RAIZ, "app/public/os/i18n/pt.json"), "utf8"));
  for (const k of [...PERFIS.map(p => "pf." + p), ...ALERGENOS.map(a => "pf.al." + a)]) assert.ok(pt[k], k);
  const ch = Object.keys(pt).filter(k => k.startsWith("pf."));
  for (const l of ["en", "es", "zh", "hi"]) {
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, `app/public/os/i18n/${l}.json`), "utf8"));
    assert.deepEqual(ch.filter(k => !(k in d)), [], l);
  }
});

// ---- v0.11: interface base (r.ing), marcação de ingredientes e etiquetas de dieta ----
test("massa (macarrão) conta como glúten, mas massa de tomate não", () => {
  assert.deepEqual(classificarLista(["massa"]).contem.gluten, ["massa"]);
  assert.equal(classificarLista(["massa de tomate"]).contem.gluten, undefined);
});

test("receitas da base: lasanha não serve para vegano; sopa de legumes serve", () => {
  const p = { itens: ["vegano"] };
  const lasanha = compatibilidade(p, classificarLista(["massa", "carne moída", "tomate", "queijo"]));
  assert.equal(lasanha.nivel, "contem");
  assert.ok(lasanha.motivos.some(m => m.chave === "carne"));
  assert.equal(compatibilidade(p, classificarLista(["batata", "cenoura", "abobrinha", "cebola"])).nivel, "ok");
});

test("itensPorNivel: cada ingrediente fica com o nível mais grave e todas as chaves", () => {
  const r = compatibilidade({ itens: ["vegano", "sem_lactose"] }, classificarLista(["queijo", "batata"]));
  const m = itensPorNivel(r).get("queijo");
  assert.equal(m.nivel, "contem");
  assert.ok(m.chaves.includes("leite") && m.chaves.includes("lactose"));
  assert.equal(itensPorNivel(r).has("batata"), false);
});

test("dietasBase: perfil vira etiquetas da interface base", () => {
  assert.deepEqual(dietasBase({ itens: ["tudo"] }), []);
  assert.deepEqual(dietasBase({ itens: ["vegano"] }), ["vegano", "vegetariano"]);
  assert.deepEqual(dietasBase({ itens: ["diabetico", "alergias"], alergias: ["trigo", "leite"] }), ["sem-gluten", "sem lactose", "low carb"]);
});

test("mesclarDietasBase preserva escolhas manuais e troca só as do perfil", () => {
  assert.deepEqual(mesclarDietasBase(["low carb", "vegano", "vegetariano"], ["vegano", "vegetariano"], ["sem-gluten"]), ["low carb", "sem-gluten"]);
  assert.deepEqual(mesclarDietasBase([], [], ["vegetariano"]), ["vegetariano"]);
  assert.deepEqual(mesclarDietasBase(["vegetariano"], [], ["vegetariano"]), ["vegetariano"]);
});
