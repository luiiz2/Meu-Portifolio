"use strict";

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function navigation() {
  const menu = $("#menu");
  const links = all("nav a");
  const sections = links.map(link => $(link.hash));
  menu.hidden = false;
  document.documentElement.classList.add("enhanced");

  function toggle(open) {
    menu.setAttribute("aria-expanded", open);
    menu.querySelector("use").setAttribute("href", "img/icons.svg#" + (open ? "x" : "menu"));
  }
  menu.onclick = () => toggle(menu.ariaExpanded !== "true");
  document.addEventListener("click", e => {
    if (!menu.contains(e.target)) toggle(false);
  });
  document.addEventListener("focusin", e => {
    if (!e.target.closest("header")) toggle(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.ariaExpanded === "true") {
      toggle(false);
      menu.focus();
    }
  });
  let current;
  addEventListener("hashchange", markSection);
  function markSection() {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    const aboutVisible = $("#sobre").getBoundingClientRect().top >= $("header").offsetHeight - 2;
    const section = atEnd ? (aboutVisible && location.hash === "#sobre" ? $("#sobre") : $("#contato")) :
      sections.filter(s => s.getBoundingClientRect().top <= Math.max(innerHeight * .32, 100)).at(-1);
    if (current === section) return;
    current = section;
    links.forEach((link, i) => {
      if (section === sections[i]) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", markSection, {passive: true});
  addEventListener("resize", () => { toggle(false); markSection(); });
  markSection();
}

function projects() {
  const buttons = all("[data-filter]");
  const cards = all(".project");
  $(".section-head .filters").hidden = false;
  buttons.forEach(button => button.onclick = () => {
    buttons.forEach(other => other.setAttribute("aria-pressed", other === button));
    let count = 0;
    for (const card of cards) {
      const type = button.dataset.filter;
      card.hidden = type !== "all" && type !== card.dataset.category;
      if (!card.hidden) count++;
    }
    $("#count").textContent = count === 1 ? "1 projeto exibido" : count + " projetos exibidos";
  });
}

function copyEmail() {
  const button = $("#copy");
  const address = $("#address");
  let timer;
  button.hidden = false;
  button.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address.textContent);
      $("#feedback").textContent = "E-mail copiado";
      button.querySelector("use").setAttribute("href", "img/icons.svg#check");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $("#feedback").textContent = "E-mail selecionado. Use a opção Copiar.";
    }
    timer = setTimeout(() => {
      $("#feedback").textContent = "";
      button.querySelector("use").setAttribute("href", "img/icons.svg#copy");
    }, 3200);
  };
}

navigation();
projects();
copyEmail();


