FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN useradd --create-home appuser
COPY pyproject.toml ./
RUN pip install --no-cache-dir --index-url https://pypi.org/simple -e .
COPY app ./app
COPY alembic.ini ./alembic.ini
COPY alembic ./alembic
COPY scripts ./scripts
RUN chmod +x ./scripts/entrypoint.sh
USER appuser

EXPOSE 8000
CMD ["./scripts/entrypoint.sh"]
