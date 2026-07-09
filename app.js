const appRoot = document.querySelector("#app");
const sessionDate = document.querySelector("#sessionDate");
const refreshButton = document.querySelector("#refreshButton");
const mockBanner = document.querySelector("#mockBanner");
const tabButtons = [...document.querySelectorAll(".tab-button")];
const NICKEL_PRICE_REFRESH_MS = 5 * 60 * 1000;

const commodities = {
  nickel: {
    name: "Nickel",
    accent: "#1fa6a0",
    description:
      "LME price monitor, ore and intermediate flows, stainless demand, and battery sector signals.",
    moduleDescription:
      "Track LME price momentum and the full nickel value chain from ore through batteries and stainless steel."
  },
  chrome: {
    name: "Chrome",
    accent: "#748697",
    description:
      "Chrome ore, ferrochrome smelter economics, stainless linkage, and power-side operating risk.",
    moduleDescription:
      "Monitor chrome ore and ferrochrome news with an emphasis on stainless production and smelter costs."
  },
  molybdenum: {
    name: "Molybdenum",
    accent: "#8c7aa8",
    description:
      "Moly concentrate, ferromolybdenum, moly oxide, and alloy steel demand indicators.",
    moduleDescription:
      "Review molybdenum concentrate, FeMo, roasting, and steel demand signals in a compact analyst view."
  }
};

const state = {
  route: "dashboard",
  updatedAt: {},
  statuses: {
    nickel: "mock",
    chrome: "mock",
    molybdenum: "mock"
  },
  cache: {},
  autoRefreshTimer: null
};

const fallbackNews = {
  nickel: {
    commodity: "nickel",
    date: todayISO(),
    status: "mock",
    categories: [
      buildFallbackCategory("Upstream ore", "Nickel ore shipments remain closely watched by buyers.", "Indonesia nickel ore"),
      buildFallbackCategory("Intermediate products", "MHP and nickel matte discussions shape conversion economics.", "MHP"),
      buildFallbackCategory("Class 1 nickel", "LME nickel spreads are steady while cathode demand stays selective.", "LME nickel"),
      buildFallbackCategory("Class 2 nickel", "NPI and ferronickel markets track stainless mill margins.", "NPI"),
      buildFallbackCategory("Downstream stainless steel", "300 series stainless orders remain the key demand signal.", "stainless steel"),
      buildFallbackCategory("Downstream battery sector", "Battery nickel procurement is focused on precursor demand.", "EV battery")
    ]
  },
  chrome: {
    commodity: "chrome",
    date: todayISO(),
    status: "mock",
    categories: [
      buildFallbackCategory("Chrome ore", "Chrome ore liquidity is centered on South African UG2 supply.", "chrome ore"),
      buildFallbackCategory("Ferrochrome", "Ferrochrome producers assess spot tenders and margin pressure.", "ferrochrome"),
      buildFallbackCategory("Stainless demand linkage", "Stainless output plans guide chrome procurement appetite.", "stainless steel"),
      buildFallbackCategory("Power and smelter operations", "Power costs remain a watch item for smelter operations.", "Eskom")
    ]
  },
  molybdenum: {
    commodity: "molybdenum",
    date: todayISO(),
    status: "mock",
    categories: [
      buildFallbackCategory(
        "Molybdenum concentrate and mining",
        "Moly concentrate supply is linked to copper mine by-product flows.",
        "molybdenum concentrate"
      ),
      buildFallbackCategory("Ferromolybdenum", "FeMo buyers are monitoring moly oxide conversion costs.", "ferromolybdenum"),
      buildFallbackCategory("Steel demand", "Alloy steel demand remains the main downstream signal.", "alloy steel")
    ]
  }
};

const fallbackPrice = buildFallbackNickelPrice();

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function buildFallbackCategory(name, summarySeed, tag) {
  return {
    name,
    items: Array.from({ length: 3 }, (_, index) => ({
      headline: `${name}: ${["daily balance", "spot liquidity", "forward demand"][index]} update`,
      source: "Local Mock Feed",
      publishedAt: new Date(Date.now() - index * 86400000).toISOString(),
      summary: `${summarySeed} This local fallback keeps the dashboard usable when the API server is unavailable.`,
      url: "https://example.com",
      sentiment: ["Neutral", "Bullish", "Mixed"][index],
      tags: [tag, "mock", "market"]
    }))
  };
}

