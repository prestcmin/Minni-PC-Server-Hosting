# Deployment and Operations Guide

## Project Location

The project is stored at:

```text
~/ansible_quickstart
```

## Backend Setup

Enter the project:

```bash
cd ~/ansible_quickstart
```

Activate the backend virtual environment:

```bash
source backend/.venv/bin/activate
```

Install backend dependencies:

```bash
python -m pip install -r backend/requirements.txt
```

Apply database migrations:

```bash
python -m alembic upgrade head
```

Create the initial administrator:

```bash
python -m backend.scripts.create_admin
```

Passwords are not stored directly; only Argon2 password hashes are saved.

## Backend Configuration

The backend environment file is:

```text
~/ansible_quickstart/backend/.env
```

Example settings:

```env
ANSIBLE_TIMEOUT_SECONDS=900
FRONTEND_ORIGINS=http://192.168.1.134:5173,http://100.70.209.29:5173,http://localhost:5173,http://127.0.0.1:5173
```

Do not commit `.env` files or passwords to Git.

## Start the Backend

From `~/ansible_quickstart`:

```bash
source backend/.venv/bin/activate

uvicorn backend.app.main:app \
  --host 0.0.0.0 \
  --port 8001 \
  --reload
```

The backend is available through:

```text
http://192.168.1.134:8001
http://100.70.209.29:8001
```

Check its health:

```bash
curl http://127.0.0.1:8001/health
```

Expected response:

```json
{"status":"healthy"}
```

## Frontend Setup

Open a second terminal:

```bash
cd ~/ansible_quickstart/frontend
npm install
```

Start the frontend for LAN and Tailscale access:

```bash
npm run dev -- \
  --host 0.0.0.0 \
  --port 5173
```

The frontend is available through:

```text
http://192.168.1.134:5173
http://100.70.209.29:5173
```

## Authentication

Open the frontend in a browser and sign in with the administrator account created by:

```bash
python -m backend.scripts.create_admin
```

The browser receives an HTTP-only session cookie after login.

Public endpoints:

```text
GET /health
POST /auth/login
```

Server-management routes require authentication.

Server-changing actions require an administrator:

```text
POST /servers/{server_id}/deploy
POST /servers/{server_id}/start
POST /servers/{server_id}/stop
POST /servers/{server_id}/restart
DELETE /servers/{server_id}
```

## Database Migrations

Check the current migration:

```bash
python -m alembic current
```

Upgrade to the newest migration:

```bash
python -m alembic upgrade head
```

Create a new migration after changing SQLAlchemy models:

```bash
python -m alembic revision \
  --autogenerate \
  -m "describe the schema change"
```

Review generated migrations before applying them.

## Database Backups

Create a backup:

```bash
python backend/scripts/backup_database.py
```

Backups are stored in:

```text
~/ansible_quickstart/backups
```

Restore a database to a separate file for testing:

```bash
python backend/scripts/restore_database.py \
  backups/<backup-file>.db \
  --target backups/restore-test.db
```

Do not overwrite the production database until the backup and restore have been verified.

## Testing

Run backend tests:

```bash
cd ~/ansible_quickstart
source backend/.venv/bin/activate
python -m pytest backend/tests
```

Run frontend tests:

```bash
cd ~/ansible_quickstart/frontend
npm test
```

Build the frontend:

```bash
npm run build
```

## Ansible and Docker

Run a manual Ansible deployment:

```bash
cd ~/ansible_quickstart
source backend/.venv/bin/activate

ansible-playbook \
  -i server-management/inventory.ini \
  server-management/site.yaml \
  -e "server_action=deploy" \
  -e "selected_game=terraria" \
  -e "server_name=terraria-test" \
  -e "port_number=7777" \
  -e "world_name=world" \
  -e "world_size=2" \
  -e "difficulty=classic"
```

Check running containers:

```bash
docker ps
```

Check all containers:

```bash
docker ps -a
```

View logs:

```bash
docker logs -f <container-name>
```

## Common Problems

### Backend address already in use

Check port 8001:

```bash
sudo ss -ltnp | grep ':8001'
```

Portainer or another service may already be using the port.

### Frontend cannot reach the backend

Confirm the backend is running:

```bash
curl http://192.168.1.134:8001/health
curl http://100.70.209.29:8001/health
```

Confirm the frontend was started with:

```bash
npm run dev -- --host 0.0.0.0 --port 5173
```

### Login returns 401

Verify the administrator exists:

```bash
python - <<'PY'
from sqlalchemy import select

from backend.app.database import SessionLocal
from backend.app.models.database import User

database = SessionLocal()

try:
    users = database.scalars(select(User)).all()
    for user in users:
        print(user.username, user.role, user.is_active)
finally:
    database.close()
PY
```

If the password is incorrect, use the password-reset procedure in the project instructions. Never store passwords in source files or shell scripts.

### Server shows as missing

The database record may remain after a container was manually removed. Check:

```bash
docker ps -a
curl http://127.0.0.1:8001/servers
```

### Terraria world fails to load

Check the generated Compose configuration:

```bash
docker compose \
  --env-file ~/server-management/<server-name>/.env \
  -f ~/server-management/<server-name>/compose.yaml \
  config
```

Check the world directory:

```bash
find /mnt/detach/terraria/data/<server-name> \
  -maxdepth 3 \
  -type f \
  -print
```

## Network Access

The application is intended to be reachable from another device through:

- LAN: `192.168.1.134`
- Tailscale: `100.70.209.29`

The frontend and backend must both bind to `0.0.0.0` for access from other devices.

## Security Notes

- Do not commit `.env` files.
- Do not commit database files.
- Do not commit backups.
- Do not expose passwords in commands or logs.
- Do not log session tokens.
- Use HTTPS before exposing the application outside trusted private networks.
- Keep CORS restricted to known frontend origins.
