require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const METALS_API_KEY = process.env.METALS_API_KEY;
const METALS_PROVIDER_BASE_URL = process.env.METALS_PROVIDER_BASE_URL;
const METALS_PROVIDER_NICKEL_PATH = process.env.METALS_PROVIDER_NICKEL_PATH || "/nickel";
const METALS_PROVIDER_AUTH_HEADER = process.env.METALS_PROVIDER_AUTH_HEADER || "Authorization";
const METALS_PROVIDER_AUTH_SCHEME = process.env.METALS_PROVIDER_AUTH_SCHEME || "Bearer";
const METALS_PROVIDER_STATUS = process.env.METALS_PROVIDER_STATUS || "delayed";

app.use(express.json());
app.use(express.static(__dirname));

const commodityConfig = {
  nickel: {
    displayName: "Nickel",
    status: "mock",
    categories: [
      {
        name: "Upstream ore",
        keywords: [
          "nickel ore",
          "laterite nickel",
          "sulphide nickel",
          "Indonesia nickel ore",
          "Philippines nickel ore",
          "RKAB nickel",
          "nickel mine",
          "HPAL feed"
        ]
      },
      {
        name: "Intermediate products",
        keywords: [
          "MHP",
          "mixed hydroxide precipitate",
          "nickel matte",
          "high-grade nickel matte",
          "NiS",
          "nickel sulphate",
          "nickel sulfate",
          "MSP",
          "nickel intermediate"
        ]
      },
      {
        name: "Class 1 nickel",
        keywords: [
          "LME nickel",
          "nickel cathode",
          "nickel briquette",
          "nickel plate",
          "refined nickel",
          "class 1 nickel"
        ]
      },
      {
        name: "Class 2 nickel",
        keywords: [
          "NPI",
          "nickel pig iron",
          "ferronickel",
          "FeNi",
          "RKEF",
          "Indonesia NPI",
          "China NPI"
        ]
      },
      {
        name: "Downstream stainless steel",
        keywords: [
          "stainless steel",
          "300 series stainless",
          "stainless melt",
          "stainless crude steel",
          "Tsingshan stainless",
          "stainless demand"
        ]
      },
      {
        name: "Downstream battery sector",
        keywords: [
          "EV battery",
          "precursor",
          "cathode material",
          "NCM",
          "nickel-rich battery",
          "battery nickel",
          "ternary battery"
        ]
      }
    ]
  },
  chrome: {
    displayName: "Chrome",
    status: "mock",
    categories: [
      {
        name: "Chrome ore",
        keywords: [
          "chrome ore",
          "chromite",
          "South Africa chrome ore",
          "UG2",
          "Turkey chrome ore",
          "Zimbabwe chrome",
          "Oman chrome"
        ]
      },
      {
        name: "Ferrochrome",
        keywords: [
          "ferrochrome",
          "high-carbon ferrochrome",
          "HC FeCr",
          "charge chrome",
          "South Africa ferrochrome",
          "China ferrochrome",
          "Inner Mongolia ferrochrome"
        ]
      },
      {
        name: "Stainless demand linkage",
        keywords: [
          "stainless steel",
          "300 series",
          "200 series",
          "stainless production",
          "stainless demand"
        ]
      },
      {
        name: "Power and smelter operations",
        keywords: [
          "Eskom",
          "electricity tariff",
          "ferrochrome smelter",
          "smelter restart",
          "load shedding",
          "power cost",
          "electricity cost"
        ]
      }
    ]
  },
  molybdenum: {
    displayName: "Molybdenum",
    status: "mock",
    categories: [
      {
        name: "Molybdenum concentrate and mining",
        keywords: [
          "molybdenum concentrate",
          "moly concentrate",
          "molybdenum mine",
          "by-product molybdenum",
          "copper molybdenum mine",
          "China molybdenum mine",
          "Chile molybdenum",
          "Peru molybdenum"
        ]
      },
      {
        name: "Ferromolybdenum",
        keywords: [
          "ferromolybdenum",
          "FeMo",
          "moly oxide",
          "molybdenum oxide",
          "moly roasting"
        ]
      },
      {
        name: "Steel demand",
        keywords: [
          "stainless steel",
          "special steel",
          "alloy steel",
          "tool steel",
          "oil and gas steel",
          "wind power steel",
          "shipbuilding steel",
          "nuclear steel"
        ]
      }
    ]
  }
};

