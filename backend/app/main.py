import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import time
from fastapi import Request

from .config import settings
from .database_setup import initialize_database
from .routes.servers import router as server_router
from .routes.auth import router as auth_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="Minni-PC Server Hosting API",
    version="0.1.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(server_router)
app.include_router(auth_router)


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
    }

@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.perf_counter()
    client_host = (
        request.client.host
        if request.client
        else "unknown"
    )

    logger.info(
        "Request started method=%s path=%s client=%s",
        request.method,
        request.url.path,
        client_host,
    )

    try:
        response = await call_next(request)
    except Exception:
        elapsed = time.perf_counter() - start_time

        logger.exception(
            "Request failed method=%s path=%s elapsed=%.3fs",
            request.method,
            request.url.path,
            elapsed,
        )

        raise

    elapsed = time.perf_counter() - start_time

    logger.info(
        "Request completed method=%s path=%s status=%s elapsed=%.3fs",
        request.method,
        request.url.path,
        response.status_code,
        elapsed,
    )

    return response
