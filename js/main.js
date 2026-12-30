/* =========================================================
   pal.ladino.studio — script del sito
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Favicon che cambia ----------
     Gruppo di persone quando sei sulla scheda del sito,
     figura singola quando passi a un'altra scheda.
     Nera con la barra chiara, bianca con la barra scura. */
  var favicon = document.getElementById("favicon");
  var dark = window.matchMedia("(prefers-color-scheme: dark)");

  function updateFavicon() {
    if (!favicon) return;
    var color = dark.matches ? "bianco" : "nero";
    var shape = document.hidden ? "logo-singolo" : "logo-gruppo";
    favicon.href = "assets/favicon/" + shape + "-" + color + "-32.png";
  }

  ["logo-gruppo", "logo-singolo"].forEach(function (f) {
    ["nero", "bianco"].forEach(function (c) {
      new Image().src = "assets/favicon/" + f + "-" + c + "-32.png";
    });
  });

  document.addEventListener("visibilitychange", updateFavicon);
  if (dark.addEventListener) dark.addEventListener("change", updateFavicon);
  updateFavicon();

  /* ---------- Foto che compaiono mentre scorri ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = document.querySelectorAll(".reveal");

  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { revealer.observe(el); });
  }

  /* ---------- Video ---------- */
  function play(v) {
    v.muted = true;            // i browser fanno partire da soli solo i video muti
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  /* Video dei progetti: partono appena compare anche un solo pixel
     sullo schermo e si fermano quando escono, così il sito resta leggero. */
  var videos = document.querySelectorAll("video[data-autoplay]");
  if ("IntersectionObserver" in window) {
    var player = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) play(entry.target);
        else entry.target.pause();
      });
    }, { threshold: 0, rootMargin: "120px 0px" });
    videos.forEach(function (v) { player.observe(v); });
  } else {
    videos.forEach(play);
  }

  /* ---------- Logo animato ----------
     1. Parte l'intro: l'omino singolo che diventa il gruppo.
     2. Finita l'intro, parte il loop del gruppo che gira, all'infinito.
     Quando ricarichi la pagina si riparte dall'intro. */
  var intro = document.querySelector(".hero-logo .logo-intro");
  var loop = document.querySelector(".hero-logo .logo-loop");
  var looping = false;

  function startLoop() {
    if (!loop || looping) return;
    looping = true;
    loop.currentTime = 0;
    play(loop);
  }

  if (intro && loop) {
    loop.load();                                   // pronto in anticipo, niente scatti
    intro.currentTime = 0;
    // l'intro parte quando il logo arriva sullo schermo (in home compare scorrendo)
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { play(intro); seen.disconnect(); }
      }, { threshold: 0.35 });
      seen.observe(intro.parentNode);
    } else { play(intro); }
    intro.addEventListener("ended", startLoop);
    intro.addEventListener("error", startLoop);    // se l'intro non c'è, parte subito il loop

    // Il loop compare sopra l'intro solo quando sta davvero girando
    loop.addEventListener("playing", function () {
      loop.classList.add("is-playing");
      intro.classList.remove("is-playing");
    });
    intro.addEventListener("playing", function () {
      intro.classList.add("is-playing");
      intro.parentNode.classList.add("has-video");
    });
    loop.addEventListener("playing", function () { loop.parentNode.classList.add("has-video"); });

    // Non si ferma mai: se il browser lo mette in pausa, riparte
    loop.addEventListener("pause", function () { if (looping) play(loop); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) return;
      if (looping) play(loop); else play(intro);
    });
  }

  /* ---------- Menu a tendina (SG-01): si aprono e chiudono morbidi, come su apple.com ---------- */
  document.querySelectorAll(".sg-disclosure").forEach(function (box) {
    var summary = box.querySelector("summary");
    var body = box.querySelector(".sg-disclosure-body");
    if (!summary || !body) return;
    var anim = null;
    summary.addEventListener("click", function (e) {
      if (reduce || !body.animate) return;          // senza animazioni: comportamento normale
      e.preventDefault();
      if (anim) anim.cancel();
      var opening = !box.open;
      if (opening) box.open = true;
      var full = body.scrollHeight;
      anim = body.animate(
        [{ height: (opening ? 0 : full) + "px", opacity: opening ? 0 : 1 },
         { height: (opening ? full : 0) + "px", opacity: opening ? 1 : 0 }],
        { duration: 420, easing: "cubic-bezier(.4,0,.2,1)" }
      );
      body.style.overflow = "hidden";
      anim.onfinish = function () {
        if (!opening) box.open = false;
        body.style.overflow = "";
        anim = null;
        // il visore 3D e i riquadri ricalcolano le misure
        window.dispatchEvent(new Event("resize"));
      };
    });
  });

  /* =========================================================
     INTERAZIONI
     ========================================================= */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- Scritta pal.ladino.studio: le lettere scappano dal cursore ----------
     Ispirazione: menuxl.fr. Se il cursore passa su un carattere, quello si
     allontana; quando il cursore se ne va torna al suo posto con un piccolo rimbalzo. */
  (function () {
    // vale per la scritta della home e per i nomi dei progetti (classe "repel")
    var titles = document.querySelectorAll(".repel");
    if (!titles.length || reduce || !finePointer) return;
    var chars = [];
    titles.forEach(function (title) {
      title.querySelectorAll(".ch").forEach(function (el) {
        chars.push({ el: el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 });
      });
    });
    var mx = -9999, my = -9999, running = false;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY; start();
    }, { passive: true });
    document.addEventListener("pointerleave", function () { mx = my = -9999; start(); });
    addEventListener("scroll", function () { if (running) return; start(); }, { passive: true });

    function start() { if (!running) { running = true; requestAnimationFrame(step); } }
    function step() {
      var moving = false;
      chars.forEach(function (c) {
        var b = c.el.getBoundingClientRect();
        if (b.bottom < -200 || b.top > innerHeight + 200) return;   // fuori schermo: niente calcoli
        var cx = b.left + b.width / 2 - c.x, cy = b.top + b.height / 2 - c.y;
        var R = b.height * 0.55;
        var dx = cx - mx, dy = cy - my, d = Math.hypot(dx, dy);
        var tx = 0, ty = 0, tr = 0;
        if (d < R) {
          var f = Math.pow(1 - d / R, 1.4) * b.height * 0.45;
          var ux = d ? dx / d : 0, uy = d ? dy / d : -1;
          tx = ux * f; ty = uy * f; tr = ux * f * 0.18;
        }
        c.vx = (c.vx + (tx - c.x) * 0.14) * 0.78;
        c.vy = (c.vy + (ty - c.y) * 0.14) * 0.78;
        c.vr = (c.vr + (tr - c.r) * 0.14) * 0.78;
        c.x += c.vx; c.y += c.vy; c.r += c.vr;
        if (Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.vx) + Math.abs(c.vy) > 0.05 || tx || ty) moving = true;
        c.el.style.transform = "translate(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px) rotate(" + c.r.toFixed(2) + "deg)";
      });
      if (moving) requestAnimationFrame(step); else running = false;
    }
  })();

  /* ---------- Immagini dei progetti: si allargano solo se ci vai sopra di proposito ----------
     La classe arriva solo quando il mouse si muove davvero sopra l'immagine:
     se scorri la pagina con il cursore fermo, non si allarga niente. */
  (function () {
    var hovered = null;
    function set(el) {
      if (el === hovered) return;
      if (hovered) hovered.classList.remove("is-hovered");
      hovered = el;
      if (el) el.classList.add("is-hovered");
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      set(e.target.closest ? e.target.closest(".ph, .ft-slide.is-active") : null);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { set(null); });
    addEventListener("scroll", function () { set(null); }, { passive: true });
  })();

  /* ---------- Profilo: la foto resta ferma e le informazioni compaiono scorrendo ---------- */
  document.querySelectorAll(".profile-scroll").forEach(function (box) {
    var sticky = box.querySelector(".profile-sticky");
    var steps = [].slice.call(box.querySelectorAll(".ps-step"));
    function update() {
      var r = box.getBoundingClientRect();
      var range = Math.max(1, box.offsetHeight - sticky.offsetHeight);
      var p = Math.max(0, Math.min(1, -r.top / range));
      // il titolo appena la foto è in vista, poi un paragrafo per volta
      steps.forEach(function (el, i) {
        var at = i === 0 ? -0.001 : i / (steps.length + 0.3);
        el.classList.toggle("is-in", reduce || (r.top < innerHeight * 0.6 && p > at));
      });
      sticky.classList.toggle("p2-on", steps.length > 2 && steps[2].classList.contains("is-in"));
    }
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });

  /* ---------- Transizioni tra le pagine: sfuma in uscita e in entrata ---------- */
  (function () {
    if (reduce) return;
    document.documentElement.classList.add("page-enter");
    window.addEventListener("pageshow", function () {
      document.documentElement.classList.remove("page-leave");
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.protocol !== location.protocol || url.host !== location.host) return;   // link esterni: normali
      // stessa pagina con un'ancora (es. #contact): lascia lo scorrimento
      if (url.pathname === location.pathname && url.hash) return;
      // il pulsante della pagina in cui sei già: torna all'inizio invece di ricaricare
      if (url.pathname === location.pathname) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        return;
      }
      e.preventDefault();
      document.documentElement.classList.add("page-leave");
      setTimeout(function () { location.href = a.href; }, 320);
    });
  })();

  /* ---------- Anno nel footer ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = "© " + new Date().getFullYear();
  });
})();
