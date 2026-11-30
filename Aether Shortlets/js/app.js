const STAYS = window.AETHER_STAYS;
const KINDS = ["All", "Studio", "1 bedroom", "2 bedroom", "3 bedroom", "Penthouse", "Duplex"];
const PLACES = ["Lekki", "Ikoyi", "Victoria Island", "Abuja", "Maitama", "Ajah", "Ikeja", "Banana Island"];
const HERO =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=75";
const PRICE_MAX = 350000;

const moneyFmt = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 0,
});

const app = document.getElementById("app");
let bookToken = 0;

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
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: withWeekday ? "short" : undefined,
    month: "short",
    day: "numeric",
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
  return "";
}

function loadSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem("aether-saved") || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => STAYS.some((stay) => stay.id === id)) : [];
  } catch {
    return [];
  }
}

function loadReservation() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem("aether-reservation") || "null");
    if (!parsed || typeof parsed.code !== "string" || typeof parsed.total !== "number" || typeof parsed.caution !== "number") return null;
    if (!STAYS.some((stay) => stay.id === parsed.stayId)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  if (hash.startsWith("/stay/")) return { name: "stay", id: decodeURIComponent(hash.slice(6)) };
  if (hash === "/saved") return { name: "saved" };
  return { name: "home" };
}