const bullishTerms = [
  "supply disruption",
  "production cut",
  "export ban",
  "higher demand",
  "restocking",
  "deficit",
  "low inventory",
  "smelter shutdown"
];

const bearishTerms = [
  "oversupply",
  "weak demand",
  "production increase",
  "inventory rise",
  "price fall",
  "destocking",
  "surplus"
];

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function toPercent(value) {
  return Number(value.toFixed(2));
}

function buildNickelHistory() {
  const today = new Date();
  const history = [];
  const basePrice = 15250;

  for (let i = 120; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);

    if (date.getDay() === 0 || date.getDay() === 6) {
      continue;
    }

    const trend = (120 - i) * 8;
    const cycle = Math.sin(i / 5) * 220 + Math.cos(i / 11) * 110;
    const eventPulse = i < 22 ? 180 : i > 70 && i < 83 ? -260 : 0;
    const price = Math.round((basePrice + trend + cycle + eventPulse) / 5) * 5;

    history.push({
      date: isoDate(date),
      price
    });
  }

  return history;
}

function nearestHistoryPoint(history, targetDate) {
  let best = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const point of history) {
    const distance = Math.abs(new Date(point.date) - targetDate);
    if (distance < bestDistance && new Date(point.date) <= new Date(history[history.length - 1].date)) {
      best = point;
      bestDistance = distance;
    }
  }

  return best;
}

function calculateChange(history, latest, daysBack) {
  if (!latest || !history.length) {
    return { absolute: null, percent: null };
  }

  const target = new Date(latest.date);
  target.setDate(target.getDate() - daysBack);

  const historical = nearestHistoryPoint(history, target);
  if (!historical || !historical.price) {
    return { absolute: null, percent: null };
  }

  const absolute = latest.price - historical.price;
  const percent = (absolute / historical.price) * 100;

  return {
    absolute: Number(absolute.toFixed(0)),
    percent: toPercent(percent),
    comparisonDate: historical.date
  };
}

function normalizeProviderHistory(providerPayload) {
  const rawHistory =
    providerPayload.history ||
    providerPayload.prices ||
    providerPayload.data ||
    providerPayload.results ||
    [];

  if (!Array.isArray(rawHistory)) {
    return [];
  }

  return rawHistory
    .map((point) => {
      const date = point.date || point.tradingDate || point.priceDate || point.timestamp;
      const price = point.price || point.value || point.close || point.settlement || point.last;

      return {
        date: date ? isoDate(new Date(date)) : null,
        price: Number(price)
      };
    })
    .filter((point) => point.date && Number.isFinite(point.price))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function normalizeNickelProviderPayload(providerPayload) {
  if (
    providerPayload &&
    providerPayload.latest &&
    Array.isArray(providerPayload.history) &&
    providerPayload.changes
  ) {
    return {
      ...providerPayload,
      commodity: "Nickel",
      status: providerPayload.status || METALS_PROVIDER_STATUS,
      source: providerPayload.source || "Licensed market-data provider"
    };
  }

  const history = normalizeProviderHistory(providerPayload);
  const latestPoint =
    providerPayload.latest ||
    providerPayload.current ||
    providerPayload.price ||
    history[history.length - 1];

  const latest = latestPoint && latestPoint.date && latestPoint.price
    ? {
        date: isoDate(new Date(latestPoint.date)),
        price: Number(latestPoint.price)
      }
    : history[history.length - 1];

  if (!latest || !history.length) {
    throw new Error("Provider payload does not include usable nickel price history.");
  }

  return {
    commodity: "Nickel",
    source: providerPayload.source || "Licensed market-data provider",
    status: providerPayload.status || METALS_PROVIDER_STATUS,
    currency: providerPayload.currency || "USD",
    unit: providerPayload.unit || "t",
    latest,
    history,
    changes: {
      wow: calculateChange(history, latest, 7),
      mom: calculateChange(history, latest, 30),
      qoq: calculateChange(history, latest, 90)
    }
  };
}

async function fetchLicensedNickelPrice() {
  if (!METALS_API_KEY || !METALS_PROVIDER_BASE_URL) {
    return null;
  }

  const url = new URL(METALS_PROVIDER_NICKEL_PATH, METALS_PROVIDER_BASE_URL);
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      [METALS_PROVIDER_AUTH_HEADER]: `${METALS_PROVIDER_AUTH_SCHEME} ${METALS_API_KEY}`.trim()
    }
  });

  if (!response.ok) {
    throw new Error(`Metals provider returned ${response.status}`);
  }

  const providerPayload = await response.json();
  return normalizeNickelProviderPayload(providerPayload);
}

