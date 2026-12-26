"use strict";

(() => {
  const opening = document.querySelector("#abertura");
  const poster = opening.querySelector("#cartaz");
  const start = opening.querySelector("#comecar");
  const show = opening.querySelector("#sessao");
  const play = opening.querySelector("#pausa");
  const skip = opening.querySelector("#pular");
  const expand = opening.querySelector("#expandir");
  const message = opening.querySelector("#estado-abertura");
  const bar = opening.querySelector("#andamento");
  const audio = opening.querySelector("#tema");
  const screen = opening.querySelector("#filme");
  const logo = poster.querySelector("canvas");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-aspect-ratio: 1/1)");
  const life = new AbortController();
  const on = (target, event, callback) => target.addEventListener(event,callback,{signal:life.signal});
  let film = criarAbertura(screen,logo,poster.querySelector(".capa"));
  let frameId, hideTimer, last = -1;
  let started = false;
  let blocked = false;

  const sparkle = poster.querySelector(".faiscas");
  for (let i=0; i<36; i++) {
    const fleck = document.createElement("i");
    fleck.style.setProperty("--angulo", i*137.5+"deg");
    fleck.style.setProperty("--tempo", 1.55+i%8*.15+"s");
    fleck.style.setProperty("--atraso", -i*.37+"s");
    fleck.style.setProperty("--distancia", -(14+i%7*2.8)+"vmin");
    sparkle.append(fleck);
  }

  function status(info = "") {
    message.textContent = info;
    message.hidden = !info;
  }

  function controls() {
    opening.classList.remove("somente-filme");
    clearTimeout(hideTimer);
    if (started && !audio.paused && !blocked) {
      hideTimer = setTimeout(() => opening.classList.add("somente-filme"), 2300);
    }
  }

  function render(force = false) {
    if (!started) return;
    const now = audio.currentTime;
    if (!force && (now === last || (reduced.matches && Math.abs(now-last) < .18))) return;
    film.draw(now, reduced.matches);
    bar.style.transform = "scaleX(" + now/(audio.duration || 90) + ")";
    last = now;
  }

  function animate() {
    render();
    if (started && !audio.paused) frameId = requestAnimationFrame(animate);
  }

  function updatePlayer() {
    cancelAnimationFrame(frameId);
    const resume = audio.paused;
    const label = resume ? "Retomar abertura" : "Pausar abertura";
    play.setAttribute("aria-label", label);
    play.title = label + " (Espaço)";
    play.querySelector("use").setAttribute("href", resume ? "#icon-play" : "#icon-pause");
    controls();
    if (!resume) animate();
  }

  function resume() {
    if (audio.error) audio.load();
    blocked = false;
    status("Carregando abertura…");
    audio.play().catch(error => {
      if (!started || error.name === "AbortError") return;
      blocked = true;
      status("O áudio não começou. Toque em reproduzir para tentar de novo ou pule a abertura.");
      updatePlayer();
    });
  }

  function toggle() {
    if (audio.paused) resume();
    else audio.pause();
  }

  function begin() {
    if (started) return;
    started = true;
    poster.hidden = true;
    show.hidden = false;
    play.focus({preventScroll:true});
    render(true);
    // O gesto do botão autoriza a música, inclusive no celular.
    resume();
    film.ready.then(()=>render(true));
  }

  function finish() {
    started = false;
    life.abort();
    clearTimeout(hideTimer);
    cancelAnimationFrame(frameId);
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    opening.remove();
    film = null;
    document.documentElement.classList.remove("em-abertura");
    document.querySelectorAll(".topbar, .arena").forEach(node => node.inert = false);
    const title = document.querySelector(".matchup");
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    if (!reduced.matches) {
      document.querySelector(".arena").animate([
        {opacity:0, transform:"scale(.93)"},
        {opacity:1, transform:"scale(1)"}
      ], {duration:420,easing:"cubic-bezier(.22,.9,.3,1)"});
    }
  }

  on(start, "click", begin);
  on(play, "click", toggle);
  on(skip, "click", finish);
  on(audio, "playing", () => { status(); updatePlayer(); });
  on(audio, "pause", () => {
    if (!blocked && !audio.ended) status("Abertura pausada");
    updatePlayer();
  });
  on(audio, "waiting", () => { status("Carregando abertura…"); controls(); });
  on(audio, "seeked", () => render(true));
  on(audio, "ended", finish);
  on(audio, "error", () => {
    if (!started) return;
    blocked = true;
    audio.pause();
    status("A música não carregou. Tente reproduzir de novo ou pule a abertura.");
    updatePlayer();
  });
  on(opening, "pointermove", controls);
  on(opening, "pointerdown", controls);
  on(opening, "focusin", controls);
  on(expand, "click", toggleFullscreen);
  on(document, "fullscreenchange", () => {
    const full = Boolean(document.fullscreenElement);
    expand.setAttribute("aria-label", full ? "Sair da tela cheia" : "Tela cheia");
    expand.title = expand.getAttribute("aria-label") + " (F)";
    expand.querySelector("use").setAttribute("href",full ? "#icon-collapse" : "#icon-expand");
  });
  if (!document.fullscreenEnabled) expand.hidden = true;
  on(document, "keydown", event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    controls();
    const key = event.key.toLowerCase();
    if (key === "f") {
      event.preventDefault();
      toggleFullscreen();
    } else if (key === "escape") {
      event.preventDefault();
      finish();
    } else if (key === " " && started && ![expand,skip].includes(event.target)) {
      event.preventDefault();
      toggle();
    } else if (!started && (key === "enter" || key === " ") && !event.target.closest("button")) {
      event.preventDefault();
      begin();
    }
  });
  on(window,"resize",()=>{ film.resize(); render(true); });
  on(mobile,"change",()=>film.poster());
  on(reduced,"change",()=>render(true));
})();
