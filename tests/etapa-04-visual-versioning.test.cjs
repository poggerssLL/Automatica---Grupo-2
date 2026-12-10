const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const etapa04HtmlPath = path.join(root, "doc/etapa-04-relacoes.html");
const etapa04CssPath = path.join(root, "doc/css/etapa-04.css");
const etapa04JsPath = path.join(root, "doc/js/etapa-04-simulator.js");
const etapa04ReadmePath = path.join(root, "etapa-04-relacoes/README.md");
const portalCssPath = path.join(root, "doc/css/portal.css");
const indexHtmlPath = path.join(root, "index.html");

function sha256LF(filePath) {
  const normalized = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

test("Arquivos principais da Etapa 04 existem", () => {
  assert.ok(fs.existsSync(etapa04HtmlPath), "doc/etapa-04-relacoes.html deve existir");
  assert.ok(fs.existsSync(etapa04CssPath), "doc/css/etapa-04.css deve existir");
  assert.ok(fs.existsSync(etapa04JsPath), "doc/js/etapa-04-simulator.js deve existir");
  assert.ok(fs.existsSync(etapa04ReadmePath), "etapa-04-relacoes/README.md deve existir");
});

test("doc/etapa-04-relacoes.html versiona css/etapa-04.css e css/portal.css com SHA-256 exato (LF) e ordem correta", () => {
  const html = fs.readFileSync(etapa04HtmlPath, "utf8");
  const expectedE04Hash = sha256LF(etapa04CssPath);
  const expectedPortalHash = sha256LF(portalCssPath);

  const e04Match = html.match(/href="css\/etapa-04\.css\?v=([a-f0-9]{64})"/);
  assert.ok(e04Match, "doc/etapa-04-relacoes.html deve carregar css/etapa-04.css?v=<sha256>");
  assert.equal(e04Match[1], expectedE04Hash, "Hash SHA-256 de css/etapa-04.css deve bater exatamente");

  const portalMatch = html.match(/href="css\/portal\.css\?v=([a-f0-9]{64})"/);
  assert.ok(portalMatch, "doc/etapa-04-relacoes.html deve carregar css/portal.css?v=<sha256>");
  assert.equal(portalMatch[1], expectedPortalHash, "Hash SHA-256 de css/portal.css deve bater exatamente");

  assert.ok(html.indexOf("css/styles.css") < html.indexOf("css/vendor/daisyui-5.7.50-portal.css"), "styles.css deve carregar antes de daisyUI");
  assert.ok(html.indexOf("css/vendor/daisyui-5.7.50-portal.css") < html.indexOf("css/portal.css"), "daisyUI deve carregar antes de portal.css");
  assert.ok(html.indexOf("css/portal.css") < html.indexOf("css/etapa-04.css"), "portal.css deve carregar antes de etapa-04.css");

  assert.ok(html.includes('src="js/main.js"'), "Deve carregar js/main.js");
  assert.ok(html.includes('src="js/etapa-04-simulator.js"'), "Deve carregar js/etapa-04-simulator.js");
  assert.ok(html.indexOf('src="js/main.js"') < html.indexOf('src="js/etapa-04-simulator.js"'), "main.js deve carregar antes de etapa-04-simulator.js");
});

test("doc/css/etapa-04.css é escopado em @scope (.etapa04-page) com tema claro/escuro e redução de movimento", () => {
  const css = fs.readFileSync(etapa04CssPath, "utf8");
  assert.ok(css.includes("@scope (.etapa04-page)"), "CSS deve declarar @scope (.etapa04-page)");
  assert.ok(css.includes('[data-theme="dark"] :scope'), "CSS deve suportar tema escuro via [data-theme=\"dark\"] :scope");
  assert.ok(css.includes("prefers-reduced-motion"), "CSS deve respeitar prefers-reduced-motion");
  assert.ok(css.includes("#f8f9f7") && css.includes("#142534") && css.includes("#c62f24"), "CSS deve preservar paleta clara do DESIGN.md");
  assert.ok(css.includes("#101a21") && css.includes("#f1f4f2") && css.includes("#ff7666"), "CSS deve preservar paleta escura do DESIGN.md");
});

test("doc/etapa-04-relacoes.html cumpre integralmente o contrato DOM do simulador da Etapa 04", () => {
  const html = fs.readFileSync(etapa04HtmlPath, "utf8");

  assert.ok(html.includes('<body class="portal-ui etapa04-page">'), "Body deve conter portal-ui e etapa04-page");
  assert.ok(html.includes('id="main-nav"'), "Cabeçalho deve conter nav#main-nav");
  assert.ok(html.includes('aria-current="page"'), "Link ativo da Etapa 04 deve conter aria-current=\"page\"");
  assert.ok(html.includes('id="simulador"'), "Seção do simulador deve possuir id=\"simulador\"");
  assert.ok(html.includes("data-etapa04-simulator"), "Container raiz data-etapa04-simulator deve existir");

  const presets = [
    "estacoes-ordem-total",
    "hidraulica-ordem-parcial",
    "fluxo-direto-mesa",
    "scada-bidirecional",
    "hierarquia-ihm",
    "vazio"
  ];
  for (const id of presets) {
    assert.ok(html.includes(`data-e04-preset="${id}"`), `Botão de preset ${id} deve existir`);
  }

  for (const tool of ["select", "connect", "add-node"]) {
    assert.ok(html.includes(`data-e04-tool="${tool}"`), `Ferramenta ${tool} deve existir`);
  }

  for (const prop of ["reflexive", "symmetric", "antisymmetric", "transitive", "partialOrder", "totalOrder"]) {
    assert.ok(html.includes(`data-e04-prop="${prop}"`), `Cartão de propriedade ${prop} deve existir`);
    assert.ok(html.includes(`data-e04-prop-badge="${prop}"`), `Badge de propriedade ${prop} deve existir`);
    assert.ok(html.includes(`data-e04-prop-detail="${prop}"`), `Detalhe de propriedade ${prop} deve existir`);
  }

  for (const closure of ["reflexive", "symmetric", "transitive"]) {
    assert.ok(html.includes(`data-e04-closure="${closure}"`), `Botão de fecho ${closure} deve existir`);
  }

  for (const hook of [
    "data-e04-preset-bar",
    "data-e04-preset-title",
    "data-e04-preset-desc",
    "data-e04-order-badge",
    "data-e04-order-summary",
    "data-e04-partial-status",
    "data-e04-total-status",
    "data-e04-equiv-status",
    "data-e04-toggle-labels",
    "data-e04-toggle-hasse",
    "data-e04-autolayout",
    "data-e04-undo",
    "data-e04-reset",
    "data-e04-canvas-hint",
    "data-e04-svg",
    "data-e04-form-node",
    "data-e04-catalog-select",
    "data-e04-node-id",
    "data-e04-node-label",
    "data-e04-node-category",
    "data-e04-node-feedback",
    "data-e04-form-edge",
    "data-e04-edge-from",
    "data-e04-edge-to",
    "data-e04-edge-label",
    "data-e04-edge-bidir",
    "data-e04-edge-selfloop",
    "data-e04-edge-feedback",
    "data-e04-inspector",
    "data-e04-stats",
    "data-e04-matrix",
    "data-e04-pairs",
    "data-e04-log"
  ]) {
    assert.ok(html.includes(hook), `Gancho DOM ${hook} deve existir`);
  }

  assert.ok(html.includes('viewBox="0 0 960 560"'), 'Palco SVG deve declarar viewBox="0 0 960 560"');
});

test("index.html ativa Etapa 04 preservando portal.css e links existentes", () => {
  const indexHtml = fs.readFileSync(indexHtmlPath, "utf8");
  const expectedPortalHash = sha256LF(portalCssPath);

  assert.ok(indexHtml.includes(`href="doc/css/portal.css?v=${expectedPortalHash}"`), "index.html deve manter hash intacto de portal.css");
  assert.ok(indexHtml.includes('<a href="doc/etapa-04-relacoes.html">Etapa 04</a>'), "Navegação principal deve incluir Etapa 04");
  assert.ok(indexHtml.includes('<a class="atlas-stage atlas-stage-live" href="doc/etapa-04-relacoes.html">'), "Card da Etapa 04 deve estar ativo como link");
  assert.ok(indexHtml.includes('href="doc/etapa-04-relacoes.html#simulador"'), "Lista de links deve incluir acesso ao simulador da Etapa 04");
});
