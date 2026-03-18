# VetClinic Pro

A full-featured veterinary clinic management desktop application built with **Electron**, **Next.js**, and **Python FastAPI**. Designed for offline-first usage with a local SQLite database, VetClinic Pro provides everything a veterinary practice needs to manage clients, patients, medical records, inventory, billing, and reporting from a single interface.

![Dashboard Overview](ScreenShort/1.png)

---

## Features

### Dashboard
- At-a-glance KPIs: total revenue, invoice count, new clients, active pets, low stock alerts, and expiring items
- **4 analytics tabs**: Overview, Financial, Medical, and Inventory
- 22+ interactive charts including revenue trends, invoice status distribution, species breakdown, top clients by revenue, visit types, vaccination schedules, medicine usage, and stock levels
- Configurable date ranges (7D, 30D, 3M, 12M)

![Dashboard Charts](ScreenShort/2.png)

### Clients & Pets
- Full client directory with search by name, email, or phone
- Detailed client profiles with pet ownership history
- Add, edit, and manage pets with species, breed, weight, and medical history linked to their owner

![Clients & Pets](ScreenShort/3.png)

### Medical Records
- **Visits**: Record consultations with chief complaint, examination findings, diagnosis, treatment plan, and follow-up instructions. Each visit tracks the attending vet, visit type (checkup, vaccination, surgery, emergency, dental, grooming, lab work, follow-up), and weight at visit
- **Vaccinations**: Log vaccines with batch numbers, dosages, and automatic next-due-date tracking. Overdue vaccinations are visually flagged
- **Prescriptions**: Create multi-item prescriptions linked to visits. Dispensing automatically deducts medicine stock
- **Dewormings**: Track deworming treatments with product, dosage, and scheduling

![Medical Records](ScreenShort/4.png)

### Medicines
- Complete medicine inventory with categories (antibiotic, anti-inflammatory, vaccine, parasiticide, etc.)
- Batch tracking with expiry dates
- Stock level monitoring with low-stock threshold alerts
- Search and filter by name or category

![Medicines](ScreenShort/5.png)

### Accessories & Products
- Manage retail products: food, grooming supplies, collars, toys, supplements, dental products
- Stock tracking with min-threshold alerts
- Category-based filtering and search

![Accessories & Products](ScreenShort/6.png)

### Billing & Invoices
- Create itemized invoices linking services, medicines, and products
- Automatic tax calculation and discount support
- Payment tracking with multiple payment methods (cash, card, bank transfer, online)
- Invoice status management: paid, unpaid, partially paid, overdue
- PDF invoice generation and download

![Billing & Invoices](ScreenShort/7.png)

### Insurance Claims
- Submit and track insurance claims linked to clients and visits
- Support for major pet insurance providers
- Status tracking: submitted, under review, approved, partially approved, denied, reimbursed
- Claimed vs. approved amount tracking with resolution dates

![Insurance Claims](ScreenShort/8.png)

### Suppliers
- Manage supplier directory with contact details
- Link suppliers to medicines and products
- Track purchase orders and supply chain

### Reports
- **Revenue Report**: Total revenue, invoice count, average invoice value, outstanding balance, and monthly breakdown with collection tracking
- **Client Report**: Per-client summary with pet count, visit count, total spending, and last visit date
- **Inventory Report**: Combined medicine and product stock overview with current value and stock status
- **Medical Report**: Visit breakdown by type, vaccination counts, surgery counts, prescription totals, and most common diagnoses
- Export all reports as **PDF** or **CSV**
- Configurable date range filtering

![Reports](ScreenShort/9.png)

### Settings
- Clinic profile: name, address, phone, email
- Financial settings: currency symbol, tax rate
- Multi-provider AI configuration panel

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Electron 28 |
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Styling | Tailwind CSS, shadcn/ui (Radix UI primitives) |
| Charts | Recharts |
| Backend API | Python FastAPI |
| Database | SQLite (via SQLModel / SQLAlchemy) |
| PDF Generation | ReportLab |
| IPC | Electron IPC (production) / Direct HTTP (development) |

---

## Project Structure

```
vetclinic-pro/
├── electron/              # Electron main process & IPC handlers
│   └── ipc/
├── python/                # FastAPI backend
│   ├── db/                # Database engine & session management
│   ├── models/            # SQLModel data models (17 models)
│   ├── routers/           # API route handlers (15 routers)
│   ├── services/          # PDF generation service
│   ├── main.py            # FastAPI app entry point
│   └── seed.py            # Mock data seeder
├── renderer/              # Next.js frontend
│   ├── app/               # App Router pages (11 pages)
│   ├── components/
│   │   ├── charts/        # Recharts wrapper components (7 chart types)
│   │   ├── dashboard/     # Dashboard tab components
│   │   ├── layout/        # Shell, sidebar, breadcrumbs
│   │   ├── medical/       # Visit, prescription, vaccination forms
│   │   ├── ui/            # shadcn/ui component library
│   │   └── .../           # Module-specific components
│   ├── hooks/             # Custom React hooks
│   └── lib/               # Utilities & helpers
├── scripts/               # Dev startup scripts
├── shared/                # Shared types & constants
├── ScreenShort/           # Application screenshots
└── package.json           # Root package with dev scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **Python** 3.10+
- **pip** (Python package manager)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/imtiaz142/SaaS-Product-Vetclinic-Pro.git
   cd SaaS-Product-Vetclinic-Pro
   ```

2. **Install frontend dependencies**
   ```bash
   cd renderer
   npm install
   cd ..
   ```

3. **Install backend dependencies**
   ```bash
   cd python
   pip install fastapi uvicorn sqlmodel sqlalchemy reportlab
   cd ..
   ```

4. **Seed the database** (optional — populates mock data)
   ```bash
   cd python
   python seed.py
   cd ..
   ```

### Running in Development

Start the backend and frontend separately:

```bash
# Terminal 1 — Start the API server
cd python
uvicorn main:app --reload --port 8787

# Terminal 2 — Start the Next.js dev server
cd renderer
npm run dev
```

Then open **http://localhost:3000** in your browser.

### Running as Desktop App

```bash
# Build the renderer first
cd renderer && npm run build && cd ..

# Launch Electron
npm run dev:electron
```

---

## API Overview

The backend exposes a RESTful API at `http://localhost:8787/api` with the following endpoint groups:

| Endpoint Group | Description |
|---------------|-------------|
| `/api/clients` | Client CRUD with search |
| `/api/pets` | Pet CRUD linked to clients |
| `/api/visits` | Visit records with filters by date, type, and search |
| `/api/vaccinations` | Vaccination & deworming management |
| `/api/prescriptions` | Prescriptions with auto stock deduction |
| `/api/medicines` | Medicine inventory & batch tracking |
| `/api/products` | Product/accessory inventory |
| `/api/invoices` | Invoice creation, payments, status management |
| `/api/insurance` | Insurance claim submission & tracking |
| `/api/suppliers` | Supplier directory |
| `/api/analytics` | 22+ chart data endpoints for the dashboard |
| `/api/reports` | JSON data, PDF, and CSV report generation |
| `/api/settings` | Clinic configuration |
| `/api/attachments` | File uploads for visit records |
| `/api/purchases` | Purchase order tracking |

---

## License


This project is open source and available under the [MIT License](LICENSE).  
Copyright © 2026 Imtiaz Ali.