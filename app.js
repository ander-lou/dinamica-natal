"use strict";

const roundDuration = 60_000;
const storageKey = "dinamica-natal:placar-v1";
const round = readRound();
const announcement = document.querySelector("#announcement");
const timer = document.querySelector("#timer");
const timerDigits = document.querySelector("#timer-digits");
const timerStatus = document.querySelector("#timer-status");
const timerProgress = document.querySelector("#timer-progress");
const timerToggle = document.querySelector("#timer-toggle");
const timerReset = document.querySelector("#timer-reset");
const fullscreen = document.querySelector("#fullscreen");
const resetDialog = document.querySelector("#reset-dialog");
const celebration = document.querySelector("#celebration");
const celebrationParticles = celebration.querySelector(".celebration-particles");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const teams = {
  blue: {
    name: "Time Machista",
    panel: document.querySelector("#blue-team"),
    score: document.querySelector("#blue-score"),
    reset: document.querySelector('[data-reset="blue"]'),
    props: ["💥", "☄️", "💥", "🦖"],
  },
  pink: {
    name: "Time Feminista",
    panel: document.querySelector("#pink-team"),
    score: document.querySelector("#pink-score"),
    reset: document.querySelector('[data-reset="pink"]'),
    props: ["💄", "🪮", "💳", "💅"],
  },
};

let timerTick;
let celebrationTimeout;
let celebrationTrigger;
let teamToReset;

function readRound() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // The scoreboard can still run for this page when storage is unavailable.
  }

  const scoreOrZero = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const clock = saved?.clock;
  const validRemaining = Number.isFinite(clock?.remaining) && clock.remaining >= 0;
  const validDeadline = Number.isFinite(clock?.deadline) && clock.deadline > 0;

  return {
    scores: { blue: scoreOrZero(saved?.scores?.blue), pink: scoreOrZero(saved?.scores?.pink) },
    clock: {
      remaining: validRemaining ? Math.min(clock.remaining, roundDuration) : roundDuration,
      deadline: validDeadline ? clock.deadline : null,
    },
  };
}

function saveRound() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(round));
  } catch {
    // Display and controls stay usable without persistent storage.
  }
}

function renderScore(key) {
  const team = teams[key];
  const score = round.scores[key];
  const value = String(score);
  team.score.textContent = value.padStart(2, "0");
  team.score.setAttribute("aria-label", score + (score === 1 ? " ponto" : " pontos"));
  team.score.dataset.digits = value.length > 4 ? "large" : value.length > 2 ? "medium" : "normal";
  team.reset.disabled = score === 0;
}

function addPoints(key, points, trigger) {
  const team = teams[key];
  const total = Math.min(round.scores[key] + points, Number.MAX_SAFE_INTEGER);
  round.scores[key] = total;
  saveRound();
  renderScore(key);
  announcement.textContent = team.name + " ganhou " + points + (points === 1 ? " ponto" : " pontos") +
    ". Total: " + total + (total === 1 ? " ponto." : " pontos.");

  const effect = team.panel.querySelector(".point-effect");
  clearTimeout(team.effectTimeout);
  team.panel.classList.remove("scored");
  effect.textContent = "+" + points;
  void effect.offsetWidth;
  team.panel.classList.add("scored");
  team.effectTimeout = setTimeout(() => team.panel.classList.remove("scored"), 900);

  if (points === 3) showCelebration(key, trigger);
}

function showCelebration(key, trigger) {
  clearTimeout(celebrationTimeout);
  celebrationTrigger = trigger;
  celebration.hidden = true;
  celebration.dataset.team = key;
  celebration.querySelector(".celebration-team").textContent = teams[key].name;
  celebrationParticles.replaceChildren();

  if (!reducedMotion.matches) {
    const particles = document.createDocumentFragment();

    for (let index = 0; index < 64; index++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 20 + Math.random() * 58;
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.style.setProperty("--x", (67 + Math.random() * 24) + "%");
      spark.style.setProperty("--y", (31 + Math.random() * 42) + "%");
      spark.style.setProperty("--angle", (angle * 180 / Math.PI) + "deg");
      spark.style.setProperty("--dx", (Math.cos(angle) * distance) + "vw");
      spark.style.setProperty("--dy", (Math.sin(angle) * distance) + "vh");
      spark.style.setProperty("--size", (3 + Math.random() * 13) + "px");
      spark.style.setProperty("--delay", Math.random() * 1.05 + "s");
      spark.style.setProperty("--duration", (0.65 + Math.random() * 1.15) + "s");
      particles.append(spark);
    }

    teams[key].props.forEach((symbol, index) => {
      const prop = document.createElement("span");
      prop.className = "celebration-prop";
      prop.textContent = symbol;
      prop.style.setProperty("--x", [52, 79, 66, 85][index] + "%");
      prop.style.setProperty("--y", [24, 15, 66, 57][index] + "%");
      prop.style.setProperty("--size", [7, 5, 6, 7][index] + "vw");
      prop.style.setProperty("--delay", (0.13 + index * 0.27) + "s");
      prop.style.setProperty("--angle", [-18, 18, -12, 22][index] + "deg");
      prop.style.setProperty("--dx", [-12, 12, -9, 9][index] + "vw");
      particles.append(prop);
    });

    celebrationParticles.append(particles);
  }

  void celebration.offsetWidth;
  celebration.hidden = false;
  celebrationTimeout = setTimeout(hideCelebration, reducedMotion.matches ? 2200 : 3800);
}

