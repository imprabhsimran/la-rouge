/* LaRouge Salon: behaviour
   1. Mobile menu
   2. Flying letters and floating sprites in the hero
   3. Cursor sparkle trail
   4. Service cards: tilt, and click to preselect the booking form
   5. Booking form that builds a WhatsApp message
*/
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. Mobile menu ---------- */
  var burger = $("burger"), menu = $("menu");
  burger.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  menu.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      menu.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    }
  });

  /* ---------- 2. Flying hero ---------- */
  var hero = $("hero");
  var letters = [].slice.call(document.querySelectorAll(".flag .in"));
  var sprites = [].slice.call(document.querySelectorAll(".fly")).map(function (el, i) {
    var d = el.dataset;
    return {
      el: el,
      x: parseFloat(d.x), y: parseFloat(d.y),
      ax: parseFloat(d.ax), ay: parseFloat(d.ay),
      sp: parseFloat(d.sp), rot: parseFloat(d.rot), depth: parseFloat(d.d),
      ph: i * 1.7
    };
  });
  var flagWrap = $("flagWrap");
  var state = letters.map(function () { return { x: 0, y: 0, r: 0 }; });
  var mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
  var heroVisible = true, running = false, t0 = performance.now();

  window.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / window.innerWidth - 0.5;
    mouse.ny = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });

  function placeSprites(t, w, h) {
    sprites.forEach(function (s) {
      var x = s.x / 100 * w + Math.sin(t * s.sp + s.ph) * s.ax + mouse.nx * s.depth * 50;
      var y = s.y / 100 * h + Math.cos(t * s.sp * 0.8 + s.ph) * s.ay + mouse.ny * s.depth * 50;
      var r = Math.sin(t * s.sp * 0.9 + s.ph) * s.rot;
      var half = s.el.offsetWidth / 2;
      s.el.style.transform = "translate(" + (x - half) + "px," + (y - half) + "px) rotate(" + r + "deg)";
    });
  }

  function frame(now) {
    if (!heroVisible) { running = false; return; }
    var t = (now - t0) / 1000;

    letters.forEach(function (el, i) {
      var rect = el.parentElement.getBoundingClientRect();
      var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      var dx = cx - mouse.x, dy = cy - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var R = 220;
      /* flapping and floating */
      var tx = Math.sin(t * 1.3 + i * 0.8) * 8;
      var ty = Math.sin(t * 1.8 + i * 0.9) * 16;
      var tr = Math.sin(t * 1.2 + i) * 6;
      /* dodge the cursor */
      if (dist < R) {
        var f = 1 - dist / R;
        tx += (dx / dist) * f * 110;
        ty += (dy / dist) * f * 110;
        tr += (dx / dist) * f * 40;
      }
      var s = state[i];
      s.x += (tx - s.x) * 0.12;
      s.y += (ty - s.y) * 0.12;
      s.r += (tr - s.r) * 0.12;
      el.style.transform = "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px) rotate(" + s.r.toFixed(1) + "deg)";
    });

    placeSprites(t, hero.clientWidth, hero.clientHeight);

    /* the whole wordmark drifts up and tilts as you scroll away */
    var sy = Math.min(window.scrollY, hero.offsetHeight);
    flagWrap.style.transform = "translateY(" + (sy * 0.22).toFixed(1) + "px) rotate(" + (-sy * 0.004).toFixed(2) + "deg)";

    requestAnimationFrame(frame);
  }

  function start() {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  if (reduce) {
    placeSprites(0, hero.clientWidth, hero.clientHeight);
    window.addEventListener("resize", function () { placeSprites(0, hero.clientWidth, hero.clientHeight); });
  } else {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible) start();
      }).observe(hero);
    }
    start();
  }

  /* ---------- 3. Cursor sparkle trail ---------- */
  if (finePointer && !reduce) {
    var last = 0;
    window.addEventListener("pointermove", function (e) {
      var now = performance.now();
      if (now - last < 45) return;
      last = now;
      var s = document.createElement("span");
      s.className = "spark";
      s.style.left = (e.clientX - 9) + "px";
      s.style.top = (e.clientY - 9) + "px";
      s.style.setProperty("--dx", (Math.random() * 60 - 30) + "px");
      s.style.setProperty("--dy", (Math.random() * 60 + 10) + "px");
      s.style.background = ["#FFD93D", "#FF8DC0", "#D3BDFF", "#FFF4F8"][Math.floor(Math.random() * 4)];
      document.body.appendChild(s);
      s.addEventListener("animationend", function () { s.remove(); });
    }, { passive: true });
  }

  /* ---------- 4. Service cards ---------- */
  function pick(card) {
    $("fService").value = card.dataset.service;
    build();
    $("book").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  [].forEach.call(document.querySelectorAll(".card"), function (card) {
    if (finePointer && !reduce) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", (px * 10).toFixed(1) + "deg");
        card.style.setProperty("--rx", (-py * 10).toFixed(1) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    }
    card.addEventListener("click", function () { pick(card); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(card); }
    });
  });

  /* ---------- 5. Booking form -> WhatsApp ---------- */
  var branches = [
    { name: "Tanjong Rhu", wa: "6596229682" },
    { name: "The Watermark", wa: "6597307176" },
    { name: "Bayshore", wa: "6590878545" }
  ];
  function build() {
    var b = branches[+$("fBranch").value];
    var name = $("fName").value.trim();
    var date = $("fDate").value;
    var msg = "Hi LaRouge " + b.name + ", this is " + (name || "a new client") +
      ". I would like to book " + $("fService").value + (date ? " on " + date : "") +
      " in the " + $("fTime").value.toLowerCase() + ". Please let me know what is available.";
    $("fSend").href = "https://wa.me/" + b.wa + "?text=" + encodeURIComponent(msg);
  }
  ["fName", "fService", "fBranch", "fDate", "fTime"].forEach(function (id) {
    $(id).addEventListener("input", build);
  });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  var today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $("fDate").min = today.toISOString().slice(0, 10);
  build();
})();