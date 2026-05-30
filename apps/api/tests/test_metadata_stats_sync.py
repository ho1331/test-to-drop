import httpx
import pytest

from app.modules.books.metadata import (
    BookMetadata,
    MetadataFetchError,
    canonicalize_book_url,
    enrich_from_open_library,
    extract_book_metadata,
    fetch_error_message,
    fetch_metadata_html,
    is_safe_metadata_url,
    title_from_url_slug,
)


def test_extract_book_metadata_prefers_open_graph_and_json_ld():
    html = """
    <html><head>
      <meta property="og:title" content="The Pragmatic Programmer" />
      <meta property="og:image" content="https://example.com/cover.jpg" />
      <meta name="description" content="Classic software craftsmanship book" />
      <script type="application/ld+json">
        {"@type":"Book","author":{"name":"Andrew Hunt"}}
      </script>
    </head></html>
    """

    metadata = extract_book_metadata(html, "https://example.com/book")

    assert metadata.title == "The Pragmatic Programmer"
    assert metadata.author == "Andrew Hunt"
    assert metadata.image_url == "https://example.com/cover.jpg"
    assert metadata.description == "Classic software craftsmanship book"


def test_create_from_link_rejects_private_network_urls(client):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "metadata@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    response = client.post(
        "/api/v1/books/from-link",
        headers=headers,
        json={"url": "http://127.0.0.1/internal"},
    )

    assert response.status_code == 422


def test_parse_link_rejects_private_network_urls(client):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "parse@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    response = client.post(
        "/api/v1/books/parse-link",
        headers=headers,
        json={"url": "http://127.0.0.1/internal"},
    )

    assert response.status_code == 422


def test_metadata_url_safety_rejects_private_and_non_http_urls():
    assert is_safe_metadata_url("https://example.com/book") is True
    assert is_safe_metadata_url("http://127.0.0.1/internal") is False
    assert is_safe_metadata_url("http://10.0.0.5/internal") is False
    assert is_safe_metadata_url("file:///etc/passwd") is False


def test_canonicalize_book_url_strips_tracking_params():
    raw = (
        "https://tsp-books.com/catalog/bloomsbury/harry-potter/?"
        "utm_source=google&gclid=abc&gbraid=xyz&keep=1"
    )
    assert canonicalize_book_url(raw) == "https://tsp-books.com/catalog/bloomsbury/harry-potter/?keep=1"


def test_title_from_url_slug():
    title = title_from_url_slug(
        "https://tsp-books.com/catalog/bloomsbury/harry-potter-and-the-philosophers-stone-minalima-edition-hardback/"
    )
    assert title == "Harry Potter And The Philosophers Stone Minalima Edition Hardback"


def test_extract_book_metadata_reads_heading_and_author_label():
    html = """
    <html><body>
      <h2>Harry Potter and the Philosopher’s Stone – MinaLima Edition – Hardback</h2>
      <p>Автор: J.K. Rowling</p>
      <img class="books_img" data-src="/images/cover.jpg" alt="book cover" width="300" height="420" />
    </body></html>
    """
    metadata = extract_book_metadata(html, "https://tsp-books.com/catalog/book")
    assert "Harry Potter" in (metadata.title or "")
    assert metadata.author == "J.K. Rowling"
    assert metadata.image_url == "https://tsp-books.com/images/cover.jpg"


def test_extract_book_metadata_reads_json_ld_image():
    html = """
    <html><head>
      <script type="application/ld+json">
        {"@type":"Book","name":"Dune","author":{"name":"Frank Herbert"},"image":"https://example.com/dune.jpg"}
      </script>
    </head></html>
    """
    metadata = extract_book_metadata(html, "https://example.com/dune")
    assert metadata.image_url == "https://example.com/dune.jpg"
    assert metadata.author == "Frank Herbert"


def test_open_library_query_trims_edition_noise():
    from app.modules.books.metadata import open_library_query

    assert (
        open_library_query("Harry Potter And The Philosophers Stone Minalima Edition Hardback")
        == "Harry Potter And The Philosophers Stone"
    )


def test_enrich_from_open_library_returns_cover_and_author(monkeypatch):
    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "docs": [
                    {
                        "title": "Harry Potter and the Philosopher's Stone",
                        "author_name": ["J.K. Rowling"],
                        "cover_i": 12345,
                    }
                ]
            }

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def get(self, url, params=None):
            assert "openlibrary.org" in url
            return FakeResponse()

    monkeypatch.setattr("app.modules.books.metadata.httpx.Client", FakeClient)
    metadata = enrich_from_open_library("Harry Potter Philosopher Stone")
    assert metadata is not None
    assert metadata.author == "J.K. Rowling"
    assert metadata.image_url == "https://covers.openlibrary.org/b/id/12345-M.jpg"


