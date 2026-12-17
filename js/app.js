const STAYS = window.AETHER_STAYS;
const FEATURED = Array.isArray(window.AETHER_FEATURED) ? window.AETHER_FEATURED : [];
const KINDS = ["All", "Studio", "1 bedroom", "2 bedroom", "3 bedroom", "Penthouse", "Duplex"];
const PLACES = ["Lekki Phase 1", "Victoria Island", "Ikoyi", "Oniru", "Ikeja GRA", "Chevron"];
// Demo imagery from Pexels (free licence, no attribution required). Swap these URLs for your own photos.
// Any URL with a ?w=NNN parameter is resized automatically by sized().
const PEXELS = (id, w) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
const DEMO_PHOTOS = {
  hero: PEXELS(6908500, 1800),
  living: PEXELS(7060811, 900),
  kitchen: PEXELS(6508341, 900),
};
const HERO = DEMO_PHOTOS.hero;
const PRICE_MAX = 350000;
const MAX_NIGHTS = 30;

// Edit this block to make the site yours.
const SITE = {
  name: "Aether Stays",
  // WhatsApp number in international format, digits only (234 + number without the leading 0).
  whatsapp: "",
  // Shown on the booking confirmation once filled in. Leave blank to share details on WhatsApp instead.
  bank: { bank: "", accountName: "", accountNumber: "" },
  // Optional card payment link (Paystack or Flutterwave payment page). Leave blank to hide.
  payLink: "",
  // Formspree form ID (the part after /f/ in https://formspree.io/f/xxxxxxxx) or the full endpoint URL.
  // Configure only after the official business contact and enquiry workflow are confirmed.
  formspree: "",
  sampleNote: "",
  // Demo mode is disabled for the managed-property launch.
  demo: false,
  builder: {
    name: "Aether Timi",
    portfolio: "https://aether-timi-portfolio.vercel.app",
    source: "https://github.com/aethertimi-ctrl/Aether-Shortlets",
  },
};

// "Must have" filters. Nigerian guests ask about power and wifi first, so they sit next to the price filter.
const MUSTS = [
  { id: "power", label: "24-hour light or inverter", test: /24-hour light|inverter/i },
  { id: "wifi", label: "Fibre wifi", test: /fibre/i },
  { id: "pool", label: "Pool", test: /pool/i },
  { id: "security", label: "Estate security", test: /security/i },
  { id: "parking", label: "Parking", test: /parking/i },
];

const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e4d5c3"/><path d="M200 112 252 188H148z" fill="#c8a45c" opacity=".6"/></svg>'
  );

const moneyFmt = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 0,
});

const dateLocale = Intl.DateTimeFormat.supportedLocalesOf(["en-NG"]).length ? "en-NG" : "en-GB";

const app = document.getElementById("app");
let bookToken = 0;

function store(kind, action, key, value) {
  try {
    const area = kind === "local" ? localStorage : sessionStorage;
    if (action === "get") return area.getItem(key);
    if (action === "set") area.setItem(key, value);
    if (action === "remove") area.removeItem(key);
  } catch {
    return null;
  }
  return null;
}

// Pexels and Unsplash images accept a width. Smaller sizes save mobile data on card grids and thumbnails.
function sized(url, width) {
  return url.replace(/([?&])w=\d+/, `$1w=${width}`);
}

const THEME_KEY = "aether-theme";
const systemDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function effectiveTheme() {
  const set = document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") return set;
  return systemDark && systemDark.matches ? "dark" : "light";
}

