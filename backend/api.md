# TRAIC Backend API

Base URL: `http://localhost:5000` (the frontend calls the same paths on its own address, and Next.js forwards them).

## Conventions

- Every `POST` needs `Content-Type: application/json`, even with an empty body (`{}`). The body limit is 5 MB.
- Authentication uses two `HttpOnly`, `SameSite=Strict` cookies: `access` (JWT, 15 minutes) and `refresh` (rotated on each use, 7 days from login). On `401`, call `/api/refresh` once and retry.
- A successful action returns `200` with `{ "message"?: ... }`. With no message, the body is `{}`.
- Every error returns `{ "error": "Readable message" }`.

| Status | Meaning |
|---|---|
| 400 | Missing or invalid value, or duplicate record |
| 401 | Not logged in, or wrong login details |
| 403 | Your role cannot do this |
| 404 | Unknown action or member not found |
| 409 | Conflict (stock, already handled, last coordinator) |
| 415 | Body is not JSON |
| 429 | Too many attempts |
| 500 / 502 / 503 | Server error / image upload failed / email or ImageKit not set up |

**Roles:** `coordinator`, `co_coordinator`, `convener`, `member`. Below, *Admins* means the first three, *Stock* means coordinator and co-coordinator, and *Any* means any logged-in member.

Field types: `residence` is `hosteller` or `day_scholar`. `timeline` looks like `2023-27`. `image` is a data URL (`data:image/png;base64,...`; JPG, PNG or WebP, under 3 MB).

---

## Public endpoints (no login)

### GET /api/public
```json
{
  "projects": [{ "title": "Rover", "description": null, "image_url": null, "kind": "hardware", "link": null,
                 "team": [{ "name": "Om", "leader": true }] }],
  "showcase": [{ "kind": "patent", "title": "...", "summary": "<p>sanitised HTML</p>" }],
  "people":   [{ "name": "Om", "role": "coordinator", "course": "B.Tech", "specialization": "CSE",
                 "timeline": "2023-27", "year": 3, "joined_at": "ISO date", "left_at": null,
                 "contribution": null, "photo_url": null }]
}
```
Only `completed` projects are listed. People with a `left_at` value are alumni.

### POST /api/apply
Body: `name, email, phone, year, course, specialization, residence` (all required), `message` (optional). `website` is a spam trap and must stay empty.
Returns `{}`. A second pending application for the same email is silently ignored. Limit: 30 applications per hour in total.

### POST /api/login
Body: `{ "email", "password" }`. Returns `{}` and sets both cookies. A temporary password from "forgot" becomes the real password when first used. Five failures block that email for 15 minutes.

### POST /api/forgot
Body: `{ "email" }`. Always returns the same `{ "message" }`, whether or not the email exists. At most one email per address every 15 minutes; the temporary password lasts 30 minutes.

### POST /api/refresh
Body: `{}`. Uses the `refresh` cookie, sets new cookies and returns `{}`.

### POST /api/logout
Body: `{}`. Ends the session, clears the cookies and returns `{}`.

---

## Logged-in reads

### GET /api/state (Any)
```json
{
  "me": { "id": 1, "name": "", "role": "", "sid": "session uuid", "email": "", "phone": "", "year": 3, "course": "",
          "specialization": "", "residence": "", "photo_url": null, "joined_at": "", "timeline": "" },
  "projects": [{ "id": 1, "title": "", "description": null, "status": "new|running|completed", "image_url": null,
                 "kind": "software|hardware", "link": null, "components_used": [{ "name": "ESP32", "quantity": 2 }],
                 "leader": "Om", "leader_id": 1, "team": [{ "id": 1, "name": "Om" }],
                 "accepted": true, "is_leader": true }],
  "components": [{ "id": 1, "name": "", "total": 5, "damaged": 0, "available": 3 }],
  "requests": [{ "id": 1, "member": "", "project": "", "component": "", "quantity": 1,
                 "status": "pending|issued|rejected|returned", "decided_by": null,
                 "requested": "29 Dec 2026", "decided": null }],
  "applications": [{ "id": 1, "name": "", "email": "", "phone": "", "year": 2, "course": "",
                     "specialization": "", "residence": "", "message": "" }],
  "alumni":  [{ "id": 1, "name": "", "role": "", "contribution": "", "photo_url": null }],
  "members": [{ "id": 1, "name": "", "email": "", "phone": "", "year": 2, "course": "", "specialization": "",
                "residence": "", "role": "", "photo_url": null, "timeline": "" }]
}
```
`applications`, `alumni` and `members` are empty for ordinary members, who also see only their own or their team's `requests`. `accepted` is `null` (not invited), `false` (invited) or `true` (joined).

