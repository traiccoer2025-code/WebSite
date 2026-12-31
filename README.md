# TRAIC Portal

Website and member portal for **TRAIC, The Robotics and Innovation Club, COER University**.

**Created by Om Prakash**, omprakashshekhar2@gmail.com

## Features
- Public site: completed projects, best work, patents, members and alumni, with profiles, role history, search and filters
- Join applications, light and dark themes
- Member portal: projects and teams, component inventory and requests, profile, password reset by email
- Admin tools: roles, smart Excel import, login emails, applications, alumni, activity log

## Structure
    database/migration/   numbered SQL files
    backend/              Express API (see api.md)
    frontend/             Next.js site and portal

Stack: Next.js, React, Express, PostgreSQL (Neon), JWT, ImageKit, Nodemailer.

## Setup
Needs Node.js 22 or newer and an empty PostgreSQL database.

### Backend
    cd backend
    npm install
    copy .env.example .env        (macOS/Linux: cp)
    npm run migrate
    npm run coordinator -- "Your Name" you@example.com "a-strong-password"
    npm run dev

In PowerShell, if the name or password loses its quotes, run:
`node --env-file=.env scripts/coordinator.mjs 'Your Name' 'you@example.com' 'password'`

| Variable in `backend/.env` | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | 32+ random characters |
| `PORT` | Default 5000 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email (Gmail needs an App Password). Test with `npm run mailtest` |
| `PORTAL_URL` | Site address put in login emails |
| `IMAGEKIT_PRIVATE_KEY` | Image uploads |
| `ENABLE_ALUMNI_PORTAL` | `true` switches on `/add-alumni` |

### Frontend
    cd frontend
    npm install
    copy .env.example .env.local
    npm run dev

Open http://localhost:3000.

| Variable in `frontend/.env.local` | Purpose |
|---|---|
| `BACKEND_URL` | Default http://localhost:5000 |
| `CONTACT_EMAIL` | Shown in the footer |
| `INSTAGRAM_URL`, `LINKEDIN_URL`, `GITHUB_URL` | Social links |

## Editing content
- `frontend/content/site.js`: main text, header logos, card image
- `frontend/content/design.js`: section labels, tags, about text, address
- `frontend/public/`: logos and images

## Roles
| Role | Can do |
|---|---|
| Coordinator | Everything, including the activity log |
| Co-coordinator | Add and remove members, manage inventory |
| Convener | Manage members and roles; view inventory and projects |
| Member | Register projects, invite teammates, request components |

## Updating
Stop the servers, copy in the new files, run `npm install` and `npm run migrate` in `backend`, then restart. Never edit an applied migration; add a new one.

## Deploying
Run the backend with `NODE_ENV=production` over HTTPS. Set `BACKEND_URL` for the frontend before building. Never commit `.env` files.