def test_parse_link_returns_partial_metadata_when_site_blocks_fetch(client, monkeypatch):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "partial@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    def blocked_fetch(*args, **kwargs):
        raise MetadataFetchError("blocked", status_code=429)

    monkeypatch.setattr("app.modules.books.router.fetch_metadata_html", blocked_fetch)
    monkeypatch.setattr(
        "app.modules.books.router.enrich_from_open_library",
        lambda title: BookMetadata(
            title="Harry Potter and the Philosopher's Stone",
            author="J.K. Rowling",
            image_url="https://covers.openlibrary.org/b/id/12345-M.jpg",
        ),
    )

    response = client.post(
        "/api/v1/books/parse-link",
        headers=headers,
        json={
            "url": "https://tsp-books.com/catalog/bloomsbury/harry-potter-and-the-philosophers-stone-minalima-edition-hardback/"
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["partial"] is True
    assert "Harry Potter" in body["title"]
    assert body["author"] == "J.K. Rowling"
    assert body["image_url"] == "https://covers.openlibrary.org/b/id/12345-M.jpg"
    assert body["warning"]


def test_fetch_metadata_html_rejects_redirect_to_private_network():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"Location": "http://127.0.0.1/internal"})

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(MetadataFetchError):
            fetch_metadata_html("https://example.com/book", client=client)


def test_fetch_metadata_html_rejects_oversized_content_length():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, headers={"Content-Length": "1000001"}, content=b"")

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(MetadataFetchError):
            fetch_metadata_html("https://example.com/book", client=client, max_bytes=1_000_000)


def test_stats_summary_and_leaderboard(client):
    first = client.post(
        "/api/v1/auth/register",
        json={"email": "ranked@example.com", "password": "StrongerPass123"},
    ).json()
    second = client.post(
        "/api/v1/auth/register",
        json={"email": "other@example.com", "password": "StrongerPass123"},
    ).json()
    first_headers = {"Authorization": f"Bearer {first['access_token']}"}
    second_headers = {"Authorization": f"Bearer {second['access_token']}"}

    for title in ["A", "B"]:
        book = client.post("/api/v1/books", headers=first_headers, json={"title": title, "author": "Author"}).json()
        client.post(f"/api/v1/books/{book['id']}/complete", headers=first_headers, json={})
    book = client.post("/api/v1/books", headers=second_headers, json={"title": "C", "author": "Author"}).json()
    client.post(f"/api/v1/books/{book['id']}/complete", headers=second_headers, json={})

    summary = client.get("/api/v1/stats/summary", headers=first_headers)
    assert summary.status_code == 200
    assert summary.json()["total_books_read"] == 2
    assert summary.json()["reading_streak_days"] >= 1

    rank = client.get("/api/v1/leaderboard/me", headers=first_headers)
    assert rank.status_code == 200
    assert rank.json()["rank"] == 1
    assert "email" not in rank.json()


def test_sync_books_replays_client_mutation_once(client):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "sync@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    payload = {
        "mutations": [
            {
                "client_mutation_id": "m-1",
                "operation": "create",
                "book_id": "local-1",
                "book": {"title": "Offline Book", "author": "Offline Author"},
            }
        ]
    }
    first = client.post("/api/v1/sync/books", headers=headers, json=payload)
    second = client.post("/api/v1/sync/books", headers=headers, json=payload)

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["synced_mutation_ids"] == ["m-1"]
    assert first.json()["id_mappings"][0]["local_id"] == "local-1"
    assert second.json()["applied"] == 0
    assert client.get("/api/v1/books", headers=headers).json()["total"] == 1


def test_sync_books_maps_local_create_before_complete_in_same_batch(client):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "sync-batch@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    response = client.post(
        "/api/v1/sync/books",
        headers=headers,
        json={
            "mutations": [
                {
                    "client_mutation_id": "m-1",
                    "operation": "create",
                    "book_id": "local-1",
                    "book": {"title": "Offline Book", "author": "Offline Author"},
                },
                {
                    "client_mutation_id": "m-2",
                    "operation": "complete",
                    "book_id": "local-1",
                    "completed_at": "2026-05-26T00:00:00Z",
                },
            ]
        },
    )

    assert response.status_code == 200
    completed = client.get("/api/v1/books?status=completed", headers=headers).json()
    assert completed["total"] == 1


def test_sync_books_reuses_mapping_when_create_response_was_lost(client):
    tokens = client.post(
        "/api/v1/auth/register",
        json={"email": "sync-retry@example.com", "password": "StrongerPass123"},
    ).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    create_mutation = {
        "client_mutation_id": "m-1",
        "operation": "create",
        "book_id": "local-1",
        "book": {"title": "Offline Book", "author": "Offline Author"},
    }
    assert client.post(
        "/api/v1/sync/books",
        headers=headers,
        json={"mutations": [create_mutation]},
    ).status_code == 200

    retry = client.post(
        "/api/v1/sync/books",
        headers=headers,
        json={
            "mutations": [
                create_mutation,
                {
                    "client_mutation_id": "m-2",
                    "operation": "complete",
                    "book_id": "local-1",
                    "completed_at": "2026-05-26T00:00:00Z",
                },
            ]
        },
    )

    assert retry.status_code == 200
    assert retry.json()["id_mappings"][0]["local_id"] == "local-1"
    assert client.get("/api/v1/books?status=completed", headers=headers).json()["total"] == 1
