from fastapi import FastAPI

from app.core.errors import install_exception_handlers
from app.core.logging import configure_logging
from app.modules.auth.router import router as auth_router
from app.modules.books.router import router as books_router
from app.modules.books.sync_router import router as sync_router
from app.modules.stats.router import router as stats_router


def create_app() -> FastAPI:
    configure_logging()
    app = FastAPI(title="BookHunter API", version="0.1.0")
    install_exception_handlers(app)

    @app.get("/health", tags=["system"])
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "bookhunter-api"}

    app.include_router(auth_router, prefix="/api/v1")
    app.include_router(books_router, prefix="/api/v1")
    app.include_router(sync_router, prefix="/api/v1")
    app.include_router(stats_router, prefix="/api/v1")
    return app


app = create_app()
