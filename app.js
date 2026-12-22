(() => {
  const S = window.SITE || {};
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const reduzir = mqReduzir.matches;
  document.documentElement.classList.toggle("estatico", reduzir);
  const celular = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)").matches;

  /* ── Rolagem que toca o filme ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const barra = cine.querySelector(".cine-progresso");
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { const q = Math.round(atual); if (desenhado === -1 || Math.abs(q - i) < Math.abs(q - desenhado)) desenhar(q, true); };
      return (quadros[i] = img);
    };

    // Primeiro a página; depois 1 quadro a cada 4 (cobre o filme inteiro); o resto quando a pessoa se mexe
    carregar(0);
    let filaPronta = false;
    function preCarregar() {
      if (filaPronta) return;
      filaPronta = true;
      const encher = (passos) => {
        const fila = [];
        for (const passo of passos) for (let i = 0; i < total; i += passo) if (!quadros[i] && !fila.includes(i)) fila.push(i);
        const lote = () => { for (let n = 0; n < 6 && fila.length; n++) carregar(fila.shift()); if (fila.length) setTimeout(lote, 40); };
        lote();
      };
      const sinais = ["scroll", "wheel", "touchstart", "pointermove", "pointerdown", "keydown"];
      const completar = () => { sinais.forEach((s) => removeEventListener(s, completar)); encher([8, 4, 2, 1]); };
      sinais.forEach((s) => addEventListener(s, completar, { passive: true }));
      const comecar = () => (scrollY > 0 ? completar() : encher([8, 4]));
      if (document.readyState === "complete") comecar(); else addEventListener("load", () => setTimeout(comecar, 0), { once: true });
    }
    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      const [f0, f1] = (celular && S.frames.focoCelular) || S.frames.foco || [0.5, 0.5];
      const foco = f0 + (f1 - f0) * j / Math.max(1, total - 1);
      const lugar = celular ? 0.5 : S.frames.posicao || 0.5;
      const x = Math.min(0, Math.max(cw - w, lugar * cw - foco * w));
      ctx.drawImage(img, x, (ch - h) / 2, w, h);
      desenhado = j;
      canvas.classList.add("pronto");
      atualizarMomentos();
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - canvas.clientHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    let ladoAtual = "";
    // A imagem e cada linha compartilham o mesmo relógio, inclusive na volta.
    const faixas = momentos.map(m => ({
      m, de: Number(m.dataset.de || 0), ate: Number(m.dataset.ate || 1), linhas: [...m.children]
    }));
    const suavizar = valor => {
      const x = Math.max(0, Math.min(1, valor));
      return x * x * (3 - 2 * x);
    };
    let ultimoProgresso = -1;
    function atualizarMomentos() {
      if (desenhado < 0 || mqReduzir.matches) return;
      // Se a imagem pedida ainda não carregou, use a que está na tela.
      const posicao = desenhado === Math.round(atual) ? atual : desenhado;
      const p = posicao / Math.max(1, total - 1);
      if (ultimoProgresso === p) return;
      ultimoProgresso = p;
      if (barra) barra.style.setProperty("--andamento", p);
      let lado = "livre";
      for (const {m, de, ate, linhas} of faixas) {
        const ativo = p >= de && (p < ate || ate === 1);
        m.classList.toggle("ativo", ativo);
        if (!ativo) continue;
        lado = m.dataset.lado || "esquerda";
        const margem = Math.min(0.042, (ate - de) / 4);
        linhas.forEach((linha, i) => {
          const atraso = 0.32 * i / Math.max(1, linhas.length - 1);
          const entrada = de === 0 ? 1 : suavizar(((p - de) / margem - atraso) / 0.68);
          const saida = ate === 1 ? 0 : suavizar(((p - ate + margem) / margem - atraso) / 0.68);
          const leitura = entrada * (1 - saida);
          const estilo = linha.style;
          estilo.setProperty("--leitura", leitura);
          estilo.setProperty("--subida", (1 - entrada - saida) * 0.85 + "em");
          estilo.setProperty("--visivel", leitura > 0.02 ? "visible" : "hidden");
          if (linha.classList.contains("destaque")) {
            estilo.setProperty("--recorte-topo", (saida * 110 - 5) + "%");
            estilo.setProperty("--recorte-base", ((1 - entrada) * 110 - 5) + "%");
          }
        });
      }
      if (lado !== ladoAtual) { cine.dataset.lado = lado; ladoAtual = lado; }
    }

    // O relógio só anda enquanto há movimento; parado, não gasta bateria
    let raf = 0;
    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      const chegou = Math.abs(alvo - atual) < 0.05;
      if (chegou) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos();
      raf = chegou ? 0 : requestAnimationFrame(quadro);
    };
    const acordar = () => { if (!raf && !mqReduzir.matches) raf = requestAnimationFrame(quadro); };

    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", () => { ajustar(); acordar(); });
    function iniciar() {
      cancelAnimationFrame(raf);
      raf = 0;
      document.documentElement.classList.toggle("estatico", mqReduzir.matches);
      if (mqReduzir.matches) return;
      ajustar();
      preCarregar();
      acordar();
    }    mqReduzir.addEventListener("change", iniciar);
    iniciar();
  }

  /* ── Topo, menu do celular, WhatsApp flutuante ────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const escuras = [...document.querySelectorAll('[data-tom="noite"]')];
  const filmes = [...document.querySelectorAll("[data-filme]")];
  const aoRolar = () => {
    if (topo) {
      topo.classList.toggle("rolou", scrollY > 40);
      // Sobre o filme o topo fica transparente; nas outras seções ganha fundo
      topo.classList.toggle("topo--filme", filmes.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 38 && r.bottom > 80; }));
      topo.classList.toggle("topo--noite", escuras.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 38 && r.bottom > 38; }));
    }
    whats && whats.classList.toggle("visivel", (cine ? cine.getBoundingClientRect().bottom < innerHeight * 0.35 : scrollY > innerHeight * 0.6) && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  /* ── Trilho de capítulos: mostra onde a pessoa está e leva a qualquer parte ── */
  const trilho = document.querySelector(".trilho");
  if (trilho) {
    const paradas = [...trilho.querySelectorAll("a")].map((a) => ({ a, s: document.querySelector(a.getAttribute("href")) })).filter((p) => p.s);
    const marcar = () => {
      const meio = innerHeight / 2;
      let atual = paradas[0];
      for (const p of paradas) if (p.s.getBoundingClientRect().top <= meio) atual = p;
      for (const p of paradas) p === atual ? p.a.setAttribute("aria-current", "true") : p.a.removeAttribute("aria-current");
      trilho.classList.toggle("trilho--noite", escuras.some((s) => { const r = s.getBoundingClientRect(); return r.top <= meio && r.bottom > meio; }));
    };
    addEventListener("scroll", marcar, { passive: true });
    addEventListener("resize", marcar);
    marcar();
  }

  const menu = document.querySelector(".menu");
  const menuBotao = document.querySelector(".menu-botao");
  if (menu && menuBotao) {
    const fechar = () => { menu.classList.remove("aberto"); menuBotao.setAttribute("aria-expanded", "false"); menuBotao.textContent = "Menu"; };
    menuBotao.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      menuBotao.setAttribute("aria-expanded", String(abrir));
      menuBotao.textContent = abrir ? "Fechar" : "Menu";
      if (abrir) topo.classList.add("rolou");
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  }

  /* ── Entrada discreta das seções (uma vez) ────────────────────────────── */
  const alvos = document.querySelectorAll("[data-revelar]");
  if (reduzir || !("IntersectionObserver" in window)) alvos.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((el) => io.observe(el));
  }
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Links de WhatsApp (botão flutuante e qualquer [data-whats]) ──────── */
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const url = (txt) => `https://wa.me/${num}?text=${encodeURIComponent(txt || S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = url(a.dataset.whats); a.target = "_blank"; a.rel = "noopener"; });
  }

  /* ── Formulário → e-mail ──────────────────────────────────────────────── */
  if (formEl && S.contato) {
    const status = formEl.querySelector(".form-status");
    const botao = formEl.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (formEl.elements._honey.value) return; // robô
      let valido = true;
      formEl.querySelectorAll("[required]").forEach((c) => {
        if (c.matches(":disabled")) return;
        const ok = c.tagName === "SELECT" ? c.validity.valid : c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        c.setAttribute("aria-invalid", String(!ok));
        if (c.nextElementSibling?.matches(".seletor-cine")) c.nextElementSibling.setAttribute("aria-invalid", String(!ok));
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Confira os campos destacados", "falha");

      const dados = Object.fromEntries(new FormData(formEl));
      delete dados._honey;
      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      let url, corpo;
      if (S.contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        corpo = { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar("Enviando");
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(corpo),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        formEl.reset();
        avisar(S.contato.sucesso || "Recebemos seu contato", "ok");
      } catch (e) {
        console.warn("Falha no envio do formulário:", e);
        avisar(S.contato.falha || "Não foi possível enviar agora", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();
