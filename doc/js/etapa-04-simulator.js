/* ==========================================================================
   Aqua Index — Etapa 04: Simulador Gráfico Interativo de Relações Binárias
   ECAA08 · Matemática Discreta · Grupo 2 · UNIFEI
   ========================================================================== */

const AquaIndexEtapa04 = (() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const SVG_WIDTH = 960;
  const SVG_HEIGHT = 560;
  const NODE_W = 118;
  const NODE_H = 48;
  const NODE_RX = 6;
  const NODE_CLAMP = Object.freeze({
    minX: 72,
    maxX: 888,
    minY: 44,
    maxY: 516,
  });

  function deepFreeze(value) {
    if (!value || typeof value !== "object") {
      return value;
    }
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) {
        deepFreeze(value[i]);
      }
    } else {
      const keys = Object.keys(value);
      for (let i = 0; i < keys.length; i += 1) {
        deepFreeze(value[keys[i]]);
      }
    }
    return Object.freeze(value);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function edgeKey(from, to) {
    return `${from}-->${to}`;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------------------
     1. Categorias de Nós & Catálogo da Planta Aqua Index
     ------------------------------------------------------------------------ */

  const NODE_CATEGORIES = deepFreeze({
    estacao: {
      id: "estacao",
      label: "Estação de Processo",
      short: "EST",
      accent: "#c62f24",
    },
    valvula: {
      id: "valvula",
      label: "Válvula / Atuador",
      short: "VLV",
      accent: "#0369a1",
    },
    tanque: {
      id: "tanque",
      label: "Tanque / Reservatório",
      short: "TNQ",
      accent: "#1f6a52",
    },
    esteira: {
      id: "esteira",
      label: "Esteira / Mesa",
      short: "MES",
      accent: "#8f5d12",
    },
    sensor: {
      id: "sensor",
      label: "Sensor / Instrumento",
      short: "SNS",
      accent: "#6d28d9",
    },
    estado: {
      id: "estado",
      label: "Estado Operacional",
      short: "STA",
      accent: "#475569",
    },
    perfil: {
      id: "perfil",
      label: "Perfil / Controle IHM",
      short: "IHM",
      accent: "#0f766e",
    },
  });

  const PLANT_CATALOG = deepFreeze([
    {
      id: "MAG-100",
      label: "Magazine Copos",
      category: "esteira",
      detail: "Alimentador vertical de copos vazios para a estação E1.",
    },
    {
      id: "E1-DISP",
      label: "E1 · Dispensador",
      category: "estacao",
      detail: "Estação 1: liberação pneumática unitária do copo na mesa.",
    },
    {
      id: "E2-ENV",
      label: "E2 · Envasamento",
      category: "estacao",
      detail: "Estação 2: dosagem volumétrica de 150 mL via DOS-201 e BIC-202.",
    },
    {
      id: "E3-TAMP",
      label: "E3 · Tampagem",
      category: "estacao",
      detail: "Estação 3: manipulador pick-and-place com ventosa VAC-301 e pressostato PIT-301.",
    },
    {
      id: "E4-SEL",
      label: "E4 · Selagem",
      category: "estacao",
      detail: "Estação 4: termosselagem pneumática (≥ 180 °C por 2 s, TIT-401 e XV-401).",
    },
    {
      id: "E5-EJEC",
      label: "E5 · Ejeção",
      category: "estacao",
      detail: "Estação 5: extração do copo selado para a esteira de saída.",
    },
    {
      id: "EST-501",
      label: "Esteira Saída",
      category: "esteira",
      detail: "Transportador de saída para inspeção e embalagem final.",
    },
    {
      id: "TK-101",
      label: "Tanque Principal",
      category: "tanque",
      detail: "Reservatório sanitário principal de água tratada.",
    },
    {
      id: "P-101",
      label: "Bomba Principal",
      category: "valvula",
      detail: "Bomba centrífuga sanitária da linha hidráulica A.",
    },
    {
      id: "P-102",
      label: "Bomba Reserva",
      category: "valvula",
      detail: "Bomba centrífuga redundante da linha hidráulica B.",
    },
    {
      id: "MAN-200",
      label: "Manifold Central",
      category: "valvula",
      detail: "Coletor de convergência das linhas de bombeamento.",
    },
    {
      id: "DOS-201",
      label: "Dosador Pneum.",
      category: "valvula",
      detail: "Cilindro dosador volumétrico acionado por ar comprimido.",
    },
    {
      id: "BIC-202",
      label: "Bico de Envase",
      category: "valvula",
      detail: "Bico anti-gotejamento de descarga na estação E2.",
    },
    {
      id: "FRL-001",
      label: "Conjunto FRL",
      category: "valvula",
      detail: "Unidade de filtro, regulador e lubrificador da linha pneumática.",
    },
    {
      id: "PLC-001",
      label: "CLP Mestre",
      category: "perfil",
      detail: "Controlador lógico programável mestre com supervisão SCADA.",
    },
    {
      id: "MESA-001",
      label: "Mesa Giratória",
      category: "esteira",
      detail: "Mesa indexadora rotativa com 5 estações sincronizadas (E1–E5) e motor M-001.",
    },
    {
      id: "SE-001",
      label: "Encoder Mesa",
      category: "sensor",
      detail: "Encoder de posição da mesa indexadora (SE-001); confirma parada segura antes do ciclo.",
    },
    {
      id: "ZS-102",
      label: "Sensor Copo E1",
      category: "sensor",
      detail: "Sensor capacitivo de presença de copo na Estação 1 (dispensa).",
    },
    {
      id: "XV-101",
      label: "Válv. Cilindro A",
      category: "valvula",
      detail: "Válvula pneumática do retentor de copos na Estação 1.",
    },
    {
      id: "HS-004",
      label: "Botão Emerg.",
      category: "sensor",
      detail: "Botoeira cogumelo de parada de emergência categoria 0.",
    },
    {
      id: "TIT-401",
      label: "Transm. Temp.",
      category: "sensor",
      detail: "Transmissor indicador de temperatura da resistência de selagem (≥ 180 °C).",
    },
    {
      id: "PIT-301",
      label: "Pressost. Vácuo",
      category: "sensor",
      detail: "Pressostato de vácuo da ventosa na E3; confirma captura da tampa antes do giro.",
    },
    {
      id: "S0-IDLE",
      label: "Estado Repouso",
      category: "estado",
      detail: "Estado inicial seguro com atuadores recuados e linha parada.",
    },
    {
      id: "S4-EMG",
      label: "Estado Emerg.",
      category: "estado",
      detail: "Estado de intertravamento crítico com desenergização pneumática.",
    },
  ]);

  /* ------------------------------------------------------------------------
     2. Construção Auxiliar de Fechos para Presets
     ------------------------------------------------------------------------ */

  function buildClosedEdges(nodeIds, baseEdges, { reflexive = true, transitive = true } = {}) {
    const map = new Map();
    for (let i = 0; i < baseEdges.length; i += 1) {
      const e = baseEdges[i];
      map.set(edgeKey(e.from, e.to), {
        from: e.from,
        to: e.to,
        label: e.label || "",
      });
    }
    if (reflexive) {
      for (let i = 0; i < nodeIds.length; i += 1) {
        const id = nodeIds[i];
        const k = edgeKey(id, id);
        if (!map.has(k)) {
          map.set(k, { from: id, to: id, label: "reflexivo" });
        }
      }
    }
    if (transitive) {
      const n = nodeIds.length;
      const idx = new Map(nodeIds.map((id, i) => [id, i]));
      const reach = Array.from({ length: n }, () => Array(n).fill(false));
      map.forEach((e) => {
        const u = idx.get(e.from);
        const v = idx.get(e.to);
        if (u !== undefined && v !== undefined) {
          reach[u][v] = true;
        }
      });
      for (let k = 0; k < n; k += 1) {
        for (let i = 0; i < n; i += 1) {
          if (!reach[i][k]) continue;
          for (let j = 0; j < n; j += 1) {
            if (reach[k][j]) {
              reach[i][j] = true;
            }
          }
        }
      }
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          if (!reach[i][j]) continue;
          const u = nodeIds[i];
          const v = nodeIds[j];
          const k = edgeKey(u, v);
          if (!map.has(k)) {
            map.set(k, {
              from: u,
              to: v,
              label: u === v ? "reflexivo" : "precede",
            });
          }
        }
      }
    }
    return Array.from(map.values());
  }

  /* ------------------------------------------------------------------------
     3. Presets Oficiais (EXATAMENTE 6 chaves)
     ------------------------------------------------------------------------ */

  const estacoesNodes = [
    {
      id: "E1-DISP",
      label: "E1 · Dispensador",
      category: "estacao",
      detail: "Início do ciclo: dispensa o copo na mesa giratória.",
      x: 96,
      y: 372,
    },
    {
      id: "E2-ENV",
      label: "E2 · Envasamento",
      category: "estacao",
      detail: "Enchimento volumétrico de 150 mL após o posicionamento do copo.",
      x: 234,
      y: 230,
    },
    {
      id: "E3-TAMP",
      label: "E3 · Tampagem",
      category: "estacao",
      detail: "Colocação da tampa laminada sobre o copo envasado.",
      x: 386,
      y: 140,
    },
    {
      id: "E4-SEL",
      label: "E4 · Selagem",
      category: "estacao",
      detail: "Termosselagem hermética (≥ 180 °C, 2 s) após a tampagem.",
      x: 574,
      y: 140,
    },
    {
      id: "E5-EJEC",
      label: "E5 · Ejeção",
      category: "estacao",
      detail: "Extração do copo pronto da mesa indexadora.",
      x: 726,
      y: 230,
    },
    {
      id: "EST-501",
      label: "Esteira Saída",
      category: "esteira",
      detail: "Destino final da linha de produção (M-002).",
      x: 864,
      y: 372,
    },
  ];

  const hidraulicaNodes = [
    {
      id: "TK-101",
      label: "Tanque Principal",
      category: "tanque",
      detail: "Origem única de água tratada da rede hidráulica.",
      x: 116,
      y: 280,
    },
    {
      id: "P-101",
      label: "Bomba Principal",
      category: "valvula",
      detail: "Ramo hidráulico paralelo A (incomparável com P-102).",
      x: 298,
      y: 148,
    },
    {
      id: "P-102",
      label: "Bomba Reserva",
      category: "valvula",
      detail: "Ramo hidráulico paralelo B (incomparável com P-101).",
      x: 298,
      y: 412,
    },
    {
      id: "MAN-200",
      label: "Manifold Central",
      category: "valvula",
      detail: "Ponto de junção das bombas P-101 e P-102.",
      x: 486,
      y: 280,
    },
    {
      id: "DOS-201",
      label: "Dosador Pneum.",
      category: "valvula",
      detail: "Dosagem volumétrica a jusante do manifold.",
      x: 672,
      y: 214,
    },
    {
      id: "BIC-202",
      label: "Bico de Envase",
      category: "valvula",
      detail: "Ponto final de descarga no copo.",
      x: 844,
      y: 312,
    },
  ];

  const fluxoDiretoNodes = [
    {
      id: "MAG-100",
      label: "Magazine Copos",
      category: "esteira",
      detail: "Estoque inicial de copos vazios.",
      x: 132,
      y: 178,
    },
    {
      id: "E1-DISP",
      label: "E1 · Dispensador",
      category: "estacao",
      detail: "Liberação unitária de copo.",
      x: 364,
      y: 178,
    },
    {
      id: "E2-ENV",
      label: "E2 · Envasamento",
      category: "estacao",
      detail: "Dosagem de água potável.",
      x: 596,
      y: 178,
    },
    {
      id: "E3-TAMP",
      label: "E3 · Tampagem",
      category: "estacao",
      detail: "Posicionamento do selo.",
      x: 828,
      y: 178,
    },
    {
      id: "E4-SEL",
      label: "E4 · Selagem",
      category: "estacao",
      detail: "Termosselagem pneumática.",
      x: 712,
      y: 390,
    },
    {
      id: "E5-EJEC",
      label: "E5 · Ejeção",
      category: "estacao",
      detail: "Extração do copo selado.",
      x: 480,
      y: 390,
    },
    {
      id: "EST-501",
      label: "Esteira Saída",
      category: "esteira",
      detail: "Expedição final da linha.",
      x: 248,
      y: 390,
    },
  ];

  const scadaNodes = [
    {
      id: "PLC-001",
      label: "CLP Mestre",
      category: "perfil",
      detail: "Nó central de comando e telemetria bidirecional.",
      x: 480,
      y: 280,
    },
    {
      id: "E1-DISP",
      label: "E1 · Dispensador",
      category: "estacao",
      detail: "Troca comandos e sinais com PLC-001.",
      x: 480,
      y: 92,
    },
    {
      id: "E2-ENV",
      label: "E2 · Envasamento",
      category: "estacao",
      detail: "Troca comandos e sinais com PLC-001.",
      x: 774,
      y: 196,
    },
    {
      id: "E3-TAMP",
      label: "E3 · Tampagem",
      category: "estacao",
      detail: "Troca comandos e sinais com PLC-001.",
      x: 696,
      y: 446,
    },
    {
      id: "E4-SEL",
      label: "E4 · Selagem",
      category: "estacao",
      detail: "Troca comandos e sinais com PLC-001.",
      x: 264,
      y: 446,
    },
    {
      id: "E5-EJEC",
      label: "E5 · Ejeção",
      category: "estacao",
      detail: "Troca comandos e sinais com PLC-001.",
      x: 186,
      y: 196,
    },
  ];

  const ihmNodes = [
    {
      id: "OP-IHM",
      label: "Operador IHM",
      category: "perfil",
      detail: "Nível base: partida, parada e monitoramento de rotina.",
      x: 480,
      y: 454,
    },
    {
      id: "MAN-PNE",
      label: "Manut. Pneum.",
      category: "perfil",
      detail: "Acesso a testes manuais de válvulas e calibração pneumática.",
      x: 262,
      y: 280,
    },
    {
      id: "SUP-QUA",
      label: "Superv. Qualid.",
      category: "perfil",
      detail: "Acesso a receitas de volume, temperatura e auditoria de lotes.",
      x: 698,
      y: 280,
    },
    {
      id: "ENG-AUT",
      label: "Eng. Automação",
      category: "perfil",
      detail: "Nível máximo: herda privilégios de operação, manutenção e qualidade.",
      x: 480,
      y: 106,
    },
  ];

  const PRESETS = deepFreeze({
    "estacoes-ordem-total": {
      id: "estacoes-ordem-total",
      title: "Fluxo das Estações (Ordem Total)",
      shortTitle: "Estações · Ordem Total",
      description:
        "Relação de precedência produtiva E1-DISP ≤ E2-ENV ≤ E3-TAMP ≤ E4-SEL ≤ E5-EJEC ≤ EST-501 com fecho reflexivo e transitivo. Todos os pares são comparáveis (cadeia linear).",
      nodes: estacoesNodes,
      edges: buildClosedEdges(
        estacoesNodes.map((n) => n.id),
        [
          { from: "E1-DISP", to: "E2-ENV", label: "mesa 60°" },
          { from: "E2-ENV", to: "E3-TAMP", label: "mesa 120°" },
          { from: "E3-TAMP", to: "E4-SEL", label: "mesa 180°" },
          { from: "E4-SEL", to: "E5-EJEC", label: "mesa 240°" },
          { from: "E5-EJEC", to: "EST-501", label: "ejeção" },
        ],
        { reflexive: true, transitive: true }
      ),
    },
    "hidraulica-ordem-parcial": {
      id: "hidraulica-ordem-parcial",
      title: "Rede Hidráulica Paralela (Ordem Parcial)",
      shortTitle: "Hidráulica · Ordem Parcial",
      description:
        "Fluxo de água do tanque TK-101 ao bico BIC-202 com redundância de bombas (P-101 e P-102 em paralelo). É Ordem Parcial (Poset), mas não Total porque P-101 e P-102 são incomparáveis.",
      nodes: hidraulicaNodes,
      edges: buildClosedEdges(
        hidraulicaNodes.map((n) => n.id),
        [
          { from: "TK-101", to: "P-101", label: "sucção A" },
          { from: "TK-101", to: "P-102", label: "sucção B" },
          { from: "P-101", to: "MAN-200", label: "recalque A" },
          { from: "P-102", to: "MAN-200", label: "recalque B" },
          { from: "MAN-200", to: "DOS-201", label: "alimentação" },
          { from: "DOS-201", to: "BIC-202", label: "descarga" },
        ],
        { reflexive: true, transitive: true }
      ),
    },
    "fluxo-direto-mesa": {
      id: "fluxo-direto-mesa",
      title: "Fluxo Direto da Mesa (Sem Fecho)",
      shortTitle: "Fluxo Direto · Sem Fecho",
      description:
        "Apenas as transições físicas imediatas de MAG-100 até EST-501, sem auto-laços e sem atalhos transitivos. Útil para testar contraexemplos e aplicar os fechos reflexivo e transitivo.",
      nodes: fluxoDiretoNodes,
      edges: [
        { from: "MAG-100", to: "E1-DISP", label: "alimenta" },
        { from: "E1-DISP", to: "E2-ENV", label: "indexa" },
        { from: "E2-ENV", to: "E3-TAMP", label: "indexa" },
        { from: "E3-TAMP", to: "E4-SEL", label: "indexa" },
        { from: "E4-SEL", to: "E5-EJEC", label: "indexa" },
        { from: "E5-EJEC", to: "EST-501", label: "ejeta" },
      ],
    },
    "scada-bidirecional": {
      id: "scada-bidirecional",
      title: "Comunicação SCADA ↔ Estações (Simétrica)",
      shortTitle: "SCADA ↔ · Simétrica",
      description:
        "Topologia estrela de telemetria bidirecional entre o CLP mestre PLC-001 e as cinco estações, com autodiagnóstico reflexivo em cada nó. É reflexiva e simétrica, mas não antissimétrica nem transitiva.",
      nodes: scadaNodes,
      edges: [
        { from: "PLC-001", to: "PLC-001", label: "autodiag" },
        { from: "E1-DISP", to: "E1-DISP", label: "autodiag" },
        { from: "E2-ENV", to: "E2-ENV", label: "autodiag" },
        { from: "E3-TAMP", to: "E3-TAMP", label: "autodiag" },
        { from: "E4-SEL", to: "E4-SEL", label: "autodiag" },
        { from: "E5-EJEC", to: "E5-EJEC", label: "autodiag" },
        { from: "PLC-001", to: "E1-DISP", label: "cmd" },
        { from: "E1-DISP", to: "PLC-001", label: "status" },
        { from: "PLC-001", to: "E2-ENV", label: "cmd" },
        { from: "E2-ENV", to: "PLC-001", label: "status" },
        { from: "PLC-001", to: "E3-TAMP", label: "cmd" },
        { from: "E3-TAMP", to: "PLC-001", label: "status" },
        { from: "PLC-001", to: "E4-SEL", label: "cmd" },
        { from: "E4-SEL", to: "PLC-001", label: "status" },
        { from: "PLC-001", to: "E5-EJEC", label: "cmd" },
        { from: "E5-EJEC", to: "PLC-001", label: "status" },
      ],
    },
    "hierarquia-ihm": {
      id: "hierarquia-ihm",
      title: "Hierarquia de Permissões IHM (Poset / Hasse)",
      shortTitle: "Permissões IHM · Hasse",
      description:
        "Herança de privilégios no painel IHM: Operador ≤ Manutenção ≤ Engenharia e Operador ≤ Qualidade ≤ Engenharia. Forma um reticulado (Ordem Parcial) com MAN-PNE e SUP-QUA incomparáveis.",
      nodes: ihmNodes,
      edges: buildClosedEdges(
        ihmNodes.map((n) => n.id),
        [
          { from: "OP-IHM", to: "MAN-PNE", label: "herda" },
          { from: "OP-IHM", to: "SUP-QUA", label: "herda" },
          { from: "MAN-PNE", to: "ENG-AUT", label: "herda" },
          { from: "SUP-QUA", to: "ENG-AUT", label: "herda" },
        ],
        { reflexive: true, transitive: true }
      ),
    },
    vazio: {
      id: "vazio",
      title: "Grafo em Branco (Construção Livre)",
      shortTitle: "Grafo Livre",
      description:
        "Bancada limpa sem vértices nem arestas para construir sua própria relação da envasadora do zero e acompanhar cada propriedade em tempo real.",
      nodes: [],
      edges: [],
    },
  });

  /* ------------------------------------------------------------------------
     4. Motor Matemático Puro: analyzeRelation(nodes, edges)
     ------------------------------------------------------------------------ */

  function analyzeRelation(nodesInput, edgesInput) {
    const nodes = Array.isArray(nodesInput) ? nodesInput : [];
    const rawEdges = Array.isArray(edgesInput) ? edgesInput : [];

    const nodeIds = [];
    const nodeSet = new Set();
    for (let i = 0; i < nodes.length; i += 1) {
      const id = nodes[i] && nodes[i].id;
      if (id && !nodeSet.has(id)) {
        nodeSet.add(id);
        nodeIds.push(id);
      }
    }

    const edgeMap = new Map();
    for (let i = 0; i < rawEdges.length; i += 1) {
      const e = rawEdges[i];
      if (!e || !nodeSet.has(e.from) || !nodeSet.has(e.to)) continue;
      const k = edgeKey(e.from, e.to);
      if (!edgeMap.has(k)) {
        edgeMap.set(k, {
          from: e.from,
          to: e.to,
          label: typeof e.label === "string" ? e.label : "",
        });
      }
    }

    const edges = Array.from(edgeMap.values());
    const hasEdge = (u, v) => edgeMap.has(edgeKey(u, v));

    const nodeCount = nodeIds.length;
    const edgeCount = edges.length;

    let selfLoopCount = 0;
    const bidirPairs = [];
    const bidirSeen = new Set();

    for (let i = 0; i < edges.length; i += 1) {
      const { from, to } = edges[i];
      if (from === to) {
        selfLoopCount += 1;
      } else if (hasEdge(to, from)) {
        const a = from < to ? from : to;
        const b = from < to ? to : from;
        const pk = `${a}||${b}`;
        if (!bidirSeen.has(pk)) {
          bidirSeen.add(pk);
          bidirPairs.push({ a, b });
        }
      }
    }

    const bidirectionalPairCount = bidirPairs.length;

    // 1. Reflexiva: ∀x ∈ V, (x, x) ∈ R
    const reflexiveMissing = [];
    for (let i = 0; i < nodeIds.length; i += 1) {
      const id = nodeIds[i];
      if (!hasEdge(id, id)) {
        reflexiveMissing.push(id);
      }
    }
    const reflexive = {
      valid: reflexiveMissing.length === 0,
      missing: reflexiveMissing,
      counterexamples: reflexiveMissing.map((id) => ({ node: id })),
      detail:
        nodeCount === 0
          ? "Conjunto vazio (vacuosamente verdadeira)."
          : reflexiveMissing.length === 0
          ? `Todos os ${nodeCount} vértices possuem auto-laço (x, x).`
          : `Falta auto-laço em: ${reflexiveMissing.slice(0, 4).join(", ")}${
              reflexiveMissing.length > 4 ? ` (+${reflexiveMissing.length - 4})` : ""
            }.`,
    };

    // 2. Simétrica: ∀(x, y) ∈ R, (y, x) ∈ R
    const symmetricCounterexamples = [];
    for (let i = 0; i < edges.length; i += 1) {
      const { from, to } = edges[i];
      if (from !== to && !hasEdge(to, from)) {
        symmetricCounterexamples.push({ from, to });
      }
    }
    const symmetric = {
      valid: symmetricCounterexamples.length === 0,
      counterexamples: symmetricCounterexamples,
      detail:
        nodeCount === 0
          ? "Conjunto vazio (vacuosamente verdadeira)."
          : symmetricCounterexamples.length === 0
          ? "Toda aresta (x, y) possui recíproca (y, x)."
          : `Sem recíproca: (${symmetricCounterexamples[0].from}, ${symmetricCounterexamples[0].to})${
              symmetricCounterexamples.length > 1
                ? ` e +${symmetricCounterexamples.length - 1}`
                : ""
            }.`,
    };

    // 3. Antissimétrica: ∀x ≠ y, ¬((x, y) ∈ R ∧ (y, x) ∈ R)
    // Auto-laços (x, x) SÃO PERMITIDOS.
    const antisymmetricCounterexamples = bidirPairs.slice();
    const antisymmetric = {
      valid: antisymmetricCounterexamples.length === 0,
      counterexamples: antisymmetricCounterexamples,
      detail:
        nodeCount === 0
          ? "Conjunto vazio (vacuosamente verdadeira)."
          : antisymmetricCounterexamples.length === 0
          ? "Nenhum par distinto x ≠ y possui ida e volta simultâneas."
          : `Par bidirecional: ${antisymmetricCounterexamples[0].a} ↔ ${antisymmetricCounterexamples[0].b}${
              antisymmetricCounterexamples.length > 1
                ? ` (+${antisymmetricCounterexamples.length - 1})`
                : ""
            }.`,
    };

    // 4. Transitiva: ∀x, y, z ∈ V, (x, y) ∈ R ∧ (y, z) ∈ R ⇒ (x, z) ∈ R (INCLUINDO x === z!)
    const outAdj = new Map(nodeIds.map((id) => [id, []]));
    for (let i = 0; i < edges.length; i += 1) {
      outAdj.get(edges[i].from).push(edges[i].to);
    }

    const transitiveCounterexamples = [];
    const transSeen = new Set();
    for (let i = 0; i < edges.length; i += 1) {
      const x = edges[i].from;
      const y = edges[i].to;
      if (x === y) continue;
      const nextList = outAdj.get(y) || [];
      for (let j = 0; j < nextList.length; j += 1) {
        const z = nextList[j];
        if (y === z) continue;
        if (!hasEdge(x, z)) {
          const tk = `${x}|${y}|${z}`;
          if (!transSeen.has(tk)) {
            transSeen.add(tk);
            transitiveCounterexamples.push({ from: x, via: y, to: z });
          }
        }
      }
    }
    const transitive = {
      valid: transitiveCounterexamples.length === 0,
      counterexamples: transitiveCounterexamples,
      detail:
        nodeCount === 0
          ? "Conjunto vazio (vacuosamente verdadeira)."
          : transitiveCounterexamples.length === 0
          ? "Todo caminho x → y → z possui atalho direto (x, z)."
          : `Falta (${transitiveCounterexamples[0].from}, ${transitiveCounterexamples[0].to}) via ${transitiveCounterexamples[0].via}${
              transitiveCounterexamples.length > 1
                ? ` (+${transitiveCounterexamples.length - 1})`
                : ""
            }.`,
    };

    // 5. Comparabilidade Total: ∀x ≠ y, (x, y) ∈ R ∨ (y, x) ∈ R
    const incomparablePairs = [];
    for (let i = 0; i < nodeIds.length; i += 1) {
      for (let j = i + 1; j < nodeIds.length; j += 1) {
        const a = nodeIds[i];
        const b = nodeIds[j];
        if (!hasEdge(a, b) && !hasEdge(b, a)) {
          incomparablePairs.push({ a, b });
        }
      }
    }
    const totalComparable = {
      valid: incomparablePairs.length === 0,
      incomparablePairs,
    };

    // 6. Ordem Parcial (Poset)
    const partialReasons = [];
    if (nodeCount === 0) {
      partialReasons.push("Adicione ao menos 1 vértice para classificar ordens.");
    } else {
      if (!reflexive.valid) partialReasons.push("Falta reflexividade.");
      if (!antisymmetric.valid) partialReasons.push("Falta antissimetria.");
      if (!transitive.valid) partialReasons.push("Falta transitividade.");
    }
    const partialOrder = {
      valid: nodeCount > 0 && reflexive.valid && antisymmetric.valid && transitive.valid,
      reasons: partialReasons,
      detail:
        nodeCount === 0
          ? "Adicione ao menos 1 vértice para classificar ordens."
          : partialReasons.length === 0
          ? "Reflexiva, antissimétrica e transitiva (Poset válido)."
          : partialReasons.join(" "),
    };

    // 7. Ordem Total (Cadeia)
    const totalReasons = [];
    if (nodeCount === 0) {
      totalReasons.push("Adicione ao menos 1 vértice para classificar ordens.");
    } else {
      if (!partialOrder.valid) {
        totalReasons.push("Não configura Ordem Parcial.");
      }
      if (!totalComparable.valid) {
        totalReasons.push(
          `Incomparáveis: ${incomparablePairs[0].a} e ${incomparablePairs[0].b}${
            incomparablePairs.length > 1 ? ` (+${incomparablePairs.length - 1})` : ""
          }.`
        );
      }
    }
    const totalOrder = {
      valid: partialOrder.valid && totalComparable.valid,
      reasons: totalReasons,
      incomparablePairs,
      detail:
        nodeCount === 0
          ? "Adicione ao menos 1 vértice para classificar ordens."
          : totalReasons.length === 0
          ? "Ordem Parcial em que todos os pares são comparáveis (cadeia)."
          : totalReasons.join(" "),
    };

    // 8. Relação de Equivalência (Bônus)
    const equivalenceValid =
      nodeCount > 0 && reflexive.valid && symmetric.valid && transitive.valid;
    const equivalenceClasses = [];
    if (equivalenceValid) {
      const visited = new Set();
      for (let i = 0; i < nodeIds.length; i += 1) {
        const id = nodeIds[i];
        if (visited.has(id)) continue;
        const cls = [];
        for (let j = 0; j < nodeIds.length; j += 1) {
          const other = nodeIds[j];
          if (hasEdge(id, other)) {
            visited.add(other);
            cls.push(other);
          }
        }
        equivalenceClasses.push(cls);
      }
    }
    const equivalence = {
      valid: equivalenceValid,
      classes: equivalenceClasses,
      detail:
        nodeCount === 0
          ? "Adicione ao menos 1 vértice para classificar equivalência."
          : equivalenceValid
          ? `Particiona V em ${equivalenceClasses.length} classe(s) de equivalência.`
          : "Requer reflexiva, simétrica e transitiva simultaneamente.",
    };

    // 9. Classificação geral
    let classification;
    if (nodeCount === 0) {
      classification = {
        code: "empty",
        label: "Grafo vazio",
        summary: "Adicione ao menos 1 vértice para avaliar propriedades e classificar ordens.",
      };
    } else if (totalOrder.valid && equivalence.valid) {
      classification = {
        code: "total-order",
        label: "Ordem Total (e Equivalência)",
        summary:
          "Conjunto unitário com auto-laço: satisfaz simultaneamente Ordem Total, Ordem Parcial e Equivalência.",
      };
    } else if (totalOrder.valid) {
      classification = {
        code: "total-order",
        label: "Ordem Total (Cadeia)",
        summary:
          "Reflexiva, antissimétrica, transitiva e totalmente comparável: define uma sequência linear completa na planta.",
      };
    } else if (partialOrder.valid) {
      classification = {
        code: "partial-order",
        label: "Ordem Parcial (Poset)",
        summary: `Reflexiva, antissimétrica e transitiva, com ${incomparablePairs.length} par(es) incomparável(is) em ramos paralelos.`,
      };
    } else if (equivalence.valid) {
      classification = {
        code: "equivalence",
        label: "Relação de Equivalência",
        summary: `Reflexiva, simétrica e transitiva, particionando os vértices em ${equivalenceClasses.length} classe(s) disjuntas.`,
      };
    } else {
      const satisfied = [];
      if (reflexive.valid) satisfied.push("reflexiva");
      if (symmetric.valid) satisfied.push("simétrica");
      if (antisymmetric.valid) satisfied.push("antissimétrica");
      if (transitive.valid) satisfied.push("transitiva");
      classification = {
        code: "general",
        label: "Relação Geral",
        summary:
          satisfied.length > 0
            ? `Satisfaz ${satisfied.join(", ")}, mas ainda não forma Ordem Parcial nem Equivalência.`
            : "Não satisfaz nenhuma das 4 propriedades estruturais no estado atual.",
      };
    }

    // 10. Elementos Minimais, Maximais & Redução de Hasse (quando Poset)
    const minimalElements = [];
    const maximalElements = [];
    const hasseEdges = [];

    if (partialOrder.valid) {
      for (let i = 0; i < nodeIds.length; i += 1) {
        const x = nodeIds[i];
        let hasPred = false;
        let hasSucc = false;
        for (let j = 0; j < nodeIds.length; j += 1) {
          if (i === j) continue;
          const y = nodeIds[j];
          if (hasEdge(y, x)) hasPred = true;
          if (hasEdge(x, y)) hasSucc = true;
        }
        if (!hasPred) minimalElements.push(x);
        if (!hasSucc) maximalElements.push(x);
      }

      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        if (e.from === e.to) continue;
        let redundant = false;
        for (let k = 0; k < nodeIds.length; k += 1) {
          const mid = nodeIds[k];
          if (mid === e.from || mid === e.to) continue;
          if (hasEdge(e.from, mid) && hasEdge(mid, e.to)) {
            redundant = true;
            break;
          }
        }
        if (!redundant) {
          hasseEdges.push({ from: e.from, to: e.to, label: e.label });
        }
      }
    }

    // 11. Matriz booleana M_R
    const cells = nodeIds.map((r) => nodeIds.map((c) => (hasEdge(r, c) ? 1 : 0)));
    const matrix = {
      ids: nodeIds.slice(),
      cells,
    };

    // 12. Pares ordenados
    const orderedPairs = edges.map((e) => ({
      from: e.from,
      to: e.to,
      label: e.label,
      isSelfLoop: e.from === e.to,
      isBidirectional: e.from !== e.to && hasEdge(e.to, e.from),
    }));

    return {
      nodeCount,
      edgeCount,
      selfLoopCount,
      bidirectionalPairCount,
      reflexive,
      symmetric,
      antisymmetric,
      transitive,
      totalComparable,
      incomparablePairs,
      partialOrder,
      totalOrder,
      equivalence,
      classification,
      minimalElements,
      maximalElements,
      hasseEdges,
      matrix,
      orderedPairs,
    };
  }

  /* ------------------------------------------------------------------------
     5. Funções Puras de Manipulação de Estado (Imutáveis)
     ------------------------------------------------------------------------ */

  function cloneState(state) {
    return {
      presetId: state.presetId || "vazio",
      title: state.title || "",
      description: state.description || "",
      nodes: (state.nodes || []).map((n) => ({
        id: n.id,
        label: n.label,
        category: n.category || "estacao",
        detail: n.detail || "",
        x: Number(n.x),
        y: Number(n.y),
      })),
      edges: (state.edges || []).map((e) => ({
        from: e.from,
        to: e.to,
        label: e.label || "",
      })),
    };
  }

  function createStateFromPreset(presetId) {
    const preset = PRESETS[presetId] || PRESETS["estacoes-ordem-total"];
    return cloneState({
      presetId: preset.id,
      title: preset.title,
      description: preset.description,
      nodes: preset.nodes,
      edges: preset.edges,
    });
  }

  function findFreePosition(nodes) {
    const candidates = [
      [480, 280],
      [260, 180],
      [700, 180],
      [260, 380],
      [700, 380],
      [480, 130],
      [480, 430],
      [150, 280],
      [810, 280],
      [170, 115],
      [790, 115],
      [170, 445],
      [790, 445],
      [370, 280],
      [590, 280],
    ];
    for (let i = 0; i < candidates.length; i += 1) {
      const [cx, cy] = candidates[i];
      const collides = nodes.some(
        (n) => Math.abs(n.x - cx) < NODE_W + 18 && Math.abs(n.y - cy) < NODE_H + 22
      );
      if (!collides) {
        return { x: cx, y: cy };
      }
    }
    const angle = (nodes.length * 137.5 * Math.PI) / 180;
    const rx = 280;
    const ry = 175;
    return {
      x: Math.round(clamp(SVG_WIDTH / 2 + Math.cos(angle) * rx, NODE_CLAMP.minX, NODE_CLAMP.maxX)),
      y: Math.round(clamp(SVG_HEIGHT / 2 + Math.sin(angle) * ry, NODE_CLAMP.minY, NODE_CLAMP.maxY)),
    };
  }

  function addNode(state, spec) {
    const input = spec || {};
    const rawId = typeof input.id === "string" ? input.id.trim() : "";
    const normalizedId = rawId.replace(/\s+/g, "-").toUpperCase();
    if (!normalizedId) {
      return { ok: false, state, node: null, error: "Informe um identificador válido para o vértice." };
    }
    if ((state.nodes || []).some((n) => n.id === normalizedId)) {
      return {
        ok: false,
        state,
        node: null,
        error: `Já existe um vértice com o código "${normalizedId}".`,
      };
    }

    const category = NODE_CATEGORIES[input.category] ? input.category : "estacao";
    const label =
      typeof input.label === "string" && input.label.trim()
        ? input.label.trim()
        : normalizedId;
    const detail =
      typeof input.detail === "string" && input.detail.trim()
        ? input.detail.trim()
        : `${NODE_CATEGORIES[category].label} adicionada dinamicamente.`;

    let x = Number(input.x);
    let y = Number(input.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      const pos = findFreePosition(state.nodes || []);
      x = pos.x;
      y = pos.y;
    } else {
      x = Math.round(clamp(x, NODE_CLAMP.minX, NODE_CLAMP.maxX));
      y = Math.round(clamp(y, NODE_CLAMP.minY, NODE_CLAMP.maxY));
    }

    const node = { id: normalizedId, label, category, detail, x, y };
    const nextState = cloneState(state);
    nextState.nodes.push(node);

    return { ok: true, state: nextState, node, error: null };
  }

  function removeNode(state, nodeId) {
    const exists = (state.nodes || []).some((n) => n.id === nodeId);
    if (!exists) {
      return { ok: false, state, removedEdges: 0, error: `Vértice "${nodeId}" não encontrado.` };
    }
    const nextState = cloneState(state);
    const beforeEdges = nextState.edges.length;
    nextState.nodes = nextState.nodes.filter((n) => n.id !== nodeId);
    nextState.edges = nextState.edges.filter((e) => e.from !== nodeId && e.to !== nodeId);
    return {
      ok: true,
      state: nextState,
      removedEdges: beforeEdges - nextState.edges.length,
      error: null,
    };
  }

  function addEdge(state, spec) {
    const input = spec || {};
    const from = typeof input.from === "string" ? input.from.trim() : "";
    const to = typeof input.to === "string" ? input.to.trim() : "";
    const label = typeof input.label === "string" ? input.label.trim() : "";
    const bidirectional = Boolean(input.bidirectional);

    const nodeSet = new Set((state.nodes || []).map((n) => n.id));
    if (!nodeSet.has(from) || !nodeSet.has(to)) {
      return {
        ok: false,
        state,
        added: [],
        error: "Selecione vértices de origem e destino existentes.",
      };
    }

    const existing = new Set((state.edges || []).map((e) => edgeKey(e.from, e.to)));
    const targets = [{ from, to, label: label || (from === to ? "reflexivo" : "") }];
    if (bidirectional && from !== to) {
      targets.push({ from: to, to: from, label: label || "" });
    }

    const toAdd = targets.filter((t) => !existing.has(edgeKey(t.from, t.to)));
    if (toAdd.length === 0) {
      return {
        ok: false,
        state,
        added: [],
        error:
          from === to
            ? `O auto-laço (${from}, ${from}) já existe.`
            : `A conexão (${from}, ${to})${bidirectional ? " / recíproca" : ""} já existe.`,
      };
    }

    const nextState = cloneState(state);
    for (let i = 0; i < toAdd.length; i += 1) {
      nextState.edges.push(toAdd[i]);
    }
    return { ok: true, state: nextState, added: toAdd, error: null };
  }

  function removeEdge(state, from, to) {
    const k = edgeKey(from, to);
    const exists = (state.edges || []).some((e) => edgeKey(e.from, e.to) === k);
    if (!exists) {
      return { ok: false, state, error: `Aresta (${from}, ${to}) não encontrada.` };
    }
    const nextState = cloneState(state);
    nextState.edges = nextState.edges.filter((e) => edgeKey(e.from, e.to) !== k);
    return { ok: true, state: nextState, error: null };
  }

  function toggleEdge(state, from, to, defaultLabel) {
    const k = edgeKey(from, to);
    const exists = (state.edges || []).some((e) => edgeKey(e.from, e.to) === k);
    if (exists) {
      const res = removeEdge(state, from, to);
      return { ok: res.ok, state: res.state, action: "removed", error: res.error };
    }
    const res = addEdge(state, {
      from,
      to,
      label: defaultLabel !== undefined ? defaultLabel : from === to ? "reflexivo" : "",
      bidirectional: false,
    });
    return { ok: res.ok, state: res.state, action: "added", error: res.error };
  }

  function applyReflexiveClosure(state) {
    const nextState = cloneState(state);
    const existing = new Set(nextState.edges.map((e) => edgeKey(e.from, e.to)));
    let addedCount = 0;
    for (let i = 0; i < nextState.nodes.length; i += 1) {
      const id = nextState.nodes[i].id;
      const k = edgeKey(id, id);
      if (!existing.has(k)) {
        existing.add(k);
        nextState.edges.push({ from: id, to: id, label: "reflexivo" });
        addedCount += 1;
      }
    }
    return { ok: true, state: nextState, addedCount };
  }

  function applySymmetricClosure(state) {
    const nextState = cloneState(state);
    const existing = new Set(nextState.edges.map((e) => edgeKey(e.from, e.to)));
    const snapshot = nextState.edges.slice();
    let addedCount = 0;
    for (let i = 0; i < snapshot.length; i += 1) {
      const e = snapshot[i];
      if (e.from === e.to) continue;
      const rev = edgeKey(e.to, e.from);
      if (!existing.has(rev)) {
        existing.add(rev);
        nextState.edges.push({
          from: e.to,
          to: e.from,
          label: e.label || "simétrico",
        });
        addedCount += 1;
      }
    }
    return { ok: true, state: nextState, addedCount };
  }

  function applyTransitiveClosure(state) {
    const nextState = cloneState(state);
    const ids = nextState.nodes.map((n) => n.id);
    const n = ids.length;
    const idx = new Map(ids.map((id, i) => [id, i]));
    const reach = Array.from({ length: n }, () => Array(n).fill(false));
    const existing = new Set();

    for (let i = 0; i < nextState.edges.length; i += 1) {
      const e = nextState.edges[i];
      const u = idx.get(e.from);
      const v = idx.get(e.to);
      if (u !== undefined && v !== undefined) {
        reach[u][v] = true;
        existing.add(edgeKey(e.from, e.to));
      }
    }

    for (let k = 0; k < n; k += 1) {
      for (let i = 0; i < n; i += 1) {
        if (!reach[i][k]) continue;
        for (let j = 0; j < n; j += 1) {
          if (reach[k][j]) {
            reach[i][j] = true;
          }
        }
      }
    }

    let addedCount = 0;
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        if (!reach[i][j]) continue;
        const from = ids[i];
        const to = ids[j];
        const k = edgeKey(from, to);
        if (!existing.has(k)) {
          existing.add(k);
          nextState.edges.push({
            from,
            to,
            label: from === to ? "reflexivo" : "transitivo",
          });
          addedCount += 1;
        }
      }
    }
    return { ok: true, state: nextState, addedCount };
  }

  function autoLayoutNodes(state) {
    const nextState = cloneState(state);
    const nodes = nextState.nodes;
    const n = nodes.length;
    if (n === 0) return nextState;
    if (n === 1) {
      nodes[0].x = Math.round(SVG_WIDTH / 2);
      nodes[0].y = Math.round(SVG_HEIGHT / 2);
      return nextState;
    }

    const ids = nodes.map((node) => node.id);
    const idToNode = new Map(nodes.map((node) => [node.id, node]));
    const nonLoopEdges = nextState.edges.filter((e) => e.from !== e.to);

    // Verifica se é DAG (sem ciclos de tamanho >= 2) via Kahn
    const inDeg = new Map(ids.map((id) => [id, 0]));
    const adj = new Map(ids.map((id) => [id, []]));
    for (let i = 0; i < nonLoopEdges.length; i += 1) {
      const e = nonLoopEdges[i];
      if (!adj.has(e.from) || !inDeg.has(e.to)) continue;
      adj.get(e.from).push(e.to);
      inDeg.set(e.to, inDeg.get(e.to) + 1);
    }

    const queue = [];
    const layer = new Map();
    ids.forEach((id) => {
      if (inDeg.get(id) === 0) {
        queue.push(id);
        layer.set(id, 0);
      }
    });

    const topo = [];
    while (queue.length > 0) {
      const u = queue.shift();
      topo.push(u);
      const nexts = adj.get(u) || [];
      for (let i = 0; i < nexts.length; i += 1) {
        const v = nexts[i];
        const cand = (layer.get(u) || 0) + 1;
        if (cand > (layer.get(v) || 0)) {
          layer.set(v, cand);
        }
        inDeg.set(v, inDeg.get(v) - 1);
        if (inDeg.get(v) === 0) {
          queue.push(v);
        }
      }
    }

    const isDag = topo.length === n && nonLoopEdges.length > 0;

    if (isDag) {
      const groups = new Map();
      let maxLayer = 0;
      topo.forEach((id) => {
        const l = layer.get(id) || 0;
        if (l > maxLayer) maxLayer = l;
        if (!groups.has(l)) groups.set(l, []);
        groups.get(l).push(id);
      });

      const layerCount = maxLayer + 1;
      const isChain = Array.from(groups.values()).every((g) => g.length === 1);
      const padX = 112;
      const usableW = SVG_WIDTH - padX * 2;

      for (let l = 0; l < layerCount; l += 1) {
        const group = groups.get(l) || [];
        const x =
          layerCount === 1
            ? SVG_WIDTH / 2
            : padX + (usableW * l) / (layerCount - 1);
        const count = group.length;

        for (let i = 0; i < count; i += 1) {
          const node = idToNode.get(group[i]);
          let y;
          if (isChain && layerCount >= 4) {
            const t = layerCount === 1 ? 0.5 : l / (layerCount - 1);
            // Arco suave para que arestas transitivas não cruzem caixas intermediárias
            y = 356 - Math.sin(t * Math.PI) * 194;
          } else if (count === 1) {
            y = SVG_HEIGHT / 2;
          } else {
            const padY = 110;
            const usableH = SVG_HEIGHT - padY * 2;
            y = padY + (usableH * i) / (count - 1);
          }
          node.x = Math.round(clamp(x, NODE_CLAMP.minX, NODE_CLAMP.maxX));
          node.y = Math.round(clamp(y, NODE_CLAMP.minY, NODE_CLAMP.maxY));
        }
      }
      return nextState;
    }

    // Detecta estrela (um hub com grau muito maior que os demais)
    const degree = new Map(ids.map((id) => [id, new Set()]));
    for (let i = 0; i < nonLoopEdges.length; i += 1) {
      const e = nonLoopEdges[i];
      if (degree.has(e.from) && degree.has(e.to)) {
        degree.get(e.from).add(e.to);
        degree.get(e.to).add(e.from);
      }
    }
    let hubId = null;
    let hubDeg = 0;
    degree.forEach((set, id) => {
      if (set.size > hubDeg) {
        hubDeg = set.size;
        hubId = id;
      }
    });

    if (n >= 4 && hubId && hubDeg >= n - 1) {
      const hubNode = idToNode.get(hubId);
      hubNode.x = Math.round(SVG_WIDTH / 2);
      hubNode.y = Math.round(SVG_HEIGHT / 2);
      const others = nodes.filter((node) => node.id !== hubId);
      const rx = 305;
      const ry = 188;
      for (let i = 0; i < others.length; i += 1) {
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / others.length;
        others[i].x = Math.round(clamp(SVG_WIDTH / 2 + Math.cos(angle) * rx, NODE_CLAMP.minX, NODE_CLAMP.maxX));
        others[i].y = Math.round(clamp(SVG_HEIGHT / 2 + Math.sin(angle) * ry, NODE_CLAMP.minY, NODE_CLAMP.maxY));
      }
      return nextState;
    }

    // Layout elíptico limpo para grafos gerais/cíclicos
    const rx = Math.min(340, 145 + n * 24);
    const ry = Math.min(198, 115 + n * 12);
    for (let i = 0; i < n; i += 1) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      nodes[i].x = Math.round(clamp(SVG_WIDTH / 2 + Math.cos(angle) * rx, NODE_CLAMP.minX, NODE_CLAMP.maxX));
      nodes[i].y = Math.round(clamp(SVG_HEIGHT / 2 + Math.sin(angle) * ry, NODE_CLAMP.minY, NODE_CLAMP.maxY));
    }
    return nextState;
  }

  /* ------------------------------------------------------------------------
     6. Geometria SVG (Interseção de Borda, Curvas Bidirecionais, Auto-laços)
     ------------------------------------------------------------------------ */

  function rectBorderPoint(cx, cy, tx, ty, halfW, halfH, pad) {
    const dx = tx - cx;
    const dy = ty - cy;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      return { x: cx, y: cy - (halfH + pad) };
    }
    const hw = halfW + pad;
    const hh = halfH + pad;
    const scaleX = Math.abs(dx) > 0.0001 ? hw / Math.abs(dx) : Infinity;
    const scaleY = Math.abs(dy) > 0.0001 ? hh / Math.abs(dy) : Infinity;
    const t = Math.min(scaleX, scaleY);
    return {
      x: cx + dx * t,
      y: cy + dy * t,
    };
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 0.001) return Math.hypot(px - x1, py - y1);
    const t = clamp((wx * vx + wy * vy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  function computeSelfLoopGeometry(node, centroid) {
    let dx = node.x - centroid.x;
    let dy = node.y - centroid.y;
    const len = Math.hypot(dx, dy);
    if (len < 12) {
      dx = 0;
      dy = -1;
    } else {
      dx /= len;
      dy /= len;
    }

    const hw = NODE_W / 2;
    const hh = NODE_H / 2;

    // Escolhe a face externa predominante (topo/base/esquerda/direita)
    let sx;
    let sy;
    let ex;
    let ey;
    let c1x;
    let c1y;
    let c2x;
    let c2y;
    let lx;
    let ly;

    if (Math.abs(dy) >= Math.abs(dx) * 0.7) {
      const sign = dy <= 0 ? -1 : 1;
      const baseY = node.y + sign * hh;
      sx = node.x - 18;
      sy = baseY;
      ex = node.x + 18;
      ey = baseY + sign * 3;
      c1x = node.x - 42;
      c1y = baseY + sign * 48;
      c2x = node.x + 42;
      c2y = baseY + sign * 48;
      lx = node.x;
      ly = baseY + sign * 44;
    } else {
      const sign = dx >= 0 ? 1 : -1;
      const baseX = node.x + sign * hw;
      sx = baseX;
      sy = node.y - 13;
      ex = baseX + sign * 3;
      ey = node.y + 13;
      c1x = baseX + sign * 52;
      c1y = node.y - 36;
      c2x = baseX + sign * 52;
      c2y = node.y + 36;
      lx = baseX + sign * 48;
      ly = node.y;
    }

    const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(
      1
    )}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    return { d, labelX: lx, labelY: ly };
  }

  function computeDirectedEdgeGeometry(fromNode, toNode, isBidir, allNodes) {
    const hw = NODE_W / 2;
    const hh = NODE_H / 2;
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Normal perpendicular à esquerda do vetor from -> to
    const nx = -dy / dist;
    const ny = dx / dist;

    let curveOffset = 0;
    if (isBidir) {
      curveOffset = 26;
    } else {
      // Verifica se algum nó intermediário cruza a reta direta
      const blocks = allNodes.some((other) => {
        if (other.id === fromNode.id || other.id === toNode.id) return false;
        return pointToSegmentDist(other.x, other.y, fromNode.x, fromNode.y, toNode.x, toNode.y) < 42;
      });
      if (blocks) {
        curveOffset = 42;
      }
    }

    if (Math.abs(curveOffset) < 0.5) {
      const start = rectBorderPoint(fromNode.x, fromNode.y, toNode.x, toNode.y, hw, hh, 2);
      const end = rectBorderPoint(toNode.x, toNode.y, fromNode.x, fromNode.y, hw, hh, 6);
      return {
        d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        labelX: (start.x + end.x) / 2,
        labelY: (start.y + end.y) / 2 - 9,
      };
    }

    const midX = (fromNode.x + toNode.x) / 2 + nx * curveOffset;
    const midY = (fromNode.y + toNode.y) / 2 + ny * curveOffset;

    const start = rectBorderPoint(fromNode.x, fromNode.y, midX, midY, hw, hh, 2);
    const end = rectBorderPoint(toNode.x, toNode.y, midX, midY, hw, hh, 6);

    // Ponto médio da curva quadrática em t = 0.5
    const qx = 0.25 * start.x + 0.5 * midX + 0.25 * end.x;
    const qy = 0.25 * start.y + 0.5 * midY + 0.25 * end.y;

    return {
      d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(
        1
      )}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
      labelX: qx,
      labelY: qy,
    };
  }

  /* ------------------------------------------------------------------------
     7. Controlador Interativo DOM + SVG: initEtapa04Simulator(rootDoc)
     ------------------------------------------------------------------------ */

  function createSvgEl(doc, tag, attrs) {
    const el = doc.createElementNS(SVG_NS, tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i += 1) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function initEtapa04Simulator(rootDoc) {
    const doc = rootDoc || (typeof document !== "undefined" ? document : null);
    if (!doc) return null;

    const root = doc.querySelector("[data-etapa04-simulator]");
    if (!root) return null;
    if (root.dataset.e04Initialized === "true") return null;
    root.dataset.e04Initialized = "true";

    // Referências DOM
    const elPresetBar = root.querySelector("[data-e04-preset-bar]");
    const elPresetTitle = root.querySelector("[data-e04-preset-title]");
    const elPresetDesc = root.querySelector("[data-e04-preset-desc]");
    const elSvg = root.querySelector("[data-e04-svg]");
    const elCanvasHint = root.querySelector("[data-e04-canvas-hint]");

    const elOrderBadge = root.querySelector("[data-e04-order-badge]");
    const elOrderSummary = root.querySelector("[data-e04-order-summary]");
    const elPartialStatus = root.querySelector("[data-e04-partial-status]");
    const elTotalStatus = root.querySelector("[data-e04-total-status]");
    const elEquivStatus = root.querySelector("[data-e04-equiv-status]");

    const elToggleLabels = root.querySelector("[data-e04-toggle-labels]");
    const elToggleHasse = root.querySelector("[data-e04-toggle-hasse]");
    const elAutoLayout = root.querySelector("[data-e04-autolayout]");
    const elUndo = root.querySelector("[data-e04-undo]");
    const elReset = root.querySelector("[data-e04-reset]");

    const elFormNode = root.querySelector("[data-e04-form-node]");
    const elCatalogSelect = root.querySelector("[data-e04-catalog-select]");
    const elNodeId = root.querySelector("[data-e04-node-id]");
    const elNodeLabel = root.querySelector("[data-e04-node-label]");
    const elNodeCategory = root.querySelector("[data-e04-node-category]");
    const elNodeFeedback = root.querySelector("[data-e04-node-feedback]");

    const elFormEdge = root.querySelector("[data-e04-form-edge]");
    const elEdgeFrom = root.querySelector("[data-e04-edge-from]");
    const elEdgeTo = root.querySelector("[data-e04-edge-to]");
    const elEdgeLabel = root.querySelector("[data-e04-edge-label]");
    const elEdgeBidir = root.querySelector("[data-e04-edge-bidir]");
    const elEdgeSelfLoop = root.querySelector("[data-e04-edge-selfloop]");
    const elEdgeFeedback = root.querySelector("[data-e04-edge-feedback]");

    const elInspector = root.querySelector("[data-e04-inspector]");
    const elStats = root.querySelector("[data-e04-stats]");
    const elMatrix = root.querySelector("[data-e04-matrix]");
    const elPairs = root.querySelector("[data-e04-pairs]");
    const elLog = root.querySelector("[data-e04-log]");

    // Estado da UI
    let state = createStateFromPreset("estacoes-ordem-total");
    let currentPresetId = "estacoes-ordem-total";
    const history = [];
    const logs = [];
    let tool = "select"; // "select" | "connect" | "add-node"
    let showLabels = true;
    let hasseMode = false;
    let selected = null; // { type: "node", id } | { type: "edge", from, to } | null
    let connectSource = null;
    let hoveredNodeId = null;
    let hoveredEdgeKey = null;
    let pinnedProp = null;
    let hoverProp = null;
    let customCounter = 1;

    function pushLog(message) {
      const now = new Date();
      const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
      logs.unshift({ stamp, message });
      if (logs.length > 24) logs.length = 24;
    }

    function pushHistory(prevState) {
      history.push(cloneState(prevState));
      if (history.length > 40) history.shift();
    }

    function commitState(nextState, logMsg) {
      pushHistory(state);
      state = nextState;
      if (logMsg) pushLog(logMsg);
      renderAll();
    }

    function setFeedback(el, text, isError) {
      if (!el) return;
      el.textContent = text || "";
      el.classList.toggle("is-error", Boolean(isError));
      el.classList.toggle("is-ok", Boolean(text) && !isError);
    }

    function populateCatalogSelect() {
      if (!elCatalogSelect) return;
      const currentVal = elCatalogSelect.value;
      elCatalogSelect.innerHTML = "";
      const placeholder = doc.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "— Selecionar elemento da planta Aqua Index —";
      elCatalogSelect.appendChild(placeholder);

      const existingIds = new Set(state.nodes.map((n) => n.id));
      for (let i = 0; i < PLANT_CATALOG.length; i += 1) {
        const item = PLANT_CATALOG[i];
        const opt = doc.createElement("option");
        opt.value = item.id;
        opt.textContent = `${item.id} · ${item.label}${existingIds.has(item.id) ? " (no grafo)" : ""}`;
        opt.disabled = existingIds.has(item.id);
        elCatalogSelect.appendChild(opt);
      }
      if (currentVal && !existingIds.has(currentVal)) {
        elCatalogSelect.value = currentVal;
      }
    }

    function populateEdgeSelects() {
      if (!elEdgeFrom || !elEdgeTo) return;
      const prevFrom = elEdgeFrom.value;
      const prevTo = elEdgeTo.value;

      [elEdgeFrom, elEdgeTo].forEach((sel, idx) => {
        sel.innerHTML = "";
        if (state.nodes.length === 0) {
          const opt = doc.createElement("option");
          opt.value = "";
          opt.textContent = "Sem vértices";
          sel.appendChild(opt);
          return;
        }
        for (let i = 0; i < state.nodes.length; i += 1) {
          const n = state.nodes[i];
          const opt = doc.createElement("option");
          opt.value = n.id;
          opt.textContent = `${n.id} (${n.label})`;
          sel.appendChild(opt);
        }
        const prev = idx === 0 ? prevFrom : prevTo;
        if (prev && state.nodes.some((n) => n.id === prev)) {
          sel.value = prev;
        } else if (idx === 1 && state.nodes.length > 1) {
          sel.value = state.nodes[1].id;
        }
      });
    }

    function getActiveInspectedProp() {
      return hoverProp || pinnedProp;
    }

    /* ----------------------------------------------------------------------
       Renderização SVG
       ---------------------------------------------------------------------- */

    function buildSvgDefs() {
      const defs = createSvgEl(doc, "defs");

      const markers = [
        { id: "e04-arrow-default", color: "var(--e04-ink, #142534)" },
        { id: "e04-arrow-active", color: "var(--e04-accent, #c62f24)" },
        { id: "e04-arrow-bidir", color: "var(--e04-accent-2, #0369a1)" },
        { id: "e04-arrow-loop", color: "var(--e04-ok, #1f6a52)" },
        { id: "e04-arrow-warn", color: "var(--e04-danger, #b42318)" },
        { id: "e04-arrow-ghost", color: "var(--e04-danger, #b42318)" },
        { id: "e04-arrow-hasse", color: "var(--e04-ok, #1f6a52)" },
      ];

      for (let i = 0; i < markers.length; i += 1) {
        const m = markers[i];
        const marker = createSvgEl(doc, "marker", {
          id: m.id,
          viewBox: "0 0 10 7",
          refX: "8.8",
          refY: "3.5",
          markerWidth: "8.5",
          markerHeight: "6.5",
          orient: "auto",
          markerUnits: "strokeWidth",
        });
        const path = createSvgEl(doc, "path", {
          d: "M 0 0.6 L 9.5 3.5 L 0 6.4 z",
          fill: m.color,
        });
        marker.appendChild(path);
        defs.appendChild(marker);
      }

      return defs;
    }

    function renderSvg(analysis) {
      if (!elSvg) return;
      elSvg.innerHTML = "";
      elSvg.appendChild(buildSvgDefs());

      const activeProp = getActiveInspectedProp();
      const nodeMap = new Map(state.nodes.map((n) => [n.id, n]));
      const edgeSet = new Set(state.edges.map((e) => edgeKey(e.from, e.to)));
      const hasseSet = new Set(analysis.hasseEdges.map((e) => edgeKey(e.from, e.to)));
      const effectiveHasse = hasseMode && analysis.partialOrder.valid;

      // Calcula centroide para orientar auto-laços para fora
      let sumX = 0;
      let sumY = 0;
      for (let i = 0; i < state.nodes.length; i += 1) {
        sumX += state.nodes[i].x;
        sumY += state.nodes[i].y;
      }
      const centroid =
        state.nodes.length > 0
          ? { x: sumX / state.nodes.length, y: sumY / state.nodes.length }
          : { x: SVG_WIDTH / 2, y: SVG_HEIGHT / 2 };

      // Conjuntos de destaque por inspeção de propriedade
      const warnNodes = new Set();
      const warnEdges = new Set();
      const ghostEdges = []; // { from, to, label }
      const incompLines = []; // { a, b }

      if (activeProp) {
        if ((activeProp === "reflexive" || activeProp === "partialOrder") && !analysis.reflexive.valid) {
          analysis.reflexive.missing.forEach((id) => warnNodes.add(id));
        }
        if (activeProp === "symmetric" && !analysis.symmetric.valid) {
          analysis.symmetric.counterexamples.slice(0, 6).forEach((ce) => {
            warnEdges.add(edgeKey(ce.from, ce.to));
            ghostEdges.push({ from: ce.to, to: ce.from, label: "falta recíproca" });
          });
        }
        if (
          (activeProp === "antisymmetric" || activeProp === "partialOrder") &&
          !analysis.antisymmetric.valid
        ) {
          analysis.antisymmetric.counterexamples.forEach((ce) => {
            warnNodes.add(ce.a);
            warnNodes.add(ce.b);
            warnEdges.add(edgeKey(ce.a, ce.b));
            warnEdges.add(edgeKey(ce.b, ce.a));
          });
        }
        if (
          (activeProp === "transitive" || activeProp === "partialOrder") &&
          !analysis.transitive.valid
        ) {
          const seenGhost = new Set();
          analysis.transitive.counterexamples.slice(0, 5).forEach((ce) => {
            warnEdges.add(edgeKey(ce.from, ce.via));
            warnEdges.add(edgeKey(ce.via, ce.to));
            const gk = edgeKey(ce.from, ce.to);
            if (!seenGhost.has(gk)) {
              seenGhost.add(gk);
              ghostEdges.push({ from: ce.from, to: ce.to, label: `via ${ce.via}` });
            }
          });
        }
        if (activeProp === "totalOrder" && !analysis.totalOrder.valid) {
          if (analysis.partialOrder.valid) {
            analysis.totalComparable.incomparablePairs.slice(0, 6).forEach((pair) => {
              warnNodes.add(pair.a);
              warnNodes.add(pair.b);
              incompLines.push(pair);
            });
          } else {
            analysis.reflexive.missing.forEach((id) => warnNodes.add(id));
            analysis.antisymmetric.counterexamples.forEach((ce) => {
              warnEdges.add(edgeKey(ce.a, ce.b));
              warnEdges.add(edgeKey(ce.b, ce.a));
            });
            analysis.transitive.counterexamples.slice(0, 3).forEach((ce) => {
              ghostEdges.push({ from: ce.from, to: ce.to, label: `via ${ce.via}` });
            });
          }
        }
      }

      // Estado vazio no canvas
      if (state.nodes.length === 0) {
        const emptyG = createSvgEl(doc, "g", { class: "e04-empty-state" });
        const t1 = createSvgEl(doc, "text", {
          x: SVG_WIDTH / 2,
          y: SVG_HEIGHT / 2 - 10,
          "text-anchor": "middle",
          class: "e04-empty-title",
        });
        t1.textContent = "Grafo vazio — nenhum vértice na bancada";
        const t2 = createSvgEl(doc, "text", {
          x: SVG_WIDTH / 2,
          y: SVG_HEIGHT / 2 + 18,
          "text-anchor": "middle",
          class: "e04-empty-sub",
        });
        t2.textContent =
          "Use o formulário ao lado, escolha um cenário acima ou ative 'Adicionar no Clique'.";
        emptyG.appendChild(t1);
        emptyG.appendChild(t2);
        elSvg.appendChild(emptyG);
        return;
      }

      const layerIncomp = createSvgEl(doc, "g", { class: "e04-layer-incomp" });
      const layerEdges = createSvgEl(doc, "g", { class: "e04-layer-edges" });
      const layerGhosts = createSvgEl(doc, "g", { class: "e04-layer-ghosts" });
      const layerNodes = createSvgEl(doc, "g", { class: "e04-layer-nodes" });

      // 1. Linhas de pares incomparáveis (quando inspecionando Ordem Total)
      for (let i = 0; i < incompLines.length; i += 1) {
        const pair = incompLines[i];
        const na = nodeMap.get(pair.a);
        const nb = nodeMap.get(pair.b);
        if (!na || !nb) continue;
        const line = createSvgEl(doc, "line", {
          x1: na.x,
          y1: na.y,
          x2: nb.x,
          y2: nb.y,
          class: "e04-incomp-line",
        });
        layerIncomp.appendChild(line);
      }

      // 2. Arestas
      for (let i = 0; i < state.edges.length; i += 1) {
        const edge = state.edges[i];
        const fromNode = nodeMap.get(edge.from);
        const toNode = nodeMap.get(edge.to);
        if (!fromNode || !toNode) continue;

        const ek = edgeKey(edge.from, edge.to);
        const isLoop = edge.from === edge.to;
        const isBidir = !isLoop && edgeSet.has(edgeKey(edge.to, edge.from));
        const isSelected =
          selected && selected.type === "edge" && selected.from === edge.from && selected.to === edge.to;
        const isHovered =
          hoveredEdgeKey === ek ||
          (hoveredNodeId && (edge.from === hoveredNodeId || edge.to === hoveredNodeId));
        const isWarn = warnEdges.has(ek);
        const isHasseMuted = effectiveHasse && !hasseSet.has(ek);
        const isDimmed =
          Boolean(hoveredNodeId) &&
          edge.from !== hoveredNodeId &&
          edge.to !== hoveredNodeId &&
          !isSelected;

        const geom = isLoop
          ? computeSelfLoopGeometry(fromNode, centroid)
          : computeDirectedEdgeGeometry(fromNode, toNode, isBidir, state.nodes);

        const classes = ["e04-edge"];
        if (isLoop) classes.push("is-loop");
        if (isBidir) classes.push("is-bidir");
        if (isSelected) classes.push("is-selected");
        if (isHovered) classes.push("is-hovered");
        if (isWarn) classes.push("is-warn");
        if (isHasseMuted) classes.push("is-hasse-muted");
        if (isDimmed) classes.push("is-dimmed");

        const g = createSvgEl(doc, "g", {
          class: classes.join(" "),
          "data-edge-from": edge.from,
          "data-edge-to": edge.to,
        });

        let markerId = "e04-arrow-default";
        if (isWarn) markerId = "e04-arrow-warn";
        else if (isSelected || isHovered) markerId = "e04-arrow-active";
        else if (effectiveHasse && hasseSet.has(ek)) markerId = "e04-arrow-hasse";
        else if (isLoop) markerId = "e04-arrow-loop";
        else if (isBidir) markerId = "e04-arrow-bidir";

        const baseMarkerId = isWarn
          ? "e04-arrow-warn"
          : isSelected
          ? "e04-arrow-active"
          : effectiveHasse && hasseSet.has(ek)
          ? "e04-arrow-hasse"
          : isLoop
          ? "e04-arrow-loop"
          : isBidir
          ? "e04-arrow-bidir"
          : "e04-arrow-default";
        g.setAttribute("data-base-marker", baseMarkerId);

        const hit = createSvgEl(doc, "path", {
          d: geom.d,
          class: "e04-edge-hit",
          fill: "none",
        });

        const path = createSvgEl(doc, "path", {
          d: geom.d,
          class: "e04-edge-path",
          fill: "none",
          "marker-end": `url(#${markerId})`,
        });

        g.appendChild(hit);
        g.appendChild(path);

        const isAutoShortcutLabel =
          (edge.label === "precede" || edge.label === "transitivo") && state.edges.length > 10;
        const shouldShowLabel =
          showLabels &&
          edge.label &&
          !isHasseMuted &&
          (!isAutoShortcutLabel || isSelected || isHovered || isWarn) &&
          (!isLoop || isSelected || isHovered || state.edges.length <= 12);

        if (shouldShowLabel) {
          const textStr = edge.label.length > 14 ? `${edge.label.slice(0, 13)}…` : edge.label;
          const approxW = Math.max(34, textStr.length * 6.4 + 10);
          const bg = createSvgEl(doc, "rect", {
            x: (geom.labelX - approxW / 2).toFixed(1),
            y: (geom.labelY - 8).toFixed(1),
            width: approxW.toFixed(1),
            height: "15",
            rx: "3",
            class: "e04-edge-label-bg",
          });
          const labelEl = createSvgEl(doc, "text", {
            x: geom.labelX.toFixed(1),
            y: (geom.labelY + 3).toFixed(1),
            "text-anchor": "middle",
            class: "e04-edge-label",
          });
          labelEl.textContent = textStr;
          g.appendChild(bg);
          g.appendChild(labelEl);
        }

        g.addEventListener("pointerenter", () => {
          hoveredEdgeKey = ek;
          applySvgHoverState(edgeSet);
        });
        g.addEventListener("pointerleave", () => {
          if (hoveredEdgeKey === ek) {
            hoveredEdgeKey = null;
            applySvgHoverState(edgeSet);
          }
        });
        g.addEventListener("click", (ev) => {
          ev.stopPropagation();
          selected = { type: "edge", from: edge.from, to: edge.to };
          renderAll();
        });

        layerEdges.appendChild(g);
      }

      // 3. Arestas fantasma (contraexemplos de transitividade / simetria)
      for (let i = 0; i < ghostEdges.length; i += 1) {
        const ge = ghostEdges[i];
        const fn = nodeMap.get(ge.from);
        const tn = nodeMap.get(ge.to);
        if (!fn || !tn) continue;
        const geom =
          ge.from === ge.to
            ? computeSelfLoopGeometry(fn, centroid)
            : computeDirectedEdgeGeometry(fn, tn, true, state.nodes);

        const gp = createSvgEl(doc, "path", {
          d: geom.d,
          class: "e04-ghost-edge",
          fill: "none",
          "marker-end": "url(#e04-arrow-ghost)",
        });
        layerGhosts.appendChild(gp);
      }

      // 4. Vértices (Nós)
      for (let i = 0; i < state.nodes.length; i += 1) {
        const node = state.nodes[i];
        const cat = NODE_CATEGORIES[node.category] || NODE_CATEGORIES.estacao;
        const hasLoop = edgeSet.has(edgeKey(node.id, node.id));
        const isSelected = selected && selected.type === "node" && selected.id === node.id;
        const isConnectSource = tool === "connect" && connectSource === node.id;
        const isHovered = hoveredNodeId === node.id;
        const isWarn = warnNodes.has(node.id);
        const isRelatedToHover =
          !hoveredNodeId ||
          hoveredNodeId === node.id ||
          edgeSet.has(edgeKey(hoveredNodeId, node.id)) ||
          edgeSet.has(edgeKey(node.id, hoveredNodeId));
        const isDimmed = Boolean(hoveredNodeId) && !isRelatedToHover && !isSelected;

        const classes = ["e04-node"];
        if (isSelected) classes.push("is-selected");
        if (isConnectSource) classes.push("is-connect-source");
        if (isHovered) classes.push("is-hovered");
        if (isWarn) classes.push("is-warn");
        if (isDimmed) classes.push("is-dimmed");

        const g = createSvgEl(doc, "g", {
          class: classes.join(" "),
          transform: `translate(${node.x}, ${node.y})`,
          "data-node-id": node.id,
        });

        const rect = createSvgEl(doc, "rect", {
          x: -NODE_W / 2,
          y: -NODE_H / 2,
          width: NODE_W,
          height: NODE_H,
          rx: NODE_RX,
          class: "e04-node-rect",
        });

        const dot = createSvgEl(doc, "circle", {
          cx: -NODE_W / 2 + 12,
          cy: -8,
          r: 4,
          fill: cat.accent,
        });

        const idText = createSvgEl(doc, "text", {
          x: -NODE_W / 2 + 21,
          y: -4,
          class: "e04-node-id",
        });
        idText.textContent = node.id.length > 10 ? `${node.id.slice(0, 9)}…` : node.id;

        const labelText = createSvgEl(doc, "text", {
          x: -NODE_W / 2 + 10,
          y: 13,
          class: "e04-node-label",
        });
        labelText.textContent =
          node.label.length > 15 ? `${node.label.slice(0, 14)}…` : node.label;

        g.appendChild(rect);
        g.appendChild(dot);
        g.appendChild(idText);
        g.appendChild(labelText);

        if (hasLoop) {
          const loopBadge = createSvgEl(doc, "text", {
            x: NODE_W / 2 - 11,
            y: -4,
            "text-anchor": "middle",
            class: "e04-node-loop-badge",
          });
          loopBadge.textContent = "↺";
          g.appendChild(loopBadge);
        }

        // Pointer drag + clique (hover leve sem destruir o DOM SVG)
        g.addEventListener("pointerenter", () => {
          hoveredNodeId = node.id;
          applySvgHoverState(edgeSet);
        });
        g.addEventListener("pointerleave", () => {
          if (hoveredNodeId === node.id) {
            hoveredNodeId = null;
            applySvgHoverState(edgeSet);
          }
        });
        g.addEventListener("pointerdown", (ev) => {
          ev.stopPropagation();
          if (tool === "connect") {
            handleConnectClick(node.id);
            return;
          }
          startNodeDrag(ev, node.id);
        });

        layerNodes.appendChild(g);
      }

      elSvg.appendChild(layerIncomp);
      elSvg.appendChild(layerEdges);
      elSvg.appendChild(layerGhosts);
      elSvg.appendChild(layerNodes);
    }

    function applySvgHoverState(edgeSet) {
      if (!elSvg) return;
      const edgeEls = elSvg.querySelectorAll(".e04-edge");
      edgeEls.forEach((g) => {
        const from = g.getAttribute("data-edge-from");
        const to = g.getAttribute("data-edge-to");
        const ek = edgeKey(from, to);
        const isSel =
          selected && selected.type === "edge" && selected.from === from && selected.to === to;
        const isHov =
          hoveredEdgeKey === ek ||
          (hoveredNodeId && (from === hoveredNodeId || to === hoveredNodeId));
        const isDim =
          Boolean(hoveredNodeId) && from !== hoveredNodeId && to !== hoveredNodeId && !isSel;

        g.classList.toggle("is-hovered", Boolean(isHov));
        g.classList.toggle("is-dimmed", Boolean(isDim));

        const p = g.querySelector(".e04-edge-path");
        if (p) {
          const base = g.getAttribute("data-base-marker") || "e04-arrow-default";
          const nextMarker = g.classList.contains("is-warn")
            ? "e04-arrow-warn"
            : isHov || isSel
            ? "e04-arrow-active"
            : base;
          p.setAttribute("marker-end", `url(#${nextMarker})`);
        }
      });

      const nodeEls = elSvg.querySelectorAll(".e04-node");
      nodeEls.forEach((g) => {
        const id = g.getAttribute("data-node-id");
        const isSel = selected && selected.type === "node" && selected.id === id;
        const isHov = hoveredNodeId === id;
        const isRel =
          !hoveredNodeId ||
          hoveredNodeId === id ||
          edgeSet.has(edgeKey(hoveredNodeId, id)) ||
          edgeSet.has(edgeKey(id, hoveredNodeId));
        const isDim = Boolean(hoveredNodeId) && !isRel && !isSel;

        g.classList.toggle("is-hovered", Boolean(isHov));
        g.classList.toggle("is-dimmed", Boolean(isDim));
      });
    }

    function clientToSvgPoint(clientX, clientY) {
      if (!elSvg) return { x: SVG_WIDTH / 2, y: SVG_HEIGHT / 2 };
      const ctm = elSvg.getScreenCTM && elSvg.getScreenCTM();
      if (ctm) {
        const pt = elSvg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const res = pt.matrixTransform(ctm.inverse());
        return { x: res.x, y: res.y };
      }
      const rect = elSvg.getBoundingClientRect();
      const scaleX = rect.width ? SVG_WIDTH / rect.width : 1;
      const scaleY = rect.height ? SVG_HEIGHT / rect.height : 1;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    }

    function startNodeDrag(downEvent, nodeId) {
      const targetNode = state.nodes.find((n) => n.id === nodeId);
      if (!targetNode) return;

      const startPt = clientToSvgPoint(downEvent.clientX, downEvent.clientY);
      const origX = targetNode.x;
      const origY = targetNode.y;
      let moved = false;

      const onMove = (moveEvent) => {
        const pt = clientToSvgPoint(moveEvent.clientX, moveEvent.clientY);
        const dx = pt.x - startPt.x;
        const dy = pt.y - startPt.y;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) {
          pushHistory(state);
          if (elUndo) elUndo.disabled = false;
        }
        moved = true;

        const nx = Math.round(clamp(origX + dx, NODE_CLAMP.minX, NODE_CLAMP.maxX));
        const ny = Math.round(clamp(origY + dy, NODE_CLAMP.minY, NODE_CLAMP.maxY));
        state = {
          ...state,
          nodes: state.nodes.map((n) => (n.id === nodeId ? { ...n, x: nx, y: ny } : n)),
        };
        renderSvg(analyzeRelation(state.nodes, state.edges));
      };

      const onUp = () => {
        doc.removeEventListener("pointermove", onMove);
        doc.removeEventListener("pointerup", onUp);
        if (!moved) {
          selected = { type: "node", id: nodeId };
          renderAll();
        }
      };

      doc.addEventListener("pointermove", onMove);
      doc.addEventListener("pointerup", onUp);
    }

    function handleConnectClick(nodeId) {
      if (!connectSource) {
        connectSource = nodeId;
        selected = { type: "node", id: nodeId };
        renderAll();
        return;
      }
      const from = connectSource;
      const to = nodeId;
      connectSource = null;
      const res = toggleEdge(state, from, to);
      if (res.ok) {
        commitState(
          res.state,
          res.action === "added"
            ? `Aresta (${from}, ${to}) adicionada no canvas.`
            : `Aresta (${from}, ${to}) removida no canvas.`
        );
      } else {
        renderAll();
      }
    }

    /* ----------------------------------------------------------------------
       Renderização dos Painéis (Propriedades, Matriz, Pares, Inspetor, Log)
       ---------------------------------------------------------------------- */

    function renderClassificationAndProperties(analysis) {
      if (elPresetTitle) elPresetTitle.textContent = state.title || "Cenário personalizado";
      if (elPresetDesc) elPresetDesc.textContent = state.description || "";

      if (elOrderBadge) {
        const code = analysis.classification.code;
        elOrderBadge.textContent = analysis.classification.label;
        elOrderBadge.dataset.code = code;
        elOrderBadge.classList.toggle("is-ok", code === "total-order" || code === "partial-order");
        elOrderBadge.classList.toggle("is-info", code === "equivalence");
        elOrderBadge.classList.toggle("is-warn", code === "general");
        elOrderBadge.classList.toggle("is-empty", code === "empty");
      }
      if (elOrderSummary) {
        elOrderSummary.textContent = analysis.classification.summary;
      }

      if (elPartialStatus) {
        elPartialStatus.textContent = analysis.partialOrder.valid
          ? "Ordem Parcial: Sim"
          : "Ordem Parcial: Não";
        elPartialStatus.classList.toggle("is-true", analysis.partialOrder.valid);
        elPartialStatus.classList.toggle("is-false", !analysis.partialOrder.valid);
      }
      if (elTotalStatus) {
        elTotalStatus.textContent = analysis.totalOrder.valid
          ? "Ordem Total: Sim"
          : "Ordem Total: Não";
        elTotalStatus.classList.toggle("is-true", analysis.totalOrder.valid);
        elTotalStatus.classList.toggle("is-false", !analysis.totalOrder.valid);
      }
      if (elEquivStatus) {
        elEquivStatus.textContent = analysis.equivalence.valid
          ? `Equivalência: Sim (${analysis.equivalence.classes.length} cl.)`
          : "Equivalência: Não";
        elEquivStatus.classList.toggle("is-true", analysis.equivalence.valid);
        elEquivStatus.classList.toggle("is-false", !analysis.equivalence.valid);
      }

      const propMap = {
        reflexive: analysis.reflexive,
        symmetric: analysis.symmetric,
        antisymmetric: analysis.antisymmetric,
        transitive: analysis.transitive,
        partialOrder: analysis.partialOrder,
        totalOrder: analysis.totalOrder,
      };

      const activeProp = getActiveInspectedProp();

      Object.keys(propMap).forEach((key) => {
        const info = propMap[key];
        const card = root.querySelector(`[data-e04-prop="${key}"]`);
        const badge = root.querySelector(`[data-e04-prop-badge="${key}"]`);
        const detail = root.querySelector(`[data-e04-prop-detail="${key}"]`);
        if (card) {
          card.classList.toggle("is-true", Boolean(info.valid));
          card.classList.toggle("is-false", !info.valid);
          card.classList.toggle("is-active", activeProp === key);
          card.setAttribute("aria-pressed", pinnedProp === key ? "true" : "false");
        }
        if (badge) {
          badge.textContent = info.valid ? "Verdadeira" : "Falsa";
        }
        if (detail) {
          detail.textContent = info.detail || "";
        }
      });

      if (elStats) {
        const minStr =
          analysis.minimalElements.length > 0 ? analysis.minimalElements.join(", ") : "—";
        const maxStr =
          analysis.maximalElements.length > 0 ? analysis.maximalElements.join(", ") : "—";
        elStats.innerHTML =
          `<span><strong>|V|</strong> ${analysis.nodeCount}</span>` +
          `<span><strong>|R|</strong> ${analysis.edgeCount}</span>` +
          `<span><strong>Laços</strong> ${analysis.selfLoopCount}</span>` +
          `<span><strong>Bidirecionais</strong> ${analysis.bidirectionalPairCount}</span>` +
          `<span><strong>Minimais</strong> ${escapeHtml(minStr)}</span>` +
          `<span><strong>Maximais</strong> ${escapeHtml(maxStr)}</span>`;
      }
    }

    function renderToolbar(analysis) {
      if (elPresetBar) {
        const btns = elPresetBar.querySelectorAll("[data-e04-preset]");
        btns.forEach((btn) => {
          const isCurrent = btn.getAttribute("data-e04-preset") === currentPresetId;
          btn.classList.toggle("is-active", isCurrent);
          btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
        });
      }

      root.querySelectorAll("[data-e04-tool]").forEach((btn) => {
        const isCurrent = btn.getAttribute("data-e04-tool") === tool;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
      });

      if (elToggleLabels) {
        elToggleLabels.classList.toggle("is-active", showLabels);
        elToggleLabels.setAttribute("aria-pressed", showLabels ? "true" : "false");
      }
      if (elToggleHasse) {
        elToggleHasse.classList.toggle("is-active", hasseMode && analysis.partialOrder.valid);
        elToggleHasse.setAttribute(
          "aria-pressed",
          hasseMode && analysis.partialOrder.valid ? "true" : "false"
        );
        elToggleHasse.disabled = !analysis.partialOrder.valid;
      }
      if (elUndo) {
        elUndo.disabled = history.length === 0;
      }

      if (elCanvasHint) {
        if (tool === "connect") {
          elCanvasHint.textContent = connectSource
            ? `Origem ${connectSource} selecionada — clique no vértice de destino (ou no mesmo vértice para auto-laço).`
            : "Modo Conectar: clique no vértice de origem e depois no vértice de destino.";
        } else if (tool === "add-node") {
          elCanvasHint.textContent =
            "Modo Adicionar no Clique: clique em qualquer espaço livre do diagrama para criar um novo vértice.";
        } else if (hasseMode && analysis.partialOrder.valid) {
          elCanvasHint.textContent =
            "Vista Hasse ativa: auto-laços e arestas transitivas redundantes estão atenuados; setas verdes indicam coberturas imediatas.";
        } else if (getActiveInspectedProp()) {
          elCanvasHint.textContent =
            "Inspeção ativa: contraexemplos e arestas faltantes estão destacados em vermelho/tracejado no grafo. Clique novamente no cartão para limpar.";
        } else {
          elCanvasHint.textContent =
            "Arraste os vértices para reorganizar o diagrama, clique em um elemento para inspecionar ou passe o mouse nos cartões de propriedades.";
        }
      }
    }

    function renderInspector(analysis) {
      if (!elInspector) return;
      if (!selected) {
        elInspector.innerHTML =
          `<p class="e04-inspector-empty">Selecione um vértice ou aresta no diagrama para visualizar detalhes, alternar auto-laço/bidirecionalidade ou remover.</p>`;
        return;
      }

      if (selected.type === "node") {
        const node = state.nodes.find((n) => n.id === selected.id);
        if (!node) {
          selected = null;
          renderInspector(analysis);
          return;
        }
        const cat = NODE_CATEGORIES[node.category] || NODE_CATEGORIES.estacao;
        const outCount = state.edges.filter((e) => e.from === node.id).length;
        const inCount = state.edges.filter((e) => e.to === node.id).length;
        const hasLoop = state.edges.some((e) => e.from === node.id && e.to === node.id);

        elInspector.innerHTML =
          `<div class="e04-inspector-head">` +
          `<strong>${escapeHtml(node.id)}</strong>` +
          `<span class="e04-inspector-tag">${escapeHtml(cat.label)}</span>` +
          `</div>` +
          `<p class="e04-inspector-label">${escapeHtml(node.label)}</p>` +
          `<p class="e04-inspector-detail">${escapeHtml(node.detail)}</p>` +
          `<div class="e04-inspector-metrics">` +
          `<span>Saída: <strong>${outCount}</strong></span>` +
          `<span>Entrada: <strong>${inCount}</strong></span>` +
          `<span>Auto-laço: <strong>${hasLoop ? "Sim" : "Não"}</strong></span>` +
          `</div>` +
          `<div class="e04-inspector-actions">` +
          `<button type="button" class="e04-btn-sm" data-e04-insp-loop="${escapeHtml(node.id)}">${
            hasLoop ? "Remover auto-laço" : "Adicionar auto-laço"
          }</button>` +
          `<button type="button" class="e04-btn-sm is-danger" data-e04-insp-del-node="${escapeHtml(
            node.id
          )}">Remover vértice</button>` +
          `</div>`;

        const btnLoop = elInspector.querySelector("[data-e04-insp-loop]");
        const btnDel = elInspector.querySelector("[data-e04-insp-del-node]");
        if (btnLoop) {
          btnLoop.addEventListener("click", () => {
            const res = toggleEdge(state, node.id, node.id, "reflexivo");
            if (res.ok) {
              commitState(
                res.state,
                res.action === "added"
                  ? `Auto-laço (${node.id}, ${node.id}) adicionado.`
                  : `Auto-laço (${node.id}, ${node.id}) removido.`
              );
            }
          });
        }
        if (btnDel) {
          btnDel.addEventListener("click", () => {
            const res = removeNode(state, node.id);
            if (res.ok) {
              selected = null;
              commitState(
                res.state,
                `Vértice ${node.id} removido (${res.removedEdges} aresta(s) incidentes).`
              );
            }
          });
        }
        return;
      }

      if (selected.type === "edge") {
        const edge = state.edges.find(
          (e) => e.from === selected.from && e.to === selected.to
        );
        if (!edge) {
          selected = null;
          renderInspector(analysis);
          return;
        }
        const isLoop = edge.from === edge.to;
        const hasReverse =
          !isLoop && state.edges.some((e) => e.from === edge.to && e.to === edge.from);

        elInspector.innerHTML =
          `<div class="e04-inspector-head">` +
          `<strong>(${escapeHtml(edge.from)}, ${escapeHtml(edge.to)})</strong>` +
          `<span class="e04-inspector-tag">${
            isLoop ? "Auto-laço" : hasReverse ? "Par bidirecional" : "Direcionada"
          }</span>` +
          `</div>` +
          `<p class="e04-inspector-detail">Rótulo: ${escapeHtml(edge.label || "sem rótulo")}</p>` +
          `<div class="e04-inspector-actions">` +
          (!isLoop
            ? `<button type="button" class="e04-btn-sm" data-e04-insp-rev>${
                hasReverse ? "Remover recíproca" : "Adicionar recíproca"
              }</button>`
            : "") +
          `<button type="button" class="e04-btn-sm is-danger" data-e04-insp-del-edge>Remover aresta</button>` +
          `</div>`;

        const btnRev = elInspector.querySelector("[data-e04-insp-rev]");
        const btnDel = elInspector.querySelector("[data-e04-insp-del-edge]");
        if (btnRev) {
          btnRev.addEventListener("click", () => {
            const res = toggleEdge(state, edge.to, edge.from, edge.label || "");
            if (res.ok) {
              commitState(
                res.state,
                res.action === "added"
                  ? `Recíproca (${edge.to}, ${edge.from}) adicionada.`
                  : `Recíproca (${edge.to}, ${edge.from}) removida.`
              );
            }
          });
        }
        if (btnDel) {
          btnDel.addEventListener("click", () => {
            const res = removeEdge(state, edge.from, edge.to);
            if (res.ok) {
              selected = null;
              commitState(res.state, `Aresta (${edge.from}, ${edge.to}) removida.`);
            }
          });
        }
      }
    }

    function renderMatrix(analysis) {
      if (!elMatrix) return;
      const { ids, cells } = analysis.matrix;
      if (ids.length === 0) {
        elMatrix.innerHTML = `<p class="e04-empty-note">Adicione vértices para visualizar e editar a matriz booleana M_R.</p>`;
        return;
      }

      let html = `<table class="e04-matrix-table"><thead><tr><th scope="col">M_R</th>`;
      for (let j = 0; j < ids.length; j += 1) {
        html += `<th scope="col" title="${escapeHtml(ids[j])}">${escapeHtml(ids[j])}</th>`;
      }
      html += `</tr></thead><tbody>`;

      for (let i = 0; i < ids.length; i += 1) {
        html += `<tr><th scope="row">${escapeHtml(ids[i])}</th>`;
        for (let j = 0; j < ids.length; j += 1) {
          const val = cells[i][j];
          const isDiag = i === j;
          html +=
            `<td><button type="button" class="e04-matrix-cell${val ? " is-on" : ""}${
              isDiag ? " is-diag" : ""
            }" data-m-from="${escapeHtml(ids[i])}" data-m-to="${escapeHtml(
              ids[j]
            )}" aria-pressed="${val ? "true" : "false"}" title="Alternar (${escapeHtml(
              ids[i]
            )}, ${escapeHtml(ids[j])})">${val}</button></td>`;
        }
        html += `</tr>`;
      }
      html += `</tbody></table>`;
      elMatrix.innerHTML = html;

      elMatrix.querySelectorAll("[data-m-from]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const from = btn.getAttribute("data-m-from");
          const to = btn.getAttribute("data-m-to");
          const res = toggleEdge(state, from, to);
          if (res.ok) {
            commitState(
              res.state,
              res.action === "added"
                ? `Matriz M_R: ativado (${from}, ${to}).`
                : `Matriz M_R: desativado (${from}, ${to}).`
            );
          }
        });
      });
    }

    function renderPairs(analysis) {
      if (!elPairs) return;
      if (analysis.orderedPairs.length === 0) {
        elPairs.innerHTML = `<p class="e04-empty-note">R = ∅ (nenhum par ordenado registrado).</p>`;
        return;
      }
      let html = "";
      for (let i = 0; i < analysis.orderedPairs.length; i += 1) {
        const p = analysis.orderedPairs[i];
        const tag = p.isSelfLoop ? " ↺" : p.isBidirectional ? " ⇄" : "";
        const isSel =
          selected && selected.type === "edge" && selected.from === p.from && selected.to === p.to;
        html +=
          `<button type="button" class="e04-pair-chip${isSel ? " is-selected" : ""}${
            p.isSelfLoop ? " is-loop" : ""
          }${p.isBidirectional ? " is-bidir" : ""}" data-pair-from="${escapeHtml(p.from)}" data-pair-to="${escapeHtml(p.to)}">(` +
          `${escapeHtml(p.from)}, ${escapeHtml(p.to)})${tag}</button>`;
      }
      elPairs.innerHTML = html;

      elPairs.querySelectorAll("[data-pair-from]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selected = {
            type: "edge",
            from: btn.getAttribute("data-pair-from"),
            to: btn.getAttribute("data-pair-to"),
          };
          renderAll();
        });
      });
    }

    function renderLog() {
      if (!elLog) return;
      if (logs.length === 0) {
        elLog.innerHTML = `<li class="e04-log-empty">Nenhuma alteração registrada nesta sessão.</li>`;
        return;
      }
      elLog.innerHTML = logs
        .map(
          (item) =>
            `<li><time>${escapeHtml(item.stamp)}</time><span>${escapeHtml(item.message)}</span></li>`
        )
        .join("");
    }

    function renderAll() {
      const analysis = analyzeRelation(state.nodes, state.edges);
      populateCatalogSelect();
      populateEdgeSelects();
      renderToolbar(analysis);
      renderClassificationAndProperties(analysis);
      renderSvg(analysis);
      renderInspector(analysis);
      renderMatrix(analysis);
      renderPairs(analysis);
      renderLog();
    }

    /* ----------------------------------------------------------------------
       Eventos & Bindings
       ---------------------------------------------------------------------- */

    if (elPresetBar) {
      elPresetBar.querySelectorAll("[data-e04-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-e04-preset");
          if (!PRESETS[id]) return;
          currentPresetId = id;
          selected = null;
          connectSource = null;
          pinnedProp = null;
          hoverProp = null;
          history.length = 0;
          state = createStateFromPreset(id);
          pushLog(`Cenário carregado: ${PRESETS[id].title}.`);
          renderAll();
        });
      });
    }

    root.querySelectorAll("[data-e04-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tool = btn.getAttribute("data-e04-tool") || "select";
        connectSource = null;
        renderAll();
      });
    });

    if (elToggleLabels) {
      elToggleLabels.addEventListener("click", () => {
        showLabels = !showLabels;
        renderAll();
      });
    }

    if (elToggleHasse) {
      elToggleHasse.addEventListener("click", () => {
        hasseMode = !hasseMode;
        renderAll();
      });
    }

    if (elAutoLayout) {
      elAutoLayout.addEventListener("click", () => {
        commitState(autoLayoutNodes(state), "Diagrama reorganizado automaticamente.");
      });
    }

    if (elUndo) {
      elUndo.addEventListener("click", () => {
        if (history.length === 0) return;
        state = history.pop();
        selected = null;
        pushLog("Última alteração desfeita.");
        renderAll();
      });
    }

    if (elReset) {
      elReset.addEventListener("click", () => {
        selected = null;
        connectSource = null;
        pinnedProp = null;
        commitState(createStateFromPreset(currentPresetId), "Cenário restaurado ao estado original.");
      });
    }

    // Fechos rápidos
    root.querySelectorAll("[data-e04-closure]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-e04-closure");
        let res;
        if (kind === "reflexive") {
          res = applyReflexiveClosure(state);
          if (res.addedCount > 0) {
            commitState(res.state, `Fecho reflexivo aplicado (+${res.addedCount} auto-laço(s)).`);
          } else {
            pushLog("Fecho reflexivo: relação já era reflexiva.");
            renderLog();
          }
        } else if (kind === "symmetric") {
          res = applySymmetricClosure(state);
          if (res.addedCount > 0) {
            commitState(res.state, `Fecho simétrico aplicado (+${res.addedCount} recíproca(s)).`);
          } else {
            pushLog("Fecho simétrico: relação já era simétrica.");
            renderLog();
          }
        } else if (kind === "transitive") {
          res = applyTransitiveClosure(state);
          if (res.addedCount > 0) {
            commitState(res.state, `Fecho transitivo aplicado (+${res.addedCount} atalho(s)).`);
          } else {
            pushLog("Fecho transitivo: relação já era transitiva.");
            renderLog();
          }
        }
      });
    });

    // Cartões de propriedades (hover + clique para inspecionar contraexemplos no SVG)
    root.querySelectorAll("[data-e04-prop]").forEach((card) => {
      const key = card.getAttribute("data-e04-prop");
      card.addEventListener("pointerenter", () => {
        hoverProp = key;
        renderSvg(analyzeRelation(state.nodes, state.edges));
      });
      card.addEventListener("pointerleave", () => {
        if (hoverProp === key) {
          hoverProp = null;
          renderSvg(analyzeRelation(state.nodes, state.edges));
        }
      });
      card.addEventListener("click", () => {
        pinnedProp = pinnedProp === key ? null : key;
        renderAll();
      });
    });

    // Clique no fundo do SVG
    if (elSvg) {
      elSvg.addEventListener("click", (ev) => {
        if (ev.target !== elSvg) return;
        if (tool === "add-node") {
          const pt = clientToSvgPoint(ev.clientX, ev.clientY);
          const existingIds = new Set(state.nodes.map((n) => n.id));
          const nextCat = PLANT_CATALOG.find((item) => !existingIds.has(item.id));
          let spec;
          if (nextCat) {
            spec = { ...nextCat, x: pt.x, y: pt.y };
          } else {
            let candidate = `N-${String(customCounter).padStart(2, "0")}`;
            while (existingIds.has(candidate)) {
              customCounter += 1;
              candidate = `N-${String(customCounter).padStart(2, "0")}`;
            }
            customCounter += 1;
            spec = { id: candidate, label: `Elemento ${candidate}`, category: "estacao", x: pt.x, y: pt.y };
          }
          const res = addNode(state, spec);
          if (res.ok) {
            selected = { type: "node", id: res.node.id };
            commitState(res.state, `Vértice ${res.node.id} criado no diagrama.`);
          }
          return;
        }
        selected = null;
        connectSource = null;
        renderAll();
      });
    }

    // Seletor rápido de catálogo
    if (elCatalogSelect) {
      elCatalogSelect.addEventListener("change", () => {
        const item = PLANT_CATALOG.find((c) => c.id === elCatalogSelect.value);
        if (!item) return;
        if (elNodeId) elNodeId.value = item.id;
        if (elNodeLabel) elNodeLabel.value = item.label;
        if (elNodeCategory) elNodeCategory.value = item.category;
      });
    }

    // Formulário adicionar vértice
    if (elFormNode) {
      elFormNode.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const catItem = PLANT_CATALOG.find(
          (c) => c.id === (elNodeId ? elNodeId.value.trim().toUpperCase() : "")
        );
        const res = addNode(state, {
          id: elNodeId ? elNodeId.value : "",
          label: elNodeLabel ? elNodeLabel.value : "",
          category: elNodeCategory ? elNodeCategory.value : "estacao",
          detail: catItem ? catItem.detail : "",
        });
        if (!res.ok) {
          setFeedback(elNodeFeedback, res.error, true);
          return;
        }
        setFeedback(elNodeFeedback, `Vértice ${res.node.id} adicionado.`, false);
        if (elNodeId) elNodeId.value = "";
        if (elNodeLabel) elNodeLabel.value = "";
        if (elCatalogSelect) elCatalogSelect.value = "";
        selected = { type: "node", id: res.node.id };
        commitState(res.state, `Vértice ${res.node.id} (${res.node.label}) adicionado.`);
      });
    }

    // Formulário adicionar aresta
    if (elFormEdge) {
      elFormEdge.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const from = elEdgeFrom ? elEdgeFrom.value : "";
        const to = elEdgeTo ? elEdgeTo.value : "";
        const label = elEdgeLabel ? elEdgeLabel.value : "";
        const bidirectional = elEdgeBidir ? elEdgeBidir.checked : false;
        const res = addEdge(state, { from, to, label, bidirectional });
        if (!res.ok) {
          setFeedback(elEdgeFeedback, res.error, true);
          return;
        }
        setFeedback(
          elEdgeFeedback,
          res.added.length === 2
            ? `Par bidirecional ${from} ↔ ${to} adicionado.`
            : `Aresta (${from}, ${to}) adicionada.`,
          false
        );
        if (elEdgeLabel) elEdgeLabel.value = "";
        selected = { type: "edge", from, to };
        commitState(
          res.state,
          res.added.length === 2
            ? `Par bidirecional ${from} ↔ ${to} adicionado.`
            : `Aresta (${from}, ${to}) adicionada.`
        );
      });
    }

    if (elEdgeSelfLoop) {
      elEdgeSelfLoop.addEventListener("click", () => {
        const from = elEdgeFrom ? elEdgeFrom.value : "";
        if (!from) {
          setFeedback(elEdgeFeedback, "Selecione um vértice de origem para o auto-laço.", true);
          return;
        }
        const res = addEdge(state, {
          from,
          to: from,
          label: (elEdgeLabel && elEdgeLabel.value.trim()) || "reflexivo",
          bidirectional: false,
        });
        if (!res.ok) {
          setFeedback(elEdgeFeedback, res.error, true);
          return;
        }
        setFeedback(elEdgeFeedback, `Auto-laço (${from}, ${from}) adicionado.`, false);
        selected = { type: "edge", from, to: from };
        commitState(res.state, `Auto-laço (${from}, ${from}) adicionado.`);
      });
    }

    // Tecla Delete / Backspace para remover seleção
    doc.addEventListener("keydown", (ev) => {
      if (ev.key !== "Delete" && ev.key !== "Backspace") return;
      const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!selected) return;

      if (selected.type === "node") {
        const res = removeNode(state, selected.id);
        if (res.ok) {
          const id = selected.id;
          selected = null;
          commitState(res.state, `Vértice ${id} removido via teclado.`);
        }
      } else if (selected.type === "edge") {
        const res = removeEdge(state, selected.from, selected.to);
        if (res.ok) {
          const { from, to } = selected;
          selected = null;
          commitState(res.state, `Aresta (${from}, ${to}) removida via teclado.`);
        }
      }
    });

    pushLog(`Cenário inicial: ${PRESETS[currentPresetId].title}.`);
    renderAll();

    return {
      getState: () => cloneState(state),
      getAnalysis: () => analyzeRelation(state.nodes, state.edges),
    };
  }

  return {
    NODE_CATEGORIES,
    PLANT_CATALOG,
    PRESETS,
    analyzeRelation,
    createStateFromPreset,
    addNode,
    removeNode,
    addEdge,
    removeEdge,
    toggleEdge,
    applyReflexiveClosure,
    applySymmetricClosure,
    applyTransitiveClosure,
    autoLayoutNodes,
    initEtapa04Simulator,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = AquaIndexEtapa04;
}
if (typeof window !== "undefined") {
  window.AquaIndexEtapa04 = AquaIndexEtapa04;
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      AquaIndexEtapa04.initEtapa04Simulator(document);
    });
  } else {
    AquaIndexEtapa04.initEtapa04Simulator(document);
  }
}
