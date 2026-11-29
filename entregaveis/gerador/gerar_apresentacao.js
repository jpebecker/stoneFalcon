// F9: gera entregaveis/apresentacao.pptx a partir de resumo.json (aba "Resumo para slides" do Excel).
// Uso:  node gerar_apresentacao.js   (antes: recalcular.py, exportar_resumo.py e, se o fluxo do sistema mudou, exportar_fluxos.py)
// Todo número do deck passa por N(), que registra a célula de origem em entregaveis/checagem-numeros.md.
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const AQUI = __dirname;
// Fotos da equipe ficam fora do Git: só entram com --com-fotos, num arquivo também ignorado.
const COM_FOTOS = process.argv.includes("--com-fotos");
const SAIDA = path.join(AQUI, "..", COM_FOTOS ? "apresentacao-com-fotos.pptx" : "apresentacao.pptx");
const TELAS = path.join(AQUI, "..", "telas");
const R = JSON.parse(fs.readFileSync(path.join(AQUI, "resumo.json"), "utf8"));
const SKILL_THEME = process.env.APPLY_THEME_JS;

// ---------- identidade (StoneFalcon: verde-pedra + rosa PinkFalcon; sem marca da Stone) ----------
const HEX = { tinta: "10201A", pedra: "128C5E", pedraForte: "0B6342", pedraFundo: "E2F3EB", falcao: "D63384",
  falcaoFundo: "FBE7F2", cinza: "46564F", cinzaClaro: "76847D", linha: "E4E4DC", branco: "FFFFFF", erro: "B3261E", azul: "2A78D6" };
const THEME = { name: "StoneFalcon", headFontFace: "Calibri", bodyFontFace: "Calibri",
  colors: { dk1: HEX.tinta, lt1: HEX.branco, dk2: HEX.pedraForte, lt2: HEX.pedraFundo, accent1: HEX.pedra, accent2: HEX.falcao,
    accent3: HEX.cinza, accent4: HEX.azul, accent5: HEX.erro, accent6: "9A5B00", hlink: HEX.pedra, folHlink: HEX.pedraForte } };

// ---------- números: formatação pt-BR e rastreio ----------
const usos = [];
let slideAtual = 0;
let slideIndicadores = 0;
const br = (v, d = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const F = {
  mi: (v) => (v < 0 ? "−" : "") + "R$ " + br(Math.abs(v) / 1e6, 2) + " mi",
  mil: (v) => "R$ " + br(v / 1e3, v < 1e5 ? 1 : 0) + " mil",
  mil1: (v) => "R$ " + br(v / 1e3, v % 1000 ? 1 : 0) + " mil",   // parcelas que precisam somar à vista
  brl4: (v) => "R$ " + br(v, 3),
  brl2: (v) => "R$ " + br(v, 2),
  pct: (v) => br(v * 100, 0) + "%",
  pct1: (v) => br(v * 100, 1) + "%",
  mes: (v) => (typeof v === "number" ? "mês " + v : "não se paga em 36 meses"),
  num: (v) => br(v, 0),
  num1: (v) => br(v, 1),
  x: (v) => br(v, 1) + "×",
};
function N(chave, fmt) {
  if (!(chave in R.numeros)) throw new Error("Número sem origem no Excel: " + chave);
  const v = R.numeros[chave];
  const txt = F[fmt](v);
  usos.push({ slide: slideAtual, chave, txt, ...R.origem[chave] });
  return txt;
}
function D(rotulo, txt, chaves) {   // número derivado de dois ou mais números do Resumo
  usos.push({ slide: slideAtual, chave: chaves.join(" + "), txt, rotulo, celula: "derivado de " + chaves.map((c) => R.origem[c].celula).join(", "), origem: "conta simples no slide" });
  return txt;
}

// ---------- referências de mercado (A03): só o que foi aberto na fonte original ----------
const CONFERIDO = "28/11/2026";
const STANFORD = "https://hai.stanford.edu/ai-index/2026-ai-index-report";
const GARTNER = "https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027";
const REFS = {
  adocao: { txt: "88%", fonte: "Stanford AI Index 2026, cap. Economia", rotulo: "Organizações pesquisadas que usam IA (agentes: um dígito em quase toda função)", url: STANFORD + "/economy", publicado: "13/04/2026" },
  incidentes: { txt: "362", fonte: "Stanford AI Index 2026", rotulo: "Incidentes de IA documentados", url: STANFORD, publicado: "13/04/2026" },
  incidentes_2024: { txt: "233", fonte: "Stanford AI Index 2026", rotulo: "Incidentes de IA documentados em 2024", url: STANFORD, publicado: "13/04/2026" },
  cancelados: { txt: "40%", fonte: "Gartner, comunicado à imprensa", rotulo: "Previsão: mais de 40% dos projetos de IA agêntica cancelados até o fim de 2027", url: GARTNER, publicado: "25/06/2025" },
};
function REF(chave) {   // como N(), para número que vem de fora da planilha
  if (!(chave in REFS)) throw new Error("Número sem fonte: " + chave);
  const r = REFS[chave];
  usos.push({ slide: slideAtual, chave, txt: r.txt, rotulo: r.rotulo, celula: r.url, origem: "publicado em " + r.publicado + ", conferido em " + CONFERIDO });
  return r.txt;
}

// ---------- apresentação ----------
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";   // 13,333 × 7,5 pol.
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "StoneFalcon: proposta ao board";
pres.author = "Equipe StoneFalcon (UFSC)";
pres.subject = "Desafio StoneLab: plataforma institucional de agentes de IA";
// Cores em hex (mesmas do tema): o deck sai certo mesmo sem aplicar o tema depois.
const C = { text1: HEX.tinta, text2: HEX.pedraForte, background1: HEX.branco, background2: HEX.pedraFundo, accent1: HEX.pedra,
  accent2: HEX.falcao, accent3: HEX.cinza, accent4: HEX.azul, accent5: HEX.erro };
const W = 13.333;

const RODAPE = "Protótipo acadêmico (UFSC / StoneLab) · não é um produto da Stone · piloto simulado; premissas a validar";
const rodape = (color) => ({ text: { text: RODAPE, options: { x: 0.6, y: 7.0, w: 9, h: 0.3, fontSize: 10, color, margin: 0 } } });
pres.defineSlideMaster({
  title: "CONTEUDO",
  background: { color: HEX.branco },
  objects: [
    rodape(C.accent3),
    { placeholder: { options: { name: "titulo", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 1.0, fontSize: 30, bold: true,
      color: C.text1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "ESCURO",
  background: { color: HEX.tinta },
  objects: [
    rodape("A9B8B0"),
    { placeholder: { options: { name: "titulo", type: "title", x: 0.8, y: 0.6, w: 11.7, h: 1.6, fontSize: 34, bold: true,
      color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});

const TOTAL = 24;      // slides principais (ordem em docs/STORYBOARD.md)
const N_ANEXOS = 10;    // numerados à parte (A1…), fora da contagem principal
function novo(master, secao, titulo) {
  slideAtual += 1;
  const s = pres.addSlide({ masterName: master, sectionTitle: secao });
  if (typeof titulo === "function") titulo = titulo();   // títulos com números: registra no slide certo
  if (titulo) s.addText(titulo, { placeholder: "titulo" });
  s.addText(slideAtual > TOTAL ? "A" + (slideAtual - TOTAL) : slideAtual + "/" + TOTAL, { isTextBox: true, x: 12.0, y: 7.0, w: 0.7, h: 0.3,
    margin: 0, fontSize: 10, align: "right", color: master === "ESCURO" ? C.background2 : C.accent3 });
  return s;
}
function subtitulo(s, texto, cor = C.text2) { txt(s, texto, { x: 0.67, y: 0.85, w: 12, h: 0.4, fontSize: 18, bold: true, color: cor }); }
const cor = (text, color) => ({ text, options: { color } });
function mes(rotulo, deslocamento, comPiloto = true) {   // mês do cronograma: construção + piloto + deslocamento
  const v = R.numeros.projeto_meses + (comPiloto ? R.numeros.piloto_meses : 0) + deslocamento;
  return D(rotulo, br(v), comPiloto ? ["projeto_meses", "piloto_meses"] : ["projeto_meses"]);
}
function premissa(nome, fmt) {   // premissa citada no corpo do slide, com origem registrada
  const p = R.premissas.find((x) => x.nome === nome);
  const t = F[fmt](p.valor);
  usos.push({ slide: slideAtual, chave: p.nome, txt: t, rotulo: p.descricao, celula: "Premissas!D" + p.linha, origem: p.status });
  return t;
}
function txt(s, texto, o) { s.addText(texto, { isTextBox: true, margin: 0, fontSize: 15, color: C.text1, valign: "top", ...o }); }
function cartao(s, x, y, w, h, cor = C.background2, nome) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: cor }, line: { color: cor }, rectRadius: 0.12, objectName: nome });
}
function circulo(s, x, y, d, rotulo, cor = C.accent1) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: cor }, line: { color: cor } });
  s.addText(rotulo, { isTextBox: true, x, y, w: d, h: d, align: "center", valign: "middle", fontSize: 16, bold: true, color: C.background1, margin: 0 });
}
const FLUXOS = JSON.parse(fs.readFileSync(path.join(AQUI, "fluxos.json"), "utf8"));
const min = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });   // igual ao num() da tela
function usoFluxo(chave, caminho, txtSlide, rotulo, origem) {
  usos.push({ slide: slideAtual, chave: chave + "." + caminho, txt: txtSlide, rotulo, celula: "fluxos.json: " + chave + ".fluxo." + caminho, origem });
  return txtSlide;
}
function FL(chave, campo) {   // número do fluxo do sistema, com a origem que a própria tela mostra
  const f = FLUXOS[chave].fluxo;
  return usoFluxo(chave, campo, min(f[campo]), FLUXOS[chave].processo + ": " + campo, campo.startsWith("as_is") ? f.origem_as_is : f.origem_to_be);
}
const SELOS = { simulado: ["FDF1D8", "9A5B00"], "hipótese": ["FDF1D8", "9A5B00"], estimado: ["E5EDFC", "275EC4"], medido: ["E2F3EB", "0B6342"], novo: ["E5EDFC", "275EC4"], humano: ["FFFFFF", "46564F"] };
function selo(s, x, y, w, texto, tipo) {
  const [fundo, c] = SELOS[tipo];
  s.addText(texto, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y, w, h: 0.21, fill: { color: fundo },
    line: { color: tipo === "humano" ? HEX.linha : fundo }, fontSize: 9, bold: true, color: c, align: "center", valign: "middle", margin: 0 });
}
function ligacoes(s, f, x0, x1, topo, alt) {   // curvas entre o passo de hoje e o bloco que o substitui
  const w = x1 - x0, meio = (i, total) => ((i + 0.5) * alt) / total;
  f.blocos.forEach((b, j) => b.substitui.forEach((pid) => {
    const i = f.passos.findIndex((p) => p.id === pid);
    if (i < 0) return;
    const y1 = meio(i, f.passos.length), y2 = meio(j, f.blocos.length);
    s.addShape("custGeom", { x: x0, y: topo, w, h: alt, fill: { color: HEX.branco, transparency: 100 }, line: { color: HEX.pedra, width: 1.5 },
      points: [{ x: 0, y: y1, moveTo: true }, { x: w, y: y2, curve: { type: "cubic", x1: w / 2, y1, x2: w / 2, y2 } }] });
  }));
}
function PL(campo, fmt, rotulo) {   // número do mês do piloto simulado, pedido ao sistema
  const t = F[fmt](FLUXOS.piloto[campo]);
  usos.push({ slide: slideAtual, chave: "piloto." + campo, txt: t, rotulo, celula: "fluxos.json: piloto." + campo, origem: "simulado" });
  return t;
}
function fluxograma(s, chave) {
  const f = FLUXOS[chave].fluxo;
  const curta = (o) => o.replace(/ \([^)]*\)/g, "");   // no slide só o selo; a explicação vai nas notas
  const tipo = (o) => curta(o).split(" ")[0];
  const esq = 0.6, dir = 7.6, col = 5.1, topo = 2.25, alt = 4.1;
  const n = f.passos.length, m = f.blocos.length;
  const meio = (i, total) => topo + ((i + 0.5) * alt) / total;
  txt(s, "AS IS · hoje: " + FL(chave, "as_is_min") + " min", { x: esq, y: 1.52, w: 2.6, h: 0.3, fontSize: 15, bold: true });
  selo(s, esq + 2.65, 1.54, 1.0, curta(f.origem_as_is), tipo(f.origem_as_is));
  txt(s, "TO BE: " + FL(chave, "to_be_min") + " min", { x: dir, y: 1.52, w: 1.9, h: 0.3, fontSize: 15, bold: true, color: C.text2 });
  selo(s, dir + 1.95, 1.54, 1.65, curta(f.origem_to_be), tipo(f.origem_to_be));
  if (f.as_is_declarado_min !== f.as_is_min) {
    txt(s, "declarado " + FL(chave, "as_is_declarado_min") + " min → " + f.origem_as_is + " " + min(f.as_is_min) + " min: ROI recalculado para " + (f.as_is_min < f.as_is_declarado_min ? "baixo" : "cima"),
      { x: esq, y: 1.88, w: 7, h: 0.26, fontSize: 11, bold: true, color: "9A5B00" });
  }
  ligacoes(s, f, esq + col, dir, topo, alt);
  const cartaoFluxo = (x, y, h, fundo, borda) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: col, h, fill: { color: fundo }, line: { color: borda, width: 1 }, rectRadius: 0.07 });
  const hp = Math.min(alt / n - 0.08, 0.9);
  f.passos.forEach((p, i) => {
    const y = meio(i, n) - hp / 2, base = "passos." + p.id;
    cartaoFluxo(esq, y, hp, "F6F5F1", HEX.linha);
    txt(s, p.titulo, { x: esq + 0.15, y: y + hp / 2 - 0.26, w: col - 0.3, h: 0.25, fontSize: 13, bold: true });
    const medido = p.minutos_medido;
    const origem = medido === null ? "hipótese" : p.origem_medida;
    const tempo = medido === null || medido === p.minutos ? min(medido ?? p.minutos) + " min" : "declarado " + min(p.minutos) + " → " + min(medido) + " min";
    usoFluxo(chave, base, tempo, p.titulo, origem);
    txt(s, tempo, { x: esq + 0.15, y: y + hp / 2 + 0.03, w: 1.75, h: 0.21, fontSize: 10, color: C.accent3 });
    selo(s, esq + 1.95, y + hp / 2 + 0.02, 0.85, origem, origem);
    if (!f.blocos.some((b) => b.substitui.includes(p.id))) selo(s, esq + 2.9, y + hp / 2 + 0.02, 1.15, "continua humano", "humano");
  });
  const NOMES = { dados: ["▤", "Dados"], agente: ["✦", "Agente"] };
  f.blocos.forEach((b, j) => {
    const h = 0.85, y = meio(j, m) - h / 2, [icone, nome] = NOMES[b.tipo] || ["•", b.tipo];
    cartaoFluxo(dir, y, h, "E2F3EB", "8CCBB0");
    txt(s, icone + " " + b.titulo, { x: dir + 0.15, y: y + 0.15, w: col - 0.3, h: 0.28, fontSize: 13, bold: true });
    txt(s, nome, { x: dir + 0.15, y: y + 0.51, w: 0.8, h: 0.21, fontSize: 10, color: C.accent3 });
    if (!b.substitui.length) selo(s, dir + 1.0, y + 0.5, 1.1, "novo controle", "novo");
  });
  const delta = FL(chave, "delta_min") + " min por tarefa a menos · " + usoFluxo(chave, "delta_pct", F.pct(f.delta_pct), "Tempo liberado", f.origem_to_be) + " do tempo liberado";
  txt(s, delta, { x: esq, y: 6.52, w: 5.1, h: 0.3, fontSize: 14, bold: true, color: C.text2 });
  selo(s, esq + 5.2, 6.55, 1.65, "estimado + hipótese", "estimado");
}
function marca(s, x, y, t) {   // ícone do StoneFalcon (o mesmo da extensão)
  s.addImage({ path: path.join(AQUI, "..", "..", "extensao", "icones", "icone128.png"), x, y, w: t, h: t, altText: "Ícone do StoneFalcon" });
}
function imagem(s, arq, x, y, w, alt, recorte, [larg, altura] = [2367, 1119]) {   // recorte [x, y, w, h] em pixels do print: mesma tela, só o trecho
  const [px, py, pw, ph] = recorte || [0, 0, larg, altura], escala = w / pw, h = ph * escala;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x - 0.04, y: y - 0.04, w: w + 0.08, h: h + 0.08, fill: { color: HEX.linha }, line: { color: HEX.linha }, rectRadius: 0.06 });
  const arquivo = { path: path.join(TELAS, arq), x, y, altText: alt };
  s.addImage(recorte ? { ...arquivo, w: larg * escala, h: altura * escala, sizing: { type: "crop", x: px * escala, y: py * escala, w, h } } : { ...arquivo, w, h });
  return h;
}
function numerados(s, itens, x, y, dy, w) {   // passos numerados, um embaixo do outro
  itens.forEach((passo, i) => {
    circulo(s, x, y + i * dy, 0.46, String(i + 1));
    txt(s, passo, { x: x + 0.62, y: y + i * dy - 0.07, w, h: 0.6, fontSize: 15, valign: "middle" });
  });
}
const eixo = { catAxisLabelColor: HEX.cinza, valAxisLabelColor: HEX.cinza, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, valGridLine: { color: HEX.linha, size: 0.75 }, catGridLine: { style: "none" },
  legendFontFace: "+mn-lt", legendFontSize: 11, legendColor: HEX.cinza, titleFontFace: "+mn-lt", titleColor: HEX.tinta, titleFontSize: 13 };

