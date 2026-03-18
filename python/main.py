from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db.database import create_db_and_tables
from routers import (
    clients, pets, visits, vaccinations, prescriptions,
    medicines, products, suppliers, invoices, insurance,
    purchases, settings, analytics, attachments, reports,
)

app = FastAPI(title="VetClinic Pro API", version="1.0.0", redirect_slashes=False)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(clients.router)
app.include_router(pets.router)
app.include_router(visits.router)
app.include_router(vaccinations.router)
app.include_router(prescriptions.router)
app.include_router(medicines.router)
app.include_router(products.router)
app.include_router(suppliers.router)
app.include_router(invoices.router)
app.include_router(insurance.router)
app.include_router(purchases.router)
app.include_router(settings.router)
app.include_router(analytics.router)
app.include_router(attachments.router)
app.include_router(reports.router)


@app.on_event("startup")
def on_startup():
    create_db_and_tables()


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
