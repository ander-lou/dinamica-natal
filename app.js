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
const timerExpand = document.querySelector("#timer-expand");
const timerStage = document.querySelector("#timer-stage");
const timerRing = timerStage.querySelector(".timer-ring");
const timerStageDigits = timerStage.querySelector(".timer-stage-digits");
const timerStageStatus = timerStage.querySelector(".timer-stage-status");
const timerStageToggle = timerStage.querySelector(".timer-stage-toggle");
const fullscreen = document.querySelector("#fullscreen");
const resetDialog = document.querySelector("#reset-dialog");
const celebration = document.querySelector("#celebration");
const celebrationParticles = celebration.querySelector(".celebration-particles");
const milestoneDialog = document.querySelector("#milestone-dialog");
const milestoneButtons = [...document.querySelectorAll("[data-milestone]")];
const milestoneOpen = milestoneDialog.querySelector(".milestone-open");
const milestoneTitle = milestoneDialog.querySelector("#milestone-title");
const milestoneRecipient = milestoneDialog.querySelector("#milestone-recipient");
const milestoneMessage = milestoneDialog.querySelector("#milestone-message");
const milestoneTeaser = milestoneDialog.querySelector("#milestone-teaser");
const milestoneListen = milestoneDialog.querySelector(".milestone-listen");
const milestonePortrait = milestoneListen.querySelector(".milestone-portrait");
const milestonePhoto = milestonePortrait.querySelector("img");
const milestoneAudio = milestoneListen.querySelector("audio");
const milestoneVideo = milestoneDialog.querySelector("video");
const milestoneStatus = milestoneDialog.querySelector(".milestone-status");
const waveform = milestonePortrait.querySelector("canvas");
const waveContext = waveform.getContext("2d");
const waveAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const celebrationDuration = 6000;
const impactTime = 1.6;
celebration.style.setProperty("--scene-duration", celebrationDuration + "ms");
celebration.style.setProperty("--impact-time", impactTime + "s");

const teams = {
  blue: {
    name: "Time Machista",
    panel: document.querySelector("#blue-team"),
    score: document.querySelector("#blue-score"),
    reset: document.querySelector('[data-reset="blue"]'),
    audio: ["machista-guitarra", "machista-trex", "machista-disparo", "machista-zap"],
  },
  pink: {
    name: "Time Feminista",
    panel: document.querySelector("#pink-team"),
    score: document.querySelector("#pink-score"),
    reset: document.querySelector('[data-reset="pink"]'),
    audio: ["feminista-baby", "feminista-poker-face", "feminista-american-boy", "feminista-rainha-do-tanque"],
  },
};

const milestones = [10, 20, 30];
const milestoneMessages = {
  blue: {
    10: { text: "Time Machista, vocês chegaram aos primeiros dez! Tem um recado especial esperando por vocês.", file: "machista-10", media: "audio" },
    20: { text: "Time Machista, vinte pontos no placar! Essa mensagem é pra equipe toda.", file: "machista-20", media: "audio" },
    30: { text: "Trinta pontos, Time Machista! Reúnam a equipe. Esse último recado é de vocês.", file: "machista-30", media: "audio" },
  },
  pink: {
    10: {
      teaser: "Uma convidada muito especial veio de longe para mandar um recado pra vocês. Quem será?",
      text: "Uma visita de longe para comemorar os primeiros dez pontos do Time Feminista.",
      file: "feminista-10",
      media: "video",
    },
    20: { text: "Vinte pontos, Time Feminista! Esse recado é pra equipe toda.", file: "feminista-20", media: "audio" },
    30: { text: "Time Feminista, trinta pontos! Chamem a equipe toda e comemorem essa marca juntas.", file: "feminista-30", media: "video" },
  },
};

let timerTick;
let celebrationTimeout;
let celebrationTrigger;
let playingClip;
let teamToReset;
let milestoneQueue = [];
let currentMilestone = null;
let milestonePlayer = null;
let waveFrame;

for (const team of Object.values(teams)) {
  team.clips = team.audio.map(name => {
    const clip = new Audio();
    clip.preload = "none";
    clip.src = "./assets/audio/" + name + ".mp3";
    return clip;
  });
  team.clipQueue = [];
  preloadNextClip(team);
}

function preloadNextClip(team) {
  if (team.clipQueue.length === 0) {
    const clips = [...team.clips];
    for (let index = clips.length - 1; index > 0; index--) {
      const pick = Math.floor(Math.random() * (index + 1));
      [clips[index], clips[pick]] = [clips[pick], clips[index]];
    }
    // Keep the last clip in one cycle from being the first in the next.
    if (clips[0] === team.lastClip) clips.push(clips.shift());
    team.clipQueue = clips;
  }
  team.clipQueue[0].preload = "auto";
}

