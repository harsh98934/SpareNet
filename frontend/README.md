# SpareLink Frontend

> **Find Nearby. Connect Instantly. Reduce Downtime.**

SpareLink is a location-based B2B industrial spare-parts discovery and sharing network. Factories, spare-parts dealers/suppliers, and repair shops register their facilities, manage inventory, search parts across nearby organizations, and send urgent part requests to minimize production downtime.

---

## Tech Stack

- **React 19** + **Vite 6** (JavaScript)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router** (`react-router`)
- **Axios** (REST API client with Bearer token & 401 handling)
- **Lucide React** (icons)
- **React Leaflet + Leaflet** (OpenStreetMap tiles & interactive facility map)
- **Recharts** (dashboard analytics charts)
- **React Toastify** (toast notifications)
- **read-excel-file** (in-browser `.xlsx` parsing alongside `.csv`)
- **ESLint**

---

## Getting Started

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run lint
npm run build
```

---

## Demo Logins (Mock Mode)

When `VITE_USE_MOCK=true` (the default), the app runs on a `localStorage`-persisted mock database (`src/mocks/mockDb.js`) seeded with 9 organizations across Pune industrial areas, 64 spare parts across all 9 categories and 3 visibility levels, requests in every status, notifications, and reported listings.

| Role | Email | Password |
| :--- | :--- | :--- |
| Factory | `factory@demo.com` | `Demo@123` |
| Spare Parts Dealer / Supplier | `dealer@demo.com` | `Demo@123` |
| Repair Shop | `repair@demo.com` | `Demo@123` |
| Platform Admin | `admin@demo.com` | `Demo@123` |

---

## Project Structure

```text
sparelink/
├── public/
│   ├── favicon.svg
│   └── templates/inventory-template.csv
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/        Button, Input, Select, Modal, ConfirmationModal, Pagination, LoadingSpinner, EmptyState, ErrorState, StatusBadge, SearchBar
│   │   ├── layout/        Navbar, Sidebar, PublicNavbar, Footer
│   │   ├── dashboard/     StatCard, CategoryChart, RequestActivityChart, QuickActions, RecentList
│   │   ├── inventory/     InventoryTable, InventoryForm, FileUpload, ImportPreviewTable
│   │   ├── discovery/     PartCard, PartDetails, FilterPanel
│   │   ├── map/           SupplierMap, SupplierCard, OrganizationCard
│   │   ├── requests/      RequestTable, RequestCard, RequestForm
│   │   └── notifications/ NotificationCard
│   ├── pages/
│   │   ├── public/        Landing, About, Login, Register, ForgotPassword, NotFound
│   │   ├── dashboard/     Dashboard
│   │   ├── inventory/     Inventory, AddPart, EditPart, UploadInventory
│   │   ├── discovery/     Discover, PartDetailsPage, SupplierMapPage
│   │   ├── requests/      Requests, CreateRequest, RequestDetails
│   │   ├── account/       Notifications, Profile
│   │   └── admin/         AdminDashboard, AdminOrganizations, AdminInventory, AdminRequests, AdminReports
│   ├── layouts/           PublicLayout, DashboardLayout, AdminLayout
│   ├── routes/            AppRoutes, ProtectedRoute, RoleRoute
│   ├── context/           AuthContext
│   ├── hooks/             useAuth, useFetch, useDebounce
│   ├── services/          apiClient, authService, inventoryService, partService, requestService, organizationService, notificationService, adminService
│   ├── mocks/             data/ (seed data), mockDb.js
│   ├── utils/             validators, formatters, distance, fileParser, leafletSetup
│   ├── constants/         roles, categories, urgency, requestStatus, routes
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

---

## Switching to the Spring Boot Backend API

All pages and components communicate exclusively through `src/services/*`. To connect to your Java Spring Boot backend without modifying any UI code:

1. Create `.env` (or update it) from `.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api
   VITE_USE_MOCK=false
   ```
2. Restart the Vite dev server (`npm run dev`).

### Expected REST API Endpoints

#### Auth (`authService.js`)
- `POST /api/auth/login` — `{ email, password }` → `{ token, user }`
- `POST /api/auth/register` — `{ name, contactPerson, email, phone, password, type, address, city, industrialArea, lat, lng }` → `{ token, user }`
- `POST /api/auth/forgot-password` — `{ email }` → `{ message }`
- `GET /api/auth/me` — Bearer token → `user`

#### Inventory (`inventoryService.js`)
- `GET /api/inventory` — query `{ search, category, sortBy, sortOrder, page, limit }` → `{ items, total, page, totalPages }`
- `GET /api/inventory/:id` — → `Part`
- `POST /api/inventory` — `multipart/form-data` → `Part`
- `PUT /api/inventory/:id` — JSON → `Part`
- `DELETE /api/inventory/:id` — → `{ success, id }`
- `POST /api/inventory/upload` — `multipart/form-data` (`file`) → `{ importedCount, failedCount, items }`

#### Discovery (`partService.js`)
- `GET /api/parts/discover` — query `{ search, category, orgType, location, maxDistance, availability, brand, minQty, minPrice, maxPrice, page, limit }` → `{ items, total, page, totalPages, brands, locations }`
- `GET /api/parts/:id` — → `Part` with `supplier` and `distanceKm`
- `POST /api/parts/:id/report` — `{ reason, details }` → `Report`

#### Organizations (`organizationService.js`)
- `GET /api/organizations` — query `{ type, search }` → `Organization[]`
- `GET /api/organizations/dashboard` — → `{ stats, recentAdded, recentUpdated, recentIncoming, recentOutgoing, nearbySuppliers, categoryDistribution, requestActivity }`
- `PUT /api/organizations/profile` — JSON → updated `Organization`

#### Requests (`requestService.js`)
- `GET /api/requests` — query `{ tab: 'incoming' | 'outgoing' }` → `Request[]`
- `GET /api/requests/:id` — → `Request` (with `history`)
- `POST /api/requests` — JSON → `Request`
- `PATCH /api/requests/:id/status` — `{ status, supplierResponse, alternativeSuggestion }` → `Request`

#### Notifications (`notificationService.js`)
- `GET /api/notifications` — query `{ filter: 'all' | 'unread' | 'read' }` → `{ items, unreadCount }`
- `PATCH /api/notifications/:id/read` — → `Notification`
- `PATCH /api/notifications/read-all` — → `{ success: true }`

#### Admin (`adminService.js`)
- `GET /api/admin/stats` — → platform stats object
- `GET /api/admin/organizations` — → `Organization[]`
- `PATCH /api/admin/organizations/:id/verification` — `{ status: 'VERIFIED' | 'REJECTED' }` → `Organization`
- `PATCH /api/admin/organizations/:id/active` — `{ isActive: boolean }` → `Organization`
- `GET /api/admin/inventory` — → `Part[]`
- `DELETE /api/admin/inventory/:id` — → `{ success, id }`
- `GET /api/admin/requests` — → `Request[]`
- `GET /api/admin/reports` — → `Report[]`
- `PATCH /api/admin/reports/:id` — `{ status: 'RESOLVED' | 'DISMISSED' }` → `Report`
