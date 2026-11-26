# Portfolio Backend

A REST API for a dynamic portfolio website, built with **Node.js (Express 5)**, **PostgreSQL** and **Prisma**.
From an admin panel you can edit the profile, site text and every section of the portfolio.

## Architecture

The code follows a **route → controller → service → repository** layout:

```
prisma/
  schema.prisma          # database models
  seed.js                # admin user + starter content
server.js                # HTTP listener, signals and graceful shutdown
src/
  config/                # env + Prisma client
  routes/                # URL → middleware → controller wiring
  controllers/           # HTTP only: read req, call service, send response
  services/              # business rules (visibility, slugs, date checks, auth)
  repositories/          # the only layer that talks to Prisma
  validators/            # zod request schemas
  middlewares/           # auth, validation, error handling
  utils/
  app.js                 # Express setup; importing it does not open a port
test/
  backend.test.js        # HTTP smoke checks and service regressions (no database needed)
```

Most sections share generic `BaseRepository`, `BaseService` and `BaseController` classes and a `crudRouter`.
Resources that need extra behavior extend them. For example, projects and sections generate slugs, and experience and education validate their dates.

The project uses native ES modules (`"type": "module"`). Use `import` / `export`
and include `.js` on relative imports, including explicit `index.js` for directory
entry points. Internal modules import their dependencies directly; `index.js`
files group exports or compose routes and stay alongside those modules in `src`.
Projects and sections share `SlugService`; experience and education share the same
date-range service. The portfolio endpoint runs its independent reads concurrently.
Section reordering reads only the requested IDs, and bulk settings writes commit
in a single database transaction.

Keep startup in root `server.js` and application code in `src/app.js`. A second root
`index.js` is unnecessary. Shutdown drains HTTP requests and disconnects Prisma,
with a ten-second timeout. Environment configuration loads the root `.env` before
Prisma is created; relative upload directories resolve from the project root.

## Getting started

Use Node.js 20 or newer (the Neon S3 SDK requires Node.js 20+).

```bash
cp .env.example .env          # set DATABASE_URL and JWT_SECRET
npm install
npx prisma migrate dev        # create tables
npm run seed                  # create/update admin credentials and add missing sample content
npm run dev                   # http://localhost:5000/api
```

Other scripts: `npm start`, `npm run prisma:deploy` (production migrations), `npm run prisma:studio`.

Run `npm test` for the regression suite. It uses Node's built-in test runner and
does not need PostgreSQL or Neon storage credentials. On Windows PowerShell with script execution
disabled, use `npm.cmd test` and `npm.cmd run dev`. Database migrations and seed data
still require your configured PostgreSQL instance.

