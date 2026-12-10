const test = require("node:test");
const assert = require("node:assert/strict");
const sim = require("../doc/js/etapa-04-simulator.js");

const EXPECTED_PRESET_IDS = [
  "estacoes-ordem-total",
  "hidraulica-ordem-parcial",
  "fluxo-direto-mesa",
  "scada-bidirecional",
  "hierarquia-ihm",
  "vazio"
];

const EXPECTED_CATEGORY_IDS = [
  "estacao",
  "valvula",
  "tanque",
  "esteira",
  "sensor",
  "estado",
  "perfil"
];

function hasPair(pairs, u, v) {
  return pairs.some(
    (p) => (p.a === u && p.b === v) || (p.a === v && p.b === u)
  );
}

function hasEdge(edges, from, to) {
  return edges.some((e) => e.from === from && e.to === to);
}

/* ============================================================================
 * 0. INTEGRIDADE E IMUTABILIDADE DOS EXPORTS CONGELADOS
 * ============================================================================ */

test("Exports congelados (NODE_CATEGORIES, PLANT_CATALOG, PRESETS) estão íntegros", () => {
  assert.ok(Object.isFrozen(sim.NODE_CATEGORIES), "NODE_CATEGORIES deve estar congelado");
  assert.ok(Object.isFrozen(sim.PLANT_CATALOG), "PLANT_CATALOG deve estar congelado");
  assert.ok(Object.isFrozen(sim.PRESETS), "PRESETS deve estar congelado");

  for (const catId of EXPECTED_CATEGORY_IDS) {
    const cat = sim.NODE_CATEGORIES[catId];
    assert.ok(cat, `Categoria ${catId} deve existir`);
    assert.ok(Object.isFrozen(cat), `Categoria ${catId} deve estar congelada`);
    assert.equal(cat.id, catId);
    assert.equal(typeof cat.label, "string");
    assert.equal(typeof cat.short, "string");
    assert.equal(typeof cat.accent, "string");
  }

  assert.ok(Array.isArray(sim.PLANT_CATALOG) && sim.PLANT_CATALOG.length >= 14, "PLANT_CATALOG deve conter ao menos 14 itens");
  for (const item of sim.PLANT_CATALOG) {
    assert.ok(Object.isFrozen(item), `Item ${item.id} do catálogo deve estar congelado`);
    assert.ok(item.id && item.label && item.category && item.detail, `Item ${item.id} deve ter id, label, category e detail`);
    assert.ok(sim.NODE_CATEGORIES[item.category], `Categoria ${item.category} de ${item.id} deve existir em NODE_CATEGORIES`);
  }

  assert.deepEqual(Object.keys(sim.PRESETS).sort(), [...EXPECTED_PRESET_IDS].sort(), "PRESETS deve conter exatamente os 6 cenários esperados");
  for (const presetId of EXPECTED_PRESET_IDS) {
    const preset = sim.PRESETS[presetId];
    assert.ok(Object.isFrozen(preset), `Preset ${presetId} deve estar congelado`);
    assert.ok(Array.isArray(preset.nodes), `Preset ${presetId} deve possuir nodes`);
    assert.ok(Array.isArray(preset.edges), `Preset ${presetId} deve possuir edges`);
  }
});

/* ============================================================================
 * 1. VERIFICAÇÃO MATEMÁTICA EXATA DOS 6 PRESETS
 * ============================================================================ */

test("Preset estacoes-ordem-total: ordem total com 5 arestas de Hasse", () => {
  const state = sim.createStateFromPreset("estacoes-ordem-total");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.nodeCount, 6);
  assert.equal(report.reflexive.valid, true);
  assert.equal(report.symmetric.valid, false);
  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.transitive.valid, true);
  assert.equal(report.partialOrder.valid, true);
  assert.equal(report.totalOrder.valid, true);
  assert.equal(report.equivalence.valid, false);
  assert.equal(report.classification.code, "total-order");

  assert.deepEqual(report.minimalElements, ["E1-DISP"]);
  assert.deepEqual(report.maximalElements, ["EST-501"]);
  assert.equal(report.incomparablePairs.length, 0);

  assert.equal(report.hasseEdges.length, 5, "Redução de Hasse da cadeia de 6 estações deve ter 5 arestas");
  assert.ok(hasEdge(report.hasseEdges, "E1-DISP", "E2-ENV"));
  assert.ok(hasEdge(report.hasseEdges, "E2-ENV", "E3-TAMP"));
  assert.ok(hasEdge(report.hasseEdges, "E3-TAMP", "E4-SEL"));
  assert.ok(hasEdge(report.hasseEdges, "E4-SEL", "E5-EJEC"));
  assert.ok(hasEdge(report.hasseEdges, "E5-EJEC", "EST-501"));
  assert.ok(report.hasseEdges.every((e) => e.from !== e.to), "Hasse não deve conter auto-laços");
});

