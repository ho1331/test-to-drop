def test_register_login_refresh_logout_and_protected_profile(client):
    register = client.post(
        "/api/v1/auth/register",
        json={"email": "reader@example.com", "password": "StrongerPass123"},
    )
    assert register.status_code == 201
    tokens = register.json()
    assert tokens["access_token"]
    assert tokens["refresh_token"]

    me = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "reader@example.com"

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "reader@example.com", "password": "StrongerPass123"},
    )
    assert login.status_code == 200

    refreshed = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": login.json()["refresh_token"]},
    )
    assert refreshed.status_code == 200
    assert refreshed.json()["access_token"]
    assert refreshed.json()["refresh_token"] != login.json()["refresh_token"]

    logout = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": refreshed.json()["refresh_token"]},
    )
    assert logout.status_code == 204


def test_protected_profile_rejects_missing_token(client):
    response = client.get("/api/v1/users/me")

    assert response.status_code == 401


def test_auth_rejects_duplicate_email_and_invalid_password(client):
    first = client.post(
        "/api/v1/auth/register",
        json={"email": "reader@example.com", "password": "StrongerPass123"},
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/v1/auth/register",
        json={"email": "Reader@Example.com", "password": "StrongerPass123"},
    )
    assert duplicate.status_code == 409

    weak = client.post(
        "/api/v1/auth/register",
        json={"email": "weak@example.com", "password": "short"},
    )
    assert weak.status_code == 422