function stopCelebrationAudio() {
  if (!playingClip) return;
  playingClip.pause();
  playingClip.currentTime = 0;
  playingClip = null;
}

function playCelebrationAudio(team) {
  stopCelebrationAudio();
  playingClip = team.clipQueue.shift();
  team.lastClip = playingClip;
  // Request playback in the scoring gesture, while browser audio is unlocked.
  playingClip.play().catch(() => {});
  preloadNextClip(team);
}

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
  for (const button of milestoneButtons) {
    if (button.closest(".milestone-group").dataset.team !== key) continue;
    const mark = Number(button.dataset.milestone);
    button.disabled = score < mark;
    button.title = button.disabled ? "Disponível a partir de " + mark + " pontos" : "Abrir mensagem de " + mark + " pontos";
  }
}

function addPoints(key, points, trigger) {
  const team = teams[key];
  const previous = round.scores[key];
  const total = Math.min(previous + points, Number.MAX_SAFE_INTEGER);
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

  for (const mark of milestones) {
    if (previous < mark && total >= mark) milestoneQueue.push({ key, mark, trigger });
  }
  if (points === 3) showCelebration(key, trigger);
  showNextMilestone();
}

function showCelebration(key, trigger) {
  clearTimeout(celebrationTimeout);
  celebrationTrigger = trigger;
  celebration.hidden = true;
  celebration.dataset.team = key;
  celebration.querySelector(".celebration-team").textContent = teams[key].name;
  celebrationParticles.replaceChildren();

  if (!reducedMotion.matches) buildCelebrationEffects(key);

  void celebration.offsetWidth;
  celebration.hidden = false;
  playCelebrationAudio(teams[key]);
  celebrationTimeout = setTimeout(hideCelebration, celebrationDuration);
}

function buildCelebrationEffects(key) {
  const blue = key === "blue";
  const particles = document.createDocumentFragment();
  const addParticle = (className, styles) => {
    const particle = document.createElement("span");
    particle.className = className;
    for (const [name, value] of Object.entries(styles)) particle.style.setProperty("--" + name, value);
    particles.append(particle);
  };

  const impactCenter = ["var(--impact-x)", "var(--impact-y)"];
  const centers = blue
    ? [impactCenter, ["83%", "34%"], ["69%", "66%"]]
    : [impactCenter, ["58%", "73%"], ["87%", "54%"]];
  for (const [wave, [x, y]] of centers.entries()) {
    const delay = impactTime + wave * 1.06;
    addParticle("celebration-ring", { x, y, delay: delay + "s" });
    for (let index = 0; index < 32; index++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 14 + Math.random() * 42;
      const className = index < 26 ? "spark" : "celebration-fragment";
      addParticle(className, {
        x, y, angle: angle * 180 / Math.PI + "deg",
        dx: Math.cos(angle) * distance + "vw", dy: Math.sin(angle) * distance + "vh",
        size: (index < 26 ? 3 + Math.random() * 14 : 22 + Math.random() * 44) + "px",
        delay: delay + Math.random() * .35 + "s",
        duration: .8 + Math.random() * 1.25 + "s",
      });
    }
  }

  for (let index = 0; index < 22; index++) {
    addParticle("celebration-trail", {
      x: 5 + Math.random() * 91 + "%", y: 10 + Math.random() * 80 + "%",
      angle: (blue ? -22 : Math.random() * 140 - 70) + "deg",
      size: 5 + Math.random() * 12 + "px", delay: .3 + Math.random() * 3.3 + "s",
      duration: 1.1 + Math.random() * 1.8 + "s",
    });
  }

  const accentPositions = [[44, 14], [80, 12], [87, 48], [60, 22], [67, 76], [92, 74], [53, 83], [77, 43]];
  for (const [index, [x, y]] of accentPositions.entries()) {
    addParticle("celebration-accent", {
      x: x + "%", y: y + "%", size: 4 + (index % 3) * 1.2 + "vmin",
      delay: .3 + index * .43 + "s",
      angle: (blue ? -28 : -22) + (index % 4) * 18 + "deg",
    });
  }

  celebrationParticles.append(particles);
}

function hideCelebration() {
  clearTimeout(celebrationTimeout);
  stopCelebrationAudio();
  const restoreFocus = celebration.contains(document.activeElement);
  celebration.hidden = true;
  celebrationParticles.replaceChildren();
  if (restoreFocus) celebrationTrigger?.focus({ preventScroll: true });
  showNextMilestone();
}