function hideCelebration() {
  clearTimeout(celebrationTimeout);
  const restoreFocus = celebration.contains(document.activeElement);
  celebration.hidden = true;
  celebrationParticles.replaceChildren();
  if (restoreFocus) celebrationTrigger?.focus({ preventScroll: true });
}

function clockRemaining() {
  return round.clock.deadline === null
    ? round.clock.remaining
    : Math.max(0, Math.min(roundDuration, round.clock.deadline - Date.now()));
}

function renderTimer() {
  clearTimeout(timerTick);
  const remaining = clockRemaining();
  if (remaining === 0 && round.clock.deadline !== null) {
    round.clock.deadline = null;
    round.clock.remaining = 0;
    saveRound();
    announcement.textContent = "Tempo esgotado!";
  }

  const running = round.clock.deadline !== null;
  const seconds = Math.ceil(remaining / 1000);
  const digits = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
    String(seconds % 60).padStart(2, "0");
  if (timerDigits.textContent !== digits) timerDigits.textContent = digits;
  timerProgress.style.transform = "scaleX(" + (remaining / roundDuration) + ")";

  const state = remaining === 0 ? "expired"
    : running && seconds <= 10 ? "urgent"
    : running ? "running"
    : remaining < roundDuration ? "paused"
    : "ready";

  if (timer.dataset.state !== state) {
    timer.dataset.state = state;
    timerStatus.textContent = {
      expired: "Tempo esgotado",
      urgent: "Últimos segundos",
      running: "Em contagem",
      paused: "Pausado",
      ready: "Por pergunta",
    }[state];
  }

  const buttonLabel = running ? "Pausar" : state === "paused" ? "Retomar" : "Iniciar";
  if (timerToggle.querySelector("span").textContent !== buttonLabel) {
    timerToggle.querySelector("span").textContent = buttonLabel;
    timerToggle.querySelector("use").setAttribute("href", running ? "#icon-pause" : "#icon-play");
  }

  timerReset.disabled = !running && state === "ready";
  if (running) timerTick = setTimeout(renderTimer, 85);
}

function toggleTimer() {
  const remaining = clockRemaining();
  if (round.clock.deadline !== null && remaining > 0) {
    round.clock.remaining = remaining;
    round.clock.deadline = null;
    announcement.textContent = "Cronômetro pausado.";
  } else {
    round.clock.remaining = remaining || roundDuration;
    round.clock.deadline = Date.now() + round.clock.remaining;
    announcement.textContent = "Cronômetro em contagem.";
  }
  saveRound();
  renderTimer();
}

function resetTimer() {
  round.clock.remaining = roundDuration;
  round.clock.deadline = null;
  saveRound();
  renderTimer();
  announcement.textContent = "Cronômetro de volta a um minuto.";
  if (document.activeElement === timerReset) timerToggle.focus({ preventScroll: true });
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    fullscreen.querySelector("span").textContent = "Tela cheia indisponível";
    announcement.textContent = "O navegador não permitiu o modo de tela cheia.";
  }
}

function renderFullscreen() {
  const expanded = Boolean(document.fullscreenElement);
  fullscreen.querySelector("span").textContent = expanded ? "Sair da tela cheia" : "Tela cheia";
  fullscreen.querySelector("use").setAttribute("href", expanded ? "#icon-collapse" : "#icon-expand");
}

function openReset(key) {
  teamToReset = key;
  resetDialog.returnValue = "cancel";
  resetDialog.querySelector("#reset-description").textContent =
    "O " + teams[key].name + " vai voltar a zero pontos.";
  resetDialog.showModal();
}

document.querySelectorAll("[data-points]").forEach(button => {
  button.addEventListener("click", () => addPoints(button.dataset.team, Number(button.dataset.points), button));
});

for (const key of Object.keys(teams)) {
  renderScore(key);
  teams[key].reset.addEventListener("click", () => openReset(key));
}

resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue === "reset") {
    round.scores[teamToReset] = 0;
    saveRound();
    renderScore(teamToReset);
    announcement.textContent = teams[teamToReset].name + " voltou a zero pontos.";
    document.querySelector('[data-team="' + teamToReset + '"][data-points="1"]').focus();
  }
  teamToReset = null;
});

timerToggle.addEventListener("click", toggleTimer);
timerReset.addEventListener("click", resetTimer);
document.addEventListener("visibilitychange", renderTimer);
window.addEventListener("pageshow", renderTimer);
renderTimer();

fullscreen.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", renderFullscreen);
celebration.querySelector(".celebration-skip").addEventListener("click", hideCelebration);

const shortcuts = {
  a: '[data-team="blue"][data-points="1"]',
  s: '[data-team="blue"][data-points="3"]',
  k: '[data-team="pink"][data-points="1"]',
  l: '[data-team="pink"][data-points="3"]',
  f: "#fullscreen",
};

document.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || resetDialog.open) return;
  const key = event.key.toLowerCase();

  if (key === "escape" && !celebration.hidden) hideCelebration();
  if (key === " " && !event.target.matches("button:focus-visible")) {
    event.preventDefault();
    toggleTimer();
  }

  if (Object.hasOwn(shortcuts, key)) {
    event.preventDefault();
    document.querySelector(shortcuts[key]).click();
  }
});
