(function () {
  "use strict";
  var CFG = window.SOLICITUD_CONFIG || {};
  var form = document.getElementById("form");
  var slides = [].slice.call(document.querySelectorAll(".slide"));
  var ULTIMA = slides.length - 1; // la de gracias
  var barra = document.getElementById("barra");
  var progreso = document.querySelector(".progreso");
  var atras = document.getElementById("atras");
  var tel = document.getElementById("telefono");
  var boton = document.getElementById("enviar");
  var errorEnvio = document.getElementById("error-envio");
  var DUR = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 560;
  var actual = 0, moviendo = false, enviado = false;
  if (CFG.privacyUrl) document.getElementById("enlace-privacidad").href = CFG.privacyUrl;

  /* ---------- Prefijo según la zona horaria (España por defecto) ---------- */
  var PREFIJOS = {
    "Europe/Madrid": "+34", "Atlantic/Canary": "+34", "Africa/Ceuta": "+34",
    "America/Mexico_City": "+52", "America/Monterrey": "+52", "America/Merida": "+52", "America/Cancun": "+52", "America/Tijuana": "+52", "America/Chihuahua": "+52", "America/Hermosillo": "+52", "America/Mazatlan": "+52",
    "America/Argentina/Buenos_Aires": "+54", "America/Buenos_Aires": "+54", "America/Argentina/Cordoba": "+54", "America/Argentina/Mendoza": "+54",
    "America/Bogota": "+57", "America/Lima": "+51", "America/Santiago": "+56", "America/Caracas": "+58",
    "America/Guayaquil": "+593", "America/Montevideo": "+598", "America/Asuncion": "+595", "America/La_Paz": "+591",
    "America/Costa_Rica": "+506", "America/Panama": "+507", "America/Guatemala": "+502", "America/El_Salvador": "+503",
    "America/Tegucigalpa": "+504", "America/Managua": "+505", "America/Santo_Domingo": "+1", "America/Puerto_Rico": "+1",
    "Europe/Lisbon": "+351", "Europe/London": "+44", "Europe/Paris": "+33", "Europe/Berlin": "+49", "Europe/Rome": "+39",
    "Europe/Zurich": "+41", "Europe/Brussels": "+32", "Europe/Amsterdam": "+31", "Europe/Andorra": "+376"
  };
  try {
    var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    tel.value = (PREFIJOS[tz] || (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Toronto)/.test(tz) ? "+1" : "+34")) + " ";
  } catch (e) { tel.value = "+34 "; }

  function telefonoLimpio(v) {
    var t = String(v || "").trim().replace(/[^\d+]/g, "");
    if (t.indexOf("00") === 0) t = "+" + t.slice(2);
    if (t.charAt(0) !== "+") t = "+34" + t;
    return t;
  }
  function telefonoValido(v) {
    var d = telefonoLimpio(v).replace(/\D/g, "");
    if (/^34/.test(d)) return /^34[6789]\d{8}$/.test(d);
    return d.length >= 9 && d.length <= 15;
  }

  /* ---------- Validación de cada pantalla ---------- */
  function valor(n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; }
  function validaPaso(i) {
    var s = slides[i], paso = s.dataset.paso, ok = true;
    if (paso === "lograr" || paso === "porque" || paso === "nombre" || paso === "apellidos") ok = !!valor(paso);
    else if (paso === "decision") ok = !!form.querySelector('input[name="decision"]:checked');
    else if (paso === "telefono") {
      var telOk = telefonoValido(tel.value), privOk = document.getElementById("privacidad").checked;
      s.querySelector('[data-error="telefono"]').classList.toggle("visible", !telOk);
      s.querySelector('[data-error="privacidad"]').classList.toggle("visible", !privOk);
      s.querySelector(".contenido").classList.toggle("invalido", !telOk);
      if (!telOk) tel.focus(); else if (!privOk) document.getElementById("privacidad").focus();
      return telOk && privOk;
    }
    s.querySelector(".contenido").classList.toggle("invalido", !ok);
    if (!ok) { var c = s.querySelector("input, textarea"); if (c && paso !== "decision") c.focus(); }
    return ok;
  }

  /* ---------- Navegación entre pantallas ---------- */
  function pinta() {
    var pct = Math.round((actual / ULTIMA) * 100);
    barra.style.width = pct + "%";
    progreso.setAttribute("aria-valuenow", pct);
    atras.hidden = actual === 0 || actual === ULTIMA;
    document.body.classList.toggle("en-portada", actual === 0);
  }
  function enfoca(i) {
    var c = slides[i].querySelector("textarea, input[type=text], input[type=tel]");
    if (c && window.matchMedia("(hover: hover)").matches) c.focus({ preventScroll: true });
    else slides[i].querySelector(".contenido").setAttribute("tabindex", "-1"), slides[i].querySelector(".contenido").focus({ preventScroll: true });
  }
  function ir(n) {
    if (moviendo || n === actual || n < 0 || n > ULTIMA) return;
    moviendo = true;
    var adelante = n > actual, de = slides[actual], a = slides[n];
    de.classList.remove("activa");
    de.classList.add(adelante ? "sale-arriba" : "sale-abajo");
    if (!adelante) { a.classList.add("entra-arriba"); void a.offsetWidth; a.classList.remove("entra-arriba"); }
    a.classList.remove("sale-arriba", "sale-abajo");
    a.classList.add("activa");
    a.scrollTop = 0;
    actual = n;
    pinta();
    setTimeout(function () { de.classList.remove("sale-arriba", "sale-abajo"); moviendo = false; enfoca(n); }, DUR);
  }
  function siguiente() { if (validaPaso(actual)) ir(actual + 1); }

  slides[0].classList.add("activa");
  pinta();
  setTimeout(function () { enfoca(0); }, 300);

  form.addEventListener("click", function (e) { if (e.target.closest("[data-siguiente]")) siguiente(); });
  atras.addEventListener("click", function () { ir(actual - 1); });

  // Intro = siguiente (Mayús + Intro hace un salto de línea en los textos largos)
  form.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.isComposing) return;
    var t = e.target;
    if (t.tagName === "TEXTAREA" && e.shiftKey) return;
    if (slides[actual].dataset.paso === "telefono") return; // ahí Intro envía
    if (t.tagName === "A" || t.tagName === "BUTTON") return;
    e.preventDefault();
    siguiente();
  });

  // Opción A/B: se marca, parpadea y pasa sola
  form.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name === "decision") {
      slides[actual].querySelector(".contenido").classList.remove("invalido");
      var op = t.closest(".opcion");
      op.classList.remove("parpadeo"); void op.offsetWidth; op.classList.add("parpadeo");
      setTimeout(function () { if (slides[actual].dataset.paso === "decision") ir(actual + 1); }, 480);
    }
    if (t.id === "privacidad") slides[actual].querySelector('[data-error="privacidad"]').classList.remove("visible");
  });
  document.addEventListener("keydown", function (e) {
    if (slides[actual].dataset.paso !== "decision" || e.metaKey || e.ctrlKey) return;
    var k = e.key.toLowerCase(), i = k === "a" ? 0 : k === "b" ? 1 : -1;
    if (i < 0) return;
    var r = form.querySelectorAll('input[name="decision"]')[i];
    r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true }));
  });

  // Quita el aviso al escribir y hace crecer los textos largos
  form.addEventListener("input", function (e) {
    var t = e.target;
    var c = t.closest(".contenido"); if (c) c.classList.remove("invalido");
    if (t.id === "telefono") slides[actual].querySelector('[data-error="telefono"]').classList.remove("visible");
    if (t.tagName === "TEXTAREA") { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }
  });

  /* ---------- Envío ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (enviado || slides[actual].dataset.paso !== "telefono") return;
    errorEnvio.classList.remove("visible");
    if (!validaPaso(actual)) return;
    var q = new URLSearchParams(location.search);
    var origen = [q.get("utm_source"), q.get("utm_medium"), q.get("utm_campaign")].filter(Boolean).join(" / ");
    if (!origen && document.referrer) { try { origen = new URL(document.referrer).hostname; } catch (er) {} }
    var datos = {
      lograr: valor("lograr"), porque: valor("porque"),
      decision: form.querySelector('input[name="decision"]:checked').value,
      nombre: valor("nombre"), apellidos: valor("apellidos"),
      telefono: telefonoLimpio(tel.value), origen: origen, prueba: q.has("prueba")
    };
    boton.disabled = true;
    boton.textContent = "Enviando…";
    // sendBeacon: sale al instante y se entrega aunque cierren la página
    var cuerpo = JSON.stringify(datos), envio;
    if (!CFG.webhookUrl) { console.warn("Sin webhookUrl: la solicitud no se guarda", datos); envio = Promise.resolve(); }
    else if (navigator.sendBeacon && navigator.sendBeacon(CFG.webhookUrl, new Blob([cuerpo], { type: "text/plain;charset=utf-8" }))) envio = Promise.resolve();
    else envio = fetch(CFG.webhookUrl, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: cuerpo });
    envio.then(function () {
      enviado = true;
      document.getElementById("gracias-nombre").textContent = ", " + datos.nombre.split(/\s+/)[0];
      ir(ULTIMA);
    }).catch(function () {
      boton.disabled = false;
      boton.textContent = "Enviar mi solicitud";
      errorEnvio.classList.add("visible");
    });
  });
})();