function getMockNickelPricePayload() {
  const history = buildNickelHistory();
  const latest = history[history.length - 1];

  return {
    commodity: "Nickel",
    source: "Generated mock data - not official LME",
    status: "mock",
    currency: "USD",
    unit: "t",
    latest,
    history,
    changes: {
      wow: calculateChange(history, latest, 7),
      mom: calculateChange(history, latest, 30),
      qoq: calculateChange(history, latest, 90)
    }
  };
}

async function getNickelPricePayload() {
  try {
    const providerPayload = await fetchLicensedNickelPrice();
    if (providerPayload) {
      return providerPayload;
    }
  } catch (error) {
    console.warn("Licensed metals provider failed; falling back to mock nickel price.", error.message);
  }

  // TODO: For a specific LME/licensed distributor integration, replace or extend
  // fetchLicensedNickelPrice() with the provider's documented endpoint, auth
  // scheme, and exact response mapping. Keep all credentials server-side.
  return getMockNickelPricePayload();
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function headlineSimilarity(a, b) {
  const aWords = new Set(normalizeText(a).split(" ").filter(Boolean));
  const bWords = new Set(normalizeText(b).split(" ").filter(Boolean));
  if (!aWords.size || !bWords.size) return 0;

  const intersection = [...aWords].filter((word) => bWords.has(word)).length;
  const union = new Set([...aWords, ...bWords]).size;
  return intersection / union;
}

function dedupeArticles(articles) {
  const output = [];
  const urls = new Set();

  for (const article of articles) {
    const urlKey = normalizeText(article.url);
    const duplicateUrl = urlKey && urls.has(urlKey);
    const duplicateHeadline = output.some((existing) => headlineSimilarity(existing.headline, article.headline) > 0.82);

    if (duplicateUrl || duplicateHeadline) continue;
    if (urlKey) urls.add(urlKey);
    output.push(article);
  }

  return output;
}

function getSentiment(text) {
  const normalized = normalizeText(text);
  const bullish = bullishTerms.some((term) => normalized.includes(term));
  const bearish = bearishTerms.some((term) => normalized.includes(term));

  if (bullish && bearish) return "Mixed";
  if (bullish) return "Bullish";
  if (bearish) return "Bearish";
  return "Neutral";
}

function tagArticle(text, keywords) {
  const normalized = normalizeText(text);
  const keywordTags = keywords
    .filter((keyword) => normalized.includes(normalizeText(keyword)))
    .slice(0, 3)
    .map((keyword) => keyword.split(" ")[0].replace(/[^a-zA-Z0-9]/g, ""));

  return [...new Set(keywordTags.length ? keywordTags : ["market", "watch"])];
}

function daysAgo(days, hour = 8) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 30, 0, 0);
  return date.toISOString();
}

function createMockItem({ commodity, category, index, keyword, angle, sentimentHint }) {
  const headline = `${commodity} ${category}: ${angle}`;
  const summary = `${keyword} indicators remain in focus as analysts assess spot activity, trade flows, and near-term availability. ${sentimentHint}`;
  const text = `${headline} ${summary}`;

  return {
    headline,
    source: ["Market Desk", "Metals Bulletin Mock", "Commodity Wire", "Trade Monitor", "Industry Notes"][index % 5],
    publishedAt: daysAgo(index, 7 + index),
    summary,
    url: `https://example.com/${commodity.toLowerCase()}/${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index + 1}`,
    sentiment: getSentiment(text),
    tags: tagArticle(text, [keyword, category, commodity])
  };
}

