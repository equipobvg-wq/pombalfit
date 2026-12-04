// Landing de venta · Reto Transfórmate: cuenta atrás, vídeo, botones y medición anónima
(function () {
  var CFG = window.VENTA_CONFIG || {};
  var q = new URLSearchParams(location.search);
  var prueba = q.has("prueba");

  /* ---------- Medición anónima (misma hoja «Embudo» que el Kit 360) ---------- */
  var sid;
  try {
    sid = localStorage.getItem("pf_info_sid");
    if (!sid) { sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem("pf_info_sid", sid); }
  } catch (e) { sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  var medidos = {};
  function mide(evento) {
    if (medidos[evento] || location.protocol === "file:" || /localhost|127\.0\.0\.1/.test(location.hostname)) return;
    medidos[evento] = true;
    try {
      fetch("/api/track", {
        method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
        body: JSON.stringify({ sid: sid, paso: 0, paso_id: "info_" + evento,
          fuente: prueba ? "prueba-claude" : (q.get("utm_source") || "info"), campana: q.get("utm_campaign") || "",
          dispositivo: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "movil" : "escritorio" })
      }).catch(function () {});
    } catch (e) {}
  }
  mide("visita");

  /* ---------- Cuenta atrás ---------- */
  var cierre = new Date(CFG.cierre || "2026-12-04T23:59:00+01:00").getTime();
  var barra = document.querySelector(".barra");
  var celdas = {};
  document.querySelectorAll("#reloj [data-u]").forEach(function (b) { celdas[b.dataset.u] = b; });
  function dos(n) { return (n < 10 ? "0" : "") + n; }
  function tic() {
    var falta = Math.max(0, Math.floor((cierre - Date.now()) / 1000));
    celdas.d.textContent = Math.floor(falta / 86400);
    celdas.h.textContent = dos(Math.floor(falta % 86400 / 3600));
    celdas.m.textContent = dos(Math.floor(falta % 3600 / 60));
    celdas.s.textContent = dos(falta % 60);
    if (falta === 0) { barra.classList.add("cerrada"); clearInterval(reloj); }
  }
  var reloj = setInterval(tic, 1000); tic();

  /* ---------- Vídeo principal ---------- */
  var video = document.getElementById("vsl");
  var play = document.getElementById("vsl-play");
  play.addEventListener("click", function () { video.controls = true; video.play(); });
  video.addEventListener("play", function () { play.hidden = true; mide("play"); });
  video.addEventListener("timeupdate", function () {
    if (!video.duration) return;
    var p = video.currentTime / video.duration * 100;
    [25, 50, 75, 95].forEach(function (m) { if (p >= m) mide("video" + m); });
  });
  // Solo un vídeo sonando a la vez
  document.querySelectorAll("video").forEach(function (v) {
    v.addEventListener("play", function () {
      document.querySelectorAll("video").forEach(function (o) { if (o !== v) o.pause(); });
    });
  });

  /* ---------- Botones de compra ---------- */
  var pago = CFG.checkoutUrl || "";
  // Pasa al formulario de dónde viene el lead → columna «Origen» de la hoja
  if (pago) {
    var u = new URL(pago);
    ["utm_source", "utm_medium"].forEach(function (k) { if (q.get(k)) u.searchParams.set(k, q.get(k)); });
    u.searchParams.set("utm_campaign", q.get("utm_campaign") || "landing-info");
    if (prueba) u.searchParams.set("prueba", "1");
    pago = u.toString();
  }
  document.querySelectorAll(".cta").forEach(function (a) {
    if (pago) { a.href = pago; a.target = "_top"; } // Stripe no se abre dentro de un iframe (WordPress)
    a.addEventListener("click", function () { mide("cta"); });
  });

  /* ---------- Llegó al precio ---------- */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e, o) {
      if (e[0].isIntersecting) { mide("precio"); o.disconnect(); }
    }, { threshold: 0.4 }).observe(document.getElementById("precio"));
  }

  /* ---------- Textos configurables ---------- */
  var inicio = "8 semanas";
  inicio += CFG.fechaInicio ? ", desde el " + CFG.fechaInicio + "." : ". Al apuntarte te confirmamos la fecha de inicio.";
  if (CFG.accesoContenidos) inicio += " El acceso a los contenidos es " + CFG.accesoContenidos + ".";
  document.getElementById("faq-inicio").textContent = inicio;

  if (CFG.privacyUrl) document.getElementById("enlace-privacidad").href = CFG.privacyUrl;
  if (CFG.avisoLegalUrl) document.getElementById("enlace-legal").href = CFG.avisoLegalUrl;
  ["enlace-privacidad", "enlace-legal"].forEach(function (id) { document.getElementById(id).target = "_top"; });
})();