function buildFallbackNickelPrice() {
  const history = Array.from({ length: 70 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (69 - index));
    return {
      date: date.toISOString().slice(0, 10),
      price: 15200 + index * 12 + Math.round(Math.sin(index / 4) * 180)
    };
  });
  const latest = history[history.length - 1];

  return {
    commodity: "Nickel",
    source: "Local generated mock fallback - not official LME",
    status: "mock",
    currency: "USD",
    unit: "t",
    latest,
    history,
    changes: {
      wow: calcLocalChange(history, latest, 7),
      mom: calcLocalChange(history, latest, 30),
      qoq: { absolute: null, percent: null }
    }
  };
}

function calcLocalChange(history, latest, daysBack) {
  const target = new Date(latest.date);
  target.setDate(target.getDate() - daysBack);
  const targetTime = target.getTime();
  const point = history.reduce((best, item) => {
    const distance = Math.abs(new Date(item.date).getTime() - targetTime);
    return !best || distance < best.distance ? { ...item, distance } : best;
  }, null);

  if (!point) return { absolute: null, percent: null };
  const absolute = latest.price - point.price;
  return {
    absolute,
    percent: Number(((absolute / point.price) * 100).toFixed(2)),
    comparisonDate: point.date
  };
}

function formatDate(dateValue, options = {}) {
  if (!dateValue) return "N/A";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "N/A";
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    ...options
  }).format(date);
}

function formatDateTime(dateValue) {
  if (!dateValue) return "N/A";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "N/A";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function formatAxisDate(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit"
  }).format(date);
}

function formatPrice(value) {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(value);
}

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeURL(value) {
  try {
    const url = new URL(value || "https://example.com");
    return ["http:", "https:"].includes(url.protocol) ? url.href : "https://example.com";
  } catch {
    return "https://example.com";
  }
}

function statusBadge(status) {
  const normalized = String(status || "mock").toLowerCase();
  const safeStatus = ["live", "delayed", "mock"].includes(normalized) ? normalized : "mock";
  return `<span class="badge ${safeStatus}">${safeStatus}</span>`;
}

function setLoading(isLoading) {
  refreshButton.classList.toggle("loading", isLoading);
  refreshButton.disabled = isLoading;
}

function setRoute(route) {
  state.route = route;
  updateAutoRefresh(route);
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.route === route);
  });

  if (route === "dashboard") {
    renderDashboard();
    return;
  }

  renderModule(route);
}

function renderDashboard() {
  const cards = Object.entries(commodities)
    .map(([key, commodity]) => {
      const updated = state.updatedAt[key] ? formatDateTime(state.updatedAt[key]) : "Not refreshed";
      const status = state.statuses[key] || "mock";
      return `
        <article class="commodity-card" style="--accent: ${commodity.accent}">
          <div>
            <div class="meta-row">${statusBadge(status)}</div>
            <h2>${commodity.name}</h2>
            <p>${commodity.description}</p>
          </div>
          <div class="card-footer">
            <div class="meta-row">
              <span>Last updated</span>
              <strong>${updated}</strong>
            </div>
            <button class="primary-button" type="button" data-open-module="${key}">Open Module</button>
          </div>
        </article>
      `;
    })
    .join("");

  appRoot.innerHTML = `<section class="dashboard-grid">${cards}</section>`;
  appRoot.querySelectorAll("[data-open-module]").forEach((button) => {
    button.addEventListener("click", () => setRoute(button.dataset.openModule));
  });
  syncMockBanner();
}

function renderModule(commodityKey) {
  const commodity = commodities[commodityKey];
  if (!commodity) {
    renderError("Unknown module selected.");
    return;
  }

  appRoot.innerHTML = `
    <section class="module-view" style="--accent: ${commodity.accent}">
      <div class="module-header">
        <div class="module-title">
          <h2>${commodity.name}</h2>
          <p>${commodity.moduleDescription}</p>
          <div class="module-meta">
            ${statusBadge(state.statuses[commodityKey])}
            <span>Last updated: ${state.updatedAt[commodityKey] ? formatDateTime(state.updatedAt[commodityKey]) : "Pending refresh"}</span>
          </div>
        </div>
        <button class="link-button" type="button" data-back-dashboard>Dashboard</button>
      </div>
      <div id="moduleContent">
        ${loadingMarkup(`Loading ${commodity.name} module...`)}
      </div>
    </section>
  `;

  appRoot.querySelector("[data-back-dashboard]").addEventListener("click", () => setRoute("dashboard"));
  loadModuleData(commodityKey);
}

