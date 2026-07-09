# Commodity Intelligence Dashboard

A responsive single-page commodity market monitor for nickel, chrome, and molybdenum analysts. The app uses vanilla HTML, CSS, and JavaScript on the frontend, plus a small Node.js and Express API proxy so API keys remain server-side.

## Run Locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

## Publish as a Public Website

Because this project includes an Express API proxy, deploy it as a Node web service rather than as a frontend-only static site.

### Recommended: Render

1. Create a GitHub repository and push these files.
2. In Render, create a new Blueprint or Web Service from the repository.
3. If using the included `render.yaml`, Render can read the build and start settings automatically.
4. Add environment variables in the Render dashboard:
   - `NEWS_API_KEY`, optional
   - `METALS_API_KEY`, optional placeholder for a future metals provider
5. Deploy the service.
6. Share the generated Render URL, for example `https://commodity-intelligence-dashboard.onrender.com`.

Build command:

```bash
npm install
```

Start command:

```bash
npm start
```

Health check path:

```bash
/api/health
```

### Other Node Hosts

The app can also run on Railway, Fly.io, Heroku-compatible hosts, or any VPS that supports Node.js 18+. Use:

```bash
npm install
npm start
```

The host must provide a `PORT` environment variable or allow the default port `3000`.

### Static Hosting Caveat

You can upload `index.html`, `styles.css`, and `app.js` to a static host, and the frontend will still show local mock fallback data if API calls fail. However, the Express endpoints will not exist, API keys cannot be protected, and live NewsAPI integration will not work. For a shareable production-style dashboard, use Node hosting.

## API Keys

Copy `.env.example` to `.env` and add keys as needed:

```bash
cp .env.example .env
```

`NEWS_API_KEY` enables NewsAPI-backed news requests from `server.js`. If it is missing, the API returns mock data.

`METALS_API_KEY` is a placeholder for a licensed metals or LME data provider. It is not used by the mock implementation.

Never place API keys in `app.js` or any frontend file. Browser-only API integrations are not recommended because credentials would be exposed to users.

## Endpoints

`GET /api/nickel/price`

Returns generated mock nickel price data with current price, recent history, and w/w, m/m, q/q changes. This data is not official LME data and should be replaced before analytical use. The change logic compares the latest price with the nearest available trading day around 7, 30, and 90 calendar days before the latest date.

`GET /api/news?commodity=nickel`

Returns nickel news grouped into upstream ore, intermediate products, Class 1 nickel, Class 2 nickel, downstream stainless steel, and downstream battery sector.

`GET /api/news?commodity=chrome`

Returns chrome news grouped into chrome ore, ferrochrome, stainless demand linkage, and power and smelter operations.

`GET /api/news?commodity=molybdenum`

Returns molybdenum news grouped into molybdenum concentrate and mining, ferromolybdenum, and steel demand.

All endpoints work in mock mode without API keys. If `NEWS_API_KEY` exists, the news endpoint attempts NewsAPI first and falls back to mock data on failure.

## Replacing Mock LME Nickel Data

Official LME data usually requires licensed access. The LME website shows day-delayed nickel data publicly, while live prices require LMElive or an approved/licensed data route. To replace the mock data:

1. Add the provider key to `.env`, for example `METALS_API_KEY=...`.
2. Add the provider URL settings:

```bash
METALS_API_KEY=your_provider_key
METALS_PROVIDER_BASE_URL=https://provider.example.com/api/
METALS_PROVIDER_NICKEL_PATH=/nickel
METALS_PROVIDER_AUTH_HEADER=Authorization
METALS_PROVIDER_AUTH_SCHEME=Bearer
METALS_PROVIDER_STATUS=delayed
```

3. Confirm the provider returns JSON. The built-in adapter supports either the dashboard's native shape:

```json
{
  "commodity": "Nickel",
  "source": "Licensed provider",
  "status": "delayed",
  "currency": "USD",
  "unit": "t",
  "latest": {
    "date": "2026-07-09",
    "price": 16424
  },
  "history": [
    {
      "date": "2026-07-09",
      "price": 16424
    }
  ],
  "changes": {
    "wow": { "absolute": 0, "percent": 0 },
    "mom": { "absolute": 0, "percent": 0 },
    "qoq": { "absolute": 0, "percent": 0 }
  }
}
```

Or a common provider shape where history is in `history`, `prices`, `data`, or `results`, and price fields are named `price`, `value`, `close`, `settlement`, or `last`.

4. If your licensed provider uses different field names, edit `normalizeProviderHistory()` and `normalizeNickelProviderPayload()` in `server.js`.
5. Keep the price-change calculation on the backend so the browser receives ready-to-render values.
6. Return `status: "live"` or `status: "delayed"` based on the provider license and data timing.

In Render, add the same variables under **Environment**. Do not put provider keys in `app.js`, `index.html`, or any browser file.

## Nickel Price Auto-Refresh

The Nickel module automatically checks `/api/nickel/price` every 5 minutes while the Nickel module is open. If a real provider is connected and a newly confirmed LME price appears in the endpoint response, the chart updates without a page reload.

This is polling, not a true exchange stream. For immediate tick-by-tick updates, use a licensed streaming provider or LMElive-style integration and adapt the backend to receive provider updates securely.

## Adding More Commodities

1. Add the commodity to `commodityConfig` in `server.js`.
2. Define news categories and keywords.
3. Add a matching entry in `commodities` in `app.js`.
4. Add a tab button in `index.html`.
5. Create any commodity-specific price or inventory endpoint needed by the module.

## News Logic

The backend is structured to support multiple news sources:

- NewsAPI is used when `NEWS_API_KEY` exists.
- Mock news is used by default.
- A TODO in `server.js` marks where GDELT can be added later as a free/open alternative.

Articles are deduplicated by URL and headline similarity, sorted by published date descending, limited to 5 articles per category, tagged by keyword matches, and assigned simple rule-based sentiment.

## Known Limitations

- News quality depends on the API source.
- Free APIs may have delay, limited source coverage, and request limits.
- Official LME data may require licensed access.
- Browser-only implementation is not recommended because API keys would be exposed.
- Mock data is realistic enough for UI testing but should not be used for trading or procurement decisions.