### Change admin credentials with the seed

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` explicitly in `.env`. Seeding updates the
password for that email, or creates the admin if it does not exist. To rename an
existing admin and change its password together, also set its current email:

```dotenv
ADMIN_PREVIOUS_EMAIL=old@example.com
ADMIN_EMAIL=new@example.com
ADMIN_PASSWORD=your-new-password
```

Run `npm run seed` (or `npm.cmd run seed` on Windows). After a successful rename,
remove `ADMIN_PREVIOUS_EMAIL` so future seeds target the new email. Renaming keeps
the same user ID and name. If the new email already exists, its duplicate user is
deleted within the same transaction before renaming the original admin. A missing
previous email causes an error. Unrelated admin accounts are preserved. Existing
portfolio content is preserved. These credentials belong to the database selected
by `DATABASE_URL`; local and hosted apps using that database share the change.

Authenticated requests verify the account's current email and password version.
Changing credentials or deleting the account invalidates its earlier tokens.
Tokens issued before this version was deployed also require a fresh login.

## Auth

- `POST /api/auth/register` works only when no admin exists yet, or when `ALLOW_REGISTRATION=true`.
- `POST /api/auth/login` returns `{ token }`. Send it as `Authorization: Bearer <token>`.
- `GET /api/auth/me` and `PATCH /api/auth/password` (`{ currentPassword, newPassword }`).

`GET` endpoints are **public** and return only records with `isVisible: true`.
If the request includes a valid admin token, hidden records are returned as well, which the admin panel needs.
All write endpoints require the token.

## Endpoints (all under `/api`)

| Resource | Routes |
|---|---|
| Everything at once | `GET /portfolio`: profile, settings and all visible sections in one response |
| Profile (single record) | `GET /profile`, `PUT`/`PATCH /profile` (created on first save) |
| Site text / settings | `GET /settings` (`?format=map` → `{ key: value }`), `PUT /settings` (bulk `{ key: value }`), `GET/PUT/DELETE /settings/:key` (`{ value, description? }`; value can be any JSON) |
| Social links | `/social-links` |
| Skills | `/skills` (`?category=`) |
| Experience | `/experiences` |
| Education | `/educations` |
| Projects | `/projects` (`?category=`, `?isFeatured=true`), `GET /projects/slug/:slug` |
| Certifications | `/certifications` |
| Services | `/services` |
| Testimonials | `/testimonials` |
| Custom sections | `/sections` (`?type=`), `GET /sections/slug/:slug`, items at `/sections/:sectionId/items` |
| Contact messages | `POST /messages` (public contact form); `GET /messages` (`?isRead=false`), `GET /messages/:id`, `PATCH /messages/:id/read`, `DELETE /messages/:id` (admin) |
| Images and files | `POST /media` (upload), `GET /media` (`?folder=`, `?type=image\|document`), `GET/PATCH/DELETE /media/:id` (all admin). Files are served publicly at `/uploads/...` |

Each CRUD resource supports:

```
GET    /resource            list (sorted by `order`)
GET    /resource/:id
POST   /resource            create
PATCH  /resource/:id        partial update (PUT works too)
DELETE /resource/:id
PATCH  /resource/reorder    body: [{ "id": "...", "order": 0 }, ...]
```

### Custom sections

Use custom sections for anything the fixed models don't cover, such as "Achievements", "Hobbies" or "Publications":

```json
POST /api/sections
{ "title": "Achievements", "subtitle": "Things I'm proud of", "content": "Intro text…", "type": "grid", "data": { "columns": 3 } }

POST /api/sections/:sectionId/items
{ "title": "Won XYZ Hackathon", "description": "…", "date": "2024-05-01", "tags": ["2024"], "link": "https://…", "data": { "any": "extra fields" } }
```

`type` and `data` are free-form, so the frontend decides how to render each section.

## Images, icons, avatars and files

Upload a file first, then save the returned `url` on whichever record should show it.

```bash
# 1. Upload (multipart/form-data). Use "file" for one file or "files" for up to 10.
curl -X POST http://localhost:5000/api/media \
  -H "Authorization: Bearer $TOKEN" \
  -F file=@me.jpg -F folder=avatars -F alt="My photo"
# → { "data": { "id": "...", "url": "http://localhost:5000/uploads/avatars/<uuid>.jpg",
#               "path": "/uploads/avatars/<uuid>.jpg", "width": 800, "height": 800, ... } }