// Dados novos são medidos em pontos. As chaves da versão por capturas são só para leitura.
function read(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

function write(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch { return false; }
}

function leaderboard(key) {
  try {
    return JSON.parse(read(key, "[]"))
      .filter(row => typeof row?.name === "string" && Number.isSafeInteger(row.score) && row.score >= 0)
      .sort((a, b) => b.score - a.score);
  } catch { return []; }
}

function gameAudio() {
  const track = $("#track");
  const music = $("#music");
  const sound = $("#sound");
  let context;
  let playing = false;
  track.volume = .24;

  function syncMusic() {
    if (!playing || music.ariaPressed !== "true") return track.pause();
    track.play().catch(error => {
      if (error.name !== "AbortError") music.setAttribute("aria-pressed", "false");
    });
  }

  function unlock() {
    if (!window.AudioContext || sound.ariaPressed !== "true") return;
    context ??= new AudioContext();
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  function beep(hz, end, duration = .14, delay = 0) {
    if (!context || sound.ariaPressed !== "true") return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(hz, start);
    oscillator.frequency.exponentialRampToValueAtTime(end, start + duration);
    gain.gain.setValueAtTime(.001, start);
    gain.gain.linearRampToValueAtTime(.095, start + .009);
    gain.gain.exponentialRampToValueAtTime(.001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  music.onclick = () => {
    music.setAttribute("aria-pressed", music.ariaPressed !== "true");
    syncMusic();
  };
  sound.onclick = () => {
    sound.setAttribute("aria-pressed", sound.ariaPressed !== "true");
    unlock();
    beep(490, 660);
  };
  return {
    beep,
    play(active) {
      playing = active;
      if (active) unlock();
      syncMusic();
    }
  };
}

function pigeonGame() {
  const dialog = $("#game");
  const field = $(".field");
  const board = $(".scoreboard");
  const clock = $(".clock");
  const bar = $(".clock div");
  const audio = gameAudio();
  const nameKey = "pigeonNameV2";
  const scores = leaderboard("pigeonPointsV2");
  const legacy = leaderboard("pigeonLeaderboard");
  const number = value => value.toLocaleString("pt-BR");
  let best = Math.max(Number(read("pigeonBestV2", 0)) || 0, scores[0]?.score || 0);
  let game, state, previousScreen, frame, lastFrame;
  let width, height, wave;
  const birds = [];

  function show(screen, focus) {
    cancelAnimationFrame(frame);
    state = screen;
    dialog.dataset.screen = screen;
    field.hidden = board.hidden = screen !== "play";
    $("#pause").disabled = field.hidden;
    for (const panel of all(".panel")) {
      panel.hidden = panel.id !== screen;
      if (!panel.hidden) panel.scrollTop = 0;
    }
    audio.play(!field.hidden);
    if (focus) $(focus).focus({preventScroll: true});
    if (!field.hidden) {
      width = field.clientWidth;
      height = field.clientHeight;
      lastFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function multiplier() {
    return Math.min(5, 1 + Math.floor(game.combo / 3));
  }

  function precision() {
    return game.shots ? Math.round(game.hits / game.shots * 100) + "%" : "—";
  }

  function updateHUD() {
    all("#lives .icon").forEach((icon, i) => icon.classList.toggle("lost", i >= game.lives));
    $("#lives").setAttribute("aria-label", game.lives + " de 3");
    $("#score").textContent = number(game.score);
    $("#combo").textContent = game.combo + " · " + multiplier() + "×";
    $("#best").textContent = number(best);
    $("#wave").textContent = "Revoada " + game.round;
  }

  function timer() {
    const left = Math.max(0, wave.duration - wave.elapsed);
    const fraction = left / wave.duration;
    bar.style.transform = "scaleX(" + fraction + ")";
    bar.classList.toggle("urgent", fraction < .25);
    clock.setAttribute("aria-valuenow", Math.round(fraction * 100));
    $("#time").textContent = left.toFixed(1).replace(".", ",") + " s";
  }

  function reset() {
    game = {round: 0, hits: 0, shots: 0, combo: 0, longest: 0, lives: 3, score: 0, previousBest: best};
    birds.length = 0;
    field.replaceChildren();
  }

  function start() {
    reset();
    show("play");
    spawn();
    audio.beep(340, 680);
  }

  function spawn() {
    game.round++;
    const level = 1 - Math.exp(-game.hits / 18);
    const count = game.round === 1 ? 1 : game.round <= 3 ? 2 : 3;
    wave = {
      flight: 0,
      duration: 5.2 - 3.1 * level + (count - 1) * 1.05,
      elapsed: 0,
      delay: 0,
      grace: 0,
      angle: Math.random() * Math.PI * 2,
      speed: (.64 + level * .89) * (Math.random() < .5 ? 1 : -1),
      pattern: game.round % 3
    };
    for (let i = 0; i < count; i++) {
      const element = document.createElement("div");
      element.className = "pigeon";
      element.append(document.createElement("span"));
      element.style.setProperty("--offset", -i * .14 + "s");
      field.append(element);
      birds.push({element, phase: i * 2 * Math.PI / count});
    }
    updateHUD();
    fly();
    timer();
  }

  // A posição é função do tempo da revoada. Capturar um alvo não desloca os demais.
  function fly() {
    const t = wave.flight;
    const motion = reduceMotion.matches ? .66 : 1;
    const angle = wave.angle + wave.speed * motion * t;
    const maxSize = Math.min(clamp(width * .139, 91, 148), height * .39, width * .29);
    const rx = (width - maxSize * 1.16) * .47;
    const ry = (height - maxSize) * .43;
    for (const bird of birds) {
      const a = angle + bird.phase;
      const depth = Math.sin(a);
      const arc = wave.pattern === 1 ? .22 * Math.sin(t * 1.7) : .19 * Math.sin(2 * a);
      const bank = wave.pattern === 2 ? .32 * Math.sin(angle * 1.3) : 0;
      const turn = a + arc;
      bird.x = width / 2 + rx * Math.cos(turn + bank);
      bird.y = height * .46 + ry * Math.sin(turn - bank);
      bird.size = maxSize * (reduceMotion.matches ? .92 : .88 + .12 * depth);
      bird.bank = reduceMotion.matches ? 0 : Math.sign(wave.speed) * depth * .14;
      bird.element.style.width = maxSize + "px";
      bird.element.style.transform = `translate3d(${bird.x}px,${bird.y}px,0) translate(-50%,-50%) rotate(${bird.bank}rad) scale(${bird.size/maxSize})`;
    }
  }

  function tick(now) {
    if (state !== "play") return;
    const dt = Math.max(0, (now - lastFrame) / 1000);
    lastFrame = now;
    wave.grace -= dt;
    if (wave.delay > 0) {
      wave.delay -= dt;
      if (wave.delay <= 0) {
        if (!game.lives) return finish();
        spawn();
      }
    } else {
      wave.elapsed += dt;
      wave.flight += dt;
      fly();
      timer();
      if (wave.elapsed >= wave.duration) miss(width / 2, height * .4, true);
    }
    frame = requestAnimationFrame(tick);
  }

  function touches(bird, x, y, touch) {
    const dx = (x - bird.x) / bird.size;
    const dy = (y - bird.y) / bird.size;
    const cos = Math.cos(bird.bank), sin = Math.sin(bird.bank);
    const u = Math.abs(dx * cos + dy * sin);
    const v = dy * cos - dx * sin;
    const margin = (touch ? 12 : 5) / bird.size;
    const body = Math.hypot(u / (.23 + margin), v / (.405 + margin)) <= 1;
    const wing = u < .51 + margin && Math.abs(v + u * .57 - .1) <= .14 + margin;
    return body || wing;
  }

  function feedback(label, x, y, hit) {
    function effect(type, dx, dy, duration) {
      const el = document.createElement("span");
      el.className = "effect " + type;
      if (type !== "feather") el.textContent = label;
      el.style.left = clamp(x, 78, width - 78) + "px";
      el.style.top = clamp(y, 38, height - 26) + "px";
      field.append(el);
      const destination = `translate(${dx}px, ${dy}px) rotate(${dx * 3}deg)`;
      const motion = el.animate([
        {opacity: 1}, {opacity: 1, offset: .45},
        {opacity: 0, transform: reduceMotion.matches ? "none" : destination}
      ], {duration, easing: "ease-out"});
      motion.onfinish = () => el.remove();
    }
    effect(hit ? "points" : "failure", 0, -28, 630);
    if (reduceMotion.matches) return;
    if (hit) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2 * Math.PI / 9;
        effect("feather", Math.cos(a)*58, Math.sin(a)*50 + 8, 365 + 17*i);
      }
    } else {
      field.animate([{transform:"translateX(3px)"},{transform:"translateX(-3px)"},{transform:"none"}], 130);
    }
  }

  function clearBirds() {
    for (const bird of birds) bird.element.remove();
    birds.length = 0;
  }

  function miss(x, y, expired) {
    game.lives--;
    game.combo = 0;
    feedback(expired ? "Tempo esgotado" : "−1 vida", x, y, false);
    audio.beep(260, 80, .24);
    if (expired || !game.lives) {
      clearBirds();
      wave.delay = .66;
    } else {
      wave.grace = .35;
      // Um erro perto do fim não deve custar duas vidas de uma vez.
      wave.elapsed = Math.min(wave.elapsed, wave.duration - .85);
    }
    updateHUD();
  }

  function capture(bird) {
    const bonus = multiplier();
    game.hits++;
    game.combo++;
    game.longest = Math.max(game.longest, game.combo);
    game.score += 100 * bonus;
    if (game.score > best) {
      best = game.score;
      write("pigeonBestV2", best);
    }
    bird.element.remove();
    birds.splice(birds.indexOf(bird), 1);
    const boosted = bonus !== multiplier();
    const detail = boosted ? "Combo " + multiplier() + "×" : precision();
    feedback("+" + 100 * bonus + " · " + detail, bird.x, bird.y, true);
    wave.grace = .17;
    if (!birds.length) wave.delay = .36;
    audio.beep(480, 620 + bonus * 92);
    if (boosted) audio.beep(730, 1140, .18, .08);
    updateHUD();
  }

  // Somente um toque ou o botão principal do mouse pode disparar uma tentativa.
  field.addEventListener("pointerdown", e => {
    if (state !== "play" || wave.delay > 0 || !e.isPrimary || e.button !== 0) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "touch") return;
    e.preventDefault();
    const bounds = field.getBoundingClientRect();
    const x = e.clientX - bounds.left, y = e.clientY - bounds.top;
    const hit = birds.find(bird => touches(bird, x, y, e.pointerType === "touch"));
    if (!hit && wave.grace > 0) return;
    game.shots++;
    if (hit) capture(hit);
    else miss(x, y, false);
  });

  function finish() {
    show("over", "#again");
    audio.beep(240, 110, .35);
    $("#rounds").textContent = "Revoada " + game.round;
    $("#result").textContent = game.score > game.previousBest ? "Novo recorde!" : "Fim de jogo";
    $("#total").textContent = number(game.score) + " pontos";
    $("#caught").textContent = game.hits;
    $("#accuracy").textContent = precision();
    $("#streak").textContent = game.longest;
    $("#record").textContent = number(best);
    $("#saved").textContent = "";
    $("#save").hidden = false;
    $("#nick").value = read(nameKey, read("lastPlayerName", "")).slice(0,20);
  }

  $("#save").onsubmit = e => {
    e.preventDefault();
    const name = $("#nick").value.trim();
    if (!name || state !== "over") return;
    const player = scores.find(row => row.name.toLowerCase() === name.toLowerCase());
    if (player) player.score = Math.max(player.score, game.score);
    else scores.push({name, score: game.score});
    scores.sort((a,b) => b.score - a.score);
    const saved = write("pigeonPointsV2", JSON.stringify(scores));
    write(nameKey, name);
    $("#saved").textContent = saved ? "Sua melhor pontuação está no ranking." :
      "Armazenamento indisponível. Ranking salvo só nesta sessão.";
    $("#save").hidden = true;
    $("#over .ranking-open").focus();
  };

  function listScores(history) {
    $("#points").setAttribute("aria-pressed", !history);
    $("#history").setAttribute("aria-pressed", history);
    const rows = history ? legacy : scores;
    const oldBest = Math.max(Number(read("pigeonHighScore", 0)) || 0, legacy[0]?.score || 0);
    const info = history ? "Recorde anterior de " + number(oldBest) + " capturas." :
      "Melhor pontuação por jogador neste navegador.";
    $("#unit").textContent = info + (rows.length ? "" : " Nenhum nome salvo.");
    const list = $("#scores");
    list.replaceChildren();
    for (const row of rows) {
      const item = document.createElement("li");
      const value = document.createElement("b");
      value.textContent = number(row.score);
      item.append(value, row.name);
      list.append(item);
    }
    list.scrollTop = 0;
  }

  function pause() {
    if (state !== "play") return;
    if (!game.lives) return finish();
    $("#progress").textContent = number(game.score) + " pontos · " + game.hits + " capturas";
    show("paused", "#resume");
  }

  function exit() {
    cancelAnimationFrame(frame);
    clearBirds();
    audio.play(false);
    $("#track").currentTime = 0;
    state = "closed";
    dialog.close();
  }

  function back() {
    show(previousScreen, "#" + previousScreen + " .ranking-open");
  }

  $("#egg").hidden = false;
  $("#egg").onclick = () => {
    reset();
    dialog.showModal();
    show("intro", "#start");
  };
  $("#start").onclick = $("#again").onclick = start;
  $("#close").onclick = $("#quit").onclick = exit;
  $("#pause").onclick = pause;
  $("#resume").onclick = () => {
    show("play");
    fly();
  };
  $("#points").onclick = () => listScores(false);
  $("#history").onclick = () => listScores(true);
  $("#back").onclick = back;
  all(".ranking-open").forEach(button => button.onclick = () => {
    previousScreen = state;
    listScores(false);
    show("ranking", "#points");
  });
  dialog.addEventListener("cancel", e => {
    e.preventDefault();
    if (state === "play") pause();
    else if (state === "ranking") back();
    else exit();
  });

  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  new ResizeObserver(() => {
    if (state !== "play") return;
    if (Math.abs(width - field.clientWidth) > 40 || Math.abs(height - field.clientHeight) > 80) {
      pause();
      return;
    }
    width = field.clientWidth;
    height = field.clientHeight;
    fly();
  }).observe(field);
}

pigeonGame();