function showNextMilestone() {
  if (currentMilestone || resetDialog.open || timerStage.open || !celebration.hidden) return;
  const entry = milestoneQueue.shift();
  if (!entry) return;

  currentMilestone = entry;
  const { key, mark } = entry;
  const message = milestoneMessages[key][mark];
  milestoneDialog.dataset.team = key;
  milestoneDialog.dataset.stage = "notice";
  delete milestoneDialog.dataset.layout;
  milestoneDialog.setAttribute("aria-describedby", message.teaser ? "milestone-recipient milestone-teaser" : "milestone-recipient");
  milestoneRecipient.textContent = teams[key].name + " · " + mark + " pontos";
  milestoneTitle.textContent = "Chegou uma mensagem!";
  milestoneTeaser.textContent = message.teaser || "";
  milestoneTeaser.hidden = !message.teaser;
  milestoneMessage.hidden = true;
  milestoneListen.hidden = true;
  milestoneVideo.hidden = true;
  milestoneStatus.hidden = true;
  const action = message.media === "audio" ? "Ouvir mensagem" : message.media === "video" ? "Assistir à mensagem" : "Ler mensagem";
  milestoneOpen.querySelector("span").textContent = action;
  milestoneOpen.querySelector("use").setAttribute("href", message.media ? "#icon-play" : "#icon-mail");
  milestoneOpen.hidden = false;
  milestoneDialog.showModal();
  milestoneOpen.focus({ preventScroll: true });
}

function openMilestoneMessage() {
  if (!milestoneDialog.open || !currentMilestone || milestoneOpen.hidden) return;
  const entry = currentMilestone;
  const { key, mark } = entry;
  const message = milestoneMessages[key][mark];
  const mediaPath = "./assets/marcos/" + message.file;
  const poster = mediaPath + ".webp?v=7";

  milestoneDialog.dataset.stage = "message";
  milestoneDialog.dataset.layout = message.media || "text";
  milestoneDialog.setAttribute("aria-describedby", "milestone-message");
  milestoneRecipient.textContent = "Mensagem para o " + teams[key].name;
  milestoneTitle.textContent = mark + " pontos";
  milestoneMessage.textContent = message.text;
  milestoneMessage.hidden = false;
  milestoneTeaser.hidden = true;
  milestoneOpen.hidden = true;
  milestoneListen.hidden = message.media !== "audio";
  milestoneVideo.hidden = message.media !== "video";

  if (message.media === "audio") {
    milestonePhoto.src = poster;
    milestonePortrait.style.setProperty("--portrait", 'url("' + milestonePhoto.src + '")');
    milestonePhoto.hidden = false;
    milestoneAudio.src = mediaPath + ".mp3";
    milestonePlayer = milestoneAudio;
  } else if (message.media === "video") {
    milestoneVideo.poster = poster;
    milestoneVideo.src = mediaPath + ".mp4";
    milestonePlayer = milestoneVideo;
  }

  (milestonePlayer || milestoneTitle).focus({ preventScroll: true });
  if (milestonePlayer === milestoneAudio) drawWaveform();
  if (milestonePlayer) {
    milestonePlayer.play().catch(error => {
      if (currentMilestone === entry && milestoneDialog.open && error.name === "NotAllowedError") {
        milestoneStatus.textContent = "Use o botão de reproduzir no player para abrir a mídia.";
        milestoneStatus.hidden = false;
      }
    });
  }
}

function drawWaveform() {
  cancelAnimationFrame(waveFrame);
  if (!waveContext || milestonePlayer !== milestoneAudio || !milestoneDialog.open) return;
  const message = milestoneMessages[currentMilestone.key][currentMilestone.mark];
  const frames = milestoneWaveforms[message.file] || "";
  const now = Math.floor(milestoneAudio.currentTime * 24);
  const playing = !milestoneAudio.paused && !milestoneAudio.ended;
  const moving = playing && !reducedMotion.matches;
  const bars = 49;
  const center = Math.floor(bars / 2);
  const spacing = waveform.width / bars;
  const middle = waveform.height / 2;

  waveContext.clearRect(0, 0, waveform.width, waveform.height);
  waveContext.lineCap = "round";
  waveContext.lineWidth = spacing * .40;
  waveContext.strokeStyle = currentMilestone.key === "blue" ? "#c2ddff" : "#ffb9df";
  waveContext.beginPath();
  for (let index = 0; index < bars; index++) {
    const offset = index - center;
    const sample = moving && !milestoneAudio.muted && milestoneAudio.volume > 0
      ? Math.max(0, waveAlphabet.indexOf(frames[now + offset])) / 63 : 0;
    const weight = 1 - Math.abs(offset) / (bars * .8);
    const height = 3 + sample * weight * (middle - 10);
    const x = spacing * (index + .5);
    waveContext.moveTo(x, middle - height);
    waveContext.lineTo(x, middle + height);
  }
  waveContext.stroke();
  if (moving) waveFrame = requestAnimationFrame(drawWaveform);
}