// "medido" é só nome interno da planilha: o dado do piloto é simulado
const nomeCenario = (n) => (n === "Base medido" ? "Base com dados simulados" : n);
// Resultado acumulado com o nome no fim de cada linha (sem legenda). Devolve as posições para anotar.
function acumulado(s, g, series) {   // series: [{ nome (da planilha), cor, rotulo, destaque }]
  const dados = R.g1.slice(1), col = (nome) => dados.map((l) => l[R.g1[0].indexOf(nome)] / 1e6);
  const todos = series.flatMap((x) => col(x.nome)), min = Math.floor(Math.min(...todos)), max = Math.ceil(Math.max(...todos));
  const plot = { x: 0.06, y: 0.02, w: 0.68, h: 0.9 };   // fixo, com eixo definido: as anotações caem nos pontos
  const px = (mes) => g.x + g.w * (plot.x + plot.w * (mes + 0.5) / dados.length);
  const py = (v) => g.y + g.h * (plot.y + plot.h * (max - v) / (max - min));
  s.addChart(pres.charts.LINE, series.map((x) => ({ name: nomeCenario(x.nome), labels: dados.map((l) => String(l[0])), values: col(x.nome) })), {
    ...g, ...eixo, chartColors: series.map((x) => x.cor), lineSize: 2.5, lineDataSymbol: "none", showTitle: false, showLegend: false,
    valGridLine: { style: "none" }, valAxisMinVal: min, valAxisMaxVal: max, valAxisMajorUnit: 1, valAxisLabelFormatCode: "0",
    catAxisLabelFrequency: 6, catAxisLabelPos: "low", layout: plot,
    altText: "Resultado acumulado em R$ milhões, meses 0 a 36: " + series.map((x) => x.rotulo.replace("\n", ", ")).join("; ") });
  txt(s, "Resultado acumulado, R$ mi (eixo: meses)", { x: g.x, y: g.y - 0.35, w: 5, h: 0.3, fontSize: 12, color: C.accent3 });
  series.forEach((x) => txt(s, x.rotulo, { x: px(dados.length - 1) + 0.12, y: py(col(x.nome)[dados.length - 1]) - 0.24, w: 2.3, h: 0.48,
    fontSize: 12, bold: x.destaque, color: x.destaque ? x.cor : C.accent3, valign: "middle" }));
  return { px, py };
}

pres.addSection({ title: "Abertura" });
{
  const s = novo("ESCURO", "Abertura");
  marca(s, 0.8, 0.8, 1.1);
  txt(s, [{ text: "A " }, cor("Stone", "1FB37A"), { text: " pode democratizar a IA sem descentralizar o controle" }],
    { x: 0.8, y: 2.25, w: 11, h: 1.9, fontSize: 44, bold: true, color: C.background1 });
  txt(s, "StoneFalcon: a fábrica governada de agentes de IA", { x: 0.8, y: 4.45, w: 11, h: 0.6, fontSize: 24, color: "1FB37A" });
  txt(s, "Desafio StoneLab · UFSC · 2026", { x: 0.8, y: 5.2, w: 11, h: 0.5, fontSize: 18, color: C.background2 });
  s.addNotes("[0:15] A Stone pode democratizar a IA sem descentralizar o controle. É isso que vamos mostrar. Somos o StoneFalcon, um protótipo acadêmico: pessoas e dados são fictícios.");
}