function getMockNews(commodityKey) {
  const config = commodityConfig[commodityKey];
  const angleBank = [
    "spot liquidity stays selective while buyers test replacement cost",
    "inventory signals draw analyst attention across regional hubs",
    "export flows and freight timing shape the daily balance",
    "producers monitor margins as downstream orders move cautiously",
    "contract discussions point to a wider spread between prompt and forward demand"
  ];
  const sentimentHints = [
    "Restocking and low inventory reports give the market a firmer undertone.",
    "Weak demand and destocking keep procurement teams cautious.",
    "Participants describe balanced trade with no clear directional signal.",
    "Supply disruption risk is partly offset by inventory rise in nearby warehouses.",
    "Higher demand from selected consumers is being weighed against surplus concerns."
  ];

  return {
    commodity: commodityKey,
    date: isoDate(new Date()),
    status: "mock",
    categories: config.categories.map((category, categoryIndex) => {
      const items = Array.from({ length: 5 }, (_, index) =>
        createMockItem({
          commodity: config.displayName,
          category: category.name,
          index: index + categoryIndex,
          keyword: category.keywords[index % category.keywords.length],
          angle: angleBank[(index + categoryIndex) % angleBank.length],
          sentimentHint: sentimentHints[(index + categoryIndex) % sentimentHints.length]
        })
      );

      return {
        name: category.name,
        keywords: category.keywords,
        items
      };
    })
  };
}

async function fetchNewsApiArticles(commodityKey, category) {
  if (!NEWS_API_KEY) return [];

  const query = category.keywords.map((keyword) => `"${keyword}"`).join(" OR ");
  const params = new URLSearchParams({
    q: query,
    language: "en",
    sortBy: "publishedAt",
    pageSize: "20",
    apiKey: NEWS_API_KEY
  });

  const url = `https://newsapi.org/v2/everything?${params.toString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`NewsAPI returned ${response.status}`);
  }

  const data = await response.json();
  return (data.articles || []).map((article) => {
    const headline = article.title || "Untitled market update";
    const summary = article.description || article.content || "No summary available from source.";
    const text = `${headline} ${summary}`;

    return {
      headline,
      source: article.source && article.source.name ? article.source.name : "NewsAPI",
      publishedAt: article.publishedAt,
      summary,
      url: article.url,
      sentiment: getSentiment(text),
      tags: tagArticle(text, category.keywords)
    };
  });
}

async function getNewsPayload(commodityKey) {
  const config = commodityConfig[commodityKey];
  if (!config) return null;

  if (!NEWS_API_KEY) {
    return getMockNews(commodityKey);
  }

  try {
    const categories = [];

    for (const category of config.categories) {
      const liveArticles = await fetchNewsApiArticles(commodityKey, category);
      const items = dedupeArticles(liveArticles)
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
        .slice(0, 5);

      categories.push({
        name: category.name,
        keywords: category.keywords,
        items
      });
    }

    return {
      commodity: commodityKey,
      date: isoDate(new Date()),
      status: "delayed",
      categories
    };
  } catch (error) {
    console.warn(`NewsAPI failed for ${commodityKey}; falling back to mock data.`, error.message);
    return {
      ...getMockNews(commodityKey),
      status: "mock",
      warning: "NewsAPI request failed; returned mock data instead."
    };
  }

  // TODO: Add a GDELT implementation here as a free/open alternative. Keep the
  // same normalized category/items response so the frontend does not change.
}

app.get("/api/nickel/price", async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(await getNickelPricePayload());
});

app.get("/api/news", async (req, res) => {
  const commodity = normalizeText(req.query.commodity);
  const payload = await getNewsPayload(commodity);

  if (!payload) {
    return res.status(400).json({
      error: "Unsupported commodity",
      supported: Object.keys(commodityConfig)
    });
  }

  return res.json(payload);
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    date: new Date().toISOString(),
    newsMode: NEWS_API_KEY ? "NewsAPI" : "mock"
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Commodity Intelligence Dashboard running at http://localhost:${PORT}`);
});
