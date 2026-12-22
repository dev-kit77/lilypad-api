# Lilypad API Endpoints

## Overview

- **Base API path:** `/api`
- **Auth provider:** [Better Auth](https://www.better-auth.com/), mounted at `/api/auth/*`
- **Authorization roles:** `user`, `admin`
- **Docs UI:** `/swagger` - Mounted outside of Production
- **Rate limiting:** Applied globally per client IP. Responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`; when limited returns `429` with `Retry-After` and `{ "error": "RATE_LIMIT_EXCEEDED" }`.
- **Common auth behavior:** Session-protected routes return `401` when no valid session is present. Admin routes require an admin session with `403` for non-admin sessions.

## API Endpoint Tree

```md
/
├── /api
│ ├── GET / # Health/ping (ok, version, uptime) [public]
│ │
│ ├── /auth/\* # Better Auth handler [public/auth-managed]
│ │ ├── POST /sign-up/email # Create account
│ │ ├── POST /sign-in/email # Sign in
│ │ ├── POST /sign-out # Sign out current session
│ │ └── GET /get-session # Get current session/user (or null)
│ │
│ ├── /user # User routes [session required]
│ │ ├── GET / # Get current user's profile + settings
│ │ ├── PUT / # Update current user
│ │ ├── DELETE / # Delete/anonymise current user account
│ │ ├── GET /gdpr-sar # GDPR Article 15 SAR export
│ │ └── /:userid
│ │ ├── GET / # Get public profile for a user
│ │ └── POST /report # File a report against a user
│ │
│ ├── GET /feed-spatial?lat=&lon= # Nearby posts + replies within 1 km [session required]
│ │
│ ├── /content # Content routes [session required]
│ │ ├── GET / # Current user's posts and replies
│ │ └── /post
│ │ ├── POST / # Create a new post
│ │ └── /:postid
│ │ ├── GET / # Get a post by CUID
│ │ ├── POST / # File a report against a post
│ │ ├── PUT / # Update own post content
│ │ ├── DELETE / # Delete own post
│ │ ├── PUT /upvote # Toggle upvote on a post
│ │ └── /reply
│ │ ├── GET / # List replies to a post
│ │ └── POST / # Create a reply to a post
│ │
│ ├── /special # Report moderation routes [admin only]
│ │ ├── GET / # List unresolved reports
│ │ └── /:reportid
│ │ ├── GET / # Get a report by CUID
│ │ ├── PUT / # Update report
│ │ └── DELETE / # Delete a report
│ │
│ ├── /user/:userid/special # Admin user moderation [admin only]
│ │ └── PUT / # Ban/unban user
│ │
│ ├── /content/user/:userid/special # Admin content lookup [admin only]
│ │ └── GET / # Get all posts/comments for a user incl. hidden content
│ │
│ ├── /content/post/:postid/special # Admin post moderation [admin only]
│ │ ├── GET / # Get a post by CUID (admin view)
│ │ └── PUT / # Toggle post hidden status
│ │
│ └── /test # Test-only routes [non-production only]
│ └── POST /promote-admin # Promote user to admin
│
└── /swagger # Swagger UI docs [non-production only]
```

---

## Health

### `GET /api/`

- **Auth:** None
- **Description:** Ping/health check.

**Responses**

```json
200: {
  "ok": "boolean",
  "version": "number",
  "uptime": "number"
}
```

---

## Authentication (Better Auth)

Mounted via Better Auth handler at `/api/auth/*`.

### `POST /api/auth/sign-up/email`

- **Description:** Register a new user and create a session.

**Request body**

```json
{
  "name": "string (<= 100 chars)",
  "email": "string (valid email)",
  "password": "string (>= 8 chars)"
}
```

**Responses**

```json
200: {
  "token": "...",
  "user": {
    "id": "...",
    "name": "...",
    "email": "...",
    ...
  }
}
```

**Errors**

```json
400: { "code": "VALIDATION" }
422: Better Auth error
```

### `POST /api/auth/sign-in/email`

- **Description:** Sign in and create a session.

**Request body**

```json
{ "email": "string", "password": "string" }
```

**Responses**

```json
200: {
  "token": "...",
  "user": {
    "id": "...",
    "name": "...",
    "email": "...",
    ...
  }
}
```

- Set-Cookie Header

**Errors**

```json
401: { "error": "NO_SESSION" }
```

### `POST /api/auth/sign-out`

- **Auth:** Session
- **Description:** Sign out current session.

**Responses**

```json
200: { "success": true }
```

**Errors**

```json
401: { "error": "NO_SESSION" }
```

### `GET /api/auth/get-session`

- **Auth:** Session
- **Description:** Get current session and session user if exists.

**Responses**

```json
200: {
  "session": {
    "id": "...",
    "token": "...",
    "userid": "...",
    "expiresAt": "..."
  },
  "user": {
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "...",
    "...": "..."
  }
}
```

---

## User

### `GET /api/user`

- **Auth:** Session
- **Description:** Get the current user's profile and settings.

**Responses**

```json
200: {
  "user": {
    "userid": "string",
    "username": "string",
    "status": "string",
    "bio": "string",
    "settings": {
      "dark": "boolean",
      "anon": "boolean",
      "push": "boolean",
      "sysTheme": "boolean"
    }
  }
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
403: { "error": "USER_BANNED" }.
404: { "error": "INVALID_USER" }
```

### `PUT /api/user`

- **Auth:** Session
- **Description:** Update current user's profile/settings (at least one field required).

**Request body**

```json
{
  "username": "string (1-100 Chars.)",
  "status": "string (1-100 Chars.)",
  "bio": "string (1-100 Chars.)",
  "settings": {
    "dark": "boolean",
    "anon": "boolean",
    "push": "boolean",
    "sysTheme": "boolean"
  }
}
```

**Responses**

```json
200: {
  "user": {
    "userid": "string",
    "username": "string",
    "status": "string",
    "bio": "string",
    "settings": { "dark": "boolean", "anon": "boolean", "push": "boolean", "sysTheme": "boolean" }
  }
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_USER" }
500: { "error": "INTERNAL_SERVER" }
```

### `DELETE /api/user`

- **Auth:** Session
- **Description:** Delete/anonymise the current account. Deletes sessions/accounts, anonymises identity/profile, forces anon settings on; authored posts remain.

**Responses**

```json
200: { "status": "OK" }
```

**Errors**

```json
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_USER" }
500: { "error": "INTERNAL_SERVER" }
```

### `GET /api/user/gdpr-sar`

- **Auth:** Session
- **Description:** Export the current user's personal data (GDPR Article 15 SAR) as a downloadable JSON file.

**Responses**
```json
200: {
 "generatedAt": "ISO timestamp",
 "requestType": "GDPR_ARTICLE_15_SAR",
 "user": "full user object incl. profile + settings",
 "posts": "array of posts (includes _count: { upvotes, postReplies })",
 "reportsFiled": "array of reports",
 "reportsAgainstUser": "array of reports with reporter anonymised"
}
````

**Errors**

```json
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_USER" }
```

### `GET /api/user/:userid`

- **Auth:** Session
- **Description:** Get a public user profile.

**Path params**
`userid (CUID)`

**Responses**

```json
200: {
  "user": {
    "userid": "string",
    "username": "string",
    "bio": "string",
    "status": "string"
  }
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_USER" }
```

### `POST /api/user/:userid/report`

- **Auth:** Session
- **Description:** File a report against a user.

**Path params**
`userid (CUID)`

**Request body**

```json
{ "reason": "string (min. 1)", "content": "string (min. 1)" }
```

**Responses**

```json
200: {
  "report": {
    "id": "string",
    "userID": "string",
    "reason": "string",
    "content": "string",
    "time": "date-time",
    "resolved": "boolean",
    "action": "string",
    "reportedPostID": "string",
    "reportedUserID": "string"
  }
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

---

## Feed

### `GET /api/feed-spatial?lat=&lon=`

- **Auth:** Session
- **Description:** Return nearby posts within 1 km of the provided coordinates. Hidden Posts are Excluded

**Query params**
`lat (number,-90-90), lon (number, -180-180)`

**Responses**

```json
200: {
  "posts": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyCount": "number",
    "distanceKm": "number"
  }],
  "replies": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyingTo": "string",
    "replyCount": "number",
    "distanceKm": "number"
  }]
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
500: { "error": "INTERNAL_SERVER" }
```

---

## Content

### `GET /api/content`

- **Auth:** Session
- **Description:** Get the current user's own content.

**Responses**

```json
200: {
  "posts": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyCount": "number"
  }],
  "replies": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyingTo": "string",
    "replyCount": "number"
  }]
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
```

### `POST /api/content/post`

- **Auth:** Session
- **Description:** Create a new post at a locality. Reuses an existing nearby location within 1 meter when found.

**Request body**

```json
{
  "content": "string (1-255)",
  "locality": { "lat": "number (-90-90)", "lon": "number (-180-180)" }
}
```

**Responses**

```json
200: {
  "id": "string",
  "content": "string",
  "userID": "string",
  "username": "string",
  "time": "date-time",
  "updated": "date-time",
  "upvoted": "boolean",
  "upvotes": "number",
  "replyCount": "number",
  "distanceKm": "number"
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

### `GET /api/content/post/:postid`

- **Auth:** Session
- **Description:** Get a post by CUID.

**Path params**
`postid (CUID)`

**Responses**

```json
200: {
  "id": "string",
  "content": "string",
  "userID": "string",
  "username": "string",
  "time": "date-time",
  "updated": "date-time",
  "upvoted": "boolean",
  "upvotes": "number",
  "replyCount": "number",
  "distanceKm": "number"
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
403: { "error": "INVALID_USER" }
404: { "error": "INVALID_ID" }
```

### `POST /api/content/post/:postid`

- **Auth:** Session
- **Description:** File a report against a post.

**Path params**
`postid (CUID)`

**Request body**

```json
{ "reason": "string (min 1)", "content": "string (min 1)" }
```

**Responses**

```json
200: {
  "report":{
    "id": "string",
    "userID": "string",
    "reason": "string",
    "content": "string",
    "time": "date-time",
    "resolved": "boolean",
    "action": "string",
    "reportedPostID": "string",
    "reportedUserID": "string"
  }
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

### `PUT /api/content/post/:postid`

- **Auth:** Session
- **Description:** Update a post's content.

**Path params**
`postid (CUID)`
**Request body**

```json
{ "content": "string (min 1)" }
```

**Responses**

```json
200: {
  "id": "string",
  "content": "string",
  "userID": "string",
  "username": "string",
  "time": "date-time",
  "updated": "date-time",
  "upvoted": "boolean",
  "upvotes": "number",
  "replyCount": "number",
  "distanceKm": "number"
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "INVALID_USER" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

### `DELETE /api/content/post/:postid`

- **Auth:** Session
- **Description:** Delete a post.

**Path params**
`postid (CUID)`
**Responses**

```json
200: { "status": "OK" }
```

**Errors**

```json
- 401: { "error": "NO_SESSION" }
- 403:  { "error": "INVALID_USER" }
- 404:  { "error": "INVALID_ID" }
- 500:  { "error": "INVALID_FIELD" | "INTERNAL_SERVER" }
```

### `PUT /api/content/post/:postid/upvote`

- **Auth:** Session
- **Description:** Toggle the current user's upvote on a post.

**Path params**
`postid (CUID)`
**Responses**

```json
200: {
  "id": "string",
  "content": "string",
  "userID": "string",
  "username": "string",
  "time": "date-time",
  "updated": "date-time",
  "upvoted": "boolean",
  "upvotes": "number",
  "replyCount": "number"
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

### `GET /api/content/post/:postid/reply`

- **Auth:** Session
- **Description:** List replies to a post.

**Path params**
`postid (CUID)`
**Responses**

```json
200: {
  "replies": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyingTo": "string",
    "replyCount": "number"
  }]
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
```

### `POST /api/content/post/:postid/reply`

- **Auth:** Session
- **Description:** Create a reply to an existing post. Reply inherits the parent post's location.

**Path params**
`postid (CUID)`
**Request body**

```json
{ "content": "string (min 1)" }
```

**Responses**

```json
200: {
  "post": {
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyingTo": "string",
    "replyCount": "number"
    }
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
404: { "error": "INVALID_ID" }
500: { "error": "INTERNAL_SERVER" }
```

---

## Admin (Moderation)

All routes in this section require an **admin session**.

### `GET /api/special`

- **Auth:** Admin
- **Description:** List unresolved reports.

**Responses**

```json
200: {
  "reports": [{
    "id": "string",
    "userID": "string",
    "reason": "string",
    "content": "string",
    "time": "date-time",
    "resolved": "boolean",
    "action": "string",
    "reportedPostID": "string",
    "reportedUserID": "string"
  }]
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
500: { "error": "INTERNAL_SERVER" }
```

### `GET /api/special/:reportid`

- **Auth:** Admin
- **Description:** Get a report by CUID.

**Path params**
reportid

**Responses**

```json
200: {
  "reports": [{
    "id": "string",
    "userID": "string",
    "reason": "string",
    "content": "string",
    "time": "date-time",
    "resolved": "boolean",
    "action": "string",
    "reportedPostID": "string",
    "reportedUserID": "string"
  }]
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_ID" }
```

### `PUT /api/special/:reportid`

- **Auth:** Admin
- **Description:** Update a report's moderation state.

**Path params**
reportid

**Request body**

```json
{ "resolved": "boolean", "actionTaken": "string" }
```

**Responses**

```json
200: {
  "reports": [{
    "id": "string",
    "userID": "string",
    "reason": "string",
    "content": "string",
    "time": "date-time",
    "resolved": "boolean",
    "action": "string",
    "reportedPostID": "string",
    "reportedUserID": "string"
  }]
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_ID" }
```

### `DELETE /api/special/:reportid`

- **Auth:** Admin
- **Description:** Delete a report.

**Path params**
reportid

**Responses**

```json
200: { "status": "OK" }
```

**Errors**

```json
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_ID" }
```

### `PUT /api/user/:userid/special`

- **Auth:** Admin
- **Description:** Ban or unban a user. When `active` is `true` and `lengthOfBanInDays` is provided, sets `banExpires` to now + N days, otherwise if not ban is indefinite.

**Path params**
userid` (string)

**Request body**

```json
{ "active": "boolean", "lengthOfBanInDays": "integer >= 1" }
```

**Responses**

```json
200: { "status": "OK" }
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_USER" }
500: { "error": "INTERNAL_SERVER" }
```

### `GET /api/content/user/:userid/special`

- **Auth:** Admin
- **Description:** Get all posts and replies for a specific user.

**Path params**
userid` (string)

**Responses**

```json
200: {
  "posts": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyCount": "number"
  }],
  "replies": [{
    "id": "string",
    "content": "string",
    "userID": "string",
    "username": "string",
    "time": "date-time",
    "updated": "date-time",
    "upvoted": "boolean",
    "upvotes": "number",
    "replyingTo": "string",
    "replyCount": "number"
  }]
}
```

**Errors**

```json
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_USER" }
```

### `GET /api/content/post/:postid/special`

- **Auth:** Admin
- **Description:** Get a post by CUID.

**Path params**
`postid (CUID)`

**Responses**

```json
200: {
  "id": "string",
  "content": "string",
  "userID": "string",
  "username": "string",
  "time": "date-time",
  "updated": "date-time",
  "upvoted": "boolean",
  "upvotes": "number",
  "replyCount": "number"
}
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_ID" }
```

### `PUT /api/content/post/:postid/special`

- **Auth:** Admin
- **Description:** Toggle a post's `hidden` status.

**Path params**
`postid (CUID)`

**Responses**

```json
200: { "hidden": "boolean" }
```

**Errors**

```json
400: { "error": "INVALID_FIELD" }
401: { "error": "NO_SESSION" }
403: { "error": "FORBIDDEN_ROLE" }
404: { "error": "INVALID_ID" }
```

---

## Testing

### `POST /api/test/promote-admin`

- **Auth:** None
- **Description:** Promote a user to admin role. This endpoint will be depreciated and replaced by a proper admin initalization/promotion system but remains so testing can promote without direct database access until this is completed.

**Headers**
x-test-secret: <TEST_ADMIN_PROMOTE_SECRET>`

**Request body**

```json
{ "userid": "string" }
```

**Responses**

```json
200: { "ok": true }
```

**Errors**

```json
401: { "error": "Unauthorized" }
404: No response body
```

---

## Swagger

### `GET /swagger`

- **Auth:** None
- **Description:** Swagger UI for interactive API docs.