test("Preset hidraulica-ordem-parcial: ordem parcial não total com {P-101, P-102} incomparável", () => {
  const state = sim.createStateFromPreset("hidraulica-ordem-parcial");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.nodeCount, 6);
  assert.equal(report.reflexive.valid, true);
  assert.equal(report.symmetric.valid, false);
  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.transitive.valid, true);
  assert.equal(report.partialOrder.valid, true);
  assert.equal(report.totalOrder.valid, false);
  assert.equal(report.classification.code, "partial-order");

  assert.ok(hasPair(report.incomparablePairs, "P-101", "P-102"), "P-101 e P-102 devem ser incomparáveis");
  assert.deepEqual(report.minimalElements, ["TK-101"]);
  assert.deepEqual(report.maximalElements, ["BIC-202"]);
  assert.equal(report.hasseEdges.length, 6, "Diagrama de Hasse hidráulico deve ter 6 arestas de cobertura");
});

test("Preset fluxo-direto-mesa: sem fechos reflexivo/transitivo, apenas antissimétrica", () => {
  const state = sim.createStateFromPreset("fluxo-direto-mesa");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.nodeCount, 7);
  assert.equal(report.reflexive.valid, false);
  assert.equal(report.symmetric.valid, false);
  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.transitive.valid, false);
  assert.equal(report.partialOrder.valid, false);
  assert.equal(report.totalOrder.valid, false);
  assert.equal(report.equivalence.valid, false);

  assert.ok(report.reflexive.counterexamples.length > 0, "Deve reportar nós sem auto-laço");
  assert.ok(report.symmetric.counterexamples.length > 0, "Deve reportar arestas sem volta");
  assert.equal(report.antisymmetric.counterexamples.length, 0);
  assert.ok(report.transitive.counterexamples.length > 0, "Deve reportar atalhos transitivos ausentes");
});

test("Preset scada-bidirecional: reflexiva e simétrica, falha em antissimetria e transitividade", () => {
  const state = sim.createStateFromPreset("scada-bidirecional");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.nodeCount, 6);
  assert.equal(report.reflexive.valid, true);
  assert.equal(report.symmetric.valid, true);
  assert.equal(report.antisymmetric.valid, false);
  assert.equal(report.transitive.valid, false);
  assert.equal(report.partialOrder.valid, false);
  assert.equal(report.totalOrder.valid, false);

  assert.ok(report.antisymmetric.counterexamples.length > 0, "Deve apontar pares bidirecionais distintos");
  assert.ok(report.transitive.counterexamples.length > 0, "Deve apontar conexões indiretas estação-PLC-estação ausentes");
});

test("Preset hierarquia-ihm: poset com {MAN-PNE, SUP-QUA} incomparável", () => {
  const state = sim.createStateFromPreset("hierarquia-ihm");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.reflexive.valid, true);
  assert.equal(report.symmetric.valid, false);
  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.transitive.valid, true);
  assert.equal(report.partialOrder.valid, true);
  assert.equal(report.totalOrder.valid, false);
  assert.equal(report.classification.code, "partial-order");

  assert.ok(hasPair(report.incomparablePairs, "MAN-PNE", "SUP-QUA"), "MAN-PNE e SUP-QUA devem ser incomparáveis");
  assert.deepEqual(report.minimalElements, ["OP-IHM"]);
  assert.deepEqual(report.maximalElements, ["ENG-AUT"]);
  assert.equal(report.hasseEdges.length, 4);
});

test("Preset vazio: zero vértices/arestas e classificação empty", () => {
  const state = sim.createStateFromPreset("vazio");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.nodeCount, 0);
  assert.equal(report.edgeCount, 0);
  assert.equal(report.partialOrder.valid, false);
  assert.equal(report.totalOrder.valid, false);
  assert.equal(report.equivalence.valid, false);
  assert.equal(report.classification.code, "empty");
  assert.deepEqual(report.hasseEdges, []);
  assert.deepEqual(report.minimalElements, []);
  assert.deepEqual(report.maximalElements, []);
});

