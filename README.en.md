# PlateLog

**Türkçe:** [README.md](README.md)

![PlateLog showcase](https://github.com/user-attachments/assets/6c242475-983d-4d2a-b5c9-63f5392385b5)

**A privacy-first web & PWA app that combines workout tracking, smart plate math, nutrition, and weight tracking under one roof — runs in your browser with zero setup, or self-hosted.**

> *Plate* means both a **weight plate** and a **dinner plate** — PlateLog brings these two worlds together with no ads, no accounts, and entirely your own data.

> [!TIP]
> ### Try it instantly in your browser (No setup · Free · No account)
> **[Open the live PlateLog demo →](https://erdem-aksu.github.io/platelog/)**
>
> - On first launch you can explore it right away with sample routines, workout history, weight trends, and meal data.
> - If you like it, tap **"Temiz Başla"** ("Start clean") to use it directly in your browser (IndexedDB) without setting up a server, and install it on your phone as a **full-screen PWA**.
> - Anytime you can download a **JSON backup** and move to your own Docker server in one tap.

> [!NOTE]
> The app UI is available in Turkish and English: the first launch follows your browser language, and you can change it on the Profile page. Built-in exercise instructions and food data are still in Turkish.

## 📸 Screenshots

| Routines | Heatmap | Workout | Plates |
|:---:|:---:|:---:|:---:|
| ![Routines](https://github.com/user-attachments/assets/f3b818a5-bd4a-42a7-9ca8-412a6fb4bba5) | ![Heatmap](https://github.com/user-attachments/assets/c0a68434-f390-44be-b97a-802782c81f0c) | ![Active workout](https://github.com/user-attachments/assets/0adb5bb6-562a-4f91-92c8-b9f7e09ac173) | ![Plate calculator](https://github.com/user-attachments/assets/e186354f-4430-4b2c-b55b-c2f4f5a228ad) |
| **Nutrition** | **Weight tracking** | **History** | **Profile** |
| ![Nutrition](https://github.com/user-attachments/assets/9092eedd-4ef3-4133-81fa-cc1dc6357511) | ![Weight tracking](https://github.com/user-attachments/assets/537652e8-dc3b-4fe4-8818-22629aeb874c) | ![History](https://github.com/user-attachments/assets/580a56cf-3c0c-4399-954e-085451325ff0) | ![Profile](https://github.com/user-attachments/assets/361b7bf2-f3f2-454a-8852-b30b505b5e99) |

## Featured Features

### Workout & Routine Management
- **~450 Standard Exercises (with Turkish instructions):** Filter by muscle group and equipment, create your own exercises, and attach images/videos to every exercise.
- **Routine Version History:** Restore previous versions and view exercise/set-level differences against the current routine.
- **Smooth Workout Screen:** See your previous sets instantly, superset support, automatic rest timer, screen wake lock (`WakeLock`), and draft recovery.
- **Vector Muscle Heatmap:** Front/back body SVG muscle-density view for routines, completed workouts, and the last 7/30 days of volume.

### Zero-Setup Plate Engine & Fixed Stations
- **Per-Profile Equipment Inventory:** Define your plates (with wide/narrow bore compatibility), bars, and **fixed stations** that stay set up 24/7.
- **Minimum Plate-Swap Algorithm:** Using bounded dynamic programming, it computes the target weight with the fewest moves — starting from your existing fixed station and using only **spare plates**.

### Progressive Overload Audit & Statistics
- **Automatic `KİLO ARTIR` ("add weight") suggestion:** Detects exercises that hit their rep ceiling and recommends the next reachable weight based on your actual plate combinations; apply it to the routine in one tap.
- **Exercise & Profile Charts:** Estimated 1RM (`e1RM`), session volume, personal records (PRs), weekly streaks, and a workout calendar.

### Nutrition, Recipes & Weight Tracking
- **196 Built-in Turkish Foods:** Frequently consumed foods, portion units, and fast search.
- **Open Food Facts (TR) & Camera Barcode Scanning:** Save packaged products to your local library instantly by scanning a barcode or searching.
- **Recipe Builder & Water Tracking:** Automatic per-100g / per-portion macro calculation from multi-ingredient recipes, daily hydration tracking, copy meals from the previous day.
- **7-Day Moving Average Weight Trend:** A trend line that smooths daily fluctuations, weekly change rate, goal-date estimation, and weekly calorie–weight correlation.
- **Calorie Expenditure Estimation:** BMR is augmented with your non-exercise daily activity level; with at least 21 nutrition days in 28 days and 4 weigh-ins spread over 21 days it calibrates against your weight trend. Logged workouts and activities are calculated separately.

### Built-in AI / MCP Server *(Self-Hosted)*
- With the built-in **Streamable HTTP MCP** endpoint (`/api/mcp`) inside Next.js, AI assistants (Claude, Cursor, Antigravity, etc.) can read and update routines, workout history, the exercise library, profiles, weight, and nutrition logs through **41 tools**. The MCP server only runs in self-hosted mode; browser mode is unaffected.

### Multi-Profile, Themes & Data Portability
- Unlimited local profiles (each profile has its own routines, equipment inventory, nutrition goals, and light/dark theme).
- One-tap full **JSON Backup Download / Restore** (100% compatible between Browser Mode ↔ Self-Hosted).
- Automatic daily SQLite backups in self-hosted mode via live `VACUUM INTO` (30-day retention).

---

## Two Run Modes

| Feature | Browser Mode (GitHub Pages) | Self-Hosted (Docker / Node) |
| :--- | :---: | :---: |
| No installation required | Yes | Server / PC required |
| Data storage | In-browser IndexedDB | Local SQLite (`data/gym.db`) |
| Mobile PWA & camera barcode | Yes (HTTPS ready) | With HTTPS / reverse proxy |
| Open Food Facts (TR) search | Yes | Yes |
| JSON backup download / restore | Yes | Yes |
| Multi-device sync | Via manual JSON | Yes |
| Built-in MCP server (`/api/mcp`) | — | Yes |

---

## Quick Start

### 1. Self-Hosted (Docker Compose — Recommended)

```bash
git clone https://github.com/erdem-aksu/PlateLog.git
cd PlateLog
cp .env.example .env
mkdir -p data
docker compose up -d --build
```

The app opens at `http://localhost:3000` by default (or your domain in `.env`). The database and backups are persisted in the `./data` folder.

### 2. Local Run (Node.js 22.5+ / 24)

No external database server or native compilation required — it uses the built-in Node.js `node:sqlite` module:

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run start
```

### 3. Static Export (Browser Mode / GitHub Pages)

To host on your own GitHub Pages site or produce a static build:

```bash
npm run build:pages
```

Output is generated in the `out/` folder. The `.github/workflows/pages.yml` workflow in this repo automatically publishes to GitHub Pages when a version tag (`vX.Y.Z`) is pushed.

To try browser mode locally (builds and serves `out/` with `npx serve` at http://localhost:4173):

```bash
npm run preview:pages
```

---

## Security & Authentication

> [!WARNING]
> PlateLog has **no built-in authentication** by default. All `/api/*` endpoints are open, including backup/restore and deletion. Only run the app on a local network you trust; **if you expose it to the internet, you must add authentication.**

You have two options:

1. **Basic Auth via reverse proxy (recommended):** Put the app behind a proxy such as Traefik / Caddy / Nginx and enable Basic Auth (or SSO) on the proxy. If you use a proxy, remove the `ports` section in `docker-compose.yml` or restrict it to `127.0.0.1:3000:3000`.
2. **In-app Basic Auth (optional):** Add the following to your `.env` file; when defined, every page and API request requires a username/password:

   ```env
   PLATELOG_BASIC_AUTH_USER=username
   PLATELOG_BASIC_AUTH_PASSWORD=a-strong-password
   ```

   `/api/mcp` is protected by its own Bearer token when `PLATELOG_MCP_TOKEN` is defined and is exempt from Basic Auth. Use Basic Auth only behind HTTPS, otherwise the password travels in plaintext.

Other protections: uploaded images pass content (magic bytes) checks and have a total upload quota (`PLATELOG_UPLOADS_MAX_MB`, default 500). In production, server errors are returned to clients without details.

---

## MCP Integration (For AI Assistants)

You can connect a server running in self-hosted mode to any MCP-capable AI client:

```json
{
  "mcpServers": {
    "platelog": {
      "url": "http://localhost:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer <PLATELOG_MCP_TOKEN>"
      }
    }
  }
}
```

> When you define the `PLATELOG_MCP_TOKEN` environment variable, the `/api/mcp` endpoint requires Bearer token verification (when left empty it is directly reachable on a local network).

**Provided MCP Tools (41):**
- **Routines & Workout History:** `list_routines`, `get_routine`, `create_routine`, `update_routine`, `update_routine_exercise`, `delete_routine`, `reorder_routines`, `get_recent_workouts`, `audit_progression`
- **Exercise Library:** `search_exercises`, `create_exercise`, `update_exercise`, `update_exercise_instructions`, `delete_custom_exercise`
- **Profiles & Gyms/Equipment:** `list_profiles`, `create_profile`, `update_profile`, `list_gyms`, `create_gym`, `update_gym`
- **Weight & Nutrition:** `get_weight_history`, `log_weight`, `delete_body_measurement`, `search_foods`, `search_external_foods`, `import_external_food`, `create_custom_food`, `update_food`, `archive_or_delete_food`, `save_recipe`, `get_daily_nutrition`, `log_food_entry`, `update_food_entry`, `delete_food_entry`, `copy_nutrition_day`, `get_daily_activity_logs`, `log_hydration`, `delete_hydration_entry`, `log_calorie_burn`, `delete_calorie_burn_entry`, `get_nutrition_summary`

Write tools explicitly require a profile selection (`profile_id`); destructive operations such as deletion/archiving and day copying require an additional `confirm: true`. `update_routine_exercise` only changes the submitted exercise/set fields and preserves everything else. Exercise media can be assigned by URL via MCP; local file uploads are done through the app UI. The AI can read workout history but cannot create or modify workout records. `search_external_foods` sends the query to Open Food Facts.

### Optional OAuth 2.1

OAuth is only enabled on the self-hosted MCP server; the static browser mode/GitHub Pages does not use it. Define a fixed, externally visible HTTPS origin in `.env` and restart:

```env
PLATELOG_OAUTH_ISSUER=https://platelog.example.com
```

The issuer is not derived from `Host` headers. When OAuth is enabled, `/api/mcp` requires a valid OAuth access token or `PLATELOG_MCP_TOKEN` if configured. Consent grants access to all MCP tools; there is no per-tool OAuth scope.

> **Important:** OAuth endpoints (`/authorize`, `/register`, `/token`, `/revoke`, and `/.well-known/...`) are exempt from in-app Basic Auth. There is no app account/session for the consent page. In an internet-facing installation, restrict `/authorize` GET and POST requests on your reverse proxy or WAF to fixed IP addresses you trust only; block all other access. Verify proxy/WAF rules before exposing the endpoints required for OAuth client registration. `/register` performs dynamic client registration; the app applies rate limits and a total registration cap. Use HTTPS.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Styling & Icons:** Tailwind CSS v4 & Lucide Icons
- **Data Layer:** Node.js 24 `node:sqlite` (Self-Hosted) / IndexedDB (Browser Mode)
- **AI Integration:** `@modelcontextprotocol/sdk` (Streamable HTTP) + Zod
- **Offline & Mobile:** PWA Manifest, Service Worker, `WakeLock`, Barcode Scanner

---

## Project Note & License

This project was developed for personal needs and open-sourced for others who may find it useful. **Active issue or PR tracking is not provided**; fork it and freely customize it for your own needs.

Licensed under the [MIT License](LICENSE).