const dates = defaultDates();
const state = {
  route: parseRoute(),
  search: { where: "", checkIn: dates.checkIn, checkOut: dates.checkOut, guests: 2 },
  kind: "All",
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

function cardHTML(stay) {
  const saved = state.saved.includes(stay.id);
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const badge = stay.badge ? `<span class="badge">${esc(stay.badge)}</span>` : "";
  const hint = nights > 0 ? `<p class="hint">${nightLabel(nights)} · ${money(stay.price * nights)} before fees</p>` : "";
  return `<article class="card">
    <button type="button" class="card-hit" data-action="open" data-id="${stay.id}">
      <div class="photo">
        <img src="${stay.images[0]}" alt="${esc(stay.title)} in ${esc(stay.city)}" loading="lazy">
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
    <p>Try Lekki, Ikoyi, Abuja, or a size such as 2 bedroom, or clear the filters.</p>
    <button type="button" class="btn" data-action="reset">Clear filters</button>
  </div>`;
}

function header() {
  const onHome = state.route.name === "home" && !state.reservation;
  const onSaved = state.route.name === "saved" && !state.reservation;
  return `<header class="site-header">
    <div class="accent"></div>
    <div class="wrap header-inner">
      <button type="button" class="brand" data-action="nav" data-route="home">
        <span class="mark" aria-hidden="true"></span>
        <span class="word">Aether <em>Stays</em></span>
      </button>
      <nav class="nav" aria-label="Primary">
        <button type="button" class="nav-btn" data-action="nav" data-route="home" ${onHome ? 'aria-current="page"' : ""}>Explore</button>
        <button type="button" class="nav-btn" data-action="nav" data-route="saved" ${onSaved ? 'aria-current="page"' : ""}>
          Saved <span class="count" data-saved-count>${state.saved.length}</span>
        </button>
      </nav>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <p class="word">Aether <em>Stays</em></p>
        <p class="fine">A demonstration shortlet catalog for Lagos and Abuja. Not a registered estate agency.</p>
      </div>
      <div>
        <button type="button" data-action="nav" data-route="home">Explore</button>
        <button type="button" data-action="nav" data-route="saved">Saved</button>
        <button type="button" data-action="nav" data-route="home" data-scroll="host">List a home</button>
      </div>
      <p class="fine">Reservations are simulated. Nothing is charged, and no host is contacted. Details stay in this browser.</p>
    </div>
  </footer>`;
}

function homeView() {
  const today = toISO(new Date());
  const nights = nightsBetween(state.search.checkIn, state.search.checkOut);
  const list = filtered();
  return `<section class="hero wrap">
      <div class="hero-copy">
        <p class="eyebrow">Lagos and Abuja shortlets</p>
        <h1>A night in Lekki, Ikoyi, or Abuja.</h1>
        <p class="lede">Furnished shortlets with the nightly rate, cleaning, and refundable caution shown before you reserve. Light for normal use is included. This is a demonstration, so nothing is paid to a host.</p>
      </div>
      <figure class="hero-photo">
        <img src="${HERO}" alt="A bright furnished living room of the kind let by the night in Lagos.">
        <figcaption>Lekki Phase 1</figcaption>
      </figure>
    </section>
    <form class="search wrap" data-form="search" role="search">
      <label class="search-field"><span>Where</span><input data-field="where" value="${esc(state.search.where)}" placeholder="Lekki, Ikoyi, Abuja" autocomplete="off"></label>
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
    <section class="catalog wrap">
      <div class="section-head">
        <h2>Shortlets open on these dates.</h2>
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
      <p id="result-count" aria-live="polite">${esc(countLabel(list.length))}${nights > 0 ? "" : ""}</p>
      <div id="results" class="${list.length ? "grid" : ""}">${list.length ? list.map(cardHTML).join("") : emptyHTML()}</div>
    </section>
    <section class="host-band wrap" id="host">
      <div class="host-copy">
        <p class="eyebrow">For hosts</p>
        <h2>Have a shortlet in Lekki or Abuja?</h2>
        <p>Listing is not open yet. Leave a note and the catalog will write when hosts can add a flat.</p>
      </div>
      <form class="host-form" data-form="host">
        <label class="field"><span>Name</span><input name="name" required autocomplete="name"></label>
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
        <label class="field"><span>City</span><input name="city" autocomplete="address-level2"></label>
        <button class="btn" type="submit">Request a note</button>
        <p class="host-msg" hidden></p>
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
      : "Caution is refundable after checkout. Nothing is charged in this demo.";
  return `<article class="stay-page wrap">
    <div class="stay-top">
      <button type="button" class="text-btn" data-action="nav" data-route="home">← All homes</button>
      <div class="stay-actions">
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
      <button type="button" class="gallery-main" data-action="zoom" data-src="${stay.images[0]}">
        <img src="${stay.images[0]}" alt="${esc(stay.title)}">
      </button>
      <div class="gallery-side">
        ${stay.images.map((src, index) => `<button type="button" class="thumb${index === 0 ? " on" : ""}" data-action="photo" data-src="${src}" aria-label="Photo ${index + 1} of ${stay.images.length}"><img src="${src}" alt=""></button>`).join("")}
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
        <button type="button" class="btn full" id="reserve-btn" data-action="reserve" ${pricing && !tooMany ? "" : "disabled"}>Reserve</button>
        <p class="note" id="q-note">${esc(note)}</p>
        <div class="quote-row"><span id="q-sub-label">${pricing ? `${money(stay.price)} × ${nightLabel(nights)}` : "Dates"}</span><span id="q-sub">${pricing ? money(pricing.subtotal) : "—"}</span></div>
        <div class="quote-row"><span>Cleaning</span><span id="q-clean">${pricing ? money(pricing.cleaning) : "—"}</span></div>
        <div class="quote-row"><span>Caution, refundable</span><span id="q-fee">${pricing ? money(pricing.caution) : "—"}</span></div>
        <div class="quote-total"><span>Total</span><span id="q-total">${pricing ? money(pricing.total) : "—"}</span></div>
      </aside>
    </div>
    <div class="mobile-reserve">
      <div>
        <strong id="mobile-total">${pricing ? money(pricing.total) : "—"}</strong>
        <p class="type-line" id="mobile-nights">${pricing ? nightLabel(nights) : "Add dates"}</p>
      </div>
      <button type="button" class="btn" id="reserve-mobile" data-action="reserve" ${pricing && !tooMany ? "" : "disabled"}>Reserve</button>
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

function confirmView(reservation) {
  const stay = STAYS.find((item) => item.id === reservation.stayId);
  const first = reservation.name.split(" ")[0] || "there";
  return `<section class="confirm wrap">
    <p class="eyebrow">Reservation ${esc(reservation.code)}</p>
    <h1>You're booked, ${esc(first)}.</h1>
    <p class="lede">This is a demonstration. No host was contacted and no payment was taken. A copy is not emailed — the details stay on this device until you leave the confirmation.</p>
    <p class="code">${esc(reservation.code)}</p>
    <article class="confirm-card">
      ${stay ? `<img src="${stay.images[0]}" alt="${esc(stay.title)}">` : ""}
      <div class="confirm-stay">
        <h2>${stay ? esc(stay.title) : "Your stay"}</h2>
        <p class="loc">${stay ? `${esc(stay.city)}, ${esc(stay.country)}` : ""}</p>
        <p class="stats">${esc(formatDate(reservation.checkIn, true))} <span>–</span> ${esc(formatDate(reservation.checkOut, true))}</p>
        <p>${guestLabel(reservation.guests)} · ${nightLabel(reservation.nights)}</p>
        <div class="quote-row"><span>Stay</span><span>${money(reservation.subtotal)}</span></div>
        <div class="quote-row"><span>Cleaning</span><span>${money(reservation.cleaning)}</span></div>
        <div class="quote-row"><span>Caution, refundable</span><span>${money(reservation.caution)}</span></div>
        <div class="quote-total"><span>Total</span><span>${money(reservation.total)}</span></div>
        <p class="fine">Held for ${esc(reservation.name)} · ${esc(reservation.email)}</p>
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
  else document.title = "Aether Stays — Shortlets in Lekki, Ikoyi, and Abuja";
}

function render() {
  app.innerHTML = `<a class="skip" href="#content">Skip to content</a>${header()}<main id="content">${view()}</main>${footer()}`;
  syncTitle();
  syncGuestButtons();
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
  if (note) note.textContent = "Caution is refundable after checkout. Nothing is charged in this demo.";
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
  sessionStorage.removeItem("aether-reservation");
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

function closeOverlays() {
  bookToken += 1;
  document.querySelector(".dialog-back")?.remove();
  document.querySelector(".lightbox")?.remove();
  document.body.classList.remove("lock");
}

function toggleSaved(id) {
  const index = state.saved.indexOf(id);
  if (index >= 0) state.saved.splice(index, 1);
  else state.saved.unshift(id);
  localStorage.setItem("aether-saved", JSON.stringify(state.saved));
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
  state.maxPrice = PRICE_MAX;
  state.sort = "featured";
  state.after = "results";
  render();
}

function applyDates(field, value) {
  if (field === "checkIn") state.search.checkIn = value;
  if (field === "checkOut") state.search.checkOut = value;
  if (state.search.checkOut <= state.search.checkIn) {
    state.search.checkOut = addDays(state.search.checkIn, 1);
  }
  document.querySelectorAll('[data-field="checkIn"]').forEach((input) => {
    input.value = state.search.checkIn;
  });
  document.querySelectorAll('[data-field="checkOut"]').forEach((input) => {
    input.value = state.search.checkOut;
    input.min = addDays(state.search.checkIn, 1);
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
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
        <label class="field"><span>Note for the host</span><textarea name="note" maxlength="400" placeholder="Arrival time, a celebration, a quiet preference"></textarea></label>
        <p class="fine">Demonstration only. Caution would be returned after checkout. Nothing is collected here.</p>
        <div class="dialog-actions"><button class="btn full" type="submit">Confirm reservation</button></div>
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
}

function openLightbox(src, alt) {
  document.querySelector(".lightbox")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="lightbox" data-action="close-light">
    <button type="button" class="icon-close" data-action="close-light-btn" aria-label="Close photo">${icon("close")}</button>
    <img src="${src}" alt="${esc(alt)}">
  </div>`);
  document.body.classList.add("lock");
}

function closeLightbox() {
  document.querySelector(".lightbox")?.remove();
  if (!document.querySelector(".dialog-back")) document.body.classList.remove("lock");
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
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  button.textContent = "Reserving…";
  const data = new FormData(form);
  const details = {
    first: String(data.get("first") || "").trim(),
    last: String(data.get("last") || "").trim(),
    email: String(data.get("email") || "").trim(),
    note: String(data.get("note") || "").trim(),
  };
  const token = ++bookToken;
  const stayId = stay.id;
  window.setTimeout(() => {
    if (token !== bookToken) return;
    const live = STAYS.find((item) => item.id === stayId);
    if (!live) return;
    const pricing = quote(live, nights);
    state.reservation = {
      code: makeCode(),
      stayId: live.id,
      checkIn: state.search.checkIn,
      checkOut: state.search.checkOut,
      guests: state.search.guests,
      name: `${details.first} ${details.last}`.trim(),
      email: details.email,
      note: details.note,
      nights,
      subtotal: pricing.subtotal,
      cleaning: pricing.cleaning,
      caution: pricing.caution,
      total: pricing.total,
    };
    sessionStorage.setItem("aether-reservation", JSON.stringify(state.reservation));
    closeDialog();
    render();
  }, 680);
}

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const letter = letters[Math.floor(Math.random() * letters.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AE–${letter}${num}`;
}

function submitHost(form) {
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const city = String(data.get("city") || "").trim();
  const message = form.querySelector(".host-msg");
  form.reset();
  message.hidden = false;
  message.textContent = `Thank you, ${name}. Hosting is not open yet — we will write to ${email}${city ? ` about ${city}` : ""}.`;
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;
  if (action === "noop") return;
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
    if (main) main.src = el.dataset.src;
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
    navigator.clipboard?.writeText(url).then(() => {
      const previous = el.textContent;
      el.textContent = "Copied";
      window.setTimeout(() => { el.textContent = previous; }, 1200);
    }).catch(() => {});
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
  if (event.key !== "Escape") return;
  if (document.querySelector(".lightbox")) {
    closeLightbox();
    return;
  }
  if (document.querySelector(".dialog-back")) closeDialog();
});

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