/* ============================================================================
 * 2. CASOS DE BORDA MATEMÁTICOS CRÍTICOS EM analyzeRelation
 * ============================================================================ */

test("Conjunto unitário {A}: sem laço falha reflexividade; com laço (A,A) satisfaz todas as ordens e equivalência", () => {
  const unitNoLoop = sim.analyzeRelation([{ id: "A", label: "A" }], []);
  assert.equal(unitNoLoop.reflexive.valid, false);
  assert.equal(unitNoLoop.symmetric.valid, true);
  assert.equal(unitNoLoop.antisymmetric.valid, true);
  assert.equal(unitNoLoop.transitive.valid, true);
  assert.equal(unitNoLoop.partialOrder.valid, false);
  assert.equal(unitNoLoop.totalOrder.valid, false);
  assert.equal(unitNoLoop.equivalence.valid, false);

  const unitWithLoop = sim.analyzeRelation(
    [{ id: "A", label: "A" }],
    [{ from: "A", to: "A", label: "id" }]
  );
  assert.equal(unitWithLoop.reflexive.valid, true);
  assert.equal(unitWithLoop.symmetric.valid, true);
  assert.equal(unitWithLoop.antisymmetric.valid, true);
  assert.equal(unitWithLoop.transitive.valid, true);
  assert.equal(unitWithLoop.partialOrder.valid, true);
  assert.equal(unitWithLoop.totalOrder.valid, true);
  assert.equal(unitWithLoop.equivalence.valid, true);
  assert.deepEqual(unitWithLoop.minimalElements, ["A"]);
  assert.deepEqual(unitWithLoop.maximalElements, ["A"]);
  assert.deepEqual(unitWithLoop.hasseEdges, []);
});

test("Transitividade com x === z: {(A,B), (B,A)} sem (A,A)/(B,B) deve falhar com contraexemplos (A,B,A) e (B,A,B)", () => {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" }
  ];
  const edges = [
    { from: "A", to: "B" },
    { from: "B", to: "A" }
  ];
  const report = sim.analyzeRelation(nodes, edges);

  assert.equal(report.transitive.valid, false);
  assert.ok(
    report.transitive.counterexamples.some((c) => c.from === "A" && c.via === "B" && c.to === "A"),
    "Deve reportar contraexemplo (A, B, A)"
  );
  assert.ok(
    report.transitive.counterexamples.some((c) => c.from === "B" && c.via === "A" && c.to === "B"),
    "Deve reportar contraexemplo (B, A, B)"
  );
});

test("Antissimetria permite auto-laços: {(A,A), (B,B), (A,B)} é antissimétrica", () => {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" }
  ];
  const edges = [
    { from: "A", to: "A" },
    { from: "B", to: "B" },
    { from: "A", to: "B" }
  ];
  const report = sim.analyzeRelation(nodes, edges);

  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.antisymmetric.counterexamples.length, 0);
  assert.equal(report.partialOrder.valid, true);
  assert.equal(report.totalOrder.valid, true);
});

test("Equivalência pura: duas componentes completas {A,B} e {C} resultam em 2 classes de equivalência", () => {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" },
    { id: "C", label: "C" }
  ];
  const edges = [
    { from: "A", to: "A" },
    { from: "B", to: "B" },
    { from: "A", to: "B" },
    { from: "B", to: "A" },
    { from: "C", to: "C" }
  ];
  const report = sim.analyzeRelation(nodes, edges);

  assert.equal(report.reflexive.valid, true);
  assert.equal(report.symmetric.valid, true);
  assert.equal(report.antisymmetric.valid, false);
  assert.equal(report.transitive.valid, true);
  assert.equal(report.partialOrder.valid, false);
  assert.equal(report.totalOrder.valid, false);
  assert.equal(report.equivalence.valid, true);
  assert.equal(report.classification.code, "equivalence");

  const normalizedClasses = report.equivalence.classes.map((cls) => [...cls].sort()).sort((a, b) => a[0].localeCompare(b[0]));
  assert.deepEqual(normalizedClasses, [["A", "B"], ["C"]]);
});