// Equipe (iniciais; com --com-fotos, usa telas/equipe/*.jpg)
{
  const s = novo("ESCURO", "Abertura", [{ text: "A equipe " }, cor("PinkFalcon", HEX.falcao), { text: " une informação, química e economia" }]);
  const equipe = [["Abraham Felix", "Ciência da Informação", "abraham"], ["João Pedro", "Ciência da Informação", "joao-pedro"],
    ["Kananda", "Química tecnológica", "kananda"], ["Victor", "Economia", "victor"], ["Yanne", "Ciência da Informação", "yanne"]];
  equipe.forEach(([nome, curso, arq], i) => {
    const x = 0.97 + i * 2.29, y = i % 2 ? 4.4 : 4.15;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 2.19, h: 1.8, fill: { color: "1B3A2E" }, line: { color: "2E4A3E" }, rectRadius: 0.1 });
    const foto = path.join(TELAS, "equipe", arq + ".jpg"), d = 2.0, fx = x + 0.095, fy = y - 1.8;
    if (COM_FOTOS && fs.existsSync(foto)) s.addImage({ path: foto, x: fx, y: fy, w: d, h: d, rounding: true, altText: "Foto de " + nome });
    else circulo(s, fx, fy, d, nome.split(" ").map((p) => p[0]).join(""));
    txt(s, nome, { x, y: y + 0.28, w: 2.19, h: 0.35, fontSize: 18, bold: true, color: "1FB37A", align: "center" });
    txt(s, curso + "\nUFSC", { x, y: y + 0.85, w: 2.19, h: 0.6, fontSize: 14, color: C.background1, align: "center" });
  });
  s.addNotes("[0:10] Somos a PinkFalcon, da UFSC: Ciência da Informação, Química tecnológica e Economia.");
}

pres.addSection({ title: "Problema" });
// Contexto
{
  const s = novo("CONTEUDO", "Abertura", "A Stone fez da IA seu jeito de ser; agora toda área quer criar");
  const marcos = [["2023", "Nasce a área de Generative AI, com casos de uso em operações core, junto das áreas de negócio"],
    ["2025", "O sucesso dos casos internos leva a Stone a adotar “IA como jeito de ser” como pilar de crescimento"],
    ["Agora", "Reestruturar o time de GenAI para uma adoção descentralizada, com ownership nas áreas e uso consistente e seguro"]];
  s.addShape(pres.shapes.LINE, { x: 1.2, y: 2.35, w: 10.8, h: 0, line: { color: HEX.linha, width: 2 } });
  marcos.forEach(([ano, t], i) => {
    const x = 0.9 + i * 4.1;
    circulo(s, x, 1.95, 0.8, ano === "Agora" ? "→" : "✓", i === 2 ? C.accent2 : C.accent1);
    txt(s, ano, { x, y: 2.95, w: 3.6, h: 0.5, fontSize: 22, bold: true, color: i === 2 ? C.accent2 : C.text2 });
    txt(s, t, { x, y: 3.45, w: 3.6, h: 1.4, fontSize: 15, color: C.accent3 });
  });
  cartao(s, 0.6, 5.2, 12.1, 1.25, C.background2, "meta");
  txt(s, [{ text: "A meta da Stone: ", options: { bold: true, color: C.text2 } },
    { text: "qualquer colaborador, sem saber programar, cria agentes autônomos para a própria rotina (atendimento, operações, logística, RH), sem acionar um AI Engineer para cada nova demanda." }],
    { x: 0.95, y: 5.42, w: 11.4, h: 0.9, fontSize: 17, valign: "middle" });
  s.addNotes("[0:20] Em 2023 nasceu a área de GenAI. Em 2025, IA virou pilar. Agora toda área quer os próprios agentes, sem esperar um AI Engineer. Fonte: desafio, seções 1 e 2.1.");
}

// Por que agora (referências de mercado)
{
  const s = novo("CONTEUDO", "Problema", "A IA já é padrão e os agentes só começam: a hora de dar controle é agora");
  const cartoes = [
    [() => REF("adocao"), "das organizações pesquisadas já usam IA; agentes ainda são raros", "A área cria o próprio agente", REFS.adocao, C.accent1],
    [() => REF("incidentes"), "incidentes de IA documentados, ante " + REFS.incidentes_2024.txt + " em 2024", "Trilha, aprovação humana e pausa", REFS.incidentes, C.accent2],
    [() => "+" + REF("cancelados"), "dos projetos de agentes serão cancelados até o fim de 2027, diz a Gartner: custo, valor incerto ou risco", "Custo, retorno e risco por agente", REFS.cancelados, C.text2]];
  cartoes.forEach(([numero, d, nosso, r, c], i) => {
    const x = 0.6 + i * 4.1;
    cartao(s, x, 1.75, 3.8, 4.55, C.background2, "ref" + i);
    txt(s, numero(), { x: x + 0.3, y: 2.0, w: 3.2, h: 1.0, fontSize: 60, bold: true, color: c });
    txt(s, d, { x: x + 0.3, y: 3.15, w: 3.2, h: 1.2, fontSize: 16 });
    txt(s, "No StoneFalcon", { x: x + 0.3, y: 4.5, w: 3.2, h: 0.3, fontSize: 12, bold: true, color: C.accent3 });
    txt(s, nosso, { x: x + 0.3, y: 4.82, w: 3.2, h: 0.65, fontSize: 16, bold: true, color: C.text2 });
    txt(s, [{ text: r.fonte + " · " + r.publicado.slice(3), options: { hyperlink: { url: r.url } } }], { x: x + 0.3, y: 5.8, w: 3.3, h: 0.3, fontSize: 10, color: C.accent3 });
  });
  REF("incidentes_2024");
  s.addNotes("[0:20] A IA já é padrão: " + REF("adocao") + " das organizações pesquisadas usam, mas agentes ainda são raros. Os incidentes documentados foram de " + REF("incidentes_2024") + " para " + REF("incidentes") + ". E a Gartner prevê que mais de " + REF("cancelados") + " dos projetos de agentes serão cancelados até 2027. Quem começa agora precisa começar com controle.");
}

// A dor
{
  const s = novo("CONTEUDO", "Problema", "Sem plataforma, a pressa das áreas vira shadow IT");
  const forcas = [
    ["1", "Operações e Negócio", "Querem automatizar processos com IA, com agilidade, sem fila de engenharia.", C.accent1],
    ["2", "Engenharia e Segurança", "Não podem liberar acessos sem governança e não têm headcount para um agente sob medida por time.", C.text2],
    ["3", "Sustentabilidade da escala", "A IA precisa escalar de forma sustentável no custo, na segurança e na robustez.", C.accent2]];
  forcas.forEach(([n, t, d, cor], i) => {
    const x = 0.6 + i * 4.1;
    cartao(s, x, 1.75, 3.8, 3.3, C.background2, "forca" + n);
    circulo(s, x + 0.35, 2.05, 0.7, n, cor);
    txt(s, t, { x: x + 0.35, y: 2.95, w: 3.2, h: 0.5, fontSize: 20, bold: true });
    txt(s, d, { x: x + 0.35, y: 3.5, w: 3.15, h: 1.4, fontSize: 15, color: C.accent3 });
  });
  txt(s, [{ text: "O risco de não decidir: ", options: { bold: true, color: C.accent2 } },
    { text: "cada time liga uma ferramenta low-code por conta própria, sem controle de acesso, sem auditoria e com dados sensíveis saindo da empresa." }],
    { x: 0.6, y: 5.45, w: 12.1, h: 0.9, fontSize: 17 });
  s.addNotes("[0:20] Operações quer agilidade. Engenharia e Segurança não podem liberar acesso sem governança. A escala precisa fechar no custo e na segurança. Sem plataforma, cada área resolve por fora. Fonte: desafio, seção 2.1.");
}

pres.addSection({ title: "Solução" });
// Por que institucional
{
  const s = novo("CONTEUDO", "Solução", "Low-code genérico solta a criação; o StoneFalcon também a controla");
  const cab = (t, fill, cor) => ({ text: t, options: { bold: true, color: cor, fill: { color: fill }, fontSize: 15 } });
  const linhas = [
    ["Quem constrói", "Colaboradores isolados (shadow IT)", "Qualquer colaborador, na infraestrutura oficial; o Estúdio monta o agente a partir de uma descrição em português"],
    ["Governança", "Limitada ou inexistente", "Catálogo governado, ciclo de vida com versões, revisão em quatro olhos para risco alto e pausa de emergência"],
    ["Escala e integração", "Casos isolados, sem integração", "Conectores aos sistemas internos, rodando com as permissões de quem disparou o agente"],
    ["Segurança e compliance", "Risco de vazamento de dados", "Guardrails silenciosos: dados pessoais viram marcadores antes do modelo; trilha de auditoria encadeada"]];
  const rows = [[cab("Dimensão", HEX.tinta, HEX.branco), cab("Low-code genérico", HEX.cinza, HEX.branco), cab("StoneFalcon", HEX.falcao, HEX.branco)]];
  linhas.forEach(([d, g, f]) => rows.push([{ text: d, options: { bold: true } }, { text: g, options: { color: HEX.cinza } }, { text: f }]));
  s.addTable(rows, { x: 0.6, y: 1.65, w: 12.1, colW: [2.6, 3.2, 6.3], fontSize: 15, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 1 }, rowH: [0.5, 0.95, 0.95, 0.95, 0.95], valign: "middle", margin: 0.1 });
  txt(s, "Tabela do desafio, preenchida com o que a plataforma entrega. Custo comparado no Anexo E.",
    { x: 0.6, y: 6.45, w: 12.1, h: 0.35, fontSize: 12, color: C.accent3 });
  s.addNotes("[0:20] A criação continua livre, mas dentro da infraestrutura oficial: governança central, permissão de quem executa, dados mascarados e trilha. No protótipo, isso já funciona.");
}

