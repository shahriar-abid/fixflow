# FixFlow

**Property Maintenance & Service Operations Platform**
CSE471 (System Analysis and Design), BRAC University, Fall 2026, Lab Section 01, Group 02

FixFlow connects residents, property managers and maintenance technicians in one website.
Residents report maintenance issues with photos, managers turn them into work orders,
technicians fix them, and everyone can follow the progress until the issue is resolved.

## Team

| ID | Name |
| --- | --- |
| 23301613 | Md Al Shahriar Abid |
| 23301210 | Kazi Mine Rahman |
| 23301359 | Moriom Binte Abdul Malek |
| 22201564 | Mohammad Bin Kamal |

## Module 1 features

| Member | Feature | Status |
| --- | --- | --- |
| Member-1 | Residents submit a maintenance request (property, unit, category, urgency, description, photos) and can edit or cancel it while it is still Submitted | Done |
| Member-2 | Managers convert a request into a work order and assign a technician by skill and availability | In progress |
| Member-3 | Managers register and manage property assets (AC units, lifts, pumps, generators) | In progress |
| Member-4 | Managers keep a vendor directory, request quotations and compare costs | In progress |

## Tech stack

- **Frontend (`client/`):** React, Vite, Tailwind CSS, shadcn/ui, React Router, Axios
- **Backend (`server/`):** Node.js, Express, Mongoose, JWT authentication, bcrypt, express-validator
- **Database:** MongoDB Atlas
- **Photo storage:** Cloudinary
- **Deployment:** Vercel (frontend), Render (backend)

## Run it on your computer

You need Node.js 22 or newer (`node -v`), a MongoDB Atlas connection string and a Cloudinary account.

**1. Server** (first terminal)

```bash
cd server
npm install
cp .env.example .env     # then fill in MONGO_URI, JWT_SECRET and the CLOUDINARY_ keys
npm run seed             # creates test properties, units and users (wipes old ones)
npm run dev              # http://localhost:5001
```

Check: open http://localhost:5001/api/health

> **Why port 5001?** macOS AirPlay Receiver already uses port 5000. If you change `PORT`
> in `server/.env`, change `VITE_API_URL` in `client/.env` to match.

**2. Website** (second terminal)

```bash
cd client
npm install
cp .env.example .env
npm run dev              # open http://localhost:5173
```

## Test accounts

Created by `npm run seed`. Password for all: `Pass@1234`

| Role | Email |
| --- | --- |
| Admin | admin@fixflow.test |
| Manager | manager@fixflow.test |
| Technician | tech.plumbing@fixflow.test |
| Resident | resident1@fixflow.test |

## Project structure

The backend follows MVC with a service layer: models define the MongoDB schemas,
controllers handle requests and responses, and services hold the business rules.

```
server/
  app.js            all routers are registered here
  config/           database, cloudinary
  middleware/       protect (login), allow (role), validate, upload, errorHandler
  shared/           constants, AppError, uploadToCloudinary
  modules/<name>/   one folder per feature: model, routes, controller, service
  seed/             test data
client/src/
  App.jsx           all page routes are registered here
  api/              one file per module; pages call these, never axios directly
  context/          AuthContext: user, login, signup, logout
  components/       shared UI: Button, Input, Select, Modal, Loader, EmptyState, StatusBadge
  layouts/          DashboardLayout: navbar + menu per role
  pages/            one folder per feature
postman/            Postman collections for testing the API
```

## API response format

```json
{ "success": true, "data": {}, "message": "optional" }
{ "success": false, "message": "what went wrong", "errors": [{ "field": "email", "message": "..." }] }
```

Protected routes need the login token: `Authorization: Bearer <token>`

## Contributing

- `main` holds the final version, `dev` holds everyone's merged work. Nobody pushes to either directly.
- Create your branch from `dev` as `<yourname>/<feature>`, push to it, and open a pull request into `dev`.
- Commit messages: `type(module): what it does`, e.g. `feat(requests): add cancel endpoint`.
- Never commit `.env` files or `node_modules`.
