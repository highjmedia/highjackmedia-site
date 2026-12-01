/* ============================================================
   highJackmedia — site settings. Fill these in before launch.
   ============================================================ */
const CONFIG = {
  // 1. Where form submissions go. FormSubmit emails each one to this address.
  //    The very first submission sends an activation email that must be clicked once.
  formEndpoint: "https://formsubmit.co/ajax/highjmedia@gmail.com",

  // 2. Your Calendly event link, e.g. "https://calendly.com/highjackmedia/intro-call"
  calendlyUrl: "",

  // 3. The email address shown on the site.
  email: "highjmedia@gmail.com",
};

/* ------------------------------------------------------------ */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* email everywhere */
$$("[data-email]").forEach((a) => {
  a.href = `mailto:${CONFIG.email}`;
  if (a.textContent.includes("@")) a.textContent = CONFIG.email;
});
$("#year").textContent = new Date().getFullYear();

/* nav: border on scroll + mobile menu */
const nav = $(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const toggle = $(".nav__toggle");
const menu = $("#mobile-menu");
const setMenu = (open) => {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.hidden = !open;
};
toggle.addEventListener("click", () => setMenu(menu.hidden));
$$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); toggle.focus(); } });

/* ------------------------------------------------------------
   Hero reel: each frame types its prompt, renders, then plays.
   Add data-video="assets/ad.mp4" to a .frame to use a real ad.
   ------------------------------------------------------------ */
const frames = $$(".frame");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

frames.forEach((f) => {
  const src = f.dataset.video;
  if (!src) return;
  const v = document.createElement("video");
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, autoplay: false, preload: "metadata" });
  v.setAttribute("aria-hidden", "true");
  $(".scene", f).replaceWith(v);
});

function startTimecode(frame) {
  const el = $("[data-tc]", frame);
  const t0 = performance.now();
  const tick = (now) => {
    const s = (now - t0) / 1000;
    const ff = String(Math.floor((s % 1) * 24)).padStart(2, "0");
    const ss = String(Math.floor(s) % 60).padStart(2, "0");
    const mm = String(Math.floor(s / 60) % 60).padStart(2, "0");
    el.textContent = `${mm}:${ss}:${ff}`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function typeInto(el, text) {
  for (let i = 1; i <= text.length; i++) {
    el.textContent = text.slice(0, i);
    await sleep(18 + Math.random() * 22);
  }
}

async function runReel() {
  if (reduceMotion) {
    frames.forEach((f) => {
      $(".typed", f).textContent = $(".typed", f).dataset.text;
      f.classList.add("is-done");
    });
    return;
  }
  for (const f of frames) {
    const typed = $(".typed", f);
    f.classList.add("is-typing");
    await typeInto(typed, typed.dataset.text);
    f.classList.remove("is-typing");
    f.classList.add("is-rendering");
    await sleep(2400);
    f.classList.remove("is-rendering");
    f.classList.add("is-done");
    const v = $("video", f);
    if (v) v.play().catch(() => {});
    startTimecode(f);
    await sleep(150);
  }
}
// wait for fonts so the type-on doesn't reflow
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(runReel, 300));

/* ------------------------------------------------------------
   "Who it's for" tabs — arrow keys move between tabs
   ------------------------------------------------------------ */
const tabs = $$('[role="tab"]');
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  });
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => selectTab(t));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});

/* ------------------------------------------------------------
   Pricing: 30/60-second toggle, and plan buttons prefill the form
   ------------------------------------------------------------ */
let currentLength = "30";
const plansEl = $(".plans");
$$(".length__btn").forEach((b) => b.addEventListener("click", async () => {
  if (b.dataset.length === currentLength) return;
  currentLength = b.dataset.length;
  $$(".length__btn").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  if (!reduceMotion) { plansEl.classList.add("is-swapping"); await sleep(180); }
  $$("[data-30]", plansEl).forEach((el) => { el.textContent = el.dataset[currentLength === "30" ? "30" : "60"]; });
  plansEl.classList.remove("is-swapping");
}));
$$("[data-package]").forEach((a) => a.addEventListener("click", () => {
  const pkg = form.querySelector(`input[name="package"][value="${a.dataset.package}"]`);
  const len = form.querySelector(`input[name="length"][value="${currentLength} seconds"]`);
  if (pkg) pkg.checked = true;
  if (len) len.checked = true;
  $("#f-package-err").hidden = true;
}));

/* ------------------------------------------------------------
   Work videos: tap to play with sound, one at a time
   ------------------------------------------------------------ */
const tiles = $$(".work__media[data-src]");
tiles.forEach((tile) => {
  const src = tile.dataset.src;
  if (!src) {
    const href = tile.dataset.href;
    if (href) {
      const a = document.createElement("a");
      a.className = tile.className + " is-link";
      a.href = href; a.target = "_blank"; a.rel = "noopener";
      a.setAttribute("aria-label", tile.getAttribute("aria-label"));
      a.innerHTML = tile.innerHTML;
      tile.replaceWith(a);
    } else { tile.disabled = true; tile.style.cursor = "default"; }
    return;
  }
  const v = document.createElement("video");
  v.src = src;
  if (tile.dataset.poster) v.poster = tile.dataset.poster;
  v.playsInline = true;
  v.preload = "metadata";
  v.loop = true;
  tile.prepend(v);
  tile.addEventListener("click", () => {
    if (v.paused) {
      $$(".work video").forEach((o) => { if (o !== v) { o.pause(); o.parentElement.classList.remove("is-playing"); } });
      v.muted = false;
      v.play().then(() => tile.classList.add("is-playing")).catch(() => {});
      tile.setAttribute("aria-label", tile.getAttribute("aria-label").replace("Play", "Pause"));
    } else {
      v.pause();
      tile.classList.remove("is-playing");
      tile.setAttribute("aria-label", tile.getAttribute("aria-label").replace("Pause", "Play"));
    }
  });
});
// pause anything playing when it scrolls off screen
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting && !target.paused) { target.pause(); target.parentElement.classList.remove("is-playing"); }
  }), { threshold: 0.2 });
  $$(".work video").forEach((v) => io.observe(v));
}