test("Matriz booleana M_R, orderedPairs e contagens (auto-laços e pares bidirecionais) são consistentes", () => {
  const state = sim.createStateFromPreset("scada-bidirecional");
  const report = sim.analyzeRelation(state.nodes, state.edges);

  assert.equal(report.selfLoopCount, 6);
  assert.equal(report.bidirectionalPairCount, 5);
  assert.equal(report.matrix.ids.length, 6);
  assert.equal(report.matrix.cells.length, 6);
  for (let i = 0; i < 6; i++) {
    assert.equal(report.matrix.cells[i].length, 6);
    assert.equal(report.matrix.cells[i][i], 1, "Diagonal de scada-bidirecional deve ser 1");
  }
  assert.equal(report.orderedPairs.length, state.edges.length);
  assert.ok(report.orderedPairs.some((p) => p.isSelfLoop === true));
  assert.ok(report.orderedPairs.some((p) => p.isBidirectional === true));
});

/* ============================================================================
 * 3. INCLUSÃO E REMOÇÃO DINÂMICA (SEM MUTAÇÃO IN-PLACE)
 * ============================================================================ */

test("addNode adiciona vértice dentro do viewBox 960x560 e rejeita ID duplicado ou vazio sem mutar estado", () => {
  const base = sim.createStateFromPreset("vazio");
  const baseSnap = JSON.stringify(base);

  const emptyId = sim.addNode(base, { id: "   ", label: "Inválido", category: "sensor" });
  assert.equal(emptyId.ok, false);
  assert.equal(JSON.stringify(base), baseSnap, "Estado original não deve sofrer mutação");

  const added = sim.addNode(base, { id: "PIT-301", label: "Manômetro", category: "sensor" });
  assert.equal(added.ok, true);
  assert.equal(added.state.nodes.length, 1);
  assert.equal(added.node.id, "PIT-301");
  assert.ok(added.node.x > 0 && added.node.x < 960, "Posição automática x deve caber em 960");
  assert.ok(added.node.y > 0 && added.node.y < 560, "Posição automática y deve caber em 560");
  assert.equal(JSON.stringify(base), baseSnap, "Estado original permanece intacto");

  const dup = sim.addNode(added.state, { id: "PIT-301", label: "Duplicado", category: "sensor" });
  assert.equal(dup.ok, false);
  assert.equal(added.state.nodes.length, 1);
});

test("addEdge aceita aresta simples, auto-laço e bidirecional; rejeita duplicata e nó inexistente", () => {
  let state = sim.createStateFromPreset("vazio");
  state = sim.addNode(state, { id: "N1", label: "Nó 1", category: "estacao" }).state;
  state = sim.addNode(state, { id: "N2", label: "Nó 2", category: "valvula" }).state;
  const snap = JSON.stringify(state);

  const missingNode = sim.addEdge(state, { from: "N1", to: "INEXISTENTE" });
  assert.equal(missingNode.ok, false);
  assert.equal(JSON.stringify(state), snap);

  const selfLoop = sim.addEdge(state, { from: "N1", to: "N1", label: "auto" });
  assert.equal(selfLoop.ok, true);
  assert.ok(hasEdge(selfLoop.state.edges, "N1", "N1"));
  assert.equal(JSON.stringify(state), snap);

  const bidir = sim.addEdge(selfLoop.state, { from: "N1", to: "N2", label: "comm", bidirectional: true });
  assert.equal(bidir.ok, true);
  assert.ok(hasEdge(bidir.state.edges, "N1", "N2"));
  assert.ok(hasEdge(bidir.state.edges, "N2", "N1"));

  const dupEdge = sim.addEdge(bidir.state, { from: "N1", to: "N2", label: "dup" });
  assert.equal(dupEdge.ok, false);
});

test("removeNode elimina o nó e todas as suas arestas incidentes sem deixar órfãs", () => {
  let state = sim.createStateFromPreset("scada-bidirecional");
  const snap = JSON.stringify(state);

  const removed = sim.removeNode(state, "PLC-001");
  const nextState = removed.state || removed;
  assert.equal(JSON.stringify(state), snap, "removeNode não deve mutar o estado original");
  assert.ok(!nextState.nodes.some((n) => n.id === "PLC-001"), "PLC-001 deve ser removido");
  assert.ok(
    nextState.edges.every((e) => e.from !== "PLC-001" && e.to !== "PLC-001"),
    "Nenhuma aresta órfã ligada a PLC-001 pode permanecer"
  );
  assert.equal(nextState.nodes.length, 5);
  assert.equal(nextState.edges.length, 5, "Devem restar apenas os 5 auto-laços das estações");
});

