# DST Crafting Menu (React)

Recriação fiel do menu de crafting do Don't Starve Together, usando os **assets e
dados reais** do jogo (`scripts/scripts/*.lua` + atlas de imagens extraídos).

## Rodar

```bash
cd dst-crafting-ui
npm install
npm run dev          # http://localhost:5173
```

## Dados reais (pipeline)

As 900+ receitas são extraídas direto dos arquivos do jogo por um parser:

```bash
node scripts/parse-recipes.cjs   # -> src/gameData.json
```

Ele lê de `../scripts/scripts/`:
- `recipes.lua` — receitas, ingredientes, tech, builder_tag/skill, produto, numtogive
- `recipes_filter.lua` — a qual filtro cada receita pertence + agrupamento por personagem
- `constants.lua` — tabela `TECH` (tech → árvore/nível)
- `strings.lua` — nomes (`NAMES`) e descrições (`RECIPE_DESC`)

Saída (`src/gameData.json`): `{ recipes, filters, techMap }`.
Reexecute o parser sempre que reextrair os `.lua`/imagens.

## Sistemas implementados

- **Filtros** (na ordem do jogo) — personagem é o primeiro; favoritos só no botão ⭐ do topo.
- **Sort** (4 modos): Padrão, Craftáveis primeiro, Favoritos primeiro, Alfabético.
- **Favoritos** — persistidos em `localStorage`.
- **Bancadas (crafting stations)** — sidebar à direita, toggle manual ("estou perto dela").
  - Hierarquia por nível de árvore: Alchemy Engine (Science 2) cobre Science Machine (Science 1);
    Shadow Manipulator (Magic 3) cobre Prestihatitator (Magic 2). Ver `src/stations.js`.
  - Receita travada por bancada mostra **cadeado + ícone do prédio** e, no detalhe,
    "Requer: <Bancada>" (clique p/ ativar).
- **Receitas de personagem** — se a receita é de outro personagem, mostra cadeado + avatar
  e "Requer: <Personagem>". Sem cadeado mudo: só trava por bancada ou personagem.
- **Estados de slot**: craftável normal; sem ingredientes = translúcido; travado = cadeado.

## Inventário, canvas de árvores e scrollbar

- **Scrollbar estilo DST** — componente [`src/components/ScrollArea.jsx`](src/components/ScrollArea.jsx)
  (trilho + alça-diamante de madeira + setas, via `scrollbar_*`). Usado na grade, nos cards
  de árvore e no painel de info. Substitui a scrollbar nativa.
- **Inventário editável** — estado `inventory` (persistido em `localStorage('dst_inv')`,
  inicia de `STARTER_INVENTORY` em `logic.js`). Adicione clicando no `+` dos slots da grade,
  das folhas da árvore, nos steppers `+/−` dos ingredientes do detalhe, ou pela busca do
  **painel Inventário** (rodapé direito). Afeta have/qty, o botão Construir e o sort "Craftáveis".
- **Canvas de múltiplas árvores** — arraste uma receita da grade para o painel direito e ela
  vira um **card de árvore** movível/fechável ([`TreeCard`](src/App.jsx)); a árvore de
  **seleção** continua como card fixo ("Seleção"). Drag-and-drop HTML5 + reposição por pointer.
- **Mobile**: ainda pendente (fase separada).

## Scraper de mobs (wiki.gg)

Baixa as imagens dos mobs de `dontstarve.wiki.gg` (prefere a página `/DST`):

```bash
node scripts/scrape-mobs.cjs            # todos os mobs da Category:Mobs
node scripts/scrape-mobs.cjs "Deerclops/DST"   # testar um só
```

- Percorre `Category:Mobs` (e subcategorias), monta a lista de mobs e, pra cada um,
  usa a página `Mob/DST` se existir, senão a base.
- Pega a imagem-retrato (casa pelo nome do mob, ignora ícones de UI). Casos de nome
  divergente ficam em `OVERRIDES` no script (ex: Fire Hound → `Red_Hound.png`).
- Salva em `public/assets/mobs/<Mob>.png` (resume: pula o que já existe).
- Escreve `scripts/mobs-manifest.json` com `saved` / `missing` — a **checklist**.

Estado atual: **377 mobs salvos, 0 faltando**. Pra revisar lacunas:
`node -e "console.log(require('./scripts/mobs-manifest.json').missing)"`

## Scraper de fontes (boulders / plantas / árvores)

```bash
node scripts/scrape-sources.cjs   # Category:Mineable Objects + Category:Plants -> public/assets/sources/
```

104 entidades (Boulder, Sapling, Reeds, Flower, Salt/Nitre Formation, Marble Pillar,
Moon Glass, árvores, etc.). Checklist em `scripts/sources-manifest.json`.

## Árvore de procedência dos materiais

O painel à direita mostra, pro item selecionado, de onde vem cada material:
- ingrediente **craftável** (boards, rope, cutstone…) expande recursivamente (até 4 níveis);
- material **cru** vira folha com um selo da fonte no mundo (mob / árvore / planta / minério).

Mapa em [`src/sources-map.js`](src/sources-map.js) (`SOURCES`: tipo → **array** de fontes,
cada uma com entidade + imagem + `kind`). Os 186 materiais crus estão cobertos.
Quando há **múltiplas fontes**, a seta `←` fica sem cor e as fontes aparecem separadas por
vírgula, cada uma colorida pelo seu tipo (ex: `← Boulder (minério), Túmulos (objeto), Rei Porco (mob)`).
A árvore é montada em `buildSourceTree()` ([`src/logic.js`](src/logic.js)) e renderizada
pelo componente `TreeNode` em [`src/App.jsx`](src/App.jsx). Materiais sem fonte mapeada
aparecem como folha simples (sem selo) — basta adicionar entradas no `SOURCES`.

**Clicar em qualquer item ou fonte** abre um painel com a descrição do wiki.gg (bioma,
como obter, etc.). Como a extensão `extracts` está desativada no wiki.gg, o `InfoPanel`
busca a seção 0 via `action=parse` (CORS `origin=*`) e extrai os parágrafos com `DOMParser`.

## Arquivos

- `src/gameData.json` — dados gerados (não editar à mão).
- `src/logic.js` — filtros, sort, status de receita, inventário mock.
- `src/stations.js` — bancadas, árvores de tech e resolução de requisito.
- `src/App.jsx` — UI. `src/index.css` — visual.
- `public/assets/{menu,avatars,icons,items}` — PNGs extraídos.
