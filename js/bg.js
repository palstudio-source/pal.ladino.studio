/* =========================================================
   Home — sfondo animato e scorrimento morbido
   Ispirazione: fromanother.love. Dietro la pagina gira l'animazione
   del logo "pal" (gli omini che girano), molto grande, sfocata e
   con i colori che cambiano piano. Ogni tanto il cerchio lascia il
   posto a un solo omino, che poi torna a essere il gruppo.
   ========================================================= */
(function () {
  "use strict";
  var canvas = document.getElementById("bg-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // sorgenti: intro (prima un omino, poi gli altri uno a uno), loop (il cerchio gira)
  function vid(src, loop) {
    var v = document.createElement("video");
    v.src = src; v.muted = true; v.playsInline = true; v.loop = loop; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    return v;
  }
  var intro = vid("assets/video/home-logo-intro.mp4", false);
  var loop = vid("assets/video/home-logo.mp4", true);

  // il canvas è piccolo: tanto è sfocato, così costa poco
  var W = 0, H = 0;
  function resize() {
    var s = Math.min(1, 480 / Math.max(innerWidth, innerHeight));
    W = canvas.width = Math.round(innerWidth * s);
    H = canvas.height = Math.round(innerHeight * s);
  }
  resize();
  addEventListener("resize", resize);

  // ciclo: un solo omino → gli altri compaiono uno a uno (intro) → il cerchio gira (loop)
  // → sfuma di nuovo nell'omino singolo e l'intro ricomincia
  var phase = "wait", phaseStart = 0, mix = 1;   // mix: quanto si vede l'intro rispetto al loop (1 = solo intro)
  var GROUP = 9000;
  function startIntro() {
    intro.currentTime = 0;
    var pr = intro.play(); if (pr) pr.catch(function () {});
    phase = "intro"; phaseStart = performance.now();
  }
  intro.addEventListener("ended", function () {
    loop.currentTime = 0; var pr = loop.play(); if (pr) pr.catch(function () {});
    phase = "group"; phaseStart = performance.now();
  });
  // parte solo quando l'intro è pronta: così il primo fotogramma è davvero l'omino da solo
  if (intro.readyState >= 2) startIntro(); else intro.addEventListener("loadeddata", startIntro, { once: true });
  intro.load(); loop.load();

  function drawSource(src, size, alpha, rot, scale) {
    if (alpha <= 0.001) return;
    var ready = src.tagName === "VIDEO" ? src.readyState >= 2 : src.complete && src.naturalWidth;
    if (!ready) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(W / 2, H * 0.48);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.drawImage(src, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function frame(now) {
    var t = now / 1000;
    if (phase === "group" && now - phaseStart > GROUP) startIntro();
    var target = phase === "group" ? 0 : 1;
    mix += (target - mix) * 0.05;                      // dissolvenza morbida tra loop e intro

    // fondo bianco, poi il logo (nero su bianco)
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    var size = W < H ? W * 0.7 : Math.min(W, H) * 0.82;   // telefono: il logo sta nella larghezza
    var breathe = 1 + Math.sin(t * 0.6) * 0.03;
    ctx.globalCompositeOperation = "multiply";
    drawSource(loop, size, 1 - mix, 0, breathe);
    drawSource(intro, size, mix, 0, breathe);

    // colore: dove il logo è nero entra un gradiente che passa piano tra
    // rosso, blu, nero e verde (e tutte le loro sfumature)
    // le tinte si mescolano in RGB (niente viola): rosso → nero → blu → verde → nero → rosso
    var PAL = [[210, 24, 32], [120, 12, 20], [12, 12, 14], [14, 36, 120], [24, 80, 220],
               [16, 120, 140], [22, 150, 70], [12, 80, 40], [12, 12, 14]];
    function col(k) {
      var L = PAL.length, a = ((Math.floor(k) % L) + L) % L, b = (a + 1) % L, f = k - Math.floor(k);
      f = f * f * (3 - 2 * f);
      var c = [0, 1, 2].map(function (j) { return Math.round(PAL[a][j] + (PAL[b][j] - PAL[a][j]) * f); });
      return "rgb(" + c.join(",") + ")";
    }
    var k = t / 6;                                   // un colore nuovo ogni 6 secondi circa
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, col(k));
    g.addColorStop(1, col(k + 1.6));
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // con "riduci movimento" lo sfondo resta fermo sul gruppo colorato
  if (reduce) { loop.addEventListener("loadeddata", function () { requestAnimationFrame(frame); }); loop.load(); }

  // risparmia batteria quando la scheda non si vede
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { intro.pause(); loop.pause(); }
    else if (phase === "group") loop.play().catch(function () {}); else if (phase === "intro") intro.play().catch(function () {});
  });

  /* ---------- Scorrimento morbido (solo mouse, solo home) ---------- */
  if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var target = scrollY, current = scrollY, animating = false;
  function maxScroll() { return document.documentElement.scrollHeight - innerHeight; }
  addEventListener("wheel", function (e) {
    if (e.ctrlKey) return;                         // zoom del browser
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    target = Math.max(0, Math.min(maxScroll(), target + d));
    if (!animating) { animating = true; current = scrollY; requestAnimationFrame(smooth); }
  }, { passive: false });
  function smooth() {
    current += (target - current) * 0.09;
    if (Math.abs(target - current) < 0.5) { current = target; animating = false; }
    window.scrollTo({ top: current, behavior: "instant" });
    if (animating) requestAnimationFrame(smooth);
  }
  // se scorri con la tastiera, la barra o un'ancora, il punto d'arrivo si riallinea
  addEventListener("scroll", function () { if (!animating) target = current = scrollY; }, { passive: true });
})();
