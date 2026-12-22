/* Onde o cabelo está falhando: monta a mensagem do WhatsApp e desenha a cabeça vista de cima, fio a fio.
   Ao escolher uma área, os fios dourados saem da área doadora e ocupam a falha. */
(() => {
  const opcoes = [...document.querySelectorAll("input[name=area]")];
  const caixa = document.querySelector(".area-desenho");
  const botao = document.querySelector(".area-enviar");
  const legenda = document.querySelector(".area-legenda");
  const zap = (window.SITE || {}).whatsapp;
  if (!opcoes.length || !caixa || !botao) return;

  const tela = caixa.querySelector("canvas");
  const ctx = tela.getContext("2d");
  const parado = matchMedia("(prefers-reduced-motion: reduce)");
  const css = getComputedStyle(document.documentElement);
  const cor = (n) => css.getPropertyValue(n).trim();
  const LARG = 320, ALT = 390, DX = 10, DY = 6, DURACAO = 2600;

  const contorno = new Path2D("M150 20 C222 20 268 88 268 188 C268 296 218 362 150 362 C82 362 32 296 32 188 C32 88 78 20 150 20 Z");
  const orelhas = new Path2D("M36 176 Q12 176 14 206 Q16 234 38 230 Z M264 176 Q288 176 286 206 Q284 234 262 230 Z");
  const nariz = new Path2D("M136 24 Q150 2 164 24 Z");
  const zonas = {
    entradas: new Path2D("M126 60 C100 66 66 92 50 146 C80 156 110 146 122 122 C130 104 131 84 126 60 Z M174 60 C200 66 234 92 250 146 C220 156 190 146 178 122 C170 104 169 84 174 60 Z"),
    topo: new Path2D("M150 116 C190 118 216 146 218 184 C218 216 188 232 150 232 C112 232 82 216 82 184 C84 146 110 118 150 116 Z"),
    coroa: new Path2D("M150 236 C184 236 206 256 206 284 C206 312 182 328 150 328 C118 328 94 312 94 284 C94 256 116 236 150 236 Z"),
  };

  // Sorteio com semente fixa: o desenho é sempre o mesmo
  let semente = 20260;
  const sorte = () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Fios em volta do redemoinho, da linha da testa até a nuca
  const fios = [], doadores = [];
  const PASSO = 4.7;
  for (let gy = 20; gy < 364; gy += PASSO) for (let gx = 30; gx < 270; gx += PASSO) {
    const x = gx + (sorte() - 0.5) * PASSO * 1.5, y = gy + (sorte() - 0.5) * PASSO * 1.5;
    const testa = 56 + ((x - 150) / 110) ** 2 * 52;
    if (y < testa + sorte() * 5 || !ctx.isPointInPath(contorno, x, y)) continue;
    const ang = Math.atan2(y - 280, x - 150) + 0.62 + (sorte() - 0.5) * 0.36;
    const f = { x, y, ang, comp: 11 + sorte() * 8, curva: 0.34 + sorte() * 0.3, larg: 0.7 + sorte() * 0.5, raro: sorte() < 0.07, zona: "" };
    for (const z in zonas) if (ctx.isPointInPath(zonas[z], x, y)) f.zona = z;
    fios.push(f);
    const nx = (x - 150) / 118, ny = (y - 191) / 171;
    if (y > 196 && nx * nx + ny * ny > 0.7) doadores.push(f);
  }
  for (const f of fios) {
    f.origem = doadores[Math.floor(sorte() * doadores.length)];
    f.atraso = sorte() * 0.5;
  }

  const riscar = (c, f, x, y, k) => {
    const n = f.comp * k, a = f.ang, b = a + f.curva;
    x -= Math.cos(a + f.curva / 2) * f.comp * 0.5; y -= Math.sin(a + f.curva / 2) * f.comp * 0.5;
    c.lineWidth = f.larg;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * n * 0.55, y + Math.sin(a) * n * 0.55, x + Math.cos(b) * n, y + Math.sin(b) * n);
    c.stroke();
  };

  let escala = 1, area = "entradas", base = null, inicio = 0, raf = 0;
  const falha = (f) => f.zona && (area === "varias" || f.zona === area) && !f.raro;
  const preparar = (c) => {
    c.setTransform(escala, 0, 0, escala, DX * escala, DY * escala);
    c.lineCap = "round";
  };

  // Tudo que não se mexe é desenhado uma vez só
  function montarBase() {
    base = document.createElement("canvas");
    base.width = tela.width; base.height = tela.height;
    const c = base.getContext("2d");
    preparar(c);
    c.fillStyle = cor("--pele"); c.strokeStyle = cor("--texto"); c.lineWidth = 1.2;
    for (const p of [nariz, orelhas, contorno]) { c.fill(p); c.stroke(p); }
    c.strokeStyle = cor("--texto");
    c.save(); c.clip(contorno);
    for (const f of fios) if (!falha(f)) riscar(c, f, f.x, f.y, 1);
    c.restore(); c.lineWidth = 1.2; c.stroke(contorno);
  }

  function quadro(agora) {
    const t = parado.matches ? 1 : Math.min(1, (agora - inicio) / DURACAO);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.drawImage(base, 0, 0);
    preparar(ctx);
    ctx.strokeStyle = cor("--ouro-vivo");
    for (const f of fios) {
      if (!falha(f)) continue;
      const p = (t - f.atraso) / 0.36;
      if (p <= 0) continue;
      if (p < 1) {
        const s = p * p * (3 - 2 * p), o = f.origem, lado = o.x < 150 ? -1 : 1;
        const cx = (o.x + f.x) / 2 + lado * 46, cy = (o.y + f.y) / 2;
        const x = (1 - s) ** 2 * o.x + 2 * s * (1 - s) * cx + s * s * f.x;
        const y = (1 - s) ** 2 * o.y + 2 * s * (1 - s) * cy + s * s * f.y;
        riscar(ctx, f, x, y, 0.32);
      } else riscar(ctx, f, f.x, f.y, 0.32 + 0.68 * Math.min(1, (t - f.atraso - 0.36) / 0.14));
    }
    raf = t < 1 ? requestAnimationFrame(quadro) : 0;
  }
  function tocar() {
    cancelAnimationFrame(raf);
    montarBase();
    inicio = performance.now();
    raf = requestAnimationFrame(quadro);
  }

  function medir() {
    const r = caixa.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const l = Math.round(r.width * dpr), a = Math.round(r.height * dpr);
    if (!l || (l === tela.width && a === tela.height)) return;
    tela.width = l; tela.height = a;
    escala = Math.min(l / LARG, a / ALT);
    montarBase();
    if (!raf) quadro(visto ? Infinity : 0);
  }

  function escolher() {
    const o = opcoes.find((x) => x.checked);
    area = caixa.dataset.area = o.value;
    legenda.textContent = o.dataset.frase;
    if (zap) botao.href = `https://wa.me/${zap.numero}?text=${encodeURIComponent(`${zap.mensagem} ${o.dataset.mensagem}`)}`;
  }

  let visto = false;
  inicio = performance.now() + 1e9; // antes de aparecer na tela, a falha ainda está vazia
  escolher();
  new ResizeObserver(medir).observe(caixa);
  opcoes.forEach((o) => o.addEventListener("change", () => { visto = true; escolher(); tocar(); }));
  new IntersectionObserver((es, io) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    if (!visto) { visto = true; tocar(); }
  }, { threshold: 0.45 }).observe(caixa);
})();
