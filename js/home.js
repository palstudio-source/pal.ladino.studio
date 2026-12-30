/* =========================================================
   Home — scene che compaiono scorrendo e progetti a carosello
   Ispirazione: fromanother.love
   ========================================================= */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Parole che entrano una alla volta, da sfocate a nitide ---------- */
  document.querySelectorAll(".split-words").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--i:' + i + '">' + w + "</span>";
    }).join(" ");
    el.classList.add("blur-in");
  });

  /* ---------- Quando un blocco entra nello schermo diventa nitido ---------- */
  var items = document.querySelectorAll(".blur-in");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        // entra quando arrivi, torna sfocato se risali sopra (come su fromanother)
        if (e.isIntersecting) e.target.classList.add("is-in");
        else if (e.boundingClientRect.top > 0) e.target.classList.remove("is-in");
      });
    }, { threshold: 0.3 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Progetti: scorrono in orizzontale mentre scendi ----------
     La sezione resta ferma sullo schermo (sticky) e, scorrendo in giù,
     le immagini passano da destra a sinistra una dopo l'altra. */
  var sec = document.querySelector(".featured");
  var ft = document.querySelector(".ft");
  if (!sec || !ft) return;
  var track = ft.querySelector(".ft-track");
  var vp = ft.querySelector(".ft-viewport");
  var slides = [].slice.call(ft.querySelectorAll(".ft-slide"));
  var thumbs = [].slice.call(ft.querySelectorAll(".ft-thumb"));
  var metas = [].slice.call(ft.querySelectorAll(".ft-meta"));
  var marker = ft.querySelector(".ft-marker");
  var n = slides.length, cur = -1, ticking = false;

  function offsetFor(i) {             // spostamento che mette la slide i al centro
    var s = slides[i];
    return s.offsetLeft - (vp.clientWidth - s.offsetWidth) / 2;
  }
  function range() { return sec.offsetHeight - innerHeight; }
  function update() {
    ticking = false;
    var p = Math.max(0, Math.min(1, (scrollY - sec.offsetTop) / Math.max(1, range())));
    var pos = p * (n - 1);
    var i0 = Math.floor(pos), i1 = Math.min(n - 1, i0 + 1), f = pos - i0;
    // telefono: ogni progetto resta fermo al centro e il passaggio al successivo è breve
    if (innerWidth < 768) { var e = Math.max(0, Math.min(1, (f - 0.35) / 0.3)); f = e * e * (3 - 2 * e); }
    var x = offsetFor(i0) + (offsetFor(i1) - offsetFor(i0)) * f;
    track.style.transform = "translate3d(" + (-x).toFixed(1) + "px,0,0)";
    var tA = thumbs[i0], tB = thumbs[i1];
    var mx = (tA.offsetLeft + tA.offsetWidth / 2) * (1 - f) + (tB.offsetLeft + tB.offsetWidth / 2) * f;
    if (marker) marker.style.transform = "translateX(" + mx.toFixed(1) + "px)";
    var active = Math.round(pos);
    if (active !== cur) {
      cur = active;
      slides.forEach(function (el, k) {
        el.classList.toggle("is-active", k === cur);
        var v = el.querySelector("video");
        if (v) { if (k === cur) { var pr = v.play(); if (pr) pr.catch(function () {}); } else v.pause(); }
      });
      metas.forEach(function (el, k) { el.classList.toggle("is-active", k === cur); });
      thumbs.forEach(function (el, k) { el.classList.toggle("is-active", k === cur); });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", update);
  addEventListener("load", update);

  // clic su una miniatura: la pagina scorre fino a quel progetto
  thumbs.forEach(function (t) {
    t.addEventListener("click", function () {
      var i = +t.dataset.go;
      var y = sec.offsetTop + range() * (i / (n - 1)) + 1;
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    });
  });
  // clic su un'immagine laterale: scorre fino a lei (quella al centro apre il progetto)
  slides.forEach(function (s, k) {
    s.addEventListener("click", function (e) {
      if (k !== cur) { e.preventDefault(); thumbs[k].click(); }
    });
  });
  update();
})();