function loadingMarkup(label) {
  return `
    <section class="loading-panel">
      <span class="spinner large" aria-hidden="true"></span>
      <p>${label}</p>
    </section>
  `;
}

function renderError(message) {
  appRoot.innerHTML = `
    <section class="error-state">
      <div>
        <h2>Data request failed</h2>
        <p>${message}</p>
      </div>
    </section>
  `;
}

function renderEmpty(message) {
  return `
    <section class="empty-state">
      <p>${message}</p>
    </section>
  `;
}

async function requestJSON(url, fallback) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return await response.json();
  } catch (error) {
    console.warn(`Using fallback for ${url}:`, error.message);
    return fallback;
  }
}

async function loadModuleData(commodityKey, options = {}) {
  const showLoading = options.showLoading !== false;
  const content = document.querySelector("#moduleContent");
  if (!content) return;

  if (showLoading) {
    setLoading(true);
    content.innerHTML = loadingMarkup(`Refreshing ${commodities[commodityKey].name} market data...`);
  }

  try {
    const newsPromise = requestJSON(`/api/news?commodity=${commodityKey}`, fallbackNews[commodityKey]);
    const pricePromise =
      commodityKey === "nickel" ? requestJSON("/api/nickel/price", fallbackPrice) : Promise.resolve(null);

    const [news, price] = await Promise.all([newsPromise, pricePromise]);

    state.cache[commodityKey] = { news, price };
    state.statuses[commodityKey] = getModuleStatus(news, price);
    state.updatedAt[commodityKey] = new Date().toISOString();

    content.innerHTML = `
      ${commodityKey === "nickel" ? renderNickelPrice(price) : ""}
      ${renderNewsSection(commodityKey, news)}
    `;
    bindAccordions(content);
    refreshModuleMeta(commodityKey);
    syncMockBanner();
  } catch (error) {
    content.innerHTML = renderEmpty("No market data is available for this module.");
    console.error(error);
  } finally {
    if (showLoading) {
      setLoading(false);
    }
  }
}

async function refreshNickelPriceOnly() {
  if (state.route !== "nickel" || document.hidden) return;

  const current = state.cache.nickel;
  if (!current) {
    await loadModuleData("nickel", { showLoading: false });
    return;
  }

  const price = await requestJSON("/api/nickel/price", current.price || fallbackPrice);
  const previousDate = current.price && current.price.latest && current.price.latest.date;
  const previousPrice = current.price && current.price.latest && current.price.latest.price;
  const latestChanged =
    price &&
    price.latest &&
    (price.latest.date !== previousDate || price.latest.price !== previousPrice);

  state.cache.nickel = {
    ...current,
    price
  };
  state.statuses.nickel = getModuleStatus(current.news, price);
  state.updatedAt.nickel = new Date().toISOString();

  if (latestChanged) {
    const content = document.querySelector("#moduleContent");
    if (content) {
      content.innerHTML = `
        ${renderNickelPrice(price)}
        ${renderNewsSection("nickel", current.news)}
      `;
      bindAccordions(content);
    }
  }

  refreshModuleMeta("nickel");
  syncMockBanner();
}

function updateAutoRefresh(route) {
  if (state.autoRefreshTimer) {
    window.clearInterval(state.autoRefreshTimer);
    state.autoRefreshTimer = null;
  }

  if (route === "nickel") {
    state.autoRefreshTimer = window.setInterval(refreshNickelPriceOnly, NICKEL_PRICE_REFRESH_MS);
  }
}

function autoRefreshLabel() {
  return `${Math.round(NICKEL_PRICE_REFRESH_MS / 60000)} min`;
}

function getModuleStatus(news, price) {
  const statuses = [news && news.status, price && price.status].filter(Boolean);
  if (statuses.includes("live")) return "live";
  if (statuses.includes("delayed")) return "delayed";
  return "mock";
}

function refreshModuleMeta(commodityKey) {
  const meta = appRoot.querySelector(".module-meta");
  if (!meta) return;
  meta.innerHTML = `
    ${statusBadge(state.statuses[commodityKey])}
    <span>Last updated: ${formatDateTime(state.updatedAt[commodityKey])}</span>
  `;
}

