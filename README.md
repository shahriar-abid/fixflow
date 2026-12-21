# FixFlow

**Property maintenance website for Shapla Properties Ltd.**
CSE471 (System Analysis and Design), BRAC University, Fall 2026, Lab Section 01, Group 02

Shapla Properties Ltd. runs residential buildings in Dhaka. The buildings have no repair staff
of their own: every repair is done by an outside vendor's technician, and the building manager
coordinates. In FixFlow a resident reports an issue in their flat or in a common area, the
manager approves it and sends it to a vendor, the vendor's technician inspects and quotes, the
repair is done, and the resident confirms the fix.

## Team

| ID | Name | Area |
| --- | --- | --- |
| 23301613 | Md Al Shahriar Abid | Member-1: resident journey |
| 23301210 | Kazi Mine Rahman | Member-2: dispatch and field work |
| 23301359 | Moriom Binte Abdul Malek | Member-3: building and assets |
| 22201564 | Mohammad Bin Kamal | Member-4: vendors and money |

## Roles

Nobody signs up. Every account is created by the level above it and gets a starting password,
which the user can change on their profile.

| Role | Created by | What they do |
| --- | --- | --- |
| Admin | Seed | The company's own account. Creates managers. Owns the company's flats. |
| Manager | Admin | Runs a building: creates residents, owners and vendors, approves requests, works with vendors. |
| Resident | Manager | Lives in a flat. Reports issues and follows them. |
| Owner | Manager | Owns one or more flats. |
| Vendor | Manager | An outside repair company. Gets jobs and sends a technician. |
| Technician | Their vendor | Inspects, quotes and repairs. |

Living in a flat or owning it is a link on the flat, not a role. A resident can also own the
flat they live in.

## Module 1 features

| Member | Feature |
| --- | --- |
| Member-1 | Residents report an issue in their flat or in a common area (area and floor), with category, priority, title, description, up to 5 photos, an optional preferred technician and who handles the quote. Edit or cancel while Submitted; edit and resend while Rejected. |
| Member-2 | Managers approve or reject requests and send approved ones to a vendor; the vendor assigns one of its technicians. |
| Member-3 | Managers register and manage assets in common areas or inside flats; warranty status and next service date are calculated. |
| Member-4 | Vendor directory and vendor accounts; technicians post quotes; the handler accepts, rejects or counter-offers. |

## Module 2 features

| Member | Feature |
| --- | --- |
| Member-1 | Every request shows its status timeline (who, when, note). Residents filter "My Requests" by status, place and date. The resident, manager, vendor and technician of a request comment on it. Residents see the open common-area issues of their building and press "Me too". |

## Module 3 features

| Member | Feature |
| --- | --- |
| Member-1 | When the technician finishes, the resident confirms the repair or says it is not fixed. A completed repair can be rated (1 to 5 stars, optional comment) and reopened within 7 days. The manager sends a reopened job back to Approved and can remind the resident to check a repair. Residents, managers, vendors and technicians connect Telegram from their profile and get their notifications there too, with a link to the request; residents send `/status` to the bot to list their open requests; common-area status changes are posted to the building's Telegram channel. |

## Request statuses

Submitted, Rejected, Cancelled, Approved, Vendor Requested, Inspection Scheduled, Quote Pending,
Repair Scheduled, In Progress, Pending Verification, Completed, Reopened.

A status changes only through `changeStatus()` in `server/modules/requests/request.status.js`.
It blocks moves that are not in the lifecycle and writes the request's history.

## Tech stack

- **Frontend (`client/`):** React, Vite, Tailwind CSS, React Router, Axios
- **Backend (`server/`):** Node.js, Express, Mongoose, JWT, bcrypt, express-validator
- **Database:** MongoDB Atlas
- **Photo storage:** Cloudinary
- **Notifications:** Telegram Bot API

## Run it on your computer

You need Node.js 22 or newer (`node -v`), a MongoDB Atlas connection string and a Cloudinary account.

**1. Server** (first terminal)

```bash
cd server
npm install
cp .env.example .env     # then fill in MONGO_URI, JWT_SECRET and the CLOUDINARY_ keys
npm run dev              # http://localhost:5001
```

Check: open http://localhost:5001/api/health

Everyone uses the same database, `fixflow`: it is the name at the end of `MONGO_URI`.
Only Shahriar fills it with the sample story:

```bash
npm run seed -- --yes    # wipes the shared database and creates the sample story
```

Without `--yes` the script stops and deletes nothing.

Port 5001 is used because macOS AirPlay already uses 5000. If you change `PORT` in
`server/.env`, change `VITE_API_URL` in `client/.env` to match.

Telegram is optional. Without `TELEGRAM_BOT_TOKEN` the app works and only the Telegram parts are
off. Leave it empty on your computer: the server checks the bot for new messages every 5 seconds, and
only one server can do that per bot, so only the deployed server runs it. For the building channel, make a
public channel, add the bot as an admin and set the building's `telegramChannel` (the seed uses `@green_view_residence`).

