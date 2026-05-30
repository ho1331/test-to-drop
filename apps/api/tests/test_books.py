def auth_headers(client, email="reader@example.com"):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "StrongerPass123"},
    )
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_create_list_complete_sort_and_delete_books(client):
    headers = auth_headers(client)

    created = client.post(
        "/api/v1/books",
        headers=headers,
        json={
            "title": "Designing Data-Intensive Applications",
            "author": "Martin Kleppmann",
            "planned_date": "2026-05-26",
        },
    )
    assert created.status_code == 201
    book = created.json()
    assert book["status"] == "planned"

    planned = client.get("/api/v1/books?status=planned&page=1&page_size=20", headers=headers)
    assert planned.status_code == 200
    assert planned.json()["total"] == 1

    completed = client.post(f"/api/v1/books/{book['id']}/complete", headers=headers, json={})
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"
    assert completed.json()["completed_at"]

    completed_list = client.get(
        "/api/v1/books?status=completed&sort=title&order=asc", headers=headers
    )
    assert completed_list.status_code == 200
    assert completed_list.json()["items"][0]["title"] == "Designing Data-Intensive Applications"

    deleted = client.delete(f"/api/v1/books/{book['id']}", headers=headers)
    assert deleted.status_code == 204


def test_users_cannot_access_other_users_books(client):
    first_headers = auth_headers(client, "first@example.com")
    second_headers = auth_headers(client, "second@example.com")
    created = client.post(
        "/api/v1/books",
        headers=first_headers,
        json={"title": "Private Book", "author": "Author"},
    )

    response = client.delete(f"/api/v1/books/{created.json()['id']}", headers=second_headers)

    assert response.status_code == 404