function syncThemeButton() {
  const button = document.querySelector(".theme-toggle");
  if (!button) return;
  const mode = effectiveTheme();
  button.dataset.mode = mode;
  button.setAttribute("aria-label", mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
  button.setAttribute("title", mode === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

function toggleTheme() {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  store("local", "set", THEME_KEY, next);
  syncThemeButton();
}

if (systemDark && systemDark.addEventListener) systemDark.addEventListener("change", syncThemeButton);

function waLink(text) {
  if (!/^234[789][01]\d{8}$/.test(SITE.whatsapp)) return "#";
  const base = `https://wa.me/${SITE.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

function isNgPhone(value) {
  return /^(?:(?:\+?234)0?|0)[789][01]\d{8}$/.test(String(value).replace(/[\s-]/g, ""));
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function money(amount) {
  return `₦${moneyFmt.format(amount)}`;
}

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

function nightsBetween(start, end) {
  if (!start || !end) return 0;
  const ms = parseISO(end) - parseISO(start);
  if (!Number.isFinite(ms)) return 0;
  return Math.round(ms / 86400000);
}

function defaultDates() {
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() + 21);
  return { checkIn: toISO(start), checkOut: addDays(toISO(start), 3) };
}

function formatDate(iso, withWeekday) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(dateLocale, {
    weekday: withWeekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: withWeekday ? "numeric" : undefined,
  });
}

function guestLabel(count) {
  return unit(count, "guest", "guests");
}

function unit(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function nightLabel(count) {
  return count === 1 ? "1 night" : `${count} nights`;
}

function quote(stay, nights) {
  const subtotal = stay.price * nights;
  const caution = stay.caution;
  return {
    nights,
    subtotal,
    caution,
    cleaning: stay.cleaning,
    total: subtotal + stay.cleaning + caution,
  };
}

function icon(name) {
  const stroke =
    'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if (name === "search") return `<svg ${stroke}><circle cx="11" cy="11" r="6.5"/><path d="M16.5 16.5 21 21"/></svg>`;
  if (name === "heart") return `<svg ${stroke}><path d="M12 19.4s-6.4-4-6.4-8.2a3.6 3.6 0 0 1 6.4-1.8 3.6 3.6 0 0 1 6.4 1.8c0 4.2-6.4 8.2-6.4 8.2z"/></svg>`;
  if (name === "heartFill") return `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 19.4s-6.4-4-6.4-8.2a3.6 3.6 0 0 1 6.4-1.8 3.6 3.6 0 0 1 6.4 1.8c0 4.2-6.4 8.2-6.4 8.2z"/></svg>`;
  if (name === "star") return `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="m12 3.2 2.4 5.2 5.6.6-4.2 3.8 1.2 5.5L12 15.8 7 18.3l1.2-5.5L4 9l5.6-.6z"/></svg>`;
  if (name === "check") return `<svg ${stroke} width="16" height="16"><path d="m5 12.5 4.2 4.2L19 7.5"/></svg>`;
  if (name === "close") return `<svg ${stroke}><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  if (name === "bolt") return `<svg ${stroke} width="14" height="14"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>`;
  if (name === "wifi") return `<svg ${stroke} width="14" height="14"><path d="M3 9.5a14 14 0 0 1 18 0M6 13a9.5 9.5 0 0 1 12 0M9.2 16.4a5 5 0 0 1 5.6 0"/><circle cx="12" cy="19.4" r="0.6"/></svg>`;
  if (name === "whatsapp") return `<svg class="wa-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>`;
  if (name === "sun") return `<svg ${stroke} class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>`;
  if (name === "moon") return `<svg ${stroke} class="moon"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>`;
  return "";
}

function loadSaved() {
  try {
    const parsed = JSON.parse(store("local", "get", "aether-saved") || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => STAYS.some((stay) => stay.id === id)) : [];
  } catch {
    return [];
  }
}

function loadReservation() {
  try {
    const parsed = JSON.parse(store("session", "get", "aether-reservation") || "null");
    if (!parsed || typeof parsed.code !== "string" || typeof parsed.total !== "number" || typeof parsed.caution !== "number") return null;
    if (!STAYS.some((stay) => stay.id === parsed.stayId)) return null;
    if (parsed.emailStatus === "sending") parsed.emailStatus = "failed";
    return parsed;
  } catch {
    return null;
  }
}

function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  if (hash.startsWith("/stay/")) {
    let id = hash.slice(6);
    try { id = decodeURIComponent(id); } catch { /* keep the raw text; it will not match a home */ }
    return { name: "stay", id };
  }
  if (hash === "/saved") return { name: "saved" };
  return { name: "home" };
}

const dates = defaultDates();
const state = {
  route: parseRoute(),
  search: { where: "", checkIn: dates.checkIn, checkOut: dates.checkOut, guests: 2 },
  kind: "All",
  musts: [],
  maxPrice: PRICE_MAX,
  sort: "featured",
  saved: loadSaved(),
  reservation: loadReservation(),
  after: null,
};

function currentStay() {
  if (state.route.name !== "stay") return null;
  return STAYS.find((stay) => stay.id === state.route.id) || null;
}

function filtered() {
  const query = state.search.where.trim().toLowerCase();
  const list = STAYS.filter((stay) => {
    if (query) {
      const blob = `${stay.title} ${stay.city} ${stay.region} ${stay.country} ${stay.type}`.toLowerCase();
      if (!blob.includes(query)) return false;
    }
    if (state.kind !== "All" && stay.type !== state.kind) return false;
    if (stay.price > state.maxPrice) return false;
    if (stay.guests < state.search.guests) return false;
    for (const id of state.musts) {
      const must = MUSTS.find((item) => item.id === id);
      if (must && !stay.amenities.some((amenity) => must.test.test(amenity))) return false;
    }
    return true;
  });
  if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
  else list.sort((a, b) => Number(b.badge === "Verified shortlet") - Number(a.badge === "Verified shortlet") || b.rating - a.rating);
  return list;
}

function countLabel(count) {
  const where = state.search.where.trim();
  const noun = count === 1 ? "home" : "homes";
  return where ? `${count} ${noun} for “${where}”` : `${count} ${noun}`;
}

function dateSummary() {
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  if (nights < 1) return "Choose a check-out after check-in";
  return `${formatDate(state.search.checkIn, false)} – ${formatDate(state.search.checkOut, false)} · ${nightLabel(nights)}`;
}

function featureTags(stay) {
  const power = stay.amenities.find((item) => /24-hour light|inverter|generator|prepaid/i.test(item));
  const wifi = stay.amenities.find((item) => /wifi/i.test(item));
  const tags = [];
  if (power) tags.push(`<span class="tag">${icon("bolt")} ${esc(power)}</span>`);
  if (wifi) tags.push(`<span class="tag">${icon("wifi")} ${esc(wifi)}</span>`);
  return tags.length ? `<div class="tags">${tags.join("")}</div>` : "";
}

function cardHTML(stay) {
  const saved = state.saved.includes(stay.id);
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const badge = stay.badge ? `<span class="badge">${esc(stay.badge)}</span>` : "";
  const hint = nights > 0 ? `<p class="hint">${nightLabel(nights)} · ${money(stay.price * nights)} before fees</p>` : "";
  return `<article class="card">
    <button type="button" class="card-hit" data-action="open" data-id="${stay.id}">
      <div class="photo">
        <img src="${sized(stay.images[0], 720)}" alt="${esc(stay.title)} in ${esc(stay.city)}" width="720" height="540" loading="lazy" decoding="async">
        ${badge}
      </div>
      <div class="card-body">
        <div class="card-top">
          <p class="place">${esc(stay.city)}, ${esc(stay.country)}</p>
          <p class="rating">${icon("star")} ${stay.rating.toFixed(2)}</p>
        </div>
        <h3>${esc(stay.title)}</h3>
        <p class="type-line">${esc(stay.type)} · sleeps ${stay.guests}</p>
        <p class="price"><strong>${money(stay.price)}</strong> <span>night</span></p>
        ${hint}
        ${featureTags(stay)}
      </div>
    </button>
    <button type="button" class="heart" data-action="save" data-id="${stay.id}" aria-pressed="${saved}" aria-label="${saved ? "Remove" : "Save"} ${esc(stay.title)}">
      ${icon(saved ? "heartFill" : "heart")}
    </button>
  </article>`;
}

function emptyHTML() {
  const query = state.search.where.trim();
  const title = query ? `No homes for “${esc(query)}”.` : "No homes match these filters.";
  return `<div class="empty">
    <h2>${title}</h2>
    <p>Try Lekki, Victoria Island, Ikoyi, Oniru, Ikeja GRA, or clear the filters.</p>
    <button type="button" class="btn" data-action="reset">Clear filters</button>
    
  </div>`;
}

function markHTML() {
  return `<span class="mark"><img class="mark-img" src="assets/monogram-small.svg" alt="" width="88" height="88"></span>`;
}

function demoBar() {
  if (!SITE.demo) return "";
  return `<div class="demo-bar" role="note">
    <p><strong>Portfolio demo</strong> by ${esc(SITE.builder.name)}. Listings are sample content, nothing here is bookable.</p>
    <p class="demo-links"><a href="${esc(SITE.builder.portfolio)}" target="_blank" rel="noopener">See my portfolio</a><a href="${waLink("Hi, I saw your Aether Stays demo and would like a website like this.")}" target="_blank" rel="noopener">Want a site like this?</a></p>
  </div>`;
}

function header() {
  const onHome = state.route.name === "home" && !state.reservation;
  const onSaved = state.route.name === "saved" && !state.reservation;
  return `<header class="site-header">
    <div class="accent"></div>
    <div class="wrap header-inner">
      <button type="button" class="brand" data-action="nav" data-route="home" aria-label="${esc(SITE.name)} home">
        ${markHTML()}
        <span class="brand-text">
          <span class="word">Aether Stays</span>
          <span class="tagline">Extraordinary stays</span>
        </span>
      </button>
      <nav class="nav" aria-label="Primary">
        ${STAYS.length ? `<button type="button" class="nav-btn nav-hide-sm" data-action="nav" data-route="home" aria-current="page">Explore</button>
        <button type="button" class="nav-btn nav-hide-sm" data-action="nav" data-route="home" data-scroll="faq">FAQ</button>
        <button type="button" class="nav-btn" data-action="nav" data-route="saved">Saved <span class="count" data-saved-count>${state.saved.length}</span></button>
        ${/^234[789][01]\d{8}$/.test(SITE.whatsapp) ? `` : ""}` : ""}
        <button type="button" class="theme-toggle" data-action="theme" data-mode="${effectiveTheme()}" aria-label="${effectiveTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode"}" title="${effectiveTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode"}">${icon("sun")}${icon("moon")}</button>
      </nav>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <div class="footer-brand">
          ${markHTML()}
          <p class="word">Aether Stays</p>
        </div>
        <p class="fine">A professionally managed shortlet collection. Verified property details and booking information will be published here as each home is prepared.</p>
      </div>
      <div>
        <p class="fine">Property enquiries and booking channels will be announced here.</p>
      </div>
    </div>
  </footer>`;
}

function featuredHTML() {
  if (!FEATURED.length) return "";
  return `<section class="featured" aria-label="First home">
    ${FEATURED.map((home) => {
      const nights = home.minNights;
      const stay = home.rate * nights;
      const cleaning = home.cleaningPerNight * nights;
      const total = stay + cleaning + home.deposit;
      const stayRule = home.minNights === home.maxNights ? `${nightLabel(home.minNights)} per stay` : `${nightLabel(home.minNights)} minimum, ${nightLabel(home.maxNights)} maximum`;
      return `<article class="featured-card">
        <div class="featured-main">
          <p class="inventory-kicker">First home · Details being finalised</p>
          <h2>${esc(home.title)}</h2>
          <p class="featured-loc">${esc(home.area)}, ${esc(home.city)}, ${esc(home.country)}</p>
          <ul class="featured-specs">
            <li><strong>${home.bedrooms}</strong> bedrooms</li>
            <li><strong>${home.baths}</strong> bathrooms</li>
            <li>Sleeps up to <strong>${home.guests}</strong></li>
            <li><strong>${esc(stayRule)}</strong></li>
          </ul>
          <p class="featured-note">Photos, facilities, check-in details and house rules will be added once they are confirmed. Booking requests are not open yet.</p>
        </div>
        <div class="featured-price">
          <p class="featured-rate"><strong>${money(home.rate)}</strong> <span>per night, standard rate</span></p>
          <dl class="featured-lines">
            <div><dt>Cleaning</dt><dd>${money(home.cleaningPerNight)} per night</dd></div>
            <div><dt>Damage deposit</dt><dd>${money(home.deposit)}, refundable</dd></div>
          </dl>
          <div class="featured-example">
            <p class="featured-example-title">Example: ${nightLabel(nights)} at the standard rate</p>
            <div class="quote-row"><span>${nights} × ${money(home.rate)}</span><span>${money(stay)}</span></div>
            <div class="quote-row"><span>${nights} × ${money(home.cleaningPerNight)} cleaning</span><span>${money(cleaning)}</span></div>
            <div class="quote-row"><span>Refundable deposit</span><span>${money(home.deposit)}</span></div>
            <div class="quote-total"><span>Total including deposit</span><span>${money(total)}</span></div>
          </div>
          <p class="fine">Festive-period rates may differ. Illustration only: final charges and deposit return terms are confirmed before any booking.</p>
        </div>
      </article>`;
    }).join("")}
  </section>`;
}

function homeView() {
  if (!STAYS.length) {
    return `<section class="inventory-landing">
      <div class="wrap inventory-inner">
        <p class="eyebrow">Aether Stays · Managed shortlets</p>
        <h1>Find a place to feel at home.</h1>
        <p class="inventory-lede">A considered collection of professionally managed shortlet homes in Lagos, Nigeria.</p>
        <div class="inventory-panel" role="status" aria-live="polite">
          <span class="inventory-kicker">Our collection is being prepared</span>
          <h2>Our first homes are coming soon.</h2>
          <p>We’re preparing verified property information, rates and availability before opening bookings. We’ll publish each home with accurate details rather than placeholder listings.</p>
          <p class="inventory-note">Property photography is not available yet. Listings will launch without photos until approved images are ready.</p>
        </div>
        ${featuredHTML()}
        <section class="visual-preview" aria-label="Illustrative property photography">
          <div class="visual-preview-head">
            <div><p class="inventory-kicker">The Aether Stays look</p><h2>A glimpse of the stay experience.</h2></div>
            <p>Illustrative interiors only · Not photos of available Aether Stays properties</p>
          </div>
          <div class="visual-preview-grid">
            <figure class="preview-main">
              <img src="${sized(DEMO_PHOTOS.hero, 1400)}" alt="Illustrative bright modern apartment interior" loading="lazy">
              <figcaption><strong>Thoughtful spaces</strong><span>Representative photography</span></figcaption>
            </figure>
            <figure>
              <img src="${sized(DEMO_PHOTOS.living, 900)}" alt="Illustrative warm modern living room" loading="lazy">
              <figcaption><strong>Living, beautifully</strong><span>Representative photography</span></figcaption>
            </figure>
            <figure>
              <img src="${sized(DEMO_PHOTOS.kitchen, 900)}" alt="Illustrative minimalist apartment kitchen" loading="lazy">
              <figcaption><strong>Everything you need</strong><span>Representative photography</span></figcaption>
            </figure>
          </div>
        </section>
        <div class="inventory-foot">
          <span>Managed stays</span><span>Clear pricing</span><span>Booking requests</span>
        </div>
      </div>
    </section>`;
  }
  const today = toISO(new Date());
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const list = filtered();
  return `<div class="hero-band"><img class="hero-watermark" src="assets/monogram.svg" alt="" aria-hidden="true">
    <section class="hero wrap">
      <div class="hero-copy">
        <p class="eyebrow">Lagos shortlets</p>
        <h1>A better way to stay in Lagos.</h1>
        <p class="lede">Furnished shortlets with the nightly rate in naira, cleaning, and refundable caution shown before you reserve. Every home says how its light and wifi work, so there are no surprises at the gate.</p>
        <div class="hero-actions">
          <button type="button" class="btn" data-action="browse">Browse homes</button>
          
        </div>
        <ul class="trust">
          <li>${icon("check")} Naira pricing</li>
          <li>${icon("bolt")} Power and wifi listed</li>
          <li>${icon("check")} Refundable caution</li>
          <li>${icon("whatsapp")} Book on WhatsApp</li>
        </ul>
      </div>
      <figure class="hero-photo">
        <img src="${sized(HERO, 1200)}" alt="A bright furnished living room of the kind let by the night in Lagos." fetchpriority="high">
        <figcaption>Lekki Phase 1</figcaption>
      </figure>
    </section>
    <form class="search wrap" data-form="search" role="search">
      <label class="search-field"><span>Where</span><input data-field="where" value="${esc(state.search.where)}" placeholder="Lekki Phase 1, Ikoyi, Victoria Island" autocomplete="off"></label>
      <label class="search-field"><span>Check in</span><input type="date" data-field="checkIn" value="${state.search.checkIn}" min="${today}" required></label>
      <label class="search-field"><span>Check out</span><input type="date" data-field="checkOut" value="${state.search.checkOut}" min="${addDays(state.search.checkIn, 1)}" required></label>
      <div class="search-field">
        <span>Guests</span>
        <div class="stepper">
          <button type="button" data-action="guests" data-dir="-1" data-scope="home" aria-label="Fewer guests">−</button>
          <strong data-guests-label>${guestLabel(state.search.guests)}</strong>
          <button type="button" data-action="guests" data-dir="1" data-scope="home" aria-label="More guests">+</button>
        </div>
      </div>
      <button class="search-submit" type="submit">${icon("search")}<span>Search</span></button>
    </form>
    <div class="suggest wrap">
      ${PLACES.map((place) => `<button type="button" class="pill" data-action="suggest" data-where="${place}">${place}</button>`).join("")}
    </div>
    </div>
    <section class="catalog wrap">
      <div class="section-head">
        <h2>Our homes across Lagos.</h2>
        <p id="date-summary">${esc(dateSummary())}</p>
      </div>
      <div class="toolbar">
        <div class="chips" role="group" aria-label="Kind of place">
          ${KINDS.map((kind) => `<button type="button" class="chip" data-action="kind" data-kind="${kind}" aria-pressed="${state.kind === kind}">${kind}</button>`).join("")}
        </div>
        <div class="toolbar-tools">
          <label class="price-filter">Nightly rate up to <strong id="price-label">${money(state.maxPrice)}</strong>
            <input type="range" min="30000" max="${PRICE_MAX}" step="5000" value="${state.maxPrice}" data-field="maxPrice" aria-label="Maximum nightly rate">
          </label>
          <select class="sort" data-field="sort" aria-label="Sort homes">
            <option value="featured" ${state.sort === "featured" ? "selected" : ""}>Featured</option>
            <option value="rating" ${state.sort === "rating" ? "selected" : ""}>Top rated</option>
            <option value="price-asc" ${state.sort === "price-asc" ? "selected" : ""}>Price · low to high</option>
            <option value="price-desc" ${state.sort === "price-desc" ? "selected" : ""}>Price · high to low</option>
          </select>
        </div>
      </div>
      <div class="musts" role="group" aria-label="Must have">
        <span class="musts-label">Must have</span>
        ${MUSTS.map((must) => `<button type="button" class="chip" data-action="must" data-must="${must.id}" aria-pressed="${state.musts.includes(must.id)}">${must.label}</button>`).join("")}
      </div>
      <p id="result-count" aria-live="polite">${esc(countLabel(list.length))}${nights > 0 ? "" : ""}</p>
      <div id="results" class="${list.length ? "grid" : ""}">${list.length ? list.map(cardHTML).join("") : emptyHTML()}</div>
    </section>
    <section class="faq wrap" id="faq">
      <p class="eyebrow">Before you book</p>
      <h2>Questions guests ask first.</h2>
      ${SITE.demo ? `<details open>
        <summary>Is this a real booking site?</summary>
        <p>No. Aether Stays is a portfolio project by ${esc(SITE.builder.name)}, built to show a Nigeria-ready booking flow. The homes, hosts, reviews and prices are sample content, and no real stay can be booked. Tapping a booking button opens a WhatsApp chat with the developer.</p>
      </details>` : ""}
      <details>
        <summary>How do I book and pay?</summary>
        <p>Pick your dates, tap Reserve, and send the request. It opens WhatsApp with your stay already written out. The host confirms the dates and shares payment details. Pay only to the account details confirmed in that chat.</p>
      </details>
      <details>
        <summary>What is the caution?</summary>
        <p>A refundable deposit, shown in the total before you reserve. It is returned after checkout once the home is checked. The amount is on every listing.</p>
      </details>
      <details>
        <summary>How does light work?</summary>
        <p>Each home spells out its power: 24-hour light, an inverter, estate generator hours, or a prepaid meter. Use the "24-hour light or inverter" filter to see only homes with backup power, and read the house description before you book.</p>
      </details>
      <details>
        <summary>What do I need at check-in?</summary>
        <p>A valid ID, such as a NIN slip, driver's licence, international passport, or voter's card. Many estates log every guest at the gate, so send the names of everyone staying before you arrive.</p>
      </details>
      <details>
        <summary>Can I bring extra guests or host an event?</summary>
        <p>Guest numbers are set for each home. Hosts here ask you to confirm any extra visitors in advance, and parties are not allowed in most homes.</p>
      </details>
    </section>
    <section class="host-band wrap" id="host">
      <div class="host-copy">
        <p class="eyebrow">For hosts</p>
        <h2>Have a shortlet property in Lagos?</h2>
        <p>${SITE.demo ? "Demo form: it opens a WhatsApp chat with the developer." : "Tell us about your flat on WhatsApp: the area, the number of bedrooms, and how your light works."}</p>
      </div>
      <form class="host-form" data-form="host">
        <label class="field"><span>Your name</span><input name="name" required autocomplete="name"></label>
        <label class="field"><span>Area or estate</span><input name="city" required autocomplete="address-level2" placeholder="Lekki Phase 1, Victoria Island"></label>
        <label class="field"><span>Email <em>(optional)</em></span><input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>
        <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" aria-label="Leave this field empty">
        <button class="btn" type="submit">${icon("whatsapp")} Message us on WhatsApp</button>
        <p id="host-status" class="send-status" role="status"></p>
      </form>
    </section>`;
}

function stayView(stay) {
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const pricing = nights > 0 ? quote(stay, nights) : null;
  const saved = state.saved.includes(stay.id);
  const today = toISO(new Date());
  const tooMany = state.search.guests > stay.guests;
  const note = nights < 1
    ? "Check-out has to be after check-in."
    : tooMany
      ? `This home sleeps ${stay.guests}.`
      : (SITE.demo ? "Demo: nothing is booked or charged. The request opens WhatsApp with the developer." : "Caution is refundable after checkout. You pay nothing now: the request goes to the host on WhatsApp.");
  return `<article class="stay-page wrap">
    <div class="stay-top">
      <button type="button" class="text-btn" data-action="nav" data-route="home">← All homes</button>
      <div class="stay-actions">
        <a class="text-btn" href="${waLink(`${stay.title} in ${stay.city} on Aether Stays: ${location.href.split("#")[0]}#/stay/${stay.id}`)}" target="_blank" rel="noopener">Share<span class="nav-hide-sm"> on WhatsApp</span></a>
        <button type="button" class="text-btn" data-action="copy">Copy link</button>
        <button type="button" class="heart static" data-action="save" data-id="${stay.id}" aria-pressed="${saved}" aria-label="${saved ? "Remove" : "Save"} ${esc(stay.title)}">${icon(saved ? "heartFill" : "heart")}</button>
      </div>
    </div>
    <div class="stay-title">
      <p class="eyebrow">${esc(stay.type)}</p>
      <h1>${esc(stay.title)}</h1>
      <p class="rating">${icon("star")} ${stay.rating.toFixed(2)} · ${stay.reviewsCount} reviews</p>
      <p class="loc">${esc(stay.city)}, ${esc(stay.region)}, ${esc(stay.country)}</p>
      <p class="stats">${unit(stay.guests, "guest", "guests")} <span>·</span> ${unit(stay.bedrooms, "bedroom", "bedrooms")} <span>·</span> ${unit(stay.beds, "bed", "beds")} <span>·</span> ${unit(stay.baths, "bath", "baths")}</p>
    </div>
    <div class="gallery">
      <button type="button" class="gallery-main" data-action="zoom" data-src="${stay.images[0]}" aria-label="Open larger photo of ${esc(stay.title)}">
        <img src="${sized(stay.images[0], 1200)}" alt="${esc(stay.title)}" fetchpriority="high">
      </button>
      <div class="gallery-side">
        ${stay.images.map((src, index) => `<button type="button" class="thumb${index === 0 ? " on" : ""}" data-action="photo" data-src="${src}" aria-label="Photo ${index + 1} of ${stay.images.length}"><img src="${sized(src, 400)}" alt="" loading="lazy" decoding="async"></button>`).join("")}
      </div>
    </div>
    <div class="stay-layout">
      <div class="stay-copy prose">
        <p>${esc(stay.summary)}</p>
        <h2>The house</h2>
        <p>${esc(stay.description)}</p>
        <h2>What this place offers</h2>
        <ul class="amenity-grid">
          ${stay.amenities.map((item) => `<li class="amenity">${icon("check")} ${esc(item)}</li>`).join("")}
        </ul>
        <div class="host-block">
          <div class="avatar" aria-hidden="true">${esc(stay.host.name.split(" ").map((part) => part[0]).slice(0, 2).join(""))}</div>
          <div>
            <strong>Hosted by ${esc(stay.host.name)}</strong>
            <p class="type-line">${stay.host.years} years hosting with Aether</p>
            <p>${esc(stay.host.note)}</p>
          </div>
        </div>
        <h2>Reviews</h2>
        ${stay.reviews.map((review) => `<article class="review"><strong>${esc(review.name)}</strong><span>${esc(review.date)}</span><p>${esc(review.text)}</p></article>`).join("")}
        <h2>In the neighborhood</h2>
        <div class="topo"><p>${esc(stay.neighborhood)}</p></div>
      </div>
      <aside class="book-card">
        <p class="book-price"><strong>${money(stay.price)}</strong> night</p>
        <div class="date-row">
          <label class="field"><span>Check in</span><input type="date" data-field="checkIn" value="${state.search.checkIn}" min="${today}"></label>
          <label class="field"><span>Check out</span><input type="date" data-field="checkOut" value="${state.search.checkOut}" min="${addDays(state.search.checkIn, 1)}"></label>
        </div>
        <div class="field">
          <span>Guests</span>
          <div class="stepper">
            <button type="button" data-action="guests" data-dir="-1" data-scope="stay" aria-label="Fewer guests">−</button>
            <strong data-guests-label>${guestLabel(state.search.guests)}</strong>
            <button type="button" data-action="guests" data-dir="1" data-scope="stay" aria-label="More guests">+</button>
          </div>
        </div>
        <button type="button" class="btn full" id="reserve-btn" data-action="reserve" ${pricing && !tooMany ? "" : "disabled"}>Request to book</button>
        <p class="note" id="q-note">${esc(note)}</p>
        <div class="quote-row"><span id="q-sub-label">${pricing ? `${money(stay.price)} × ${nightLabel(nights)}` : "Dates"}</span><span id="q-sub">${pricing ? money(pricing.subtotal) : "—"}</span></div>
        <div class="quote-row"><span>Cleaning</span><span id="q-clean">${pricing ? money(pricing.cleaning) : "—"}</span></div>
        <div class="quote-row"><span>Caution, refundable</span><span id="q-fee">${pricing ? money(pricing.caution) : "—"}</span></div>
        <div class="quote-total"><span>Total</span><span id="q-total">${pricing ? money(pricing.total) : "—"}</span></div>
        <a class="btn ghost full stay-cta" href="${waLink(`Hello Aether Stays, I have a question about ${stay.title} in ${stay.city}.`)}" target="_blank" rel="noopener">${icon("whatsapp")} Ask about this home</a>
      </aside>
    </div>
    <div class="mobile-reserve">
      <div>
        <strong id="mobile-total">${pricing ? money(pricing.total) : "—"}</strong>
        <p class="type-line" id="mobile-nights">${pricing ? nightLabel(nights) : "Add dates"}</p>
      </div>
      <button type="button" class="btn" id="reserve-mobile" data-action="reserve" ${pricing && !tooMany ? "" : "disabled"}>Request to book</button>
    </div>
  </article>`;
}

function savedView() {
  const list = state.saved.map((id) => STAYS.find((stay) => stay.id === id)).filter(Boolean);
  const body = list.length
    ? `<div id="saved-list" class="grid">${list.map(cardHTML).join("")}</div>`
    : `<div class="empty" id="saved-list"><h2>Nothing saved yet.</h2><p>Tap the heart on a home and it will wait here, in this browser.</p><button type="button" class="btn" data-action="nav" data-route="home">Browse homes</button></div>`;
  return `<section class="wrap page-intro">
    <p class="eyebrow">Your shortlist</p>
    <h1>Saved homes</h1>
    <p>Hearts live in this browser only. Clearing site data will let them go.</p>
    ${body}
  </section>`;
}

function bookingMessage(reservation, stay) {
  const lines = [
    "Hello Aether Stays, I would like to book:",
    `Home: ${stay ? `${stay.title}, ${stay.city}` : "Shortlet"}`,
    `Dates: ${formatDate(reservation.checkIn, true)} to ${formatDate(reservation.checkOut, true)} (${nightLabel(reservation.nights)})`,
    `Guests: ${reservation.guests}`,
    `Total shown: ${money(reservation.total)} (stay ${money(reservation.subtotal)}, cleaning ${money(reservation.cleaning)}, refundable caution ${money(reservation.caution)})`,
    `Name: ${reservation.name}`,
    `Phone: ${reservation.phone}`,
  ];
  if (reservation.note) lines.push(`Note: ${reservation.note}`);
  lines.push(`Ref: ${reservation.code}`);
  return lines.join("\n");
}

function payBoxHTML() {
  const { bank, accountName, accountNumber } = SITE.bank;
  const parts = [];
  if (accountNumber) {
    parts.push(`<p><strong>${esc(bank)}</strong> · ${esc(accountNumber)}</p><p class="fine">${esc(accountName)}</p>`);
  }
  if (SITE.payLink) {
    parts.push(`<a class="btn" href="${esc(SITE.payLink)}" target="_blank" rel="noopener">Pay by card</a>`);
  }
  if (!parts.length) {
    return `<div class="pay-box"><p>${SITE.demo ? "Demo only: no payment details are shown and nothing is charged." : "Payment details are shared in the WhatsApp chat once the host confirms your dates."}</p></div>`;
  }
  return `<div class="pay-box"><p class="fine">Pay only after the host confirms your dates and the total.</p>${parts.join("")}</div>`;
}

function confirmView(reservation) {
  const stay = STAYS.find((item) => item.id === reservation.stayId);
  const first = reservation.name.split(" ")[0] || "there";
  const phone = reservation.phone || reservation.email || "";
  const link = waLink(bookingMessage({ ...reservation, phone }, stay));
  return `<section class="confirm wrap">
    <p class="eyebrow">Request ${esc(reservation.code)}</p>
    <h1>Almost done, ${esc(first)}.</h1>
    <p class="lede">${SITE.demo ? "This is a portfolio demo, so no real stay is booked and no payment is taken. Sending the message opens a WhatsApp chat with the developer." : "Your booking request is ready. Send it on WhatsApp so the host can confirm your dates. Nothing has been paid yet."}</p>
    <p class="code">${esc(reservation.code)}</p>
    <div id="send-status" aria-live="polite">${sendStatusHTML(reservation)}</div>
    <div class="actions">
      <a class="btn" href="${link}" target="_blank" rel="noopener">${icon("whatsapp")} Send on WhatsApp</a>
    </div>
    <ol class="steps">
      <li><span><strong>Send the message.</strong> WhatsApp opens with your stay already written out. If it did not open, use the button above.</span></li>
      <li><span><strong>Wait for the host to confirm</strong> your dates and the final total.</span></li>
      <li><span><strong>Pay the confirmed amount,</strong> only to the account details shared in that chat.</span></li>
      <li><span><strong>Send guest names and a valid ID</strong> (NIN slip, driver's licence, passport or voter's card) before you arrive, for the gate log.</span></li>
    </ol>
    ${payBoxHTML()}
    <article class="confirm-card">
      ${stay ? `<img src="${sized(stay.images[0], 720)}" alt="${esc(stay.title)}">` : ""}
      <div class="confirm-stay">
        <h2>${stay ? esc(stay.title) : "Your stay"}</h2>
        <p class="loc">${stay ? `${esc(stay.city)}, ${esc(stay.country)}` : ""}</p>
        <p class="stats">${esc(formatDate(reservation.checkIn, true))} <span>–</span> ${esc(formatDate(reservation.checkOut, true))}</p>
        <p>${guestLabel(reservation.guests)} · ${nightLabel(reservation.nights)}</p>
        <div class="quote-row"><span>Stay</span><span>${money(reservation.subtotal)}</span></div>
        <div class="quote-row"><span>Cleaning</span><span>${money(reservation.cleaning)}</span></div>
        <div class="quote-row"><span>Caution, refundable</span><span>${money(reservation.caution)}</span></div>
        <div class="quote-total"><span>Total</span><span>${money(reservation.total)}</span></div>
        <p class="fine">Request for ${esc(reservation.name)} · ${esc(phone)}</p>
        ${reservation.note ? `<p class="fine">Note: ${esc(reservation.note)}</p>` : ""}
        <div class="actions">
          <button type="button" class="btn" data-action="nav" data-route="home">Browse homes</button>
          ${stay ? `<button type="button" class="btn ghost" data-action="nav" data-route="stay" data-id="${stay.id}">View this house</button>` : ""}
        </div>
      </div>
    </article>
  </section>`;
}

function notFound() {
  return `<section class="not-found wrap"><h1>That stay has moved on.</h1><p>The link does not match a home in the catalog.</p><button type="button" class="btn" data-action="nav" data-route="home">Browse homes</button></section>`;
}

function view() {
  if (state.reservation) return confirmView(state.reservation);
  if (state.route.name === "saved") return savedView();
  if (state.route.name === "stay") {
    const stay = currentStay();
    return stay ? stayView(stay) : notFound();
  }
  return homeView();
}

function syncTitle() {
  if (state.reservation) document.title = `Booked ${state.reservation.code} · Aether Stays`;
  else if (state.route.name === "stay") {
    const stay = currentStay();
    document.title = stay ? `${stay.title} · Aether Stays` : "Aether Stays";
  } else if (state.route.name === "saved") document.title = "Saved · Aether Stays";
  else document.title = "Aether Stays — Managed Shortlet Homes";
}

function render() {
  app.innerHTML = `<a class="skip" href="#content">Skip to content</a>${demoBar()}${header()}<main id="content">${view()}</main>${footer()}`;
  syncTitle();
  syncGuestButtons();
  document.body.classList.toggle("has-reserve", state.route.name === "stay" && !state.reservation && Boolean(currentStay()));
  const after = state.after;
  state.after = null;
  if (after) {
    requestAnimationFrame(() => {
      document.getElementById(after)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  } else {
    window.scrollTo(0, 0);
  }
}

function updateResults() {
  const slot = document.getElementById("results");
  if (!slot) return;
  const list = filtered();
  slot.className = list.length ? "grid" : "";
  slot.innerHTML = list.length ? list.map(cardHTML).join("") : emptyHTML();
  const count = document.getElementById("result-count");
  if (count) count.textContent = countLabel(list.length);
  const summary = document.getElementById("date-summary");
  if (summary) summary.textContent = dateSummary();
}

function syncGuestButtons() {
  document.querySelectorAll('[data-action="guests"]').forEach((button) => {
    const dir = Number(button.dataset.dir);
    const max = button.dataset.scope === "stay" ? currentStay()?.guests || 16 : 16;
    button.disabled = dir < 0 ? state.search.guests <= 1 : state.search.guests >= max;
  });
}

function syncQuote() {
  const stay = currentStay();
  if (!stay || !document.querySelector(".book-card")) return;
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const tooMany = state.search.guests > stay.guests;
  const note = document.getElementById("q-note");
  const buttons = [document.getElementById("reserve-btn"), document.getElementById("reserve-mobile")];
  if (nights < 1 || tooMany) {
    if (note) note.textContent = nights < 1 ? "Check-out has to be after check-in." : `This home sleeps ${stay.guests}.`;
    buttons.forEach((button) => { if (button) button.disabled = true; });
    text("q-sub-label", "Dates");
    text("q-sub", "—");
    text("q-clean", "—");
    text("q-fee", "—");
    text("q-total", "—");
    text("mobile-total", "—");
    text("mobile-nights", nights < 1 ? "Add dates" : guestLabel(state.search.guests));
    return;
  }
  const pricing = quote(stay, nights);
  if (note) note.textContent = (SITE.demo ? "Demo: nothing is booked or charged. The request opens WhatsApp with the developer." : "Caution is refundable after checkout. You pay nothing now: the request goes to the host on WhatsApp.");
  buttons.forEach((button) => { if (button) button.disabled = false; });
  text("q-sub-label", `${money(stay.price)} × ${nightLabel(nights)}`);
  text("q-sub", money(pricing.subtotal));
  text("q-clean", money(pricing.cleaning));
  text("q-fee", money(pricing.caution));
  text("q-total", money(pricing.total));
  text("mobile-total", money(pricing.total));
  text("mobile-nights", nightLabel(nights));
}

function text(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function clearReservation() {
  state.reservation = null;
  store("session", "remove", "aether-reservation");
}

function navigate(name, id) {
  const hash = name === "saved" ? "#/saved" : name === "stay" ? `#/stay/${id}` : "#/";
  const current = location.hash === "" || location.hash === "#" ? "#/" : location.hash;
  if (current === hash) {
    clearReservation();
    state.route = parseRoute();
    closeOverlays();
    render();
    return;
  }
  location.hash = hash;
}

let lastFocus = null;

function rememberFocus() {
  const active = document.activeElement;
  if (active && active !== document.body) lastFocus = active;
}

function restoreFocus() {
  const target = lastFocus;
  lastFocus = null;
  if (target && target.isConnected && typeof target.focus === "function") target.focus();
}

function closeOverlays() {
  bookToken += 1;
  document.querySelector(".dialog-back")?.remove();
  document.querySelector(".lightbox")?.remove();
  document.body.classList.remove("lock");
  lastFocus = null;
}

function toggleSaved(id) {
  const index = state.saved.indexOf(id);
  if (index >= 0) state.saved.splice(index, 1);
  else state.saved.unshift(id);
  store("local", "set", "aether-saved", JSON.stringify(state.saved));
  const on = state.saved.includes(id);
  document.querySelectorAll(`[data-action="save"][data-id="${CSS.escape(id)}"]`).forEach((button) => {
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.innerHTML = icon(on ? "heartFill" : "heart");
    const label = button.getAttribute("aria-label") || "";
    button.setAttribute("aria-label", `${on ? "Remove" : "Save"}${label.replace(/^(Remove|Save)/, "")}`);
  });
  const count = document.querySelector("[data-saved-count]");
  if (count) count.textContent = String(state.saved.length);
  if (state.route.name === "saved" && !state.reservation) {
    const slot = document.getElementById("saved-list");
    if (!slot) return;
    const list = state.saved.map((savedId) => STAYS.find((stay) => stay.id === savedId)).filter(Boolean);
    if (!list.length) {
      slot.className = "empty";
      slot.innerHTML = `<h2>Nothing saved yet.</h2><p>Tap the heart on a home and it will wait here, in this browser.</p><button type="button" class="btn" data-action="nav" data-route="home">Browse homes</button>`;
    } else {
      slot.className = "grid";
      slot.innerHTML = list.map(cardHTML).join("");
    }
  }
}

function resetFilters() {
  const nextDates = defaultDates();
  state.search = { where: "", checkIn: nextDates.checkIn, checkOut: nextDates.checkOut, guests: 2 };
  state.kind = "All";
  state.musts = [];
  state.maxPrice = PRICE_MAX;
  state.sort = "featured";
  state.after = "results";
  render();
}

function applyDates(field, value) {
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parseISO(value));
  if (valid) {
    const today = toISO(new Date());
    if (field === "checkIn") state.search.checkIn = value < today ? today : value;
    if (field === "checkOut") state.search.checkOut = value;
    if (state.search.checkOut <= state.search.checkIn) {
      state.search.checkOut = addDays(state.search.checkIn, 1);
    }
    if (nightsBetween(state.search.checkIn, state.search.checkOut) > MAX_NIGHTS) {
      state.search.checkOut = addDays(state.search.checkIn, MAX_NIGHTS);
    }
  }
  // An empty or invalid entry keeps the last good dates and puts them back in the boxes.
  document.querySelectorAll('[data-field="checkIn"]').forEach((input) => {
    input.value = state.search.checkIn;
  });
  document.querySelectorAll('[data-field="checkOut"]').forEach((input) => {
    input.value = state.search.checkOut;
    input.min = addDays(state.search.checkIn, 1);
    input.max = addDays(state.search.checkIn, MAX_NIGHTS);
  });
  updateResults();
  syncQuote();
}

function tryReserve() {
  const stay = currentStay();
  if (!stay) return;
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  if (nights < 1 || state.search.guests > stay.guests) {
    syncQuote();
    document.querySelector('[data-field="checkOut"]')?.focus();
    return;
  }
  openDialog(stay);
}

function openDialog(stay) {
  if (document.querySelector(".dialog-back")) return;
  rememberFocus();
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const pricing = quote(stay, nights);
  document.body.insertAdjacentHTML("beforeend", `<div class="dialog-back" data-action="close-dialog">
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="book-title" data-action="noop">
      <div class="dialog-top">
        <div>
          <p class="eyebrow">${esc(stay.city)}</p>
          <h2 id="book-title">Reserve ${esc(stay.title)}</h2>
        </div>
        <button type="button" class="icon-close" data-action="close-dialog-btn" aria-label="Close reservation form">${icon("close")}</button>
      </div>
      <p class="dialog-note">${esc(formatDate(state.search.checkIn, true))} – ${esc(formatDate(state.search.checkOut, true))} · ${guestLabel(state.search.guests)} · ${money(pricing.total)}</p>
      <form data-form="book">
        <div class="form-row">
          <label class="field"><span>First name</span><input id="book-first" name="first" required autocomplete="given-name"></label>
          <label class="field"><span>Last name</span><input name="last" required autocomplete="family-name"></label>
        </div>
        <label class="field"><span>WhatsApp number</span><input name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="0803 123 4567" oninput="this.setCustomValidity('')"></label>
        <label class="field"><span>Email <em>(optional, for a copy and replies)</em></span><input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>
        <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" aria-label="Leave this field empty">
        <label class="field"><span>Note for the host</span><textarea name="note" maxlength="400" placeholder="Arrival time, a celebration, a quiet preference"></textarea></label>
        <p class="fine">${SITE.demo ? "Portfolio demo: nothing is booked or charged. This opens WhatsApp with a message to the developer, so you can see how the flow works." : "Nothing is charged now. This opens WhatsApp with your request. The host confirms your dates, then shares payment details. Caution is returned after checkout."}</p>
        <div class="dialog-actions"><button class="btn full" type="submit">${icon("whatsapp")} Send request on WhatsApp</button></div>
      </form>
    </div>
  </div>`);
  document.body.classList.add("lock");
  document.getElementById("book-first")?.focus();
}

function closeDialog() {
  bookToken += 1;
  document.querySelector(".dialog-back")?.remove();
  if (!document.querySelector(".lightbox")) document.body.classList.remove("lock");
  restoreFocus();
}

function openLightbox(src, alt) {
  document.querySelector(".lightbox")?.remove();
  rememberFocus();
  document.body.insertAdjacentHTML("beforeend", `<div class="lightbox" data-action="close-light">
    <button type="button" class="icon-close" data-action="close-light-btn" aria-label="Close photo">${icon("close")}</button>
    <img src="${src}" alt="${esc(alt)}">
  </div>`);
  document.body.classList.add("lock");
  document.querySelector(".lightbox .icon-close")?.focus();
}

function closeLightbox() {
  document.querySelector(".lightbox")?.remove();
  if (!document.querySelector(".dialog-back")) document.body.classList.remove("lock");
  restoreFocus();
}

function formspreeUrl() {
  const raw = String(SITE.formspree || "").trim();
  if (!raw) return "";
  if (/^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(raw)) return raw;
  return /^[A-Za-z0-9]+$/.test(raw) ? `https://formspree.io/f/${raw}` : "";
}

// Sends the request to Formspree as well. Resolves to "sent" or "failed", and never throws.
async function postToFormspree(fields) {
  const url = formspreeUrl();
  if (!url) return "off";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(fields),
      signal: controller.signal,
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}

function bookingFields(reservation, stay) {
  return {
    _subject: `${SITE.demo ? "[Demo] " : ""}New booking request ${reservation.code}: ${stay ? stay.title : "Shortlet"}`,
    type: "Booking request",
    reference: reservation.code,
    home: stay ? `${stay.title}, ${stay.city}` : "",
    check_in: reservation.checkIn,
    check_out: reservation.checkOut,
    nights: reservation.nights,
    guests: reservation.guests,
    name: reservation.name,
    phone: reservation.phone,
    ...(reservation.email ? { email: reservation.email } : {}),
    note: reservation.note || "",
    total: money(reservation.total),
    breakdown: `stay ${money(reservation.subtotal)}, cleaning ${money(reservation.cleaning)}, refundable caution ${money(reservation.caution)}`,
    _gotcha: "",
  };
}

let sending = false;
async function sendReservation(reservation) {
  if (sending) return;
  sending = true;
  reservation.emailStatus = "sending";
  paintSendStatus(reservation);
  const stay = STAYS.find((item) => item.id === reservation.stayId);
  const result = await postToFormspree(bookingFields(reservation, stay));
  sending = false;
  reservation.emailStatus = result;
  if (state.reservation && state.reservation.code === reservation.code) {
    state.reservation.emailStatus = result;
    paintSendStatus(state.reservation);
  }
  store("session", "set", "aether-reservation", JSON.stringify(reservation));
}

function sendStatusHTML(reservation) {
  const status = reservation.emailStatus;
  if (status === "sending") return `<p class="send-status" role="status">Sending your request to the host…</p>`;
  if (status === "sent") return `<p class="send-status ok" role="status">Your request was also sent to the host by email.</p>`;
  if (status === "failed")
    return `<p class="send-status bad" role="status">We could not email your request. Check your connection and <button type="button" class="text-btn" data-action="retry-send">try again</button>, or use the WhatsApp button.</p>`;
  return "";
}

function paintSendStatus(reservation) {
  const slot = document.getElementById("send-status");
  if (slot) slot.innerHTML = sendStatusHTML(reservation);
}

function submitBooking(form) {
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const stay = currentStay();
  if (!stay) return;
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  if (nights < 1 || state.search.guests > stay.guests) return;
  const data = new FormData(form);
  const phoneInput = form.querySelector('[name="phone"]');
  const phone = String(data.get("phone") || "").trim();
  if (!isNgPhone(phone)) {
    phoneInput.setCustomValidity("Enter a Nigerian number, such as 0803 123 4567 or +234 803 123 4567.");
    phoneInput.reportValidity();
    return;
  }
  phoneInput.setCustomValidity("");
  const pricing = quote(stay, nights);
  const reservation = {
    code: makeCode(),
    stayId: stay.id,
    checkIn: state.search.checkIn,
    checkOut: state.search.checkOut,
    guests: state.search.guests,
    name: `${String(data.get("first") || "").trim()} ${String(data.get("last") || "").trim()}`.trim(),
    phone,
    email: String(data.get("email") || "").trim(),
    note: String(data.get("note") || "").trim(),
    nights,
    subtotal: pricing.subtotal,
    cleaning: pricing.cleaning,
    caution: pricing.caution,
    total: pricing.total,
  };
  // Open WhatsApp straight from the tap, because browsers block pop-ups that open later.
  window.open(waLink(bookingMessage(reservation, stay)), "_blank", "noopener");
  if (String(data.get("_gotcha") || "")) {
    // A bot filled the hidden field. Behave normally but do not send anything.
    reservation.emailStatus = "off";
  } else if (formspreeUrl()) {
    reservation.emailStatus = "sending";
  }
  state.reservation = reservation;
  store("session", "set", "aether-reservation", JSON.stringify(reservation));
  closeDialog();
  render();
  if (reservation.emailStatus === "sending") sendReservation(reservation);
}

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const letter = letters[Math.floor(Math.random() * letters.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AE-${letter}${num}`;
}

function submitHost(form) {
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const city = String(data.get("city") || "").trim();
  const email = String(data.get("email") || "").trim();
  const text = `Hello Aether Stays, I am ${name} and I have a shortlet in ${city}. I would like to know how to list it.`;
  window.open(waLink(text), "_blank", "noopener");
  const slot = document.getElementById("host-status");
  const bot = String(data.get("_gotcha") || "");
  if (!formspreeUrl() || bot) {
    form.reset();
    if (slot) slot.textContent = "";
    return;
  }
  if (form.dataset.busy) return;
  form.dataset.busy = "1";
  if (slot) slot.textContent = "Sending your details…";
  postToFormspree({
    _subject: `${SITE.demo ? "[Demo] " : ""}Host enquiry: ${name}, ${city}`,
    type: "Host enquiry",
    name,
    area: city,
    ...(email ? { email } : {}),
    _gotcha: "",
  }).then((result) => {
    delete form.dataset.busy;
    if (!document.body.contains(form)) return;
    if (result === "sent") {
      form.reset();
      if (slot) {
        slot.className = "send-status ok";
        slot.textContent = "Thanks. We also received your details by email and will be in touch.";
      }
    } else if (slot) {
      slot.className = "send-status bad";
      slot.textContent = "We could not send your details by email. Please use the WhatsApp message that opened, or try again.";
    }
  });
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "noop") return;
  if (action === "retry-send") {
    if (state.reservation) sendReservation(state.reservation);
    return;
  }
  if (action === "theme") {
    toggleTheme();
    return;
  }
  if (action === "nav") {
    if (el.dataset.scroll) state.after = el.dataset.scroll;
    navigate(el.dataset.route, el.dataset.id);
    return;
  }
  if (action === "open") {
    navigate("stay", el.dataset.id);
    return;
  }
  if (action === "save") {
    event.preventDefault();
    toggleSaved(el.dataset.id);
    return;
  }
  if (action === "guests") {
    const dir = Number(el.dataset.dir);
    const max = el.dataset.scope === "stay" ? currentStay()?.guests || 16 : 16;
    state.search.guests = Math.min(max, Math.max(1, state.search.guests + dir));
    document.querySelectorAll("[data-guests-label]").forEach((node) => {
      node.textContent = guestLabel(state.search.guests);
    });
    syncGuestButtons();
    updateResults();
    syncQuote();
    return;
  }
  if (action === "kind") {
    state.kind = el.dataset.kind;
    document.querySelectorAll('[data-action="kind"]').forEach((chip) => {
      chip.setAttribute("aria-pressed", chip === el ? "true" : "false");
    });
    updateResults();
    return;
  }
  if (action === "must") {
    const id = el.dataset.must;
    state.musts = state.musts.includes(id) ? state.musts.filter((item) => item !== id) : [...state.musts, id];
    el.setAttribute("aria-pressed", state.musts.includes(id) ? "true" : "false");
    updateResults();
    return;
  }
  if (action === "browse") {
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (action === "suggest") {
    state.search.where = el.dataset.where;
    const input = document.querySelector('.search [data-field="where"]');
    if (input) input.value = state.search.where;
    updateResults();
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  if (action === "reset") {
    resetFilters();
    return;
  }
  if (action === "photo") {
    const main = document.querySelector(".gallery-main img");
    if (main) main.src = sized(el.dataset.src, 1200);
    const zoom = document.querySelector(".gallery-main");
    if (zoom) zoom.dataset.src = el.dataset.src;
    document.querySelectorAll(".thumb").forEach((thumb) => thumb.classList.toggle("on", thumb === el));
    return;
  }
  if (action === "zoom") {
    const image = el.querySelector("img");
    openLightbox(el.dataset.src || image?.src || "", image?.alt || "");
    return;
  }
  if (action === "close-light" || action === "close-light-btn") {
    closeLightbox();
    return;
  }
  if (action === "reserve") {
    tryReserve();
    return;
  }
  if (action === "close-dialog-btn") {
    closeDialog();
    return;
  }
  if (action === "close-dialog") {
    if (event.target === el) closeDialog();
    return;
  }
  if (action === "copy") {
    const stay = currentStay();
    if (!stay) return;
    const url = `${location.href.split("#")[0]}#/stay/${stay.id}`;
    const done = () => {
      const previous = el.textContent;
      el.textContent = "Copied";
      window.setTimeout(() => { el.textContent = previous; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => window.prompt("Copy this link", url));
    } else {
      window.prompt("Copy this link", url);
    }
  }
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.dataset.field === "where") {
    state.search.where = target.value;
    updateResults();
  }
  if (target.dataset.field === "maxPrice") {
    state.maxPrice = Number(target.value);
    const label = document.getElementById("price-label");
    if (label) label.textContent = money(state.maxPrice);
    updateResults();
  }
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target instanceof HTMLSelectElement && target.dataset.field === "sort") {
    state.sort = target.value;
    updateResults();
  }
  if (target instanceof HTMLInputElement && (target.dataset.field === "checkIn" || target.dataset.field === "checkOut")) {
    applyDates(target.dataset.field, target.value);
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.dataset.form === "search") {
    event.preventDefault();
    const input = form.querySelector('[data-field="where"]');
    if (input) state.search.where = input.value;
    const onHome = (location.hash === "" || location.hash === "#" || location.hash === "#/") && !state.reservation;
    if (onHome && state.route.name === "home") {
      updateResults();
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      state.after = "results";
      navigate("home");
    }
  }
  if (form.dataset.form === "book") {
    event.preventDefault();
    submitBooking(form);
  }
  if (form.dataset.form === "host") {
    event.preventDefault();
    submitHost(form);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    const layer = document.querySelector(".lightbox") || document.querySelector(".dialog");
    if (layer) {
      const items = [...layer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((node) => !node.disabled && node.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!layer.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    return;
  }
  if (event.key !== "Escape") return;
  if (document.querySelector(".lightbox")) {
    closeLightbox();
    return;
  }
  if (document.querySelector(".dialog-back")) closeDialog();
});

// A missing monogram falls back to text initials. A dead photo link falls back to a plain tile.
document.addEventListener(
  "error",
  (event) => {
    const el = event.target;
    if (!(el instanceof HTMLImageElement)) return;
    if (el.classList.contains("mark-img")) {
      el.replaceWith(Object.assign(document.createElement("span"), { className: "mark-fallback", textContent: "AS" }));
      return;
    }
    if (el.dataset.fallback) return;
    el.dataset.fallback = "1";
    el.src = PLACEHOLDER;
  },
  true
);

window.addEventListener("hashchange", () => {
  state.route = parseRoute();
  clearReservation();
  closeOverlays();
  render();
});

try {
  render();
} catch (error) {
  app.textContent = error && error.stack ? error.stack : String(error);
}