### GET /api/activity (Coordinator)
Query (all optional): `q` (searches name and action), `name`, `action`, `date` (`YYYY-MM-DD`, India time), `page` (20 rows per page).
```json
{
  "total": 42,
  "rows": [{ "id": 42, "at": "29 Dec 2026 10:15", "name": "Om", "action": "addMember", "details": "{JSON text}" }],
  "names": ["Om"],
  "actions": ["addMember"]
}
```

---

## Actions: POST /api/{action}

All need login. Successful actions by Admins are recorded in the activity log.

### Members

| Action | Who | Body | `message` returned |
|---|---|---|---|
| `addMember` | Admins | `name, email, phone, year, course, specialization, residence, timeline?` | Text with mail status and temporary password. `addMember`, `importMembers` and an accepting `decide` email the login details |
| `importMembers` | Admins | `rows`: 1–500 objects with `addMember` fields | `[{ name, email, password }]` |
| `addAlumni` | Admins | `name, email, timeline, role`, optional `course, specialization, phone, contribution, image`. Needs `ENABLE_ALUMNI_PORTAL=true`; timeline must have ended | none |
| `setRole` | Coordinator, Convener | `id, role` | none |
| `setTimeline` | Admins | `id, timeline` (empty clears it) | none |
| `removeMember` | Admins | `id, contribution?`. Fails if they hold components or lead an open project | none |
| `resetPassword` | Admins | `id` | Text containing the temporary password |
| `decide` | Admins | `id` (application), `accept` (boolean) | Temporary password text if accepted |

Co-coordinators can act only on ordinary members. The last active coordinator cannot be removed, demoted or given a timeline.

### Own account

| Action | Who | Body |
|---|---|---|
| `updateProfile` | Any | Only the fields to change: `name, email, phone, year, course, specialization, residence`. Changing `email` also needs `current` (password) |
| `changePassword` | Any | `current, password` (8+ characters). Ends your other sessions |
| `setImage` | Any | `kind` (`member` or `project`), `id, image`. Members change their own photo; Admins any photo. Project images: leader or Stock |

### Projects and teams

| Action | Who | Body |
|---|---|---|
| `addProject` | Any | `title, kind`, optional `description, link, components: [{ name, quantity }], image` |
| `editProject` | Leader or Stock | `id` plus all `addProject` fields. Omitted `description`, `link` or `components` are cleared; `image` is kept if omitted |
| `setStatus` | Stock | `id, status` |
| `invite` | Leader | `id, email` |
| `join` | Any invited member | `id` |
| `setLeader` | Leader or Stock | `id, member_id`. A leader can choose only a joined teammate |

### Inventory and requests

| Action | Who | Body |
|---|---|---|
| `addComponent` | Stock | `name, total` |
| `editComponent` | Stock | `id` and any of `name, total, damaged` |
| `importComponents` | Stock | `rows: [{ name, total, damaged? }]`. Existing names are overwritten. `message` is an array of `null` |
| `requestComponent` | Joined team member | `project_id, component_id, quantity` |
| `assign` | Stock | `project_id, component_id, quantity` (issues immediately, recorded against the leader) |
| `approve` / `reject` | Stock | `id` (request) |
| `giveBack` | Stock | `id` (request) |

Imports are all or nothing; the error names the failing Excel row.

### Public showcase

| Action | Who | Body |
|---|---|---|
| `publish` | Stock | `kind` (`work` or `patent`), `title, summary` (HTML; only basic formatting and links are kept) |

---

## Example

```bash
curl -c jar -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"your-password"}' http://localhost:5000/api/login
curl -b jar http://localhost:5000/api/state
```
