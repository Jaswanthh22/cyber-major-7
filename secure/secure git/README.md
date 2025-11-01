# Secure Git DevOps Access Demo (Real GitHub Integration)

Demo of secure Git access best practices: MFA, JWT, RBAC, with real GitHub API for files/commits.

## Setup
1. Install: `pip install -r requirements.txt`
2. Config: Edit `app.py` (GITHUB_OWNER, GITHUB_REPO) & `scripts.js` (PAT).
3. Run: `python app.py`
4. Open: http://localhost:5000

## Test
- Login: `dev_user` / `devpass123` (files only)
- Admin: `admin_user` / `adminpass123` (files + commits + add sim)
- GitHub PAT: Settings > Developer > Tokens > Generate (repo:read)

## Features
- Real GitHub files/commits (fallback to sim).
- MFA + JWT.
- Interactive UI.

Production: Use env vars for PAT, real DB.