// A solução em um quadro (A08): a tabela de blocos de docs/ARCHITECTURE.md, uma fonte só
{
  const s = novo("CONTEUDO", "Solução", "Cada módulo ajuda quem usa e protege quem responde");
  const [cab, , ...linhas] = fs.readFileSync(path.join(AQUI, "..", "..", "docs", "ARCHITECTURE.md"), "utf8")
    .split("### Visão em blocos")[1].split("\n## ")[0].split("\n").filter((l) => l.startsWith("|"))
    .map((l) => l.split("|").slice(1, 6).map((x) => x.replace(/[*`]/g, "").trim()));   // sem a coluna de módulos
  const longas = linhas.flatMap((l) => l.slice(1)).filter((x) => x.split(/\s+/).length > 8);
  if (cab[3] !== "Como protege" || !linhas.length || linhas.length > 6 || longas.length) throw new Error("Tabela de blocos fora do formato do slide: " + longas.join(" | "));
  const rows = [[{ text: "", options: { fill: { color: HEX.branco } } },
    ...linhas.map((l) => ({ text: l[0], options: { bold: true, color: HEX.branco, fill: { color: HEX.pedraForte }, fontSize: 18, align: "center" } }))]];
  cab.slice(1).forEach((pergunta, i) => rows.push([{ text: pergunta, options: { bold: true, color: HEX.pedraForte, fill: { color: HEX.pedraFundo } } },
    ...linhas.map((l) => ({ text: l[i + 1] }))]));
  s.addTable(rows, { x: 0.6, y: 1.5, w: 12.1, colW: [1.85, ...linhas.map(() => 10.25 / linhas.length)], fontSize: 15, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 1 }, rowH: [0.6, 1.1, 1.1, 1.1, 1.1], valign: "middle", margin: 0.1 });
  s.addNotes("[0:25] São cinco blocos. Quem conhece a tarefa cria o agente descrevendo em português. Na execução, dados pessoais são mascarados e ação sensível espera uma pessoa. Sistema novo entra por um caminho com risco e aprovador. Controle avisa, pausa e explica. E a decisão sai de custo, retorno e adoção. O detalhe técnico está no Anexo J.");
}

pres.addSection({ title: "Demonstração" });
// Da ideia à execução (demo)
{
  const s = novo("CONTEUDO", "Demonstração", "A pessoa da área cria e publica um agente em três passos");
  imagem(s, "01-estudio-canvas.png", 0.6, 3.05, 7.6, "Canvas do processo de troca de maquininha, montado a partir do Estúdio", [491, 408, 1172, 302]);
  s.addShape(pres.shapes.LINE, { x: 8.95, y: 3.3, w: 0, h: 2.6, line: { color: HEX.linha, width: 2 } });
  const passos = [["1", "Descreve", "Marina conta a troca de maquininha em português, sem código"],
    ["2", "Testa", "Roda no sandbox e vê o fluxo, o risco e o custo"],
    ["3", "Publica", "O agente entra no catálogo governado, pronto para executar"]];
  passos.forEach(([n, t, d], i) => {
    const y = 3.02 + i * 1.32;
    circulo(s, 8.67, y, 0.56, n, i === 1 ? C.accent2 : C.accent1);
    txt(s, t, { x: 9.39, y: y + 0.02, w: 3.5, h: 0.4, fontSize: 17, bold: true });
    txt(s, d, { x: 9.39, y: y + 0.42, w: 3.5, h: 0.85, fontSize: 13, color: C.accent3 });
  });
  s.addNotes("[1:15 – DEMO] Antes: Helena → Início → Reiniciar a demo → Simular os 3 meses do piloto. 1) Marina: Estúdio → exemplo 'Troca de maquininha com estoque' → Testar no sandbox (Padaria L1001, escolher o modelo, escrever o relato) → Publicar. 2) Rafael: Processos → Triagem de chargebacks → Eletrônicos Relâmpago (L1003) → Executar → Confirmar ação. Para mostrar o canvas deste slide: Estúdio → mesmo exemplo → Montar o processo, sem publicar. Se algo falhar, trocar para o vídeo.");
}

// Caso RH
{
  const s = novo("CONTEUDO", "Demonstração", () => [{ text: "No RH, uma resposta pode cair de " + FL("carla", "as_is_min") + " min para cerca de " + FL("carla", "to_be_min") + " min", options: { fontSize: 28 } }]);
  fluxograma(s, "carla");
  s.addNotes("[0:20] O caso da Carla, no RH. Hoje são quatro passos; os " + FL("carla", "as_is_min") + " minutos são a hipótese declarada, ainda sem medição. Com o agente, a ficha, a política e a resposta viram três blocos; receber a pergunta continua humano. O depois é estimado do desenho do agente, mais a conferência humana, que é hipótese.");
}

// Caso Suporte (o caso principal da Marina)
{
  const s = novo("CONTEUDO", "Demonstração", () => [{ text: "No suporte, responder um lojista pode cair de " + FL("marina", "as_is_min") + " para " + FL("marina", "to_be_min") + " min", options: { fontSize: 28 } }]);
  fluxograma(s, "marina");
  s.addNotes("[0:20] O caso da Marina. A área declarou " + FL("marina", "as_is_declarado_min") + " minutos; o piloto simulado mede " + FL("marina", "as_is_min") + ", e o retorno é recalculado para baixo. O depois é estimado do desenho do agente, mais a conferência humana, que é hipótese. Os números são os da tela Antes e depois.");
}

// Governança e segurança
pres.addSection({ title: "Controle" });
{
  const s = novo("CONTEUDO", "Controle", "A segurança vem de fábrica: o criador não configura nada");
  const h = imagem(s, "02-execucao-acao-sensivel.png", 0.6, 1.65, 6.6, "Execução da triagem de chargebacks aguardando confirmação para reter repasses", [402, 130, 1355, 880]);
  txt(s, "A ação restrita (reter repasses) espera a confirmação de quem disparou; os dados consultados já chegam mascarados.",
    { x: 0.6, y: 1.65 + h + 0.2, w: 6.6, h: 0.7, fontSize: 13, color: C.accent3 });
  const itens = [["Guardrails silenciosos", "CPF, CNPJ, cartão, e-mail e segredos viram marcadores antes do modelo"],
    ["Permissão de quem disparou", "O agente não tem mais acesso que a pessoa que o executa"],
    ["Fluxo por classificação", "Dado confidencial não vaza para uma ferramenta de nível menor"],
    ["Revisão em quatro olhos", "Agente de risco alto só publica com a revisão da Segurança"],
    ["Pausa de emergência", "Para o agente e barra até as ações já pendentes"],
    ["Auditoria encadeada", "Cada evento guarda o hash do anterior: alterar quebra a cadeia"]];
  itens.forEach(([t, d], i) => {
    const x = 7.55 + (i % 2) * 2.62, y = 1.65 + Math.floor(i / 2) * 1.62;
    cartao(s, x, y, 2.47, 1.47, C.background2, "gov" + i);
    txt(s, t, { x: x + 0.15, y: y + 0.1, w: 2.2, h: 0.55, fontSize: 14, bold: true, color: C.text2, valign: "middle" });
    txt(s, d, { x: x + 0.15, y: y + 0.72, w: 2.2, h: 0.7, fontSize: 12, color: C.accent3 });
  });
  s.addNotes("[0:20] O criador não precisa lembrar de nada: dados pessoais viram marcadores, o agente usa a permissão de quem disparou, risco alto passa pela Segurança e a auditoria é encadeada. No print, a retenção de repasses espera o Rafael.");
}

// A09: as respostas novas à banca, na ordem de docs/STORYBOARD.md
{
  const s = novo("CONTEUDO", "Controle", "Todo resultado mostra em que o agente se baseou");
  imagem(s, "24-recibo.png", 0.6, 1.7, 7.6, "Recibo de decisão da triagem: quem disparou, o que rodou e o selo Confere com a trilha", [402, 520, 1356, 599]);
  numerados(s, ["Quem disparou e com que entrada, já mascarada", "Qual versão do desenho rodou", "Cada consulta, com a permissão usada",
    "Quem aprovou a ação sensível, e quando", "O recibo confere com a trilha encadeada"], 8.6, 1.75, 0.9, 3.5);
  s.addNotes("[0:20] Perguntaram baseado em quê o agente decide. Cada execução tem um recibo: quem disparou, qual versão, o que consultou, com que permissão e quem aprovou. Se alguém mexer no registro, a trilha acusa.");
}
{
  const s = novo("CONTEUDO", "Controle", "A plataforma pega o agente ruim e o dono corrige");
  txt(s, "Nota por versão (tela Saúde)", { x: 0.6, y: 1.45, w: 7, h: 0.3, fontSize: 13, bold: true, color: C.accent3 });
  imagem(s, "25-qualidade.png", 0.6, 1.8, 7.4, "Saúde: triagem de chargebacks com a nota por versão", [408, 361, 947, 213]);
  txt(s, "Adoção semanal por área (Finanças, aba Uso)", { x: 0.6, y: 3.9, w: 7, h: 0.3, fontSize: 13, bold: true, color: C.accent3 });
  imagem(s, "26-uso.png", 0.6, 4.25, 7.4, "Adoção semanal de Atendimento e de Prevenção a Fraudes", [408, 641, 1267, 320]);
  numerados(s, ["Quem usa avalia se o retorno serviu", "O dono revisa uma amostra por semana", "Cada versão ganha uma nota",
    "Nota baixa abre um alerta ao dono", "A versão corrigida fecha o alerta"], 8.4, 1.85, 0.9, 3.7);
  const [antes, depois] = [FLUXOS.qualidade.versoes[0], FLUXOS.qualidade.versoes[FLUXOS.qualidade.versoes.length - 1]];
  const nota = (v) => { const x = br(v.nota); usos.push({ slide: slideAtual, chave: "qualidade.v" + v.versao, txt: x, rotulo: FLUXOS.qualidade.processo + ": nota da v" + v.versao, celula: "fluxos.json: qualidade.versoes", origem: "simulado" }); return x; };
  txt(s, "No piloto, a triagem foi corrigida: nota " + nota(antes) + " → " + nota(depois) + ".",
    { x: 8.4, y: 6.4, w: 4.4, h: 0.5, fontSize: 14, bold: true, color: C.text2 });
  s.addNotes("[0:25] Quem usa avalia, o dono revisa uma amostra e cada versão ganha nota. No piloto simulado a triagem de chargebacks foi mal: a nota era " + nota(antes) + " de 100, o alerta abriu, o dono publicou outra versão, a nota foi a " + nota(depois) + " e o alerta fechou. É a governança funcionando. A adoção aparece por área, toda semana.");
}
{
  const s = novo("CONTEUDO", "Controle", "Todo sistema tem um caminho de entrada, com risco e aprovador");
  const cab = (x) => ({ text: x, options: { bold: true, color: HEX.branco, fill: { color: HEX.tinta } } });
  const maiuscula = (x) => (x === "n8n" ? x : x[0].toUpperCase() + x.slice(1));
  const rows = [[cab("Degrau"), cab("Risco"), cab("Quem aprova")]];
  FLUXOS.degraus.forEach((d, i) => rows.push([{ text: i + 1 + " · " + maiuscula(d.nome), options: { bold: true } }, { text: maiuscula(d.risco) }, { text: maiuscula(d.aprova) }]));
  s.addTable(rows, { x: 0.6, y: 1.65, w: 7.9, colW: [2.7, 0.9, 4.3], fontSize: 14, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 1 }, rowH: [0.45, 0.82, 0.82, 0.82, 0.82, 0.82], valign: "middle", margin: 0.08 });
  imagem(s, "27-escada-de-integracao.png", 8.9, 1.69, 3.8, "Plugin Arquivos e Planilhas marcado como degrau 3, arquivo ou planilha", [408, 274, 621, 542]);
  txt(s, "No piloto, a planilha de escalas do Atendimento entrou pelo degrau 3.", { x: 8.9, y: 5.2, w: 3.8, h: 0.7, fontSize: 14, bold: true, color: C.text2 });
  s.addNotes("[0:20] E o sistema que não tem API? Entra por um degrau: API oficial, n8n, planilha ou pedido a uma pessoa, cada um com risco e aprovador. O último, robô de tela, está só documentado. Quanto mais frágil o caminho, mais controle.");
}
{
  const s = novo("CONTEUDO", "Controle", "Quem nunca programou aprende fazendo, com guia na tela");
  imagem(s, "22-primeiros-passos.png", 1.0, 1.5, 11.3, "Início da Marina com o roteiro guiado e o cartão Primeiros passos", [408, 293, 1912, 583]);
  ["Guia do criador, aberto de dentro do produto", "Trilha de treinamento em módulos, com exercícios", "Primeiros passos e roteiro guiado na tela",
    "Embaixadores em cada área (programa proposto)"].forEach((passo, i) => {
    const x = 0.6 + i * 3.08;
    circulo(s, x, 5.55, 0.46, String(i + 1));
    txt(s, passo, { x: x + 0.58, y: 5.48, w: 2.3, h: 0.9, fontSize: 15 });
  });
  s.addNotes("[0:20] Como alguém que nunca programou aprende? Quatro apoios: o guia dentro do produto, uma trilha com exercícios, os primeiros passos e o roteiro guiado na tela, e um embaixador na área, que é um programa proposto.");
}

// Os 5 indicadores
{
  const s = novo("CONTEUDO", "Controle", "A própria plataforma mede os cinco indicadores, por agente e por área");
  slideIndicadores = slideAtual;
  imagem(s, "06-painel-executivo.png", 0.6, 1.7, 7.5, "Painel executivo com os cinco indicadores", [402, 148, 1923, 971]);
  const ind = [["Tempo de execução", "redução do tempo por tarefa: minutos à mão × execução + conferência"],
    ["Custo operacional", "economia por operação: trabalho à mão × custo de modelos por execução"],
    ["Produtividade", "tarefas concluídas sem intervenção e horas liberadas"],
    ["Taxa de erros", "escaladas e falhas, com o motivo, contra o retrabalho manual"],
    ["ROI", "valor gerado ÷ custo no período e projeção de 36 meses"]];
  ind.forEach(([t, d], i) => {
    const y = 1.65 + i * 0.98;
    circulo(s, 8.45, y + 0.02, 0.48, String(i + 1), C.accent1);
    txt(s, t, { x: 9.1, y, w: 3.6, h: 0.35, fontSize: 16, bold: true });
    txt(s, d, { x: 9.1, y: y + 0.36, w: 3.6, h: 0.6, fontSize: 12, color: C.accent3 });
  });
  const doPainel = (campo, txt, rotulo) => { usos.push({ slide: slideAtual, chave: "painel." + campo, txt, rotulo, celula: "fluxos.json: painel." + campo, origem: "simulado" }); return txt; };
  s.addNotes("[0:20] Os cinco critérios, com os nomes exatos: tempo de execução, custo operacional, produtividade, taxa de erros e ROI, por agente e por área. Na imagem, os números vêm do histórico simulado; no piloto, viram medição. Se perguntarem: o painel projeta payback no mês " + doPainel("payback", br(FLUXOS.painel.payback), "Payback projetado pelo Painel") + " porque usa o tempo e o custo do histórico; o deck usa as premissas da equipe, " + N("payback_base", "mes") + ". O roteador ali economiza " + doPainel("roteador_pct", F.pct(FLUXOS.painel.roteador_pct), "Economia do roteador no Painel") + "; a planilha calcula " + N("economia_roteador", "pct") + " no mix de agentes da demo.");
}

// Valor potencial (A07): o mês do piloto simulado e o processo de maior ganho
{
  const s = novo("CONTEUDO", "Controle", () => "No piloto, duas áreas liberam " + PL("horas_liberadas", "num", "Horas liberadas em 30 dias") + " horas de trabalho por mês");
  const f = FLUXOS.piloto.fluxo;
  selo(s, 0.6, 1.6, 1.0, "simulado", "simulado");
  txt(s, PL("horas_liberadas", "num", "Horas liberadas em 30 dias") + " h", { x: 0.6, y: 2.0, w: 4.3, h: 1.4, fontSize: 88, bold: true, color: C.accent1 });
  txt(s, "liberadas por mês em Atendimento e Prevenção a Fraudes", { x: 0.6, y: 3.45, w: 4.1, h: 0.8, fontSize: 20, bold: true });
  txt(s, "≈ " + PL("ganho_brl", "mil", "Tempo liberado que vira ganho, em 30 dias") + " por mês em ganho", { x: 0.6, y: 4.45, w: 4.1, h: 0.4, fontSize: 18, color: C.text2 });
  txt(s, "São " + PL("elegiveis", "num", "Pessoas elegíveis no piloto") + " pessoas no piloto. O caso base considera " + premissa("usuarios", "num") + " colaboradores.",
    { x: 0.6, y: 5.2, w: 4.0, h: 0.8, fontSize: 15, color: C.accent3 });
  // fluxograma enxuto: só os nomes; os minutos por passo estão na tela
  const esq = 5.4, dir = 9.5, col = 3.2, topo = 2.15, alt = 4.15;
  txt(s, "Maior ganho: " + FLUXOS.piloto.processo, { x: esq, y: 1.3, w: 7.3, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
  txt(s, "Hoje: " + FL("piloto", "as_is_min") + " min", { x: esq, y: 1.75, w: col, h: 0.3, fontSize: 14, bold: true });
  txt(s, "Com o agente: " + FL("piloto", "to_be_min") + " min", { x: dir, y: 1.75, w: col, h: 0.3, fontSize: 14, bold: true, color: C.text2 });
  ligacoes(s, f, esq + col, dir, topo, alt);
  [[f.passos, esq, "F6F5F1", HEX.linha], [f.blocos, dir, "E2F3EB", "8CCBB0"]].forEach(([itens, x, fundo, borda]) => itens.forEach((it, i) => {
    const h = alt / itens.length - 0.08, y = topo + (i * alt) / itens.length + 0.04;
    s.addText(it.titulo, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.07, x, y, w: col, h, fill: { color: fundo }, line: { color: borda, width: 1 },
      fontSize: 11, color: HEX.tinta, valign: "middle", margin: 4 });
  }));
  txt(s, "A área declarou " + FL("piloto", "as_is_declarado_min") + " min; o piloto simulado mede " + FL("piloto", "as_is_min") + ", e o ganho foi recalculado para baixo.",
    { x: 0.6, y: 6.5, w: 12.1, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
  s.addNotes("[0:30] Num mês do piloto simulado, as duas áreas liberam " + PL("horas_liberadas", "num", "Horas liberadas em 30 dias") + " horas. O ganho conta " + premissa("aproveitamento", "pct") + " desse tempo, a " + premissa("custo_hora", "brl2") + " a hora. O maior ganho é a " + FLUXOS.piloto.processo + ". E a conta se corrige: a área declarou " + FL("piloto", "as_is_declarado_min") + " minutos, o piloto mede " + FL("piloto", "as_is_min") + ". O piloto é pequeno de propósito; o retorno vem da escala.");
}

pres.addSection({ title: "Pedido" });
// Recorte financeiro 1: o pedido em cascata (A05)
{
  const s = novo("CONTEUDO", "Pedido", () => "O pedido paga a construção e " + N("piloto_meses", "num") + " meses de prova");
  const v = R.numeros;
  const [p, c, o, t1, t2] = [v.investimento_inicial, v.piloto_conectores, v.piloto_operacao, v.piloto_tranche1, v.piloto_tranche2];
  const conectores = N("piloto_modulos", "num"), meses = N("piloto_meses", "num");
  const degraus = [   // nome, valor no topo da barra, topo, o porquê
    ["Plataforma", N("investimento_inicial", "mil1"), p,
      N("equipe_devs", "num") + " devs, " + N("equipe_gp", "num") + " GP e " + N("equipe_qa", "num") + " QA por " + N("projeto_meses", "num") + " meses, com " + N("contingencia", "pct") + " de contingência: a plataforma implantada"],
    [conectores + " conectores", "+ " + N("piloto_conectores", "mil1"), p + c, "Atendimento e Risco ligados aos sistemas antes do piloto"],
    [meses + " meses de piloto", "+ " + N("piloto_operacao", "mil1"), t1, "Hospedagem e sustentação, a " + N("custo_fixo", "mil") + " por mês"],
    ["Tranche 1: o pedido", N("piloto_tranche1", "mil1"), t1, "O que o board aprova agora: construir e provar"],
    ["Tranche 2", "+ " + N("piloto_tranche2", "mil1"), t1 + t2, "Os " + N("modulos_restantes", "num") + " conectores restantes, só se as metas passarem"]];
  // área de plotagem fixa (layout 0–1 e eixo com máximo definido): os valores caem em cima das barras
  const g = { x: 0.6, y: 1.45, w: 12.1, h: 3.7 }, maximo = (t1 + t2) * 1.15, plot = 0.88, col = g.w / degraus.length;
  const labels = degraus.map((d) => d[0]);
  s.addChart(pres.charts.BAR, [["apoio", [0, p, p + c, 0, t1]], ["degrau", [p, c, o, 0, 0]], ["pedido", [0, 0, 0, t1, 0]], ["depois", [0, 0, 0, 0, t2]]]
    .map(([name, values]) => ({ name, labels, values })), { ...g, ...eixo, barDir: "col", barGrouping: "stacked", barGapWidthPct: 55,
    chartColors: [HEX.branco, HEX.pedra, HEX.falcao, "C3CBC6"], showLegend: false, showTitle: false, valAxisHidden: true,
    valGridLine: { style: "none" }, valAxisMinVal: 0, valAxisMaxVal: maximo, catAxisLabelFontSize: 13, layout: { x: 0, y: 0, w: 1, h: plot },
    altText: "Cascata do pedido: " + degraus.map((d) => d[0] + " " + d[1]).join("; ") });
  degraus.forEach(([, valor, topo, porque], i) => {
    const x = g.x + i * col;
    txt(s, valor, { x, y: g.y + g.h * plot * (1 - topo / maximo) - 0.4, w: col, h: 0.35, fontSize: 18, bold: true, align: "center",
      color: i === 3 ? C.accent2 : i === 4 ? C.accent3 : C.text2 });
    txt(s, porque, { x: x + 0.15, y: 5.3, w: col - 0.3, h: 0.95, fontSize: 13, align: "center", color: i === 3 ? C.text1 : C.accent3, bold: i === 3 });
  });
  txt(s, "Plataforma + " + N("modulos_qtd", "num") + " conectores somam " + N("investimento_total", "mi") + ". O pedido leva " + conectores + " deles e inclui a operação do piloto.",
    { x: 0.6, y: 6.45, w: 12.1, h: 0.35, fontSize: 14, bold: true, color: C.text2 });
  s.addNotes("[0:30] Pedimos " + N("piloto_tranche1", "mi") + ". São " + N("investimento_inicial", "mil") + " para o time construir a plataforma, " + N("piloto_conectores", "mil") + " em " + conectores + " conectores e " + N("piloto_operacao", "mil") + " para operar o piloto. Os outros " + N("piloto_tranche2", "mil") + " só saem se as metas passarem.");
}

// Recorte financeiro 2: quando se paga (A06: só o base em destaque; os 4 cenários no Anexo I)
{
  const s = novo("CONTEUDO", "Pedido", () => "O investimento se paga no " + N("payback_base", "mes") + ", com folga na adoção");
  const cinza = "BFC6C1";
  const { px, py } = acumulado(s, { x: 0.6, y: 1.85, w: 8.9, h: 4.95 }, [
    { nome: "Otimista", cor: cinza, rotulo: "Otimista\n" + N("payback_otimista", "mes") },
    { nome: "Base medido", cor: cinza, rotulo: nomeCenario("Base medido") + "\n" + N("payback_medido", "mes") },
    { nome: "Base", cor: HEX.pedra, rotulo: "Base", destaque: true }]);
  const mes = R.numeros.payback_base, x = px(mes), y = py(0);
  s.addShape(pres.shapes.OVAL, { x: x - 0.09, y: y - 0.09, w: 0.18, h: 0.18, fill: { color: HEX.pedra }, line: { color: HEX.branco, width: 1.5 } });
  txt(s, [{ text: "se paga no " + N("payback_base", "mes"), options: { bold: true, fontSize: 16, color: C.text2, breakLine: true } },
    { text: "VPL " + N("vpl_base", "mi") + " · TIR " + N("tir_base", "pct") + " a.a.", options: { color: C.accent3 } }],
    { x: x - 0.05, y: y + 0.12, w: 3.0, h: 0.55, fontSize: 12 });
  cartao(s, 9.8, 1.85, 2.9, 4.95, C.background2, "folga");
  const bloco = (rotulo, numero, yy, c) => {
    txt(s, rotulo, { x: 10.05, y: yy, w: 2.45, h: 0.35, fontSize: 14, color: C.accent3 });
    txt(s, numero, { x: 10.05, y: yy + 0.38, w: 2.45, h: 0.85, fontSize: 52, bold: true, color: c });
  };
  txt(s, "Folga na adoção", { x: 10.05, y: 2.05, w: 2.45, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
  bloco("A premissa do base é", premissa("adocao_alvo", "pct"), 2.7, C.accent1);
  bloco("O equilíbrio é perto de", N("adocao_minima", "pct"), 4.2, C.text1);
  txt(s, "A adoção pode ficar abaixo da premissa e o investimento ainda volta.", { x: 10.05, y: 5.75, w: 2.45, h: 0.8, fontSize: 13, color: C.accent3 });
  s.addNotes("[0:30] No cenário base, o acumulado vira positivo no " + N("payback_base", "mes") + ", com VPL de " + N("vpl_base", "mi") + " e TIR de " + N("tir_base", "pct") + ". E há folga: a premissa é " + premissa("adocao_alvo", "pct") + " de adoção e o equilíbrio é perto de " + N("adocao_minima", "pct") + ". Com os tempos e custos estimados no protótipo, cai para o " + N("payback_medido", "mes") + ". Se perguntarem: o conservador está no Anexo I, e o que move o resultado, no Anexo E. O modelo põe o investimento no mês 0 e o benefício desde o mês 1.");
}

// Go-to-market interno
{
  const s = novo("CONTEUDO", "Pedido", "Começamos em duas áreas e só ampliamos quando as metas passam");
  const fases = [["Piloto", "Atendimento e Risco · " + N("piloto_meses", "num") + " meses",
      ["Agentes reais nas duas áreas, com " + N("piloto_modulos", "num") + " conectores", "Medir adoção, minutos por tarefa e custo por execução", "Metas de saída decidem a próxima tranche"], C.accent1],
    ["Ondas por área", "uma área por vez",
      ["Conectores restantes do catálogo", "Embaixadores formados no piloto treinam a próxima área", "Galeria de agentes que já funcionam"], C.text2],
    ["CoE de IA", "escala sustentável",
      ["Mantém catálogo, revisões e orçamento", "Comunidade de embaixadores por área", "Painel executivo para o board"], C.accent2]];
  fases.forEach(([t, sub, itens, cor], i) => {
    const x = 0.6 + i * 4.1;
    cartao(s, x, 1.65, 3.8, 3.35, C.background2, "fase" + i);
    circulo(s, x + 0.3, 1.9, 0.6, String(i + 1), cor);
    txt(s, t, { x: x + 1.05, y: 1.9, w: 2.6, h: 0.35, fontSize: 19, bold: true });
    txt(s, sub, { x: x + 1.05, y: 2.27, w: 2.6, h: 0.3, fontSize: 13, color: C.accent3 });
    txt(s, itens.map((it, k) => ({ text: it, options: { bullet: true, breakLine: k < itens.length - 1 } })),
      { x: x + 0.3, y: 2.85, w: 3.3, h: 2.0, fontSize: 14, paraSpaceAfter: 6 });
    if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 3.85, y: 3.18, w: 0.2, h: 0.3, fill: { color: HEX.cinzaClaro }, line: { color: HEX.cinzaClaro } });
  });
  txt(s, [{ text: "O piloto mede: ", options: { bold: true, color: C.text2 } },
    { text: "adoção, minutos de cada tarefa à mão, quanto do tempo liberado vira ganho real, custo por execução com modelos reais e taxa de escalada." }],
    { x: 0.6, y: 5.35, w: 12.1, h: 0.9, fontSize: 16 });
  s.addNotes("[0:25] O piloto é em Atendimento e Prevenção a Fraudes, por " + N("piloto_meses", "num") + " meses, com dois conectores. Se as metas passarem, vamos área a área, com embaixadores. No fim, o CoE de IA mantém catálogo, revisões e orçamento.");
}

// A decisão do mês 9 (A10): o print da tela que o board vai usar
{
  const s = novo("CONTEUDO", "Pedido", () => "No mês " + mes("mês da decisão", 1) + ", o board decide a escala olhando uma tela");
  imagem(s, "28-tela-de-decisao.png", 0.64, 1.38, 12.05, "Tela de decisão: adoção semanal por área, as quatro metas de saída e a recomendação",
    [36, 240, 2328, 1050], [2400, 1350]);
  s.addNotes("[0:25] No mês 9, o board abre esta tela: quatro metas por área, com os mesmos limiares do pedido. A tarefa precisa medir pelo menos o alvo em minutos à mão para o ganho pagar a conta. No piloto simulado, o Atendimento já pode escalar e Prevenção a Fraudes ainda não. A escala segue o número, área por área.");
}

// A proposta
{
  const s = novo("ESCURO", "Pedido", () => [cor("Aprovem " + N("piloto_tranche1", "mi"), HEX.falcao), { text: " para construir e provar; a escala vem depois" }]);
  const metas = FLUXOS.decisao.metas.map((m) => {   // mesmos nomes e alvos da tela de decisão
    usos.push({ slide: slideAtual, chave: "decisao.metas", txt: m.alvo, rotulo: m.nome, celula: "fluxos.json: decisao.metas (backend observability/decisao.py)", origem: "premissa" });
    return m.nome + ": " + m.alvo;
  });
  const col = [["Investimento", ["Tranche 1: plataforma, " + N("piloto_modulos", "num") + " conectores e " + N("piloto_meses", "num") + " meses de piloto",
      "Tranche 2, " + N("piloto_tranche2", "mil") + ": os " + N("modulos_restantes", "num") + " conectores restantes, só com as metas"]],
    ["Prazo", [N("projeto_meses", "num") + " meses de construção", N("piloto_meses", "num") + " meses de piloto em Atendimento e Risco", "Decisão de escala no mês " + mes("mês da decisão", 1)]],
    ["Metas de saída do piloto", metas]];
  col.forEach(([t, itens], i) => {
    const x = 0.8 + i * 3.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.65, w: 3.7, h: 3.1, fill: { color: "1B3A2E" }, line: { color: "2E4A3E" }, rectRadius: 0.12 });
    txt(s, t, { x: x + 0.25, y: 2.85, w: 3.2, h: 0.45, fontSize: 20, bold: true, color: "1FB37A" });
    txt(s, itens.map((it, k) => ({ text: it, options: { bullet: true, breakLine: k < itens.length - 1 } })),
      { x: x + 0.25, y: 3.4, w: 3.25, h: 2.25, fontSize: 14, color: C.background1, paraSpaceAfter: 8 });
  });
  s.addNotes("[0:30] Pedimos " + N("piloto_tranche1", "mi") + ": construir a plataforma, entregar dois conectores e operar " + N("piloto_meses", "num") + " meses de piloto. A escala só vem com as quatro metas que vocês acabaram de ver na tela.");
}

// Fechamento
{
  const s = novo("ESCURO", "Pedido", [{ text: "A " }, cor("Stone", "1FB37A"), { text: " pode democratizar a IA sem descentralizar o controle" }]);
  txt(s, "Com StoneFalcon, propomos:", { x: 0.8, y: 2.2, w: 8, h: 0.35, fontSize: 17, bold: true, color: HEX.falcao });
  s.addShape(pres.shapes.LINE, { x: 3.0, y: 3.36, w: 7.4, h: 0, line: { color: HEX.linha, width: 2 } });
  [["Autonomia para as áreas", "colaboradores descrevem processos e criam agentes sem programar"],
    ["Governança institucional", "catálogo de ferramentas, permissões, aprovação humana e rastreabilidade"],
    ["Escala acompanhada", "custos, saúde e resultados monitorados por agente e por área"],
    ["Investimento por etapas", "construir e testar com duas áreas antes de decidir a expansão"]].forEach(([t, d], i) => {
    const x = 1.99 + i * 2.38;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 2.72, w: 2.18, h: 2.41, fill: { color: "1B3A2E" }, line: { color: "2E4A3E" }, rectRadius: 0.12 });
    txt(s, t, { x: x + 0.2, y: 2.95, w: 1.85, h: 0.65, fontSize: 17, bold: true, color: "1FB37A" });
    txt(s, d, { x: x + 0.2, y: 3.8, w: 1.85, h: 1.25, fontSize: 13, color: C.background2 });
  });
  txt(s, [{ text: "StoneFalcon", options: { bold: true } }, { text: " leva a criação de agentes para perto de quem conhece o processo, mantendo a governança onde ela precisa estar: na " },
    { text: "Stone", options: { bold: true } }, { text: "." }], { x: 2.33, y: 5.7, w: 8.7, h: 0.8, fontSize: 17, italic: true, color: C.background1 });
  s.addNotes("[0:20] A Stone pode democratizar a IA sem descentralizar o controle: autonomia para as áreas, governança institucional, escala acompanhada e investimento por etapas.");
}

// Obrigado
{
  const s = novo("ESCURO", "Pedido");
  marca(s, 0.8, 0.8, 1.1);
  txt(s, "Obrigado! Vamos às perguntas", { x: 0.8, y: 2.85, w: 11.7, h: 1.1, fontSize: 48, bold: true, color: C.background1 });
  txt(s, "StoneFalcon: A fábrica governada de agentes de IA", { x: 0.8, y: 3.95, w: 11, h: 0.6, fontSize: 28, color: "1FB37A" });
  txt(s, "Desafio StoneLab · UFSC · 2026", { x: 0.8, y: 4.9, w: 11, h: 0.5, fontSize: 18, color: C.background2 });
  s.addNotes("[0:05] Obrigado. Vamos às perguntas.");
}

// ---------- Anexos (A, B, C; depois D a J) ----------
pres.addSection({ title: "Anexos" });
{
  const s = novo("CONTEUDO", "Anexos", "Anexo A · O cenário base parte destas premissas");
  const chaves = ["investimento_inicial", "modulos_integracao", "hospedagem_mensal", "sustentacao_mensal", "usuarios", "adocao_alvo", "meses_rampa",
    "tarefas_por_usuario_dia", "dias_uteis", "minutos_por_tarefa", "minutos_revisao_humana", "custo_hora", "aproveitamento", "custo_por_execucao",
    "taxa_desconto_anual", "cotacao_dolar"];
  const fmtP = (p) => {
    const v = p.valor;
    if (p.unidade === "%" || p.unidade === "% a.a.") return F.pct1(v);
    if (String(p.unidade).startsWith("R$/exec")) return F.brl4(v);
    if (String(p.unidade).startsWith("R$")) return v >= 1000 ? "R$ " + br(v, 0) : F.brl2(v);
    return br(v, v % 1 ? 2 : 0) + " " + (p.unidade || "");
  };
  const cab = (t) => ({ text: t, options: { bold: true, color: HEX.branco, fill: { color: HEX.tinta } } });
  const rows = [[cab("Premissa (nome no código)"), cab("Valor"), cab("Status")]];
  chaves.forEach((k) => {
    const p = R.premissas.find((x) => x.nome === k);
    usos.push({ slide: slideAtual, chave: k, txt: fmtP(p), rotulo: p.descricao, celula: "Premissas!D" + p.linha, origem: p.status });
    rows.push([{ text: p.descricao + " (" + k + ")" }, { text: fmtP(p) }, { text: p.status, options: { color: p.status === "Premissa a validar" ? HEX.falcao : HEX.cinza } }]);
  });
  s.addTable(rows, { x: 0.6, y: 1.45, w: 12.1, colW: [7.4, 2.0, 2.7], fontSize: 11, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 0.75 }, rowH: 0.31, valign: "middle", margin: 0.05 });
  s.addNotes("Anexo para perguntas. Lista completa, com fonte de cada célula, na aba Premissas da planilha.");
}
{
  const s = novo("CONTEUDO", "Anexos", "Anexo B · Cada número tem fonte e data");
  const fontes = [
    ["Desafio", "contexto-desafio.pdf (StoneLab) e critérios de avaliação (5 indicadores)"],
    ["Custos da equipe", "docs/custos-estimados.txt: equipe, contingência, módulos, hospedagem, sustentação, tokens (out. e nov. de 2026)"],
    ["Preços dos modelos", "Tabela oficial da Anthropic (platform.claude.com/docs/en/about-claude/pricing), conferida em 15/11/2026"],
    ["Câmbio", "R$ 5,52 (documento da equipe, igual ao protótipo); PTAX de 13/11/2026 = R$ 5,6518 (Banco Central), só referência"],
    ["Copilot Studio", "microsoft.com (pricing/copilot-studio) e learn.microsoft.com (tabela de créditos), consultados em 15/11/2026"],
    ["n8n e Zapier", "n8n.io/pricing e zapier.com/pricing, consultados em 15/11/2026; blocos extras do n8n por fonte de terceiros"],
    ["Protótipo", "backend/app/finance (calculadora), agents/governanca.py (tamanho dos passos), llm/roteador.py; histórico da demo é sintético"],
    ["Consistência", "testar_consistencia.py: Excel recalculado = calculadora.projetar() mês a mês, tolerância de R$ 1"]];
  fontes.forEach(([t, d], i) => {
    const y = 1.3 + i * 0.4;
    txt(s, t, { x: 0.6, y, w: 2.6, h: 0.35, fontSize: 12, bold: true, color: C.text2 });
    txt(s, d, { x: 3.3, y, w: 9.4, h: 0.38, fontSize: 11, color: C.accent3 });
  });
  [["Adoção de IA", REFS.adocao], ["Incidentes de IA", REFS.incidentes], ["Projetos agênticos", REFS.cancelados]].forEach(([t, r], i) => {
    const y = 4.65 + i * 0.72;
    txt(s, t, { x: 0.6, y, w: 2.6, h: 0.35, fontSize: 12, bold: true, color: C.accent2 });
    txt(s, [{ text: r.fonte + " · publicado em " + r.publicado + " · conferido em " + CONFERIDO, options: { breakLine: true } },
      { text: r.url, options: { hyperlink: { url: r.url }, fontSize: 9 } }], { x: 3.3, y, w: 9.4, h: 0.65, fontSize: 11, color: C.accent3 });
  });
  s.addNotes("Anexo de fontes. Conferir preços e câmbio na véspera.");
}
{
  const s = novo("CONTEUDO", "Anexos", "Anexo C · A equipe usou IA e responde pelo resultado");
  marca(s, 0.6, 1.6, 0.9);
  txt(s, [{ text: "O código do protótipo, a planilha financeira, o modelo, o roteiro e os textos dos slides e a busca das referências de mercado foram produzidos com o Claude (Anthropic), a pedido da equipe.", options: { breakLine: true } },
    { text: "A equipe definiu o problema, as premissas de negócio e o documento de custos, revisou os resultados e responde por eles." }],
    { x: 1.8, y: 1.6, w: 10.9, h: 3.0, fontSize: 18, paraSpaceAfter: 12 });
  s.addNotes("Registrar também na declaração de uso de IA do trabalho escrito.");
}

// Personas
{
  const s = novo("CONTEUDO", "Anexos", "Anexo D · Seis pessoas usam a plataforma no dia a dia");
  subtitulo(s, "Mais pessoas. Mais autonomia. Mais resultados", C.accent2);
  const h = 5.55, w = h * 1536 / 793;
  s.addImage({ path: path.join(TELAS, "personas.png"), x: (W - w) / 2, y: 1.35, w, h, altText: "Seis personas fictícias: Marina (Atendimento), Thiago (Logística), Carla Nogueira (RH), Carla Mendes (Financeiro, expansão proposta), Rafael (Risco) e Helena (CoE de IA), com cenário, ferramentas, uso da plataforma e ganho esperado" });
  s.addNotes("Anexo para perguntas. Personas fictícias; ganhos esperados, não medidos. Financeiro é expansão proposta.");
}

// Recorte financeiro 3: o que move o resultado
{
  const s = novo("CONTEUDO", "Anexos", "Anexo E · A adoção move o resultado mais que o preço do modelo");
  const g3 = R.g3.slice(1, 9);
  const rot = g3.map((l, i) => String(i + 1));
  s.addChart(pres.charts.BAR, [{ name: "Premissa 20% menor", labels: rot, values: g3.map((l) => l[1] / 1e6) },
    { name: "Premissa 20% maior", labels: rot, values: g3.map((l) => l[2] / 1e6) }], {
    x: 0.5, y: 1.6, w: 6.6, h: 5.2, barDir: "bar", barGrouping: "stacked", chartColors: [HEX.erro, HEX.pedra], catAxisLabelPos: "low",
    showTitle: true, title: "Variação do VPL do cenário base (R$ mi) com ±20% em cada premissa", showLegend: true, legendPos: "b",
    valAxisLabelFormatCode: "0.0", ...eixo });
  const nomes = g3.map((l, i) => i + 1 + ": " + l[0]).reverse();
  txt(s, nomes.map((n, k) => ({ text: n, options: { bullet: true, breakLine: k < nomes.length - 1 } })),
    { x: 7.25, y: 1.7, w: 2.75, h: 2.4, fontSize: 13, bold: true, color: C.text2 });
  const ult = R.g3.find((l) => /tokens/i.test(l[0]));
  const impTok = "R$ " + br(Math.abs(ult[2]) / 1e3, 0) + " mil";
  usos.push({ slide: slideAtual, chave: "g3 (tornado)", txt: impTok, rotulo: "Δ VPL com custo de tokens +20%", celula: "Resumo para slides, tabela do gráfico 3 (Sensibilidade!L)", origem: "Sensibilidade" });
  txt(s, "Minutos por tarefa, custo-hora, aproveitamento e adoção movem o VPL em centenas de milhares de reais. O custo de tokens, ±20%, mexe em " + impTok + ".\n\nCenário conservador: " + N("payback_conservador", "mes") + " (VPL " + N("vpl_conservador", "mi") + ").",
    { x: 10.2, y: 1.7, w: 2.55, h: 2.5, fontSize: 12 });
  cartao(s, 8.6, 4.25, 4.1, 2.65, C.background2, "cxc");
  const dif = R.numeros.custo_36m_stonefalcon - R.numeros.custo_36m_copilot;
  const mult = R.numeros.cpe_copilot / R.numeros.cpe_modelado;
  txt(s, [{ text: "Construir × comprar\n", options: { bold: true, color: C.text2, fontSize: 16 } },
    { text: "No volume do base, um SaaS como o Copilot Studio custa " + D("diferença 36m", F.mi(dif), ["custo_36m_stonefalcon", "custo_36m_copilot"]) + " a menos em 36 meses, mas cobra " + N("cpe_copilot", "brl2") + " por execução (" + D("múltiplo", br(mult, 0) + "×", ["cpe_copilot", "cpe_modelado"]) + " o nosso). Com " + N("empate_copilot_x", "x") + " o volume, construir fica mais barato, e só a plataforma própria mantém dados, permissões e auditoria na Stone." }],
    { x: 8.85, y: 4.37, w: 3.65, h: 2.45, fontSize: 13 });
  s.addNotes("Anexo para perguntas. Cada premissa varia 20%. O preço dos tokens quase não move o VPL. Comprar sai mais barato no volume do base; com cerca de " + N("empate_copilot_x", "x") + " o volume, construir vence, e comprar não resolve integração, permissões nem auditoria. Preços públicos de 15/11/2026.");
}

// Riscos e próximos passos
{
  const s = novo("CONTEUDO", "Anexos", "Anexo F · Cada risco principal tem um freio previsto");
  const cab = (t) => ({ text: t, options: { bold: true, color: HEX.branco, fill: { color: HEX.tinta } } });
  const riscos = [["Adoção abaixo do esperado", "É o que mais move o VPL", "Piloto com metas de saída; embaixadores; galeria de agentes prontos; tranche 2 condicionada"],
    ["Qualidade do modelo", "Respostas erradas ou ações indevidas", "Escalada para humano com motivo; confirmação nas ações sensíveis; sandbox antes de publicar"],
    ["Integração real (n8n e APIs)", "Conectores do protótipo são simulados", "Mesmo contrato dos conectores; n8n só para integrações; saúde e alertas por sistema"],
    ["LGPD e dados sensíveis", "Dado pessoal fora do lugar", "Mascaramento antes do modelo; fluxo por classificação; auditoria; DLP e SSO em produção"]];
  const rows = [[cab("Risco"), cab("Por que importa"), cab("Mitigação")]];
  riscos.forEach(([r, p, m]) => rows.push([{ text: r, options: { bold: true } }, { text: p, options: { color: HEX.cinza } }, { text: m }]));
  s.addTable(rows, { x: 0.6, y: 1.55, w: 12.1, colW: [3.0, 3.3, 5.8], fontSize: 14, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 1 }, rowH: [0.45, 0.78, 0.78, 0.78, 0.78], valign: "middle", margin: 0.08 });
  const marcos = [["Meses 1 a " + N("projeto_meses", "num"), "Construção: plataforma, SSO, Postgres e " + N("piloto_modulos", "num") + " conectores"],
    ["Meses " + mes("início do piloto", 1, false) + " a " + mes("fim do piloto", 0), "Piloto em Atendimento e Risco"],
    ["Mês " + mes("mês da decisão", 1) + " em diante", "Ondas por área e conectores restantes"]];
  marcos.forEach(([t, d], i) => {
    const x = 0.6 + i * 4.1;
    cartao(s, x, 5.45, 3.8, 1.1, i === 1 ? C.text2 : C.background2, "marco" + i);
    txt(s, t, { x: x + 0.2, y: 5.55, w: 3.4, h: 0.35, fontSize: 15, bold: true, color: i === 1 ? C.background1 : C.text2 });
    txt(s, d, { x: x + 0.2, y: 5.92, w: 3.4, h: 0.55, fontSize: 13, color: i === 1 ? C.background2 : C.accent3 });
  });
  s.addNotes("Anexo para perguntas. Adoção é o principal risco; o piloto com metas existe para isso. Em produção somamos DLP e SSO.");
}

// Anexo G
{
  const s = novo("CONTEUDO", "Anexos", [{ text: "Anexo G · No suporte, nenhum acesso muda sem aprovação humana", options: { fontSize: 28 } }]);
  subtitulo(s, "Marina precisa consultar o Power BI antes de uma reunião");
  s.addImage({ path: path.join(TELAS, "fluxo-suporte.png"), x: 0.67, y: 1.5, w: 10.3, h: 10.3 * 381 / 730, altText: "Fluxo do suporte: erro relatado no Teams, contexto coletado, chamado no Jira; correção automatizável só com aprovação humana, senão o suporte trata; ao funcionar, encerra no Jira e notifica" });
  txt(s, "Alterações de acesso dependem de autorização e aprovação humana.", { x: 11.15, y: 5.55, w: 1.75, h: 1.2, fontSize: 13, bold: true, color: C.accent2 });
  s.addNotes("Anexo para perguntas. Fluxo proposto, não implementado no protótipo: mudança de acesso só com autorização e aprovação humana.");
}

// Anexo H: custo em 36 meses
{
  const s = novo("CONTEUDO", "Anexos", "Anexo H · A operação pesa mais que os tokens no custo total");
  const stats = [
    [N("investimento_total", "mi"), "investimento: " + N("investimento_inicial", "mil") + " de plataforma + " + N("modulos", "mil") + " de conectores", C.text2],
    [N("custo_fixo", "mil"), "por mês de operação (hospedagem + time de sustentação)", C.text2],
    [N("tokens_min", "pct") + "–" + N("tokens_max", "pct"), "do custo total em 36 meses vai para tokens", C.accent1],
    ["−" + N("economia_roteador", "pct"), "de custo de tokens com o roteador, contra mandar tudo ao Sonnet", C.accent2]];
  stats.forEach(([v, d, cor], i) => {
    const x = 0.6 + i * 3.08;
    cartao(s, x, 1.6, 2.86, 1.85, C.background2, "stat" + i);
    txt(s, v, { x: x + 0.2, y: 1.72, w: 2.5, h: 0.75, fontSize: 30, bold: true, color: cor });
    txt(s, d, { x: x + 0.2, y: 2.5, w: 2.5, h: 0.9, fontSize: 13, color: C.accent3 });
  });
  const g2 = R.g2;
  const nomes = g2[0].slice(1).map(nomeCenario);
  s.addChart(pres.charts.BAR, g2.slice(1).map((l) => ({ name: l[0], labels: nomes, values: l.slice(1).map((v) => v / 1e6) })), {
    x: 0.6, y: 3.7, w: 7.4, h: 3.15, barDir: "col", barGrouping: "stacked", chartColors: [HEX.pedraForte, HEX.cinzaClaro, HEX.falcao],
    showTitle: true, title: "Custo total em 36 meses por cenário (R$ mi)", showLegend: true, legendPos: "r",
    valAxisLabelFormatCode: "0.0", valAxisMinVal: 0, ...eixo });
  txt(s, [{ text: "Custo por execução: ", options: { bold: true } }, { text: N("cpe_modelado", "brl4") + " modelado nos agentes da demo; a análise usa " + N("cpe_premissa", "brl4") + ".\n\n" },
    { text: "Leitura: ", options: { bold: true, color: C.accent2 } }, { text: "o preço do modelo quase não mexe no resultado. Quem decide é a adoção e o valor de cada tarefa." }],
    { x: 8.4, y: 3.95, w: 4.3, h: 2.8, fontSize: 15 });
  s.addNotes("Anexo para perguntas. O investimento é de " + N("investimento_inicial", "mil") + " de plataforma, com 15% de contingência, mais " + N("modulos", "mil") + " em quatro conectores. A operação custa " + N("custo_fixo", "mil") + " por mês. Tokens vão de " + N("tokens_min", "pct") + " a " + N("tokens_max", "pct") + " do custo total. Se perguntarem: os R$ 8,5 mil/mês do documento de custos aparecem convertendo pelo euro; com o dólar, R$ 7,7 mil (aba Tokens).");
}

// Anexo I: os 4 cenários (A06)
{
  const s = novo("CONTEUDO", "Anexos", "Anexo I · Só o cenário conservador não se paga em 36 meses");
  const cenarios = [["Base", "base", HEX.pedra], ["Base medido", "medido", HEX.azul], ["Otimista", "otimista", HEX.falcao], ["Conservador", "conservador", HEX.cinza]];
  acumulado(s, { x: 0.6, y: 1.85, w: 8.0, h: 4.95 }, cenarios.map(([nome, , c]) => ({ nome, cor: c, rotulo: nomeCenario(nome), destaque: true })));
  const cab = (x) => ({ text: x, options: { bold: true, color: HEX.branco, fill: { color: HEX.tinta } } });
  const rows = [[cab("Cenário"), cab("Se paga"), cab("VPL")]];
  cenarios.forEach(([nome, k]) => rows.push([{ text: nomeCenario(nome), options: { bold: true } },
    typeof R.numeros["payback_" + k] === "number" ? N("payback_" + k, "mes") : (N("payback_" + k, "mes"), "não se paga"), N("vpl_" + k, "mi")]));
  s.addTable(rows, { x: 8.75, y: 1.85, w: 4.0, colW: [1.7, 1.1, 1.2], fontSize: 12, color: HEX.tinta, fontFace: "Calibri",
    border: { type: "solid", color: HEX.linha, pt: 0.75 }, rowH: 0.55, valign: "middle", margin: 0.06 });
  s.addNotes("Anexo para perguntas. O conservador não se paga em 36 meses: adoção menor, rampa mais lenta e menos tempo aproveitado ao mesmo tempo, e é o que as metas do piloto evitam escalar. O que mais move o resultado está no Anexo E.");
}

// Anexo J: o caminho técnico
{
  const s = novo("CONTEUDO", "Anexos", "Anexo J · Da descrição à trilha, a execução segue um só caminho");
  const etapas = [["Estúdio", "Descrição em português vira agente: passos, ferramentas, modelo, risco e custo; canvas editável e sandbox"],
    ["Catálogo governado", "Cada ferramenta tem classificação e áreas; ações sensíveis pedem confirmação humana"],
    ["Runtime com roteador", "Passos em sequência e em paralelo; loop pensar → agir → observar; cada passo vai ao modelo mais barato que resolve"],
    ["Saúde", "Nota por agente e por sistema; alertas ao dono, que fecham sozinhos"],
    ["Finanças", "Custo por execução, agente, área e modelo; orçamento com corte; ROI e calculadora"]];
  etapas.forEach(([t, d], i) => {
    const x = 0.6 + i * 2.47;
    cartao(s, x, 1.75, 2.22, 3.1, i === 2 ? C.text2 : C.background2, "etapa" + i);
    txt(s, t, { x: x + 0.18, y: 1.95, w: 1.9, h: 0.75, fontSize: 18, bold: true, color: i === 2 ? C.background1 : C.text2 });
    txt(s, d, { x: x + 0.18, y: 2.75, w: 1.9, h: 2.0, fontSize: 14, color: i === 2 ? C.background2 : C.accent3 });
    if (i < 4) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.24, y: 3.38, w: 0.2, h: 0.3, fill: { color: HEX.cinzaClaro }, line: { color: HEX.cinzaClaro } });
  });
  cartao(s, 0.6, 5.2, 12.1, 0.95, C.text1, "trilha");
  txt(s, [{ text: "Trilha de auditoria encadeada por hash  ", options: { bold: true, color: "1FB37A" } },
    { text: "criação → modificações → execuções → escaladas → deprecação, com dados pessoais só como marcadores", options: { color: C.background1 } }],
    { x: 0.9, y: 5.27, w: 11.6, h: 0.8, fontSize: 16, valign: "middle" });
  s.addNotes("Anexo para perguntas. A pessoa descreve o processo no Estúdio. O agente só usa o catálogo governado. O roteador manda cada passo ao modelo mais barato que resolve. Saúde avisa o dono e Finanças mostra custo e retorno. Tudo fica na trilha de auditoria. Sem chave, roda em modo simulado.");
}

// ---------- gravar ----------
if (slideAtual !== TOTAL + N_ANEXOS) throw new Error("Contador: " + slideAtual + " slides, esperados " + (TOTAL + N_ANEXOS));
(async () => {
  await pres.writeFile({ fileName: SAIDA });
  if (SKILL_THEME) {
    const { applyTheme } = require(SKILL_THEME);
    await applyTheme(SAIDA, THEME);
  }
  const linhas = ["# Checagem dos números da apresentação", "",
    "Gerado por `entregaveis/gerador/gerar_apresentacao.js`. Cada número do deck aponta para uma célula da planilha `analise-financeira.xlsx`, para a fonte original, quando é de mercado, ou para `fluxos.json`, quando vem do sistema.", "",
    "| Slide | Texto no slide | Número | Célula de origem | Calculado em |", "|---|---|---|---|---|"];
  const vistos = new Set();
  usos.forEach((u) => {
    const k = u.slide + "|" + u.chave + "|" + u.txt;
    if (vistos.has(k)) return;
    vistos.add(k);
    linhas.push(`| ${u.slide} | ${u.txt} | ${u.rotulo} | ${u.celula} | ${u.origem} |`);
  });
  linhas.push("", "Os 5 indicadores aparecem no slide " + slideIndicadores + " com os nomes exatos dos critérios: Tempo de execução, Custo operacional, Produtividade, Taxa de erros e ROI.");
  fs.writeFileSync(path.join(AQUI, "..", "checagem-numeros.md"), linhas.join("\n") + "\n", "utf8");
  console.log("ok", SAIDA, "·", slideAtual, "slides ·", vistos.size, "números rastreados");
})();