# 2. Attach it
curl -X PATCH http://localhost:5000/api/profile -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"avatarUrl": "http://localhost:5000/uploads/avatars/<uuid>.jpg"}'
```

From a browser admin panel:

```js
const form = new FormData();
form.append('file', fileInput.files[0]);
form.append('folder', 'projects');
const res = await fetch(`${API}/media`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
const { data } = await res.json(); // data.url → use as imageUrl
```

- **Allowed types:** PNG, JPEG, GIF, WebP, AVIF, ICO, SVG and PDF (for a resume). The type is checked from the file's bytes, not its name. SVGs containing scripts or event handlers are rejected.
- **Size limit:** `MAX_UPLOAD_MB` (default 5 MB) per file.
- **`folder`** is optional and only organizes files. Suggested values: `avatars`, `icons`, `logos`, `projects`, `gallery`, `documents`.
- **Serving:** local files are public at `/uploads/<folder>/<uuid>.<ext>`, with CORS and `Cross-Origin-Resource-Policy: cross-origin`, so a frontend on another domain can show them. Cloud providers return their own absolute URLs. Files are cached for a year, which is safe because every upload gets a new name.
- **Fields that take an uploaded URL:**

  | Model | Fields |
  |---|---|
  | Profile | `avatarUrl`, `coverUrl`, `resumeUrl` |
  | Projects | `imageUrl`, `gallery[]` |
  | Experience / Education | `logoUrl` |
  | Certifications | `imageUrl` |
  | Testimonials | `avatarUrl` |
  | Services, custom sections, section items | `icon`, `imageUrl` |
  | Skills, social links | `icon` |

  `icon` fields accept either an uploaded file URL or an icon-library name such as `"FaGithub"`. The frontend decides which one it is, for example by checking whether the value starts with `http` or `/`.
- **Absolute URLs:** set `PUBLIC_URL` (e.g. `https://api.example.com`) in production so URLs use your real domain. Behind a proxy, also set `TRUST_PROXY=true`.
- **Deleting** a media record also deletes the file. Records that still point at its URL are not changed.
- **Hosting:** use Neon Object Storage when the host has temporary disk storage. When `NEON_STORAGE_BUCKET` is set, uploads use Neon; otherwise they use local `UPLOAD_DIR`. Incomplete Neon configuration fails at startup rather than saving files to temporary disk.

### Neon Object Storage

In Neon Console, choose the same project and branch as your backend database,
then open **Object storage** and create a bucket such as `portfolio-assets` with
access level **public_read**. This bucket holds public portfolio images and
resumes. A private bucket will return 403 for the permanent image URLs this app
uses. Neon bucket access levels cannot be changed after creation; create a new
public bucket if needed. See [Neon bucket setup](https://neon.com/docs/storage/buckets).

Create a branch-scoped credential with `storage:write` access (includes read).
Copy its `token_id` as the access key and `s3_secret_access_key` as the secret.
Use the branch's storage endpoint, not the Postgres hostname. These credentials
are for Neon and do not require an AWS account. See
[Neon storage credentials](https://neon.com/docs/storage/authentication).

Configure these variables in root `.env` locally and in the deployed backend's
environment settings. Keep the credentials on the backend:

```dotenv
NEON_STORAGE_BUCKET=portfolio-assets
AWS_ENDPOINT_URL_S3=https://YOUR-BRANCH-STORAGE-ENDPOINT
AWS_REGION=YOUR-STORAGE-REGION
AWS_ACCESS_KEY_ID=YOUR-NEON-CREDENTIAL-TOKEN-ID
AWS_SECRET_ACCESS_KEY=YOUR-NEON-S3-SECRET
# Optional full public bucket root when using a CDN/custom domain:
NEON_STORAGE_PUBLIC_URL=
```

Restart the backend, upload through the existing admin panel or `POST /api/media`,
and open the returned `data.url` without authentication to check public reads.
New files are uploaded to Neon with their detected MIME type. The existing upload
validation, database metadata and deletion flow also apply to Neon. The bucket
must already exist; the app does not create buckets or change their access.

Existing files are not transferred automatically when switching
providers. Copy them into Neon under the same media keys before switching, and
update stored profile/project/section URLs to the new public URLs. Media URLs
are computed using the active provider; there is no per-record provider field.
Use the same Neon branch/bucket locally and on the server if uploads should be
shared. For public assets with heavy traffic, Neon recommends putting a CDN in
front of the storage endpoint.

## Responses

```json
{ "success": true, "message": "Project created", "data": { ... } }
{ "success": false, "message": "Validation failed", "details": [{ "path": "title", "message": "..." }] }
```
