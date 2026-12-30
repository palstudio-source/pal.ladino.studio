/* =========================================================
   Passion — le foto escono muovendo il mouse
   Ispirazione: bridget.pictures. Ogni volta che il mouse percorre
   la distanza della "soglia" (Threshold) compare la foto successiva,
   sopra le altre. Clic su una foto: si apre grande.
   ========================================================= */
(function () {
  "use strict";
  var stage = document.getElementById("trail");
  if (!stage) return;

  var srcs = (stage.dataset.images || "").split(",").filter(Boolean);
  var layer = stage.querySelector(".trail-layer");
  var hint = stage.querySelector(".trail-hint");
  var numEl = document.getElementById("trail-threshold");
  var idxEl = document.getElementById("trail-index");
  var view = stage.querySelector(".trail-view");
  var viewImg = view.querySelector("img");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var MAX = 14;                 // foto visibili insieme
  var threshold = 80;           // pixel di movimento tra una foto e l'altra
  var next = 0, z = 1, last = null, opened = -1;
  var pad = function (n) { return String(n).padStart(4, "0"); };

  // carica in anticipo le prossime foto, così escono senza ritardi (e senza scaricarle tutte subito)
  var AHEAD = 14, loaded = {};
  function preload(k) { k = k % srcs.length; if (loaded[k]) return; loaded[k] = 1; var im = new Image(); im.decoding = "async"; im.src = srcs[k]; }
  for (var p0 = 0; p0 < AHEAD; p0++) preload(p0);

  function drop(x, y) {
    var r = stage.getBoundingClientRect();
    var i = next;
    var el = document.createElement("img");
    el.src = srcs[i];
    el.alt = "";
    el.className = "trail-img";
    el.dataset.index = i;
    el.style.left = (x - r.left) + "px";
    el.style.top = (y - r.top) + "px";
    if (z > 2000) {            // rinumera i livelli senza superare la barra
      z = 1;
      layer.querySelectorAll(".trail-img").forEach(function (o) { o.style.zIndex = ++z; });
    }
    el.style.zIndex = ++z;
    el.style.setProperty("--rot", ((Math.random() - 0.5) * 4).toFixed(2) + "deg");
    layer.appendChild(el);
    next = (next + 1) % srcs.length;
    preload(next + AHEAD);
    idxEl.textContent = pad(i + 1);
    stage.classList.add("has-images");
    // le più vecchie escono
    var imgs = layer.querySelectorAll(".trail-img:not(.is-out)");
    if (imgs.length > MAX) {
      var old = imgs[0];
      old.classList.add("is-out");
      setTimeout(function () { old.remove(); }, reduce ? 0 : 500);
    }
  }

  // mouse: una foto ogni "threshold" pixel percorsi
  stage.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || opened >= 0) return;
    if (e.target.closest(".trail-bar, .trail-head")) { last = null; return; }
    if (!last) { last = { x: e.clientX, y: e.clientY }; drop(e.clientX, e.clientY); return; }
    var d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
    if (d >= threshold) { last = { x: e.clientX, y: e.clientY }; drop(e.clientX, e.clientY); }
  });
  stage.addEventListener("pointerleave", function () { last = null; });

  // telefono: ogni tocco fa uscire una foto dove tocchi
  stage.addEventListener("click", function (e) {
    var img = e.target.closest(".trail-img");
    if (img) { open(+img.dataset.index); return; }
    if (e.target.closest(".trail-bar, .trail-head, .trail-view")) return;
    if (!window.matchMedia("(hover: hover)").matches) drop(e.clientX, e.clientY);
  });

  // soglia + / −
  stage.querySelectorAll(".trail-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      threshold = Math.max(20, Math.min(240, threshold + (+b.dataset.step)));
      numEl.textContent = pad(threshold);
    });
  });

  // foto aperta grande
  function open(i) {
    opened = (i + srcs.length) % srcs.length;
    viewImg.src = srcs[opened];
    idxEl.textContent = pad(opened + 1);
    view.hidden = false;
    stage.classList.add("is-open");
  }
  function close() {
    opened = -1;
    stage.classList.remove("is-open");
    view.hidden = true;
    last = null;
  }
  view.querySelector(".trail-close").addEventListener("click", close);
  view.querySelector(".trail-prev").addEventListener("click", function () { open(opened - 1); });
  view.querySelector(".trail-next").addEventListener("click", function () { open(opened + 1); });
  view.addEventListener("click", function (e) { if (e.target === view) close(); });
  document.addEventListener("keydown", function (e) {
    if (opened < 0) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") open(opened + 1);
    if (e.key === "ArrowLeft") open(opened - 1);
  });
  // swipe sulla foto aperta
  var sx = null;
  view.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  view.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) open(opened + (dx < 0 ? 1 : -1));
    sx = null;
  });
})();
