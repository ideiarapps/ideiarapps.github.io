// Ideiar Apps — abas dos apps e carrosséis das telas. Sem bibliotecas.
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------------- carrossel ---------------- */
function montarCarrossel(raiz) {
  const trilho = raiz.querySelector(".trilho");
  const slides = [...trilho.children];
  const anterior = raiz.querySelector('[data-direcao="anterior"]');
  const proxima = raiz.querySelector('[data-direcao="proxima"]');
  const nav = raiz.querySelector(".miniaturas");
  const status = raiz.querySelector('[role="status"]');
  const total = slides.length;

  const minis = slides.map((slide, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mini";
    b.setAttribute("aria-label", `Ir para a tela ${i + 1}: ${slide.dataset.nome}`);
    const img = document.createElement("img");
    img.src = slide.dataset.mini;
    img.alt = "";
    img.width = 96;
    img.height = 171;
    img.loading = "lazy";
    b.append(img);
    b.addEventListener("click", () => irPara(i));
    nav.append(b);
    return b;
  });

  let alvo = null;          // tela pedida por clique, enquanto a rolagem anda
  let assentada = 0;        // última tela onde a rolagem parou
  let marcada = -1;

  const atual = () => {
    const w = trilho.clientWidth || 1;
    return Math.max(0, Math.min(total - 1, Math.round(trilho.scrollLeft / w)));
  };

  function marcar(i) {
    if (i === marcada) return;
    marcada = i;
    minis.forEach((m, k) => m.setAttribute("aria-current", k === i ? "true" : "false"));
    // traz a miniatura ativa para a vista, rolando só a fileira de miniaturas
    const m = minis[i];
    const esq = m.offsetLeft - nav.offsetLeft;
    if (esq < nav.scrollLeft || esq + m.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: esq - (nav.clientWidth - m.offsetWidth) / 2, behavior: semMovimento.matches ? "auto" : "smooth" });
    }
  }

  function atualizarSetas(i) {
    const focoAntes = document.activeElement;
    anterior.disabled = i === 0;
    proxima.disabled = i === total - 1;
    // se a seta focada ficou desligada, o foco vai para a outra
    if (focoAntes === anterior && anterior.disabled) proxima.focus();
    if (focoAntes === proxima && proxima.disabled) anterior.focus();
  }

  function irPara(i) {
    i = Math.max(0, Math.min(total - 1, i));
    alvo = i;
    marcar(i);
    trilho.scrollTo({ left: i * trilho.clientWidth, behavior: semMovimento.matches ? "auto" : "smooth" });
    if (semMovimento.matches) assentar();
  }

  anterior.addEventListener("click", () => irPara((alvo ?? atual()) - 1));
  proxima.addEventListener("click", () => irPara((alvo ?? atual()) + 1));

  // marcador acompanha o dedo, uma vez por quadro
  let quadro = 0;
  trilho.addEventListener("scroll", () => {
    if (alvo !== null || quadro) return;
    quadro = requestAnimationFrame(() => { quadro = 0; marcar(atual()); });
  }, { passive: true });

  function assentar() {
    const i = atual();
    if (alvo !== null && i !== alvo) return; // rolagem antiga terminou; a nova ainda vai andar
    alvo = null;
    marcar(i);
    atualizarSetas(i);
    if (i !== assentada) {
      assentada = i;
      status.textContent = `Tela ${i + 1} de ${total}: ${slides[i].dataset.nome}`;
    }
  }

  if ("onscrollend" in window) {
    trilho.addEventListener("scrollend", assentar);
  } else {
    let espera;
    trilho.addEventListener("scroll", () => { clearTimeout(espera); espera = setTimeout(assentar, 120); }, { passive: true });
  }

  // ao mudar a largura da tela, continua na mesma tela
  new ResizeObserver(() => {
    if (!trilho.clientWidth) return;
    trilho.scrollTo({ left: assentada * trilho.clientWidth, behavior: "auto" });
  }).observe(trilho);

  marcar(0);
  atualizarSetas(0);
}

document.querySelectorAll(".carrossel").forEach(montarCarrossel);

/* ---------------- abas ---------------- */
const lista = document.querySelector('[role="tablist"]');
const abas = [...lista.querySelectorAll('[role="tab"]')];
const painelDe = (aba) => document.querySelector(`[aria-labelledby="${aba.id}"]`);

function selecionar(aba, focar) {
  const trocar = () => {
    for (const a of abas) {
      const sel = a === aba;
      a.setAttribute("aria-selected", sel ? "true" : "false");
      a.tabIndex = sel ? 0 : -1;
      const p = painelDe(a);
      if (sel) p.removeAttribute("hidden");
      else p.hidden = "until-found";
    }
  };
  if (aba.getAttribute("aria-selected") === "true") { if (focar) aba.focus(); return; }
  if (document.startViewTransition && !semMovimento.matches) document.startViewTransition(trocar);
  else trocar();
  if (focar) aba.focus();
}

abas.forEach((aba) => aba.addEventListener("click", () => selecionar(aba, false)));
lista.addEventListener("keydown", (e) => {
  const i = abas.indexOf(document.activeElement);
  if (i < 0) return;
  const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
  if (destino === undefined) return;
  e.preventDefault();
  selecionar(abas[(destino + abas.length) % abas.length], true);
});
// a busca do navegador (Ctrl+F) achou texto no painel escondido: mostra a aba certa
abas.forEach((aba) => painelDe(aba).addEventListener("beforematch", () => selecionar(aba, false)));