**2. Website** (second terminal)

```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
npm run build            # must pass before a pull request
```

## Maintenance posts and polls

Open **Posts** to discuss repairs, share up to five photos, comment or use the up and down arrows. Clicking the same arrow again removes your reaction. The board uses current flat occupancy and ownership, or a manager's assigned building. People linked to several buildings can switch boards.

Managers and committee members can publish official polls with costs in whole taka and deadlines in Dhaka time. Residents and owners, including those on the committee, have one final vote per account per poll. Managers cannot vote. Results show totals, percentages and your own choice.

After the deadline, open **Past polls**. A manager can approve or decline the single highest-voted option, add progress updates and mark the work completed. Ties and polls with no votes have no winner. Decisions record implementation history without charging the building fund.

## Weather inspections

Set `WEATHER_API_KEY` in `server/.env` locally and in the Render service environment for deployment. The server checks [WeatherAPI.com](https://www.weatherapi.com/) on startup and every three hours for the next 48 hours. The sample buildings use approximate Dhanmondi and Gulshan locations. Managers can save precise coordinates on **Weather** and click **Check Weather Now**. Buildings without coordinates or a recognized sample neighborhood are skipped.

Heavy rain triggers checks of roof drains, water pumps, the basement and parking drainage. Thunderstorms trigger checks of electrical panels, generators and outdoor lights. Strong winds trigger checks of rooftop fixtures, gates, windows and balconies. Temperature is displayed for information only. Matching hours are grouped by building, condition and Dhaka calendar day. Each checklist uses relevant areas, non-retired assets and previous jobs. The history keeps earlier alerts even if the forecast changes.

### Classroom demo

1. Start the API with `NODE_ENV=development`, or `DEMO_MODE=true` on the live site. Sign in as Farhana and open **Weather > Demo Weather**. Choose a condition and click **Create demo inspection**. Repeat to try another condition.
2. Select **Before**, choose Sohel Rana and assign him. Repeat for **After**. Different technicians can handle the two phases.
3. Sign in as Sohel in another browser session. Open **My schedule > All inspections & reports**. Submit each checklist. Choose **Damaged** for one item and add a note. Optional photos use the existing Cloudinary settings. Both demo phases are available immediately. Live after reports can be submitted once the forecast window ends.
4. Return to Farhana's Weather page and click **Refresh**. Review findings and photos. **Create request** adds a saved, high-priority Submitted request to the normal queue. Demo requests carry a demo label. Each damaged finding links to at most one request.

Demo alerts are saved separately from the live forecast. Assignments and submissions generate in-app notifications. Use a transaction-capable MongoDB deployment, as for dispatch.

## Asset QR codes and history

Managers can open **Assets > QR code** and download the PNG for an equipment label. An assigned technician can scan the code with a phone camera or select **Asset history** on a visit under **My schedule**. The link contains the asset ID. Sign-in and a server-side access check are required. History includes all linked jobs, with parts and notes from submitted work reports only.

For a phone demo, use a frontend URL the phone can open. The QR uses the browser origin by default. To generate codes from a different computer address, set `VITE_QR_ORIGIN` in `client/.env` to the reachable frontend origin. For local Wi-Fi testing, run the client with `npm run dev -- --host`, open its network address, set `VITE_API_URL` to the reachable backend address ending in `/api`, and set the server's `CLIENT_URL` to the frontend origin. Restart after configuration changes. A phone's localhost points to the phone itself.

## Daily maintenance emails

The API checks each active manager's building on startup and every 24 hours while running. Automatic sends are limited to one per manager and building per Dhaka calendar day. Managers can also click `Run Maintenance Check` in the top bar at any time. Each click can send a fresh report without duplicating requests. Keep the server running for scheduled checks. Reports include overdue service, service due today, service and warranty deadlines within 30 days, and parts at or below minimum stock. Empty reports are skipped.

Set `RESEND_API_KEY` and `RESEND_FROM` in `server/.env`, then restart the API. For a send-only key, set `RESEND_TRACK_DELIVERY=false`. In development or with `DEMO_MODE=true`, set `RESEND_TEST_TO` to your Resend account email for the seeded manager. Other managers receive reports at their own addresses. MongoDB's `emaillogs` collection records each send. With a Full access key and `RESEND_TRACK_DELIVERY=true`, the server checks pending deliveries every minute for up to seven days. A status of `sent` means the provider accepted the message.

Even without a key, each non-retired asset with a last service date and service interval gets one Submitted request per due date when due or overdue. Managers can review it under Requests. Update the asset's last service date after servicing to schedule the next cycle.

## Test accounts

Created by `npm run seed -- --yes`. Password for all: `Pass@1234`

| Role | Name | Email | Notes |
| --- | --- | --- | --- |
| Admin | Shapla Properties Ltd. | admin@fixflow.test | Owns flats 2A, 6B, 8A, 9B |
| Manager | Farhana Akter | farhana@fixflow.test | Green View Residence |
| Resident | Rahim Uddin | rahim@fixflow.test | Lives in 5B (rented from Nusrat) |
| Resident | Tania Sultana | tania@fixflow.test | Lives in 6B |
| Resident | Sabbir Ahmed | sabbir@fixflow.test | Owns and lives in 3A, committee Secretary |
| Resident | Mahmud Hasan | hasan@fixflow.test | Owns and lives in 4A, committee Treasurer |
| Resident | Mitu Das | mitu@fixflow.test | Lives in 9B |
| Owner | Nusrat Jahan | nusrat@fixflow.test | Owns 5B and 7A, committee President |
| Vendor | CoolAir Solutions | coolair@fixflow.test | HVAC, Appliance |
| Vendor | PipeFix BD | pipefix@fixflow.test | Plumbing |
| Vendor | Volt Electric Services | volt@fixflow.test | Electrical |
| Vendor | LiftTech Engineering | lifttech@fixflow.test | Lift, Electrical |
| Technician | Karim Hossain | karim@fixflow.test | CoolAir |
| Technician | Jamal Uddin | jamal@fixflow.test | CoolAir |
| Technician | Rana Mia | rana@fixflow.test | PipeFix |
| Technician | Sohel Rana | sohel@fixflow.test | Volt |
| Technician | Imran Kabir | imran@fixflow.test | LiftTech |

The seed also creates Green View Residence (flats 2A to 9B), Lake Tower (no flats yet) and 11
requests, FX-1039 to FX-1049, in different statuses.

## Project structure

The backend is MVC with a service layer: models define the schemas, controllers read the
request and send the response, services hold the rules.

```
server/
  app.js            all routers are registered here
  config/           database, cloudinary
  middleware/       protect (login), allow (role), validate, upload, errorHandler
  shared/           constants, AppError, counter, uploadToCloudinary
  modules/
    auth/           login, profile, change password, the User model
    users/          creating accounts top-down
    buildings/      Building and Flat models, lists
    notifications/  Notification model, notify() and notifyMany()
    requests/       Member-1: the Request model, report, edit, cancel, resend, filters, me too
    comments/       Member-1: comments on a request
  seed/             seed.js (common data) and one file per member
client/src/
  App.jsx           all page routes are registered here
  api/              one file per module; pages call these, never axios directly
  constants/        index.js (same values as server/shared/constants.js), navLinks.js (menus), statusColours.js
  context/          AuthContext: user, login, logout
  components/       Button, Input, Select, Textarea, Modal, Card, Loader, EmptyState, Badge, StatusBadge, NotificationBell
  layouts/          DashboardLayout: navbar, bell and the menu per role
  pages/            one folder per feature
```

## Adding your module

Your code lives only in your own files:

- `server/modules/<your module>/` with `<name>.model.js`, `<name>.routes.js`, `<name>.controller.js`, `<name>.service.js`
- `client/src/pages/<your module>/`
- `client/src/api/<your module>.js`
- `server/seed/<your module>.seed.js`

The only shared files you touch get one line each, under a `// Member-N` comment:

| File | What you add |
| --- | --- |
| `server/app.js` | your router: `app.use('/api/assets', require('./modules/assets/asset.routes'));` |
| `client/src/App.jsx` | your page routes, inside the role they belong to |
| `client/src/constants/navLinks.js` | your menu link and its icon |
| `server/seed/seed.js` | your seed file: `await require('./assets.seed')(data);` |

Your seed file exports one async function. It gets `data`, which holds everything the common
seed created: `data.users.rahim`, `data.flats['5B']`, `data.buildings.greenView`,
`data.requests['FX-1047']`.

Rules everyone follows:

- Enums come from `server/shared/constants.js` (and the client copy). Do not type the strings again.
- Change a request's status only with `changeStatus()`.
- When someone should hear about something, call `notify(userId, text, requestId)`.
- Services throw `AppError(status, message)`; controllers have no try/catch.
- Money is whole taka. Photos go to Cloudinary and only `{ url, publicId }` is stored.

## API response format

```json
{ "success": true, "data": {}, "message": "optional" }
{ "success": false, "message": "what went wrong", "errors": [{ "field": "email", "message": "..." }] }
```

Status codes: 400 validation, 401 not logged in, 403 wrong role or not yours, 404 not found,
409 blocked by a rule. Protected routes need `Authorization: Bearer <token>`.

## Contributing

- `main` holds the final version, `dev` holds everyone's merged work. Nobody pushes to either directly.
- Pull `dev`, create your branch from it as `<yourname>/<feature>`, and open a pull request into `dev`.
- Commit messages: `type(module): what it does`, e.g. `feat(requests): add cancel endpoint`.
- Never commit `.env` files or `node_modules`.
