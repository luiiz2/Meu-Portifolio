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
  const target = $("#pigeon");
  const aim = $(".aim");
  const clock = $(".clock");
  const bar = $(".clock div");
  const audio = gameAudio();
  const keys = new Set();
  const nameKey = "pigeonNameV2";
  const scores = leaderboard("pigeonPointsV2");
  const legacy = leaderboard("pigeonLeaderboard");
  const number = value => value.toLocaleString("pt-BR");
  const cursor = {x: 0, y: 0};
  const bird = {};
  let best = Math.max(Number(read("pigeonBestV2", 0)) || 0, scores[0]?.score || 0);
  let game, state, previousScreen, width, height, frame, lastFrame, cooldown;

  function show(screen, focus) {
    cancelAnimationFrame(frame);
    keys.clear();
    state = screen;
    field.hidden = screen !== "play";
    $("#pause").disabled = field.hidden;
    for (const panel of all(".panel")) {
      panel.hidden = panel.id !== screen;
      if (!panel.hidden) panel.scrollTop = 0;
    }
    audio.play(!field.hidden);
    $(focus).focus({preventScroll: true});
    if (!field.hidden) {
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
  }

  function timer(fraction) {
    const value = clamp(fraction, 0, 1);
    bar.style.transform = "scaleX(" + value + ")";
    bar.classList.toggle("urgent", value < .25);
    clock.setAttribute("aria-valuenow", Math.round(value * 100));
  }

  function reset() {
    game = {hits: 0, shots: 0, combo: 0, longest: 0, lives: 3, score: 0, previousBest: best};
    cooldown = 0;
    aim.hidden = true;
    all(".effect").forEach(node => node.remove());
    updateHUD();
    timer(1);
  }

  function measure() {
    width = field.clientWidth;
    height = field.clientHeight;
    bird.size = Math.min(clamp(width * .113, 86, 116), height * .52);
    target.style.width = bird.size + "px";
    cursor.x = width / 2;
    cursor.y = height / 2;
    moveAim(0);
  }

  function start() {
    reset();
    show("play", ".field");
    measure();
    aim.hidden = !field.matches(":focus-visible");
    spawn();
    audio.beep(340, 680);
  }

  function spawn() {
    const level = 1 - Math.exp(-game.hits / 17);
    const angle = (.13 + Math.random() * .2) * Math.PI;
    const direction = () => Math.random() < .5 ? -1 : 1;
    const randomPoint = length => length * (.22 + Math.random() * .56);
    Object.assign(bird, {
      x: randomPoint(width), y: randomPoint(height),
      vx: Math.cos(angle) * direction(), vy: Math.sin(angle) * direction(),
      speed: (150 + 330 * level) * clamp(width / 800, .67, 1),
      turn: direction() * (.45 + level * .55), elapsed: 0,
      duration: 5.6 - level * 3.65
    });
    target.hidden = false;
    moveBird(0);
    timer(1);
  }

  // A curvatura altera a direção sem saltos nem sorteios por quadro.
  function moveBird(dt) {
    const {vx, vy, elapsed, size} = bird;
    const turn = reduceMotion.matches ? 0 : Math.sin(elapsed * 3) * bird.turn * dt;
    bird.vx = vx * Math.cos(turn) - vy * Math.sin(turn);
    bird.vy = vy * Math.cos(turn) + vx * Math.sin(turn);
    const step = bird.speed * dt * Math.min(1, .28 + elapsed * 2.6);
    const pad = size * .54;
    const vertical = size * .44;
    bird.x += bird.vx * step;
    bird.y += bird.vy * step;
    if (bird.x < pad || bird.x > width - pad) bird.vx *= -1;
    if (bird.y < vertical || bird.y > height - vertical) bird.vy *= -1;
    bird.x = clamp(bird.x, pad, width - pad);
    bird.y = clamp(bird.y, vertical, height - vertical);
    bird.bank = reduceMotion.matches ? 0 : bird.vx * .105;
    target.style.transform = `translate3d(${bird.x}px, ${bird.y}px, 0) translate(-50%, -50%) rotate(${bird.bank}rad)`;
  }

  function moveAim(dt) {
    const down = (a,b) => Number(keys.has(a) || keys.has(b));
    const dx = down("ArrowRight","KeyD") - down("ArrowLeft","KeyA");
    const dy = down("ArrowDown","KeyS") - down("ArrowUp","KeyW");
    const step = dt * Math.max(440, width * .8) / (Math.hypot(dx, dy) || 1);
    cursor.x = clamp(cursor.x + dx * step, 0, width);
    cursor.y = clamp(cursor.y + dy * step, 0, height);
    aim.style.transform = `translate(${cursor.x}px, ${cursor.y}px)`;
  }

  function tick(now) {
    if (state !== "play") return;
    const seconds = Math.max(0, (now - lastFrame) / 1000);
    // O relógio mede tempo real. Limite apenas o deslocamento após quadros lentos.
    const dt = Math.min(seconds, .06);
    lastFrame = now;
    if (!aim.hidden) moveAim(dt);
    if (cooldown > 0) {
      cooldown -= seconds;
      if (cooldown <= 0) {
        if (!game.lives) return finish();
        spawn();
      }
    } else {
      bird.elapsed += seconds;
      moveBird(dt);
      timer(1 - bird.elapsed / bird.duration);
      if (bird.elapsed >= bird.duration) resolve(false, true);
    }
    frame = requestAnimationFrame(tick);
  }

  // Testa o corpo e as duas asas no sistema de coordenadas do sprite.
  function shoot(x, y, touch = false) {
    if (state !== "play" || cooldown > 0) return;
    const dx = (x - bird.x) / bird.size;
    const dy = (y - bird.y) / bird.size;
    const cos = Math.cos(bird.bank), sin = Math.sin(bird.bank);
    const u = Math.abs(dx * cos + dy * sin);
    const v = dy * cos - dx * sin;
    const margin = (touch ? 12 : 5) / bird.size;
    const body = Math.hypot(u / (.23 + margin), v / (.4 + margin)) <= 1;
    const wing = u < .50 + margin && Math.abs(v + u * .57 - .10) <= .116 + margin;
    game.shots++;
    resolve(body || wing, false);
  }

  function feedback(label, hit) {
    const x = clamp(bird.x, 76, width - 76);
    const y = clamp(bird.y, 46, height - 28);
    function effect(spark, dx, dy, duration) {
      const el = document.createElement("span");
      el.className = spark ? "effect spark" : "effect";
      if (!spark) el.textContent = label;
      el.style.left = x + "px";
      el.style.top = y + "px";
      if (!hit) el.style.color = "#ffbba4";
      field.append(el);
      const motion = el.animate([
        {opacity: 1}, {opacity: 1, offset: .54},
        {opacity: 0, transform: reduceMotion.matches ? "none" : `translate(${dx}px,${dy}px)`}
      ], {duration, easing: "ease-out"});
      motion.onfinish = () => el.remove();
    }
    effect(false, 0, -26, 580);
    if (reduceMotion.matches) return;
    if (hit) {
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        effect(true, Math.cos(angle)*53, Math.sin(angle)*53, 305);
      }
    } else {
      field.animate([{transform:"translateX(3px)"},{transform:"translateX(-3px)"},{transform:"none"}], 115);
    }
  }

  function resolve(hit, expired) {
    target.hidden = true;
    cooldown = hit ? .28 : .62;
    if (hit) {
      const bonus = multiplier();
      game.hits++;
      game.combo++;
      game.longest = Math.max(game.longest, game.combo);
      game.score += 100 * bonus;
      if (game.score > best) {
        best = game.score;
        write("pigeonBestV2", best);
      }
      feedback("+" + 100 * bonus + " · " + precision(), true);
      audio.beep(480, 620 + bonus * 92);
      if (game.combo % 3 === 0) audio.beep(730, 1100, .16, .08);
    } else {
      game.lives--;
      game.combo = 0;
      feedback(expired ? "Tempo esgotado" : "−1 vida", false);
      audio.beep(260, 80, .24);
    }
    updateHUD();
  }


  function finish() {
    show("over", "#again");
    audio.beep(240, 110, .35);
    timer(0);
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
    keys.clear();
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
    show("play", ".field");
    if (field.clientWidth !== width || field.clientHeight !== height) {
      measure();
      moveBird(0);
    }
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

  field.addEventListener("pointermove", () => { aim.hidden = true; });
  field.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    aim.hidden = true;
    const rect = field.getBoundingClientRect();
    shoot(e.clientX - rect.left, e.clientY - rect.top, e.pointerType === "touch");
  });
  field.addEventListener("keydown", e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (["ArrowLeft","ArrowUp","ArrowDown","ArrowRight","KeyA","KeyW","KeyS","KeyD"].includes(e.code)) {
      e.preventDefault();
      aim.hidden = false;
      keys.add(e.code);
    } else if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      aim.hidden = false;
      if (!e.repeat) shoot(cursor.x, cursor.y);
    }
  });
  field.addEventListener("keyup", e => keys.delete(e.code));
  field.addEventListener("blur", () => keys.clear());
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  new ResizeObserver(() => {
    if (state === "play" && (width !== field.clientWidth || height !== field.clientHeight)) pause();
  }).observe(field);
}

pigeonGame();