function renderNickelPrice(price) {
  if (!price || !price.latest) {
    return renderEmpty("Nickel price data is unavailable.");
  }

  const priceLabel = price.status === "mock" ? "Mock nickel price (not official LME)" : "Current LME nickel price";

  return `
    <section class="panel">
      <div class="section-heading">
        <h3>LME Nickel Price Monitor</h3>
        <div class="meta-row">
          ${statusBadge(price.status)}
          <span>${escapeHTML(price.source)}</span>
          <span>Auto-check: ${autoRefreshLabel()}</span>
        </div>
      </div>
      <div class="monitor-grid">
        <div class="price-card">
          <span class="price-label">${priceLabel}</span>
          <div class="price-value">${formatPrice(price.latest.price)}</div>
          <div class="price-subtitle">${escapeHTML(price.currency)}/${escapeHTML(price.unit)} | ${formatDate(price.latest.date)}</div>
          <div class="change-grid">
            ${renderChangeCard("w/w", price.changes && price.changes.wow)}
            ${renderChangeCard("m/m", price.changes && price.changes.mom)}
            ${renderChangeCard("q/q", price.changes && price.changes.qoq)}
          </div>
        </div>
        <div class="sparkline-card">
          <div class="meta-row">
            <strong>Recent price trend</strong>
            <span>${price.history ? price.history.length : 0} observations</span>
          </div>
          ${renderSparkline(price.history || [], price.latest.price)}
        </div>
      </div>
    </section>
  `;
}

function renderChangeCard(label, change) {
  if (!change || change.absolute === null || change.absolute === undefined) {
    return `
      <div class="metric-card">
        <span class="price-label">${label}</span>
        <strong>N/A</strong>
        <small>comparison unavailable</small>
      </div>
    `;
  }

  const className = change.absolute >= 0 ? "positive" : "negative";
  const sign = change.absolute > 0 ? "+" : "";

  return `
    <div class="metric-card">
      <span class="price-label">${label}</span>
      <strong class="${className}">${sign}${formatPrice(change.absolute)} USD/t</strong>
      <small class="${className}">${sign}${change.percent}% vs ${change.comparisonDate || "prior period"}</small>
    </div>
  `;
}

