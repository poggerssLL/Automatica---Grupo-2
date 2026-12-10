# Etapa 04 — Relações Binárias, Ordens e Estados (Módulo 4)

**UNIFEI • ECAA08 Automática • Grupo 2 — Projeto Aqua Index (2026.2)**

> **Acesso direto ao simulador no portal:** [`doc/etapa-04-relacoes.html#simulador`](../doc/etapa-04-relacoes.html#simulador)  
> O portal estático é publicado via **GitHub Pages** a partir da raiz do repositório (`index.html`), integrando todas as etapas sem backend externo.

---

## 1. Escopo e aderência à planta Aqua Index

Este módulo implementa o **Simulador Gráfico Interativo de Relações** aplicado à **máquina pneumática conceitual e simulada de envasamento de água em copos** (Setores 000 a 500, mesa indexadora com estações `E1` a `E5`, rede hidráulica, supervisão SCADA e perfis IHM).

- **Vértices ($V$):** máquinas, estações, válvulas, bombas, sensores, estados ou perfis operacionais da envasadora.
- **Arestas ($E \subseteq V \times V$):** tubulações, esteiras, trajetos de copos, enlaces de comunicação SCADA ou relações de precedência/autorização.
- **Fronteira conceitual:** todos os cenários representam modelos acadêmicos e didáticos de simulação, sem acionamento físico nem comunicação direta com o Automation Studio.

### Cenários pré-configurados da planta (6 presets)

| ID do Cenário | Título | Estrutura / Elementos da Planta | Classificação esperada |
| :--- | :--- | :--- | :--- |
| `estacoes-ordem-total` | Estações · Ordem Total | Cadeia `E1-DISP ≤ E2-ENV ≤ E3-TAMP ≤ E4-SEL ≤ E5-EJEC ≤ EST-501` com auto-laços e fecho transitivo | **Ordem Parcial** e **Ordem Total** |
| `hidraulica-ordem-parcial` | Rede Hidráulica · Ordem Parcial | `TK-101` → linhas paralelas `P-101` e `P-102` → `MAN-200` → `DOS-201` → `BIC-202` com fechos (`P-101` e `P-102` incomparáveis) | **Ordem Parcial** (não Total) |
| `fluxo-direto-mesa` | Fluxo Direto · Sem Fecho | `MAG-100 → E1-DISP → E2-ENV → E3-TAMP → E4-SEL → E5-EJEC → EST-501` (somente passos imediatos, sem laços nem atalhos) | Antissimétrica (não reflexiva, não transitiva) |
| `scada-bidirecional` | Comunicação SCADA ↔ Estações | `PLC-001 ↔ E1-DISP, E2-ENV, E3-TAMP, E4-SEL, E5-EJEC` com auto-laços de diagnóstico | **Reflexiva** e **Simétrica** (não antissimétrica) |
| `hierarquia-ihm` | Permissões IHM · Hasse | `OP-IHM ≤ MAN-PNE ≤ ENG-AUT` e `OP-IHM ≤ SUP-QUA ≤ ENG-AUT` (`MAN-PNE` e `SUP-QUA` incomparáveis) | **Ordem Parcial** (vista Hasse) |
| `vazio` | Grafo Livre | Conjunto vazio ($|V| = 0, |E| = 0$) para construção do zero | Grafo vazio |

---

## 2. Funcionalidades dinâmicas do simulador

- **Edição dinâmica do grafo:** inclusão e remoção de vértices (via catálogo da planta `PLANT_CATALOG` ou criação personalizada por ID, rótulo e categoria) e de arestas sem perda de estado.
- **Auto-laços e pares bidirecionais:** suporte nativo a auto-laços $(u, u)$ renderizados externamente ao centroide e a pares bidirecionais $(u, v)$ e $(v, u)$ desenhados como arcos curvos separados para evitar sobreposição.
- **Manipulação direta no palco SVG (`960×560`):** ferramentas para selecionar/arrastar nós, conectar pares por clique, adicionar vértice no clique, alternar rótulos, organizar layout automático (`autoLayoutNodes`), desfazer e restaurar cenário.
- **Matriz booleana interativa ($M_R$):** exibe a relação em forma matricial; clicar em qualquer célula $(u, v)$ alterna a presença da aresta (com a diagonal principal representando os auto-laços).
- **Fechos algorítmicos e vista Hasse:** aplicação em um clique do **Fecho Reflexivo**, **Fecho Simétrico** e **Fecho Transitivo (Warshall)**, além de modo **Vista Hasse** que atenua auto-laços e arestas transitivas redundantes em ordens parciais.

---

## 3. Critérios matemáticos verificados em tempo real

A função pura `analyzeRelation(nodes, edges)` recalcula a cada alteração no grafo:

1. **Reflexiva:** $\forall x \in V,\ (x, x) \in R$ — destaca nós sem auto-laço como contraexemplos.
2. **Simétrica:** $\forall (x, y) \in R,\ (y, x) \in R$ — destaca arestas sem retorno correspondente.
3. **Antissimétrica:** $\forall (x, y) \in R,\ (y, x) \in R \implies x = y$ — permite auto-laços e destaca pares bidirecionais distintos como contraexemplos.
4. **Transitiva:** $\forall (x, y) \in R \land (y, z) \in R,\ (x, z) \in R$ (inclusive $x = z$) — projeta no SVG a aresta fantasma $(x \to z)$ ausente ao inspecionar o contraexemplo.
5. **Classificação composta:**
   - **Ordem Parcial (Poset):** Reflexiva $\land$ Antissimétrica $\land$ Transitiva (com elementos minimais/maximais e redução de Hasse).
   - **Ordem Total (Cadeia):** Ordem Parcial $\land$ Comparabilidade total ($\forall x, y \in V,\ (x, y) \in R \lor (y, x) \in R$), destacando pares incomparáveis quando falsa.
   - **Relação de Equivalência (bônus):** Reflexiva $\land$ Simétrica $\land$ Transitiva, exibindo as classes de equivalência.

---

## 4. Testes automatizados locais

Para validar o motor matemático, a aderência de DOM/CSS e a integração no portal:

```bash
node --test tests/etapa-04-simulator.test.cjs tests/etapa-04-visual-versioning.test.cjs
```

Para validar também os testes de regressão do portal e das etapas anteriores:

```bash
node --test tests/portal-harmonization.test.cjs tests/etapa-02-visual-versioning.test.cjs tests/etapa-03-visual-versioning.test.cjs
```