test("removeEdge e toggleEdge operam de forma pura sobre pares específicos", () => {
  const base = sim.createStateFromPreset("scada-bidirecional");
  const snap = JSON.stringify(base);

  const afterRemove = sim.removeEdge(base, "PLC-001", "E1-DISP");
  const s1 = afterRemove.state || afterRemove;
  assert.equal(JSON.stringify(base), snap);
  assert.equal(hasEdge(s1.edges, "PLC-001", "E1-DISP"), false);
  assert.equal(hasEdge(s1.edges, "E1-DISP", "PLC-001"), true, "Sentido inverso deve permanecer");

  const afterToggleOn = sim.toggleEdge(s1, "PLC-001", "E1-DISP", "cmd");
  const s2 = afterToggleOn.state || afterToggleOn;
  assert.equal(hasEdge(s2.edges, "PLC-001", "E1-DISP"), true);

  const afterToggleOff = sim.toggleEdge(s2, "PLC-001", "E1-DISP");
  const s3 = afterToggleOff.state || afterToggleOff;
  assert.equal(hasEdge(s3.edges, "PLC-001", "E1-DISP"), false);
});

/* ============================================================================
 * 4. FECHOS ALGORÍTMICOS E AUTO-LAYOUT
 * ============================================================================ */

test("Fechos reflexivo e transitivo convertem fluxo-direto-mesa em Ordem Parcial e Ordem Total", () => {
  const base = sim.createStateFromPreset("fluxo-direto-mesa");
  const baseSnap = JSON.stringify(base);

  const refl = sim.applyReflexiveClosure(base);
  const reflState = refl.state || refl;
  assert.equal(JSON.stringify(base), baseSnap);
  assert.equal(sim.analyzeRelation(reflState.nodes, reflState.edges).reflexive.valid, true);

  const closed = sim.applyTransitiveClosure(reflState);
  const closedState = closed.state || closed;
  const report = sim.analyzeRelation(closedState.nodes, closedState.edges);

  assert.equal(report.reflexive.valid, true);
  assert.equal(report.antisymmetric.valid, true);
  assert.equal(report.transitive.valid, true);
  assert.equal(report.partialOrder.valid, true);
  assert.equal(report.totalOrder.valid, true);
  assert.equal(report.classification.code, "total-order");
});

test("applySymmetricClosure torna qualquer relação simétrica sem mutar estado original", () => {
  const base = sim.createStateFromPreset("fluxo-direto-mesa");
  const baseSnap = JSON.stringify(base);

  const sym = sim.applySymmetricClosure(base);
  const symState = sym.state || sym;
  assert.equal(JSON.stringify(base), baseSnap);

  const report = sim.analyzeRelation(symState.nodes, symState.edges);
  assert.equal(report.symmetric.valid, true);
  assert.equal(report.symmetric.counterexamples.length, 0);
});

test("autoLayoutNodes posiciona todos os nós dentro do viewBox 960x560 sem sobreposição", () => {
  for (const presetId of ["estacoes-ordem-total", "hidraulica-ordem-parcial", "scada-bidirecional", "hierarquia-ihm"]) {
    const base = sim.createStateFromPreset(presetId);
    const baseSnap = JSON.stringify(base);
    const laidOut = sim.autoLayoutNodes(base);
    const nextState = laidOut.state || laidOut;
    assert.equal(JSON.stringify(base), baseSnap);

    for (const node of nextState.nodes) {
      assert.ok(node.x >= 40 && node.x <= 920, `${presetId}/${node.id} x=${node.x} fora dos limites seguros de 960`);
      assert.ok(node.y >= 30 && node.y <= 530, `${presetId}/${node.id} y=${node.y} fora dos limites seguros de 560`);
    }

    for (let i = 0; i < nextState.nodes.length; i++) {
      for (let j = i + 1; j < nextState.nodes.length; j++) {
        const a = nextState.nodes[i];
        const b = nextState.nodes[j];
        const dx = Math.abs(a.x - b.x);
        const dy = Math.abs(a.y - b.y);
        assert.ok(dx > 20 || dy > 20, `${presetId}: nós ${a.id} e ${b.id} sobrepostos (${a.x},${a.y}) vs (${b.x},${b.y})`);
      }
    }
  }
});