function renderSparkline(history) {
  if (!history.length) {
    return renderEmpty("Price history unavailable.");
  }

  const width = 720;
  const height = 238;
  const margin = {
    top: 18,
    right: 22,
    bottom: 48,
    left: 78
  };
  const recent = history.slice(-45);
  const prices = recent.map((point) => point.price);
  const rawMin = Math.min(...prices);
  const rawMax = Math.max(...prices);
  const yPadding = Math.max((rawMax - rawMin) * 0.12, 100);
  const min = Math.floor((rawMin - yPadding) / 100) * 100;
  const max = Math.ceil((rawMax + yPadding) / 100) * 100;
  const range = max - min || 1;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const yTicks = Array.from({ length: 5 }, (_, index) => {
    const value = min + (range / 4) * index;
    return Math.round(value / 50) * 50;
  });
  const weeklyTicks = recent.filter((point, index) => index === 0 || index === recent.length - 1 || new Date(point.date).getDay() === 1);
  const points = recent.map((point, index) => {
    const x = margin.left + (index / Math.max(recent.length - 1, 1)) * plotWidth;
    const y = margin.top + plotHeight - ((point.price - min) / range) * plotHeight;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPoints = `${margin.left},${margin.top + plotHeight} ${points.join(" ")} ${margin.left + plotWidth},${margin.top + plotHeight}`;
  const xForIndex = (index) => margin.left + (index / Math.max(recent.length - 1, 1)) * plotWidth;
  const yForPrice = (price) => margin.top + plotHeight - ((price - min) / range) * plotHeight;

  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="LME nickel price chart with weekly date axis and price axis">
      ${yTicks
        .map((tick) => {
          const y = yForPrice(tick);
          return `
            <line class="axis-grid" x1="${margin.left}" y1="${y}" x2="${margin.left + plotWidth}" y2="${y}"></line>
            <text class="axis-tick y-tick" x="${margin.left - 10}" y="${y + 4}" text-anchor="end">${formatPrice(tick)}</text>
          `;
        })
        .join("")}
      ${weeklyTicks
        .map((tick) => {
          const index = recent.findIndex((point) => point.date === tick.date);
          const x = xForIndex(index);
          const isEdge = index === 0 || index === recent.length - 1;
          return `
            <line class="axis-tick-line" x1="${x}" y1="${margin.top + plotHeight}" x2="${x}" y2="${margin.top + plotHeight + 6}"></line>
            <text class="axis-tick x-tick ${isEdge ? "edge-tick" : ""}" x="${x}" y="${margin.top + plotHeight + 24}" text-anchor="middle">${formatAxisDate(tick.date)}</text>
          `;
        })
        .join("")}
      <line class="axis-line" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${margin.top + plotHeight}"></line>
      <line class="axis-line" x1="${margin.left}" y1="${margin.top + plotHeight}" x2="${margin.left + plotWidth}" y2="${margin.top + plotHeight}"></line>
      <text class="axis-title y-axis-title" x="18" y="${margin.top + plotHeight / 2}" text-anchor="middle" transform="rotate(-90 18 ${margin.top + plotHeight / 2})">LME nickel price, USD/t</text>
      <text class="axis-title x-axis-title" x="${margin.left + plotWidth / 2}" y="${height - 8}" text-anchor="middle">Date, weekly major ticks</text>
      <polygon class="sparkline-area" points="${areaPoints}"></polygon>
      <polyline class="sparkline-path" points="${points.join(" ")}"></polyline>
    </svg>
    <div class="meta-row">
      <span>Low ${formatPrice(rawMin)} USD/t</span>
      <span>High ${formatPrice(rawMax)} USD/t</span>
    </div>
  `;
}

function renderNewsSection(commodityKey, news) {
  const commodity = commodities[commodityKey];
  const categories = news && Array.isArray(news.categories) ? news.categories : [];

  if (!categories.length) {
    return `
      <section class="panel">
        <div class="section-heading">
          <h3>Daily ${commodity.name} Industry News</h3>
          ${statusBadge(news && news.status)}
        </div>
        ${renderEmpty("No news items matched the configured categories.")}
      </section>
    `;
  }

  return `
    <section class="panel">
      <div class="section-heading">
        <h3>Daily ${commodity.name} Industry News</h3>
        <div class="meta-row">
          ${statusBadge(news.status)}
          <span>Feed date ${formatDate(news.date)}</span>
        </div>
      </div>
      <div class="news-layout">
        ${categories.map((category, index) => renderCategory(category, index === 0)).join("")}
      </div>
    </section>
  `;
}

function renderCategory(category, open) {
  const items = Array.isArray(category.items) ? category.items : [];
  return `
    <article class="accordion ${open ? "open" : ""}">
      <button class="accordion-button" type="button" aria-expanded="${open}">
        ${escapeHTML(category.name)}
        <span>${items.length} articles</span>
      </button>
      <div class="accordion-body">
        ${items.length ? items.map(renderNewsCard).join("") : renderEmpty("No articles in this category.")}
      </div>
    </article>
  `;
}

function renderNewsCard(item) {
  const sentimentValue = String(item.sentiment || "Neutral");
  const sentiment = sentimentValue.toLowerCase();
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const url = safeURL(item.url);

  return `
    <article class="news-card">
      <div class="news-meta">
        <span>${escapeHTML(item.source || "Unknown source")}</span>
        <span>${formatDate(item.publishedAt)}</span>
      </div>
      <h4>${escapeHTML(item.headline || "Untitled market update")}</h4>
      <p>${escapeHTML(item.summary || "No summary available.")}</p>
      <div class="tag-row">
        <span class="sentiment ${escapeHTML(sentiment)}">${escapeHTML(sentimentValue)}</span>
        ${tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}
      </div>
      <a class="link-button" href="${url}" target="_blank" rel="noreferrer">Original URL</a>
    </article>
  `;
}

function bindAccordions(root) {
  root.querySelectorAll(".accordion-button").forEach((button) => {
    button.addEventListener("click", () => {
      const accordion = button.closest(".accordion");
      const isOpen = accordion.classList.toggle("open");
      button.setAttribute("aria-expanded", String(isOpen));
    });
  });
}

function syncMockBanner() {
  const hasMock = Object.values(state.statuses).some((status) => status === "mock");
  mockBanner.classList.toggle("is-hidden", !hasMock);
}

async function refreshCurrentRoute() {
  if (state.route === "dashboard") {
    renderDashboard();
    return;
  }
  await loadModuleData(state.route);
}

function init() {
  sessionDate.textContent = formatDate(new Date(), {
    weekday: "short"
  });

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => setRoute(button.dataset.route));
  });
  refreshButton.addEventListener("click", refreshCurrentRoute);

  renderDashboard();
}

init();
