/* Movimento ligado à rolagem, nos dois sentidos: resultados, o dia da cirurgia, passeio pela sala,
   leve deslocamento das fotos grandes e entrada dos títulos. */
(() => {
  const parado = matchMedia("(prefers-reduced-motion: reduce)");
  const limitar = (v) => Math.max(0, Math.min(1, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const soltas = [...document.querySelectorAll("[data-paralaxe]")];
  const sala = document.querySelector(".consulta-sala");

  /* ── Resultados: filme de 5 casos (tempos em telas roladas) ───────────── */
  const atos = document.querySelector(".atos");
  if (atos && !parado.matches) {
    const palco = atos.querySelector(".atos-palco"), cenas = [...atos.querySelectorAll(".ato")], luzes = [...atos.querySelectorAll(".atos-luz img")];
    const minis = [...atos.querySelectorAll(".atos-minis button")], fim = atos.querySelector(".atos-fim");
    const INICIO = [0, 1.75, 3, 4.25, 5.5], FIM = 6.75, TOTAL = 7.6;
    const faixa = (u, a, b) => suave(limitar((u - a) / (b - a)));
    let u = -1, mx = 0, my = 0, ax = 0, ay = 0, quadro = 0;
    const escala = () => (atos.offsetHeight - innerHeight) / TOTAL;
    const alvo = () => Math.max(0, Math.min(TOTAL, -atos.getBoundingClientRect().top / escala()));
    function desenhar() {
      palco.style.setProperty("--mx", mx.toFixed(3)); palco.style.setProperty("--my", my.toFixed(3));
      palco.style.setProperty("--some", faixa(u, 0.22, 0.62).toFixed(3));
      const luz = luzes.map(() => 0);
      let atual = 0;
      cenas.forEach((c, i) => {
        const s = INICIO[i], prox = INICIO[i + 1] ?? FIM;
        const e = i ? faixa(u, s, s + 0.4) : faixa(u, 0.25, 0.75), sai = faixa(u, prox + 0.02, prox + 0.36);
        const w = i ? faixa(u, s + 0.58, s + 1) : faixa(u, 0.88, 1.5), corte = 100 - 100 * w;
        const ligado = (!i || e > 0) && sai < 1;
        c.classList.toggle("ligado", ligado);
        if (ligado) {
          const v = { "--e": e, "--s": sai, "--t": i ? faixa(u, s + 0.12, s + 0.5) : faixa(u, 0.6, 1), "--m-antes": limitar((corte - 16) / 12) * e, "--m-depois": limitar((84 - corte) / 12), "--fio": w > 0 && w < 1 ? 1 : 0, "--d": limitar((u - s) / (prox - s)) - 0.5, "--frente": w > 0 ? 0 : 1 };
          for (const k in v) c.style.setProperty(k, v[k].toFixed(3));
          c.style.setProperty("--corte", corte.toFixed(2) + "%");
        }
        if (u >= s + (i ? 0.2 : 0)) atual = i;
        luz[i * 2] = i ? e : 1; luz[i * 2 + 1] = w;
      });
      luzes.forEach((l, i) => { l.style.opacity = luz[i].toFixed(3); });
      const t = faixa(u, FIM + 0.14, FIM + 0.45);
      fim.classList.toggle("ligado", t > 0);
      fim.style.setProperty("--t", t.toFixed(3));
      fim.style.setProperty("--m", faixa(u, FIM + 0.3, FIM + 0.62).toFixed(3));
      palco.dataset.lado = t > 0 ? "" : cenas[atual].classList.contains("ato--esq") ? "esq" : "";
      atos.style.setProperty("--ar", getComputedStyle(cenas[atual]).getPropertyValue("--ar"));
      minis.forEach((m, i) => { if (i === atual && !t) m.setAttribute("aria-current", "true"); else m.removeAttribute("aria-current"); });
    }
    // O filme segue a rolagem com um leve atraso, o que tira os trancos da roda do mouse
    let antes = 0;
    function andar(agora) {
      const dt = Math.min(64, agora - antes || 16), a = alvo(), k = 1 - Math.exp(-dt / 95); antes = agora;
      u = u < 0 || Math.abs(a - u) > 1.6 ? a : u + (a - u) * k;
      mx += (ax - mx) * k * 0.5; my += (ay - my) * k * 0.5;
      const chegou = Math.abs(a - u) < 0.0006 && Math.abs(ax - mx) + Math.abs(ay - my) < 0.004;
      if (chegou) u = a;
      desenhar();
      quadro = chegou ? 0 : requestAnimationFrame(andar);
    }
    const acordar = () => { const r = atos.getBoundingClientRect(); if (!quadro && r.bottom > -innerHeight && r.top < innerHeight * 2) { antes = performance.now(); quadro = requestAnimationFrame(andar); } };
    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", acordar);
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) palco.addEventListener("pointermove", (ev) => { ax = ev.clientX / innerWidth * 2 - 1; ay = ev.clientY / innerHeight * 2 - 1; acordar(); }, { passive: true });
    minis.forEach((m, i) => m.addEventListener("click", () => scrollTo({ top: atos.getBoundingClientRect().top + scrollY + (INICIO[i] + (i ? 0.48 : 0.8)) * escala(), behavior: "smooth" })));
    u = alvo(); desenhar();
  }

  /* ── Títulos: divide em palavras, que sobem uma a uma ─────────────────── */
  const titulos = [...document.querySelectorAll("[data-titulo]")];
  if (!parado.matches && "IntersectionObserver" in window) {
    for (const t of titulos) {
      const palavras = t.textContent.trim().split(/[ \n\r\t]+/); // o espaço fixo mantém nomes juntos
      t.textContent = "";
      palavras.forEach((p, i) => {
        const fora = document.createElement("span"), dentro = document.createElement("span");
        fora.className = "pal";
        dentro.style.setProperty("--i", i);
        dentro.textContent = p;
        fora.append(dentro);
        t.append(...(i ? [" ", fora] : [fora]));
      });
      t.classList.add("dividido");
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    titulos.forEach((t) => io.observe(t));
  }

  /* ── Frase que acende, palavra por palavra, com a rolagem ─────────────── */
  const frase = document.querySelector("[data-acender]");
  if (frase && !parado.matches) {
    const palavras = frase.textContent.trim().split(/\s+/).map((p) => Object.assign(document.createElement("span"), { textContent: p }));
    frase.replaceChildren(...palavras.flatMap((p, i) => (i ? [" ", p] : [p])));
    const acender = () => {
      const r = frase.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      const n = Math.ceil(limitar((innerHeight * 0.95 - r.top) / (innerHeight * 0.27)) * palavras.length);
      palavras.forEach((p, i) => p.classList.toggle("acesa", i < n));
    };
    addEventListener("scroll", acender, { passive: true });
    addEventListener("resize", acender);
    addEventListener("load", acender);
    acender();
  }
  /* fim da frase */

  /* ── O dia: o sol anda pelo arco e abre cada momento (tempos em telas) ── */
  const horas = document.querySelector(".horas");
  if (horas && !parado.matches) {
    const palco = horas.querySelector(".horas-palco"), cenas = [...horas.querySelectorAll(".hora")], fotos = cenas.map((c) => c.querySelector(".hora-foto"));
    const arco = horas.querySelector(".arco"), linha = arco.querySelector("path"), comprimento = linha.getTotalLength();
    const PASSO = 1.08, TOTAL = PASSO * (cenas.length - 1) + 0.95;
    const faixa = (u, a, b) => suave(limitar((u - a) / (b - a)));
    const escala = () => (horas.offsetHeight - innerHeight) / TOTAL;
    const alvo = () => Math.max(0, Math.min(TOTAL, -horas.getBoundingClientRect().top / escala()));
    let u = -1, quadro = 0, antes = 0;
    function desenhar() {
      const feito = limitar(u / (PASSO * (cenas.length - 1) + 0.4)), ponto = linha.getPointAtLength(feito * comprimento);
      const ax = ponto.x / 400 * arco.clientWidth, ay = ponto.y / 130 * arco.clientHeight, x = arco.offsetLeft + ax, y = arco.offsetTop + ay;
      const e = palco.style;
      e.setProperty("--feito", feito.toFixed(4));
      e.setProperty("--ax", ax.toFixed(1) + "px"); e.setProperty("--ay", ay.toFixed(1) + "px");
      e.setProperty("--sx", x.toFixed(1) + "px"); e.setProperty("--sy", y.toFixed(1) + "px");
      e.setProperty("--iy", y.toFixed(1) + "px");
      e.setProperty("--brilho", (0.09 + 0.23 * Math.sin(Math.PI * Math.min(1, 0.12 + feito * 0.88))).toFixed(3)); // o dia clareia e anoitece
      cenas.forEach((c, i) => {
        const s = i * PASSO, prox = s + PASSO, ultima = i === cenas.length - 1;
        const entra = i ? limitar((u - s) / 0.5) ** 1.35 : 1, sai = ultima ? 0 : faixa(u, prox + 0.36, prox + 0.52);
        const ligado = entra > 0 && sai < 1;
        c.classList.toggle("ligado", ligado);
        if (!ligado) return;
        const v = { "--e": entra, "--s": sai, "--o": ultima ? 0 : faixa(u, prox - 0.1, prox + 0.16), "--t": i ? faixa(u, s + 0.14, s + 0.5) : 1, "--p": limitar((u - s) / (PASSO + 0.5)) };
        c.style.setProperty("--ix", (x - fotos[i].offsetLeft).toFixed(1) + "px");
        for (const k in v) c.style.setProperty(k, v[k].toFixed(3));
      });
    }
    function andar(agora) {
      const dt = Math.min(64, agora - antes || 16), a = alvo(); antes = agora;
      u = u < 0 || Math.abs(a - u) > 1.6 ? a : u + (a - u) * (1 - Math.exp(-dt / 95));
      const chegou = Math.abs(a - u) < 0.0006;
      if (chegou) u = a;
      desenhar();
      quadro = chegou ? 0 : requestAnimationFrame(andar);
    }
    const acordar = () => { const r = horas.getBoundingClientRect(); if (!quadro && r.bottom > -innerHeight && r.top < innerHeight * 2) { antes = performance.now(); quadro = requestAnimationFrame(andar); } };
    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", acordar);
    addEventListener("load", acordar);
    u = alvo(); desenhar();
  }
  /* fim do dia */

  /* ── Um só relógio para tudo ──────────────────────────────────────────── */
  function atualizar() {
    pedido = 0;
    const alt = innerHeight;
    if (sala) {
      const r = sala.getBoundingClientRect(), img = sala.firstElementChild;
      const sobra = Math.max(0, img.offsetWidth - sala.clientWidth);
      const p = limitar((alt * 0.7 - r.top) / (alt * 0.7 + r.height * 0.45));
      sala.style.setProperty("--passeio", (-sobra * (parado.matches ? 0.6 : p)).toFixed(1) + "px");
    }
    for (const s of soltas) {
      const r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > alt) continue;
      const p = limitar((alt - r.top) / (alt + r.height));
      s.style.setProperty("--desvio", parado.matches ? "-7%" : (-13.5 * (1 - p)).toFixed(2) + "%");
    }
  }
  let pedido = 0;
  const pedir = () => { pedido = pedido || requestAnimationFrame(atualizar); };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  addEventListener("load", pedir);
  parado.addEventListener("change", pedir);
  if (sala) sala.firstElementChild.addEventListener("load", pedir);
  atualizar();
})();
