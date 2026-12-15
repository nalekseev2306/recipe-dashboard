from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.auth import hash_password
from app.db.database import SessionLocal
from app.db.queries import users as user_queries
from app.routers import auth, references, products, dishes, recipes, reports, search


@asynccontextmanager
async def lifespan(app: FastAPI):
    with SessionLocal() as db:
        if user_queries.get_by_email(db, settings.ADMIN_EMAIL) is None:
            user_queries.create_user(
                db,
                settings.ADMIN_EMAIL,
                hash_password(settings.ADMIN_PASSWORD),
                is_admin=True,
            )
            db.commit()
    yield


app = FastAPI(
    title=settings.APP_TITLE,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(references.router)
app.include_router(references.countries_router)
app.include_router(products.router)
app.include_router(dishes.router)
app.include_router(recipes.router)
app.include_router(reports.router)
app.include_router(search.router)