function closeMilestone() {
  cancelAnimationFrame(waveFrame);
  if (milestonePlayer) {
    const player = milestonePlayer;
    milestonePlayer = null;
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
  milestoneVideo.removeAttribute("poster");
  milestonePhoto.removeAttribute("src");
  milestonePortrait.style.removeProperty("--portrait");
  const trigger = currentMilestone?.trigger;
  currentMilestone = null;
  trigger?.focus({ preventScroll: true });
  showNextMilestone();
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
  timerExpand.hidden = !running && state !== "paused";
  if (timerStage.open && remaining === 0) timerStage.close();
  if (timerStage.open) {
    timerStage.dataset.state = state;
    timerRing.style.setProperty("--remaining", (remaining / roundDuration * 100) + "%");
    if (timerStageDigits.textContent !== digits) timerStageDigits.textContent = digits;
    if (timerStageToggle.querySelector("span").textContent !== buttonLabel) {
      timerStageToggle.querySelector("span").textContent = buttonLabel;
      timerStageToggle.querySelector("use").setAttribute("href", running ? "#icon-pause" : "#icon-play");
    }
    if (timerStageStatus.textContent !== timerStatus.textContent) timerStageStatus.textContent = timerStatus.textContent;
  }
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
    if (!timerStage.open) timerStage.showModal();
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

for (const button of milestoneButtons) {
  const key = button.closest(".milestone-group").dataset.team;
  const mark = Number(button.dataset.milestone);
  button.setAttribute("aria-label", "Mensagem de " + mark + " pontos do " + teams[key].name);
  button.addEventListener("click", () => {
    if (round.scores[key] < mark) return;
    milestoneQueue = milestoneQueue.filter(entry => entry.key !== key || entry.mark !== mark);
    milestoneQueue.unshift({ key, mark, trigger: button });
    if (!celebration.hidden) hideCelebration();
    else showNextMilestone();
  });
}

milestoneDialog.querySelector(".milestone-close").addEventListener("click", () => milestoneDialog.close());
milestoneOpen.addEventListener("click", openMilestoneMessage);
milestoneDialog.addEventListener("close", closeMilestone);
for (const event of ["playing", "pause", "ended", "seeked", "volumechange"]) {
  milestoneAudio.addEventListener(event, drawWaveform);
}
for (const player of [milestoneAudio, milestoneVideo]) {
  player.addEventListener("playing", () => { milestoneStatus.hidden = true; });
  player.addEventListener("error", () => {
    if (milestonePlayer !== player || !milestoneDialog.open) return;
    milestoneStatus.textContent = "A mídia não carregou. Feche a mensagem e tente abrir de novo.";
    milestoneStatus.hidden = false;
  });
}
reducedMotion.addEventListener("change", drawWaveform);

resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue === "reset") {
    round.scores[teamToReset] = 0;
    saveRound();
    renderScore(teamToReset);
    milestoneQueue = milestoneQueue.filter(entry => entry.key !== teamToReset);
    announcement.textContent = teams[teamToReset].name + " voltou a zero pontos.";
    document.querySelector('[data-team="' + teamToReset + '"][data-points="1"]').focus();
  }
  teamToReset = null;
  showNextMilestone();
});

timerToggle.addEventListener("click", toggleTimer);
timerReset.addEventListener("click", resetTimer);
timerExpand.addEventListener("click", () => {
  timerStage.showModal();
  renderTimer();
});
timerStageToggle.addEventListener("click", toggleTimer);
timerStage.querySelector(".timer-stage-reset").addEventListener("click", () => {
  round.clock.remaining = roundDuration;
  round.clock.deadline = Date.now() + roundDuration;
  saveRound();
  renderTimer();
  announcement.textContent = "Cronômetro reiniciado em um minuto.";
});
timerStage.querySelector(".timer-stage-minimize").addEventListener("click", () => timerStage.close());
timerStage.addEventListener("close", () => {
  if (timerStage.open) return;
  (timerExpand.hidden ? timerToggle : timerExpand).focus({ preventScroll: true });
  showNextMilestone();
});
// A pergunta de uma partida restaurada não deve expirar durante a abertura.
if (round.clock.deadline !== null) {
  round.clock.remaining = clockRemaining();
  round.clock.deadline = null;
  saveRound();
}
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
  if (document.documentElement.classList.contains("em-abertura")) return;
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || resetDialog.open || milestoneDialog.open) return;
  const key = event.key.toLowerCase();
  if (timerStage.open && key !== "f") return;

  if (key === "escape" && !celebration.hidden) {
    event.preventDefault();
    hideCelebration();
    return;
  }
  if (key === " " && !event.target.matches("button:focus-visible")) {
    event.preventDefault();
    toggleTimer();
  }

  if (Object.hasOwn(shortcuts, key)) {
    event.preventDefault();
    document.querySelector(shortcuts[key]).click();
  }
});
