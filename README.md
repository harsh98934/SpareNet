# SpareLink

**Find Nearby. Connect Instantly.**

SpareLink is an industrial B2B spare-parts discovery, inventory management, and request-fulfillment platform built for **Factories**, **Dealers / Suppliers**, and **Repair Shops**. It connects nearby industrial facilities using geographic distance calculations so teams can locate critical spare parts fast and minimize machine downtime.

---

## Key Features

- **Location-Based Supplier & Network Map**
  - Interactive Leaflet + OpenStreetMap map with Haversine distance calculation (`app/utils/distance.py`) from the authenticated organization's saved coordinates.
  - Expandable search radius (`10 km`, `25 km`, `50 km` default, `100 km`, `250 km`, `500 km`) with organization type and search filters.
  - Smart address geocoding via OpenStreetMap Nominatim (`frontend/src/utils/geocoding.js`) with city/state validation and manual map-pin selection.
- **Spare-Parts Discovery & Inventory Management**
  - Search and filter public/network-visible parts across nearby organizations.
  - Full CRUD for organization inventory, image uploads (multipart form-data), and bulk Excel/CSV import (`openpyxl` / `read-excel-file`).
  - Automatic availability computation (`AVAILABLE`, `LOW_STOCK`, `OUT_OF_STOCK`) based on available stock (`quantity - reserved_quantity`).
- **Part Request Lifecycle & Stock Reservations**
  - End-to-end request workflow: `PENDING` → `ACCEPTED` → `RESERVED` → `IN_PROGRESS` → `FULFILLED` (plus `REJECTED` and `CANCELLED`).
  - Active vs. History views (`Incoming` / `Outgoing`) so rejected, cancelled, and fulfilled requests remain auditable without cluttering active queues.
  - Atomic stock reservation on `RESERVED`, automatic stock release on `CANCELLED`, and permanent deduction on `FULFILLED`.
- **In-App Notifications & Admin Console**
  - Real-time unread notification badge synchronized across the navbar and notifications page, with mark-one and mark-all-read support.
  - Admin portal for organization verification, account activation, catalog moderation, request monitoring, and reported-listing resolution.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, React Router 7, Tailwind CSS 4, Axios, Leaflet / React-Leaflet, Recharts, Lucide Icons |
| **Backend** | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, PyJWT, bcrypt, psycopg2 |
| **Database** | PostgreSQL (Supabase) |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## Project Structure

```text
SpareNet/
├── backend/
│   ├── alembic/                # Database migrations
│   ├── app/
│   │   ├── core/               # Config, security (JWT/bcrypt), auth dependencies
│   │   ├── db/                 # SQLAlchemy engine & session
│   │   ├── models/             # ORM models (Organization, Part, PartRequest, Notification, Report)
│   │   ├── routers/            # FastAPI route handlers (/api/*)
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── services/           # Business logic
│   │   ├── utils/              # Haversine distance, enums, file parser, image URL resolver
│   │   └── main.py             # FastAPI app & CORS middleware
│   ├── scripts/                # Seed and demo password sync scripts
│   ├── tests/                  # Backend regression test suite
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # UI, layout, map, inventory, discovery, request components
│   │   ├── constants/          # Routes, roles, categories, request statuses, urgency levels
│   │   ├── context/            # AuthContext & NotificationContext
│   │   ├── hooks/              # useAuth, useFetch, useDebounce, useNotifications
│   │   ├── layouts/            # PublicLayout, DashboardLayout, AdminLayout
│   │   ├── pages/              # Public, Dashboard, Discovery, Inventory, Requests, Account, Admin
│   │   ├── routes/             # AppRoutes, ProtectedRoute, RoleRoute
│   │   ├── services/           # Axios API client & domain services
│   │   └── utils/              # Geocoding, formatters, validators, Leaflet setup
│   ├── tests/                  # Frontend unit tests (node --test)
│   ├── .env.example
│   ├── package.json
│   └── vercel.json             # SPA rewrite rules for Vercel
└── .gitignore
```

---

## Local Development Setup

### Prerequisites
- Python 3.12+
- Node.js 20+
- PostgreSQL database (or Supabase PostgreSQL connection string)

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **macOS/Linux:** `source .venv/bin/activate`

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Update `backend/.env` with your PostgreSQL `DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_SECRET_KEY`, and `CORS_ORIGINS`.

Run migrations and start the API server:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 8080
```

Health check: `GET http://localhost:8080/api/health` → `{"status": "ok"}`.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Ensure `frontend/.env` points to your backend API (e.g. `VITE_API_BASE_URL=http://localhost:8080/api` and `VITE_USE_MOCK=false` for live API mode).

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Running Tests & Checks

### Backend Regression Suite

Run from `backend/` with the virtual environment active:

```bash
python tests/test_cors.py
python tests/test_image_urls.py
python tests/test_inventory_reservations.py
python tests/test_request_visibility.py
python tests/test_distances_and_map.py
python tests/test_notifications.py
python tests/test_request_two_orgs.py
python tests/test_add_part_multipart.py
```

### Frontend Unit Tests, Lint & Build

Run from `frontend/`:

```bash
node --test tests/geocoding.test.mjs
npm run lint
npm run build
```

---

## Deployment Notes

- **Backend (Render)**: Deploy `backend/` with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `CORS_ORIGINS` to include your deployed Vercel frontend URL and `http://localhost:5173` for local development.
- **Frontend (Vercel)**: Set the Vercel project root directory to `frontend`. `frontend/vercel.json` includes the SPA rewrite rule (`/(.*)` → `/index.html`) so direct navigation and browser refreshes on nested routes work properly.