/* ------------------------------------------------------------
   Inquiry form → Formspree → Calendly
   ------------------------------------------------------------ */
const form = $("#inquiry");
const statusEl = $(".form__status", form);
const submitBtn = $('button[type="submit"]', form);

function showError(id, show, input) {
  $(id).hidden = !show;
  if (input) {
    input.setAttribute("aria-invalid", String(show));
    if (show) input.setAttribute("aria-describedby", id.slice(1));
    else input.removeAttribute("aria-describedby");
  }
}

function validate() {
  const name = $("#f-name"), email = $("#f-email"), company = $("#f-company"), phone = $("#f-phone");
  const okName = name.value.trim().length > 0;
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
  const okCompany = company.value.trim().length > 0;
  const okPhone = phone.value.replace(/\D/g, "").length >= 10;
  const okType = !!form.querySelector('input[name="business_type"]:checked');
  const okPackage = !!form.querySelector('input[name="package"]:checked');

  showError("#f-name-err", !okName, name);
  showError("#f-email-err", !okEmail, email);
  showError("#f-company-err", !okCompany, company);
  showError("#f-phone-err", !okPhone, phone);
  showError("#f-type-err", !okType);
  showError("#f-package-err", !okPackage);

  const firstBad = [[okName, name], [okCompany, company], [okEmail, email], [okPhone, phone],
    [okType, form.querySelector('input[name="business_type"]')],
    [okPackage, form.querySelector('input[name="package"]')]].find(([ok]) => !ok);
  if (firstBad) firstBad[1].focus();
  return !firstBad;
}

// clear an error as soon as it's fixed
form.addEventListener("input", (e) => {
  const el = e.target;
  if (el.getAttribute("aria-invalid") === "true") validate();
  if (el.name === "business_type") $("#f-type-err").hidden = true;
  if (el.name === "package") $("#f-package-err").hidden = true;
});

function loadCalendly(prefill) {
  const box = $("#calendly");
  if (!CONFIG.calendlyUrl) {
    box.insertAdjacentHTML("afterend",
      `<p class="fallback"><a class="btn" href="mailto:${CONFIG.email}?subject=Intro%20call">Email to set up a call</a></p>`);
    return;
  }
  const url = new URL(CONFIG.calendlyUrl);
  url.searchParams.set("name", prefill.name);
  url.searchParams.set("email", prefill.email);
  url.searchParams.set("hide_gdpr_banner", "1");
  url.searchParams.set("background_color", "EDE6D8");
  url.searchParams.set("primary_color", "0E0C0A");
  const iframe = document.createElement("iframe");
  iframe.src = url.toString();
  iframe.title = "Book a call with highJackmedia";
  iframe.width = "100%";
  iframe.height = "680";
  iframe.style.border = "0";
  iframe.loading = "lazy";
  box.appendChild(iframe);
}

if (new URLSearchParams(location.search).get("sent") === "1") {
  form.hidden = true;
  const booked = $("#booked");
  booked.hidden = false;
  loadCalendly({ name: "", email: "" });
  history.replaceState(null, "", location.pathname + "#contact");
  requestAnimationFrame(() => booked.scrollIntoView({ block: "start" }));
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.textContent = "";
  statusEl.classList.remove("is-error");
  if (!validate()) {
    statusEl.textContent = "Fix the highlighted fields to continue.";
    statusEl.classList.add("is-error");
    return;
  }
  if (form._gotcha.value) return; // bot

  const data = new FormData(form);
  const payload = Object.fromEntries(data.entries());
  delete payload._gotcha;
  payload._subject = `New website inquiry: ${payload.company} (${payload.package}, ${payload.length})`;
  payload._template = "table";
  payload._captcha = "false";
  payload._replyto = payload.email;

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";

  const showBooked = () => {
    form.hidden = true;
    const booked = $("#booked");
    booked.hidden = false;
    loadCalendly({ name: payload.name || "", email: payload.email || "" });
    booked.focus();
    booked.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  // Fallback: a normal form post to FormSubmit, which comes back to this page.
  const postNormally = () => {
    form.action = CONFIG.formEndpoint.replace("/ajax/", "/");
    form.method = "POST";
    const add = (name, value) => {
      const i = document.createElement("input");
      i.type = "hidden"; i.name = name; i.value = value;
      form.appendChild(i);
    };
    add("_subject", payload._subject);
    add("_template", "table");
    add("_captcha", "false");
    add("_next", location.origin + location.pathname + "?sent=1#contact");
    form._gotcha.disabled = true;
    HTMLFormElement.prototype.submit.call(form);
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(CONFIG.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const out = await res.json().catch(() => ({}));
    if (!res.ok || out.success === false || out.success === "false") throw new Error(out.message || `status ${res.status}`);
    showBooked();
  } catch (err) {
    // No answer in time, or FormSubmit refused the background send: use the normal post.
    postNormally();
  }
});
