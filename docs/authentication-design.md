# Authentication Design

## Purpose

The backend controls game-server deployment, lifecycle actions, deletion, player data, world data, and operational metrics. These actions must not be available to unauthenticated users.

The application is accessible through:

- The local network
- Tailscale
- The local host

Network access alone is not considered sufficient authorization.

## Authentication Approach

The application will use:

- Database-backed users
- Password hashes instead of plaintext passwords
- HTTP-only session cookies
- Server-side session validation
- Protected server-management routes
- A public health endpoint

Cookie-based sessions are appropriate because this is a browser-based management interface. The frontend does not need to store or manually attach a token to every request.

## User Roles

The first version will support two roles:

| Role | Permissions |
|---|---|
| `admin` | Create, start, stop, restart, remove, and view all server data |
| `viewer` | View servers, metrics, players, worlds, and events |

The initial account created during setup will be an administrator.

## Database Entities

### Users

The `users` table will contain:

- `id`
- `username`
- `password_hash`
- `role`
- `is_active`
- `created_at`
- `updated_at`
- `last_login_at`

Usernames must be unique.

### Sessions

The `sessions` table will contain:

- `id`
- `session_token_hash`
- `user_id`
- `expires_at`
- `created_at`
- `last_seen_at`
- `revoked_at`

Only a hash of the session token will be stored in the database.

## Password Handling

Passwords will never be stored directly.

The backend will:

1. Receive the password over HTTPS or a trusted local deployment.
2. Hash it using a password-hashing algorithm such as Argon2.
3. Store only the resulting hash.
4. Verify login attempts against the stored hash.

Passwords will not be written to logs, API responses, or database events.

## Session Handling

After a successful login:

1. The backend generates a cryptographically secure random token.
2. The backend stores a hash of that token.
3. The raw token is sent in an HTTP-only cookie.
4. The browser automatically sends the cookie with future requests.
5. The backend validates the session before protected operations.

The cookie should use:

- `HttpOnly`
- `SameSite=Lax`
- `Secure=True` in HTTPS deployments
- An explicit expiration time

## Public Endpoints

These endpoints remain public:

```text
GET /health
POST /auth/login

Protected Endpoints
The following endpoints require an authenticated user:
GET /servers
POST /servers/{server_id}/deploy
POST /servers/{server_id}/start
POST /servers/{server_id}/stop
POST /servers/{server_id}/restart
DELETE /servers/{server_id}
GET /servers/{server_id}/metrics
GET /servers/{server_id}/players
GET /servers/{server_id}/events
GET /servers/{server_id}/world
POST /servers/{server_id}/players

Authorization Rules
Administrative actions require the admin role:
POST /servers/{server_id}/deploy
POST /servers/{server_id}/start
POST /servers/{server_id}/stop
POST /servers/{server_id}/restart
DELETE /servers/{server_id}
POST /servers/{server_id}/players

Read-only actions are available to both admin and viewer users:
GET /servers
GET /servers/{server_id}/metrics
GET /servers/{server_id}/players
GET /servers/{server_id}/events
GET /servers/{server_id}/world

Authentication Responses
Unauthenticated requests to protected endpoints return:
401 Unauthorized

Authenticated users without sufficient permissions receive:
403 Forbidden

Invalid login credentials return:
401 Unauthorized

Login failures should use a generic message:
Invalid username or password.

The API must not reveal whether the username or password was incorrect.
Frontend Behavior
The frontend will:
1. Display a login page when the user is unauthenticated.
2. Send credentials to POST /auth/login.
3. Allow the browser to store the HTTP-only session cookie.
4. Request the current user from GET /auth/me.
5. Display the dashboard after authentication.
6. Redirect to the login page after a 401 response.
7. Provide a logout button.
8. Hide administrative controls from viewer users.
Security Requirements
- Do not store passwords in .env files.
- Do not store session tokens in localStorage.
- Do not log passwords or session tokens.
- Hash session tokens before storing them.
- Use generic login failure messages.
- Add rate limiting to login attempts in a future hardening task.
- Use HTTPS when exposing the application beyond a trusted private network.
- Keep CORS restricted to configured frontend origins.
Planned Implementation Order
1. Add users and sessions models.
2. Create an Alembic migration.
3. Add password hashing utilities.
4. Add an initial-admin setup command.
5. Add login, logout, and current-user endpoints.
6. Add authentication dependencies.
7. Protect server routes.
8. Add frontend login state.
9. Add authentication tests.
