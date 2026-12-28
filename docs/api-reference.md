# API reference

This lists all 112 requests the server answers. While the server runs, you can read and try the same list at <http://localhost:5000/api/docs>.

## Basics

- Every address below starts with `/api`, for example `http://localhost:5000/api/events`.
- Requests and answers are JSON. File uploads use `multipart/form-data`.
- Dates are ISO texts, such as `2027-06-12` or `2027-06-12T00:00:00.000Z`.
- Amounts are plain numbers in rupees.
- A new record answers `201`. Sending invitations answers `202`, because the emails go out after the answer. Everything else answers `200`.

### Log in

Send `POST /api/auth/login`:

```json
{ "email": "planner@eventcraft.local", "password": "..." }
```

The answer:

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "user": { "id": "6b2e090e93adeb8a884f5896", "name": "Ananya Sharma", "email": "planner@eventcraft.local", "role": "PLANNER" }
}
```

Add the access token to every other request:

```
Authorization: Bearer <accessToken>
```

It works for 15 minutes. Then send the refresh token to `POST /api/auth/refresh` for a new pair. Each refresh token works once.

### Who may call what

The tables name the kinds of user who may send a request. *Planner, administrator with `EDIT`* means that a planner also needs this access to the event:

| Access | On the screen | Allows |
| --- | --- | --- |
| `VIEW` | Can look | See everything in the event |
| `EDIT` | Can edit | Also change ceremonies, budget, guests, tasks and bookings |
| `ADMIN` | Can manage | Also manage co-planners and delete the event |

The owner of an event and administrators always have `ADMIN`.

Requests that start with `/bookings`, `/tasks`, `/reviews` or `/conversations` check inside the service that the record belongs to the caller. A planner needs `EDIT` on the event to change a booking.

### Errors

Every error has the same shape:

```json
{
  "error": {
    "code": "RULE_VIOLATION",
    "message": "The end date cannot be before the start date.",
    "details": [{ "code": "EVENT_DATE_ORDER", "message": "The end date cannot be before the start date." }]
  },
  "correlationId": "2298ea65-c49f-4fb4-bf60-37fae05f93bd"
}
```

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR`, `BAD_REQUEST` | A field is missing or wrong. `details` names each `field` |
| 401 | `UNAUTHORIZED` | Not logged in, or the token has run out |
| 403 | `FORBIDDEN` | This user may not do this |
| 404 | `NOT_FOUND` | There is no such record or address |
| 409 | `CONFLICT` or a more exact code, such as `EMAIL_TAKEN` or `DUPLICATE_EXPENSE` | It clashes with something that is already saved |
| 413 | `TOO_LARGE` | The file or the request is too big |
| 422 | `RULE_VIOLATION` | One or more business rules are broken. `details` lists all of them |
| 429 | `TOO_MANY_REQUESTS` | Over the limit of 300 requests a minute, or 30 in 15 minutes for login, registration and recovery |
| 500 | `INTERNAL_ERROR` | A fault in the server. Search the log for the `correlationId` |

### Long lists

Vendors, users and the audit log come in pages. Choose with `page` and `limit`:

```json
{ "items": [], "page": 1, "totalItems": 8, "totalPages": 1 }
```

### Categories

Vendors use one of these: `VENUE`, `CATERING`, `PHOTOGRAPHY`, `VIDEOGRAPHY`, `DECORATION`, `DJ_MUSIC`, `MAKEUP`, `MEHENDI`, `TRANSPORT`, `PANDIT_OFFICIANT`, `INVITATION_DESIGN`, `CHOREOGRAPHY`.

Budgets and expenses can also use `ATTIRE` and `MISCELLANEOUS`.

## Live updates

Connect with Socket.io to the same address and send the access token as `auth.token`.

| Direction | Message | Content | When |
| --- | --- | --- | --- |
| To the server | `event:join`, `event:leave` | The event id | An event page opens or closes |
| From the server | `event:changed` | `{ eventId, resource }` | Something in an open event changed |
| From the server | `notification:new` | The notification | The user has a new notification |
| From the server | `message:new` | The message | Someone wrote in a chat of the user |
| From the server | `conversation:changed` | `{ conversationId }` | The user was added to a chat |
| From the server | `booking:changed` | `{ bookingId }` | A booking of the user changed |
| From the server | `task:changed` | `{ taskId }` | A task of the user changed |

After a message, the client loads the new data with a normal request.

## All requests

- [Authentication](#authentication)
- [Events](#events)
- [Vendors](#vendors)
- [Bookings](#bookings)
- [Guests](#guests)
- [Budget](#budget)
- [Tasks](#tasks)
- [Communication](#communication)
- [Notifications](#notifications)
- [Reviews](#reviews)
- [Dashboards](#dashboards)
- [Analytics](#analytics)
- [Day-of coordination](#day-of-coordination)
- [Uploads](#uploads)
- [Administration](#administration)

## Authentication

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /auth/register` | Register a planner or vendor | Anyone |
| `POST /auth/login` | Log in with email and password | Anyone |
| `POST /auth/guest-login` | Log in with an invitation link | Anyone |
| `POST /auth/refresh` | Swap a refresh token for new tokens | Anyone |
| `POST /auth/logout` | End the session | Anyone |
| `POST /auth/forgot-password` | Email a password reset code | Anyone |
| `POST /auth/reset-password` | Set a new password with the code | Anyone |
| `GET /auth/profile` | Get the logged-in profile | Anyone logged in |
| `PUT /auth/profile` | Update the logged-in profile | Planner, vendor, administrator |
| `GET /auth/options` | List the available login methods | Anyone |
| `GET /auth/google` | Start Google login | Anyone |
| `GET /auth/google/callback` | Finish Google login | Anyone |

**Body: `POST /auth/register`**

| Field | Needed | Value |
| --- | --- | --- |
| `name` | Yes | text, up to 100 characters |
| `email` | Yes | email address |
| `password` | Yes | text, 8 to 72 characters with a lowercase letter, an uppercase letter and a number |
| `role` | Yes | `PLANNER`, `VENDOR` |

**Body: `POST /auth/login`**

| Field | Needed | Value |
| --- | --- | --- |
| `email` | Yes | email address |
| `password` | Yes | text, up to 200 characters |

**Body: `POST /auth/guest-login`**

| Field | Needed | Value |
| --- | --- | --- |
| `invitationToken` | Yes | text, up to 200 characters |

**Body: `POST /auth/refresh` and `POST /auth/logout`**

| Field | Needed | Value |
| --- | --- | --- |
| `refreshToken` | Yes | text, up to 200 characters |

**Body: `POST /auth/forgot-password`**

| Field | Needed | Value |
| --- | --- | --- |
| `email` | Yes | email address |

**Body: `POST /auth/reset-password`**

| Field | Needed | Value |
| --- | --- | --- |
| `email` | Yes | email address |
| `otp` | Yes | 6 digits |
| `newPassword` | Yes | text, 8 to 72 characters with a lowercase letter, an uppercase letter and a number |

**Body: `PUT /auth/profile`**

| Field | Needed | Value |
| --- | --- | --- |
| `name` | No | text, up to 100 characters |
| `phone` | No | phone number or empty text |
| `avatarUrl` | No | link from `/uploads` or a web link |
| `emailNotifications` | No | `true` or `false` |

## Events

With `includeTemplateSubEvents`, a new event also gets the ceremonies of the matching template. The checklist and the budget split are always added when a template matches.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /public/events/:shareCode` | Open a shared event page | Anyone |
| `GET /event-templates` | List event templates | Planner, administrator |
| `POST /events` | Create an event with its checklist | Planner |
| `GET /events` | List my events | Planner, administrator |
| `GET /events/:eventId` | Get one event | Planner, administrator with `VIEW` |
| `PUT /events/:eventId` | Update an event | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId` | Delete an event | Planner, administrator with `ADMIN` |
| `GET /events/:eventId/activity` | Get the activity feed | Planner, administrator with `VIEW` |
| `GET /events/:eventId/members` | List planners and booked vendors | Planner, administrator with `VIEW` |
| `POST /events/:eventId/collaborators` | Invite a co-planner or change access | Planner, administrator with `ADMIN` |
| `DELETE /events/:eventId/collaborators/:userId` | Remove a co-planner | Planner, administrator with `ADMIN` |
| `GET /events/:eventId/sub-events` | List ceremonies | Planner, administrator with `VIEW` |
| `POST /events/:eventId/sub-events` | Add a ceremony | Planner, administrator with `EDIT` |
| `PUT /events/:eventId/sub-events/:subEventId` | Update a ceremony | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/sub-events/:subEventId` | Remove a ceremony | Planner, administrator with `EDIT` |
| `POST /events/:eventId/sub-events/:subEventId/schedule-items` | Add a run-of-show item | Planner, administrator with `EDIT` |
| `PUT /events/:eventId/sub-events/:subEventId/schedule-items/:itemId` | Update a run-of-show item | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/sub-events/:subEventId/schedule-items/:itemId` | Remove a run-of-show item | Planner, administrator with `EDIT` |

**Body: `POST /events`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | Yes | text, up to 150 characters |
| `type` | Yes | `WEDDING`, `CORPORATE`, `BIRTHDAY`, `SOCIAL`, `CUSTOM` |
| `subType` | No | text, up to 50 characters |
| `description` | No | text, up to 2000 characters |
| `startDate` | Yes | date |
| `endDate` | Yes | date |
| `venue` | Yes | text, up to 200 characters |
| `totalBudget` | No | number, 0 or more. Default: `0` |
| `guestCountEstimate` | No | whole number, 0 to 100000. Default: `0` |
| `rsvpDeadline` | No | date or `null` |
| `includeTemplateSubEvents` | No | `true` or `false`. Default: `false` |

**Query: `GET /events`**

| Field | Needed | Value |
| --- | --- | --- |
| `status` | No | `PLANNING`, `IN_PROGRESS`, `COMPLETED`, `ARCHIVED` |

**Body: `PUT /events/:eventId`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | No | text, up to 150 characters |
| `description` | No | text, up to 2000 characters |
| `startDate` | No | date |
| `endDate` | No | date |
| `venue` | No | text, up to 200 characters |
| `guestCountEstimate` | No | whole number, 0 to 100000 |
| `rsvpDeadline` | No | date or `null` |
| `status` | No | `PLANNING`, `IN_PROGRESS`, `COMPLETED`, `ARCHIVED` |
| `emergencyContacts` | No | list, up to 20 |
| `emergencyContacts[].name` | Yes | text, up to 100 characters |
| `emergencyContacts[].role` | Yes | text, up to 100 characters |
| `emergencyContacts[].phone` | Yes | phone number |

**Body: `POST /events/:eventId/collaborators`**

| Field | Needed | Value |
| --- | --- | --- |
| `email` | Yes | email address |
| `permission` | Yes | `VIEW`, `EDIT`, `ADMIN` |

**Body: `POST /events/:eventId/sub-events` and `PUT /events/:eventId/sub-events/:subEventId`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | Yes | text, up to 150 characters |
| `date` | Yes | date |
| `startTime` | Yes | time as `HH:mm` |
| `endTime` | Yes | time as `HH:mm` |
| `venue` | No | text, up to 200 characters |
| `description` | No | text, up to 1000 characters |

**Body: `POST /events/:eventId/sub-events/:subEventId/schedule-items` and `PUT /events/:eventId/sub-events/:subEventId/schedule-items/:itemId`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | Yes | text, up to 150 characters |
| `startTime` | Yes | time as `HH:mm` |
| `responsiblePerson` | No | text, up to 100 characters |
| `status` | No | `PENDING`, `IN_PROGRESS`, `DONE`. Default: `PENDING` |

## Vendors

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /vendors/register` | Create a vendor profile for approval | Vendor |
| `GET /vendors` | Search approved vendors | Planner, vendor, administrator |
| `GET /vendors/me` | Get my vendor profile | Vendor |
| `PUT /vendors/me` | Update my vendor profile | Vendor |
| `PUT /vendors/me/availability` | Set the days I am not available | Vendor |
| `GET /vendors/:vendorId` | Get a vendor profile | Planner, vendor, administrator |
| `GET /vendors/:vendorId/availability` | Get blocked and booked days | Planner, vendor, administrator |

**Body: `POST /vendors/register`**

| Field | Needed | Value |
| --- | --- | --- |
| `businessName` | Yes | text, up to 150 characters |
| `category` | Yes | [category](#categories) |
| `description` | No | text, up to 2000 characters |
| `phone` | No | phone number |
| `services` | No | list of: text, up to 100 characters (up to 30 entries) |
| `priceRange.min` | Yes | number, 0 or more |
| `priceRange.max` | Yes | number, 0 or more |
| `priceRange.unit` | Yes | text, up to 50 characters |
| `serviceArea` | Yes | list of: text, up to 100 characters (up to 30 entries) |
| `documents` | No | list, up to 10 |
| `documents[].title` | Yes | text, up to 150 characters |
| `documents[].url` | Yes | link from `/uploads` or a web link |

**Query: `GET /vendors`**

| Field | Needed | Value |
| --- | --- | --- |
| `page` | No | whole number, 1 or more. Default: `1` |
| `limit` | No | whole number, 1 to 50. Default: `12` |
| `search` | No | text, up to 100 characters |
| `category` | No | [category](#categories) |
| `location` | No | text, up to 100 characters |
| `minRating` | No | number, 0 to 5 |
| `maxPrice` | No | number, 0 or more |
| `availableOn` | No | date |
| `sortBy` | No | `RATING`, `PRICE_LOW`, `PRICE_HIGH`, `NEWEST`. Default: `RATING` |

**Body: `PUT /vendors/me`**

| Field | Needed | Value |
| --- | --- | --- |
| `businessName` | No | text, up to 150 characters |
| `description` | No | text, up to 2000 characters |
| `phone` | No | phone number |
| `services` | No | list of: text, up to 100 characters (up to 30 entries) |
| `priceRange.min` | Yes | number, 0 or more |
| `priceRange.max` | Yes | number, 0 or more |
| `priceRange.unit` | Yes | text, up to 50 characters |
| `serviceArea` | No | list of: text, up to 100 characters (up to 30 entries) |
| `packages` | No | list, up to 20 |
| `packages[].name` | Yes | text, up to 100 characters |
| `packages[].description` | No | text, up to 500 characters |
| `packages[].price` | Yes | number, 0 or more |
| `portfolio` | No | list, up to 30 |
| `portfolio[].title` | Yes | text, up to 150 characters |
| `portfolio[].url` | Yes | link from `/uploads` or a web link |
| `dailyCapacity` | No | whole number, 1 to 50 |

**Body: `PUT /vendors/me/availability`**

| Field | Needed | Value |
| --- | --- | --- |
| `blockedDates` | Yes | list of: date (up to 366 entries) |

## Bookings

Without `milestones`, confirming creates the usual plan: 30% within 3 days, 40% halfway and 30% on the event day. Your own milestones must add up to the agreed price.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /events/:eventId/bookings` | Ask a vendor for a booking | Planner, administrator with `EDIT` |
| `GET /events/:eventId/bookings` | List the bookings of an event | Planner, administrator with `VIEW` |
| `GET /bookings` | List the bookings I received as a vendor | Vendor |
| `GET /bookings/:bookingId` | Get one booking | Planner, vendor, administrator |
| `PUT /bookings/:bookingId/quote` | Vendor sends or revises a quote | Vendor |
| `PUT /bookings/:bookingId/counter-offer` | Planner asks for a different price | Planner, administrator |
| `PUT /bookings/:bookingId/confirm` | Confirm the quote and create payments | Planner, administrator |
| `PUT /bookings/:bookingId/contract` | Attach the signed contract | Planner, vendor, administrator |
| `PUT /bookings/:bookingId/milestones/:milestoneId/pay` | Record a payment to the vendor | Planner, administrator |
| `PUT /bookings/:bookingId/complete` | Mark the booking as completed | Planner, administrator |
| `PUT /bookings/:bookingId/cancel` | Cancel the booking | Planner, vendor, administrator |
| `PUT /bookings/:bookingId/check-in` | Check the vendor in on the day | Planner, vendor, administrator |

**Body: `POST /events/:eventId/bookings`**

| Field | Needed | Value |
| --- | --- | --- |
| `vendorId` | Yes | id |
| `subEventId` | No | id or `null` |
| `package` | No | text, up to 100 characters |
| `message` | No | text, up to 2000 characters |
| `requestedDate` | Yes | date |

**Query: `GET /bookings`**

| Field | Needed | Value |
| --- | --- | --- |
| `status` | No | `REQUESTED`, `QUOTED`, `NEGOTIATING`, `CONFIRMED`, `CONTRACT_SIGNED`, `DEPOSIT_PAID`, `COMPLETED`, `CANCELLED` |

**Body: `PUT /bookings/:bookingId/quote` and `PUT /bookings/:bookingId/counter-offer`**

| Field | Needed | Value |
| --- | --- | --- |
| `amount` | Yes | number, 0 or more |
| `note` | No | text, up to 1000 characters |

**Body: `PUT /bookings/:bookingId/confirm`**

| Field | Needed | Value |
| --- | --- | --- |
| `milestones` | No | list, up to 12 |
| `milestones[].title` | Yes | text, up to 100 characters |
| `milestones[].amount` | Yes | number, 0 or more |
| `milestones[].dueDate` | Yes | date |

**Body: `PUT /bookings/:bookingId/contract`**

| Field | Needed | Value |
| --- | --- | --- |
| `contractUrl` | Yes | link from `/uploads` or a web link |

**Body: `PUT /bookings/:bookingId/milestones/:milestoneId/pay`**

| Field | Needed | Value |
| --- | --- | --- |
| `paymentMethod` | Yes | `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE` |
| `reference` | No | text, up to 100 characters |

**Body: `PUT /bookings/:bookingId/cancel`**

| Field | Needed | Value |
| --- | --- | --- |
| `reason` | Yes | text, up to 500 characters |

**Body: `PUT /bookings/:bookingId/check-in`**

| Field | Needed | Value |
| --- | --- | --- |
| `isCheckedIn` | Yes | `true` or `false` |

## Guests

The import takes a `.csv` or `.xlsx` file of up to 2 MB in the form field `file`. Rows with mistakes are skipped and listed in the answer.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /guest-portal` | Open my invitation as a guest | Guest |
| `GET /events/:eventId/guests` | List and filter guests | Planner, administrator with `VIEW` |
| `POST /events/:eventId/guests` | Add a guest | Planner, administrator with `EDIT` |
| `POST /events/:eventId/guests/import` | Import guests from CSV or Excel | Planner, administrator with `EDIT` |
| `GET /events/:eventId/guests/rsvp-summary` | Count the RSVP answers | Planner, administrator with `VIEW` |
| `POST /events/:eventId/guests/broadcast` | Send an update to guests | Planner, administrator with `EDIT` |
| `GET /events/:eventId/guests/broadcast` | List the updates sent | Planner, administrator with `VIEW` |
| `PUT /events/:eventId/guests/:guestId` | Update a guest | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/guests/:guestId` | Remove a guest | Planner, administrator with `EDIT` |
| `GET /events/:eventId/guests/:guestId/invitation-link` | Get the private invitation link | Planner, administrator with `EDIT` |
| `PUT /events/:eventId/guests/:guestId/rsvp` | Answer an invitation | Planner, guest, administrator |
| `GET /events/:eventId/invitations` | Get the invitation design | Planner, administrator with `VIEW` |
| `PUT /events/:eventId/invitations` | Save the invitation design | Planner, administrator with `EDIT` |
| `POST /events/:eventId/invitations/send` | Email the invitations | Planner, administrator with `EDIT` |
| `GET /events/:eventId/tables` | List seating tables | Planner, administrator with `VIEW` |
| `POST /events/:eventId/tables` | Add a table | Planner, administrator with `EDIT` |
| `PUT /events/:eventId/tables/:tableId` | Update a table | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/tables/:tableId` | Remove a table | Planner, administrator with `EDIT` |
| `PUT /events/:eventId/seating` | Seat a guest at a table | Planner, administrator with `EDIT` |

**Query: `GET /events/:eventId/guests`**

| Field | Needed | Value |
| --- | --- | --- |
| `side` | No | `BRIDE`, `GROOM`, `BOTH`, `HOST` |
| `group` | No | text, up to 100 characters |
| `priority` | No | `LOW`, `MEDIUM`, `HIGH` |
| `rsvpStatus` | No | `PENDING`, `ATTENDING`, `DECLINED` |
| `search` | No | text, up to 100 characters |

**Body: `POST /events/:eventId/guests` and `PUT /events/:eventId/guests/:guestId`**

| Field | Needed | Value |
| --- | --- | --- |
| `name` | Yes | text, up to 100 characters |
| `email` | No | email address |
| `phone` | No | phone number |
| `side` | No | `BRIDE`, `GROOM`, `BOTH`, `HOST`. Default: `BOTH` |
| `group` | No | text, up to 100 characters |
| `priority` | No | `LOW`, `MEDIUM`, `HIGH`. Default: `MEDIUM` |
| `plusOnes` | No | whole number, 0 to 20. Default: `0` |

**Body: `POST /events/:eventId/guests/broadcast`**

| Field | Needed | Value |
| --- | --- | --- |
| `subject` | Yes | text, up to 150 characters |
| `message` | Yes | text, up to 3000 characters |
| `segment.side` | No | `BRIDE`, `GROOM`, `BOTH`, `HOST` |
| `segment.group` | No | text, up to 100 characters |
| `segment.priority` | No | `LOW`, `MEDIUM`, `HIGH` |
| `segment.rsvpStatus` | No | `PENDING`, `ATTENDING`, `DECLINED` |

**Body: `PUT /events/:eventId/guests/:guestId/rsvp`**

| Field | Needed | Value |
| --- | --- | --- |
| `status` | Yes | `PENDING`, `ATTENDING`, `DECLINED` |
| `mealPreference` | No | `VEGETARIAN`, `NON_VEGETARIAN`, `VEGAN`, `JAIN` |
| `dietaryNotes` | No | text, up to 500 characters |
| `plusOnes` | No | whole number, 0 to 20. Default: `0` |

**Body: `PUT /events/:eventId/invitations`**

| Field | Needed | Value |
| --- | --- | --- |
| `templateKey` | Yes | `ROYAL`, `FESTIVE`, `SIMPLE` |
| `subject` | Yes | text, up to 150 characters |
| `heading` | Yes | text, up to 150 characters |
| `message` | Yes | text, up to 3000 characters |

**Body: `POST /events/:eventId/invitations/send`**

| Field | Needed | Value |
| --- | --- | --- |
| `guestIds` | No | list of: id (up to 2000 entries) |

**Body: `POST /events/:eventId/tables` and `PUT /events/:eventId/tables/:tableId`**

| Field | Needed | Value |
| --- | --- | --- |
| `name` | Yes | text, up to 60 characters |
| `capacity` | Yes | whole number, 1 to 100 |

**Body: `PUT /events/:eventId/seating`**

| Field | Needed | Value |
| --- | --- | --- |
| `guestId` | Yes | id |
| `tableId` | Yes | id or `null` |

## Budget

If an expense with the same title, amount and category was added in the last 24 hours, a new one is refused with `409` and the code `DUPLICATE_EXPENSE`. Send it again with `allowDuplicate: true` to save it anyway.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /events/:eventId/budget` | Set the total budget and categories | Planner, administrator with `EDIT` |
| `GET /events/:eventId/budget/summary` | Get spent and allocated amounts | Planner, administrator with `VIEW` |
| `GET /events/:eventId/budget/suggestions` | Suggest a split by category | Planner, administrator with `VIEW` |
| `GET /events/:eventId/budget/export` | Download the report as PDF or CSV | Planner, administrator with `VIEW` |
| `GET /events/:eventId/expenses` | List expenses | Planner, administrator with `VIEW` |
| `POST /events/:eventId/expenses` | Log an expense | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/expenses/:expenseId` | Delete an expense | Planner, administrator with `EDIT` |

**Body: `POST /events/:eventId/budget`**

| Field | Needed | Value |
| --- | --- | --- |
| `totalBudget` | Yes | number, 0 or more |
| `allocations` | Yes | list |
| `allocations[].category` | Yes | [category](#categories) |
| `allocations[].amount` | Yes | number, 0 or more |
| `alertThresholds` | No | list of: whole number, 1 to 200 (up to 6 entries) |

**Query: `GET /events/:eventId/budget/suggestions`**

| Field | Needed | Value |
| --- | --- | --- |
| `totalBudget` | Yes | number, 0 or more |

**Query: `GET /events/:eventId/budget/export`**

| Field | Needed | Value |
| --- | --- | --- |
| `format` | No | `pdf`, `csv`. Default: `pdf` |

**Body: `POST /events/:eventId/expenses`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | Yes | text, up to 150 characters |
| `amount` | Yes | number, 0 or more |
| `category` | Yes | [category](#categories) |
| `vendorId` | No | id or `null` |
| `paymentMethod` | Yes | `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE` |
| `receipt` | No | link from `/uploads` or a web link |
| `date` | Yes | date |
| `allowDuplicate` | No | `true` or `false`. Default: `false` |

## Tasks

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /tasks/assigned` | List tasks assigned to me | Planner, vendor |
| `PUT /tasks/:taskId/status` | Update the status of my task | Planner, vendor |
| `POST /events/:eventId/tasks` | Create a task | Planner, administrator with `EDIT` |
| `GET /events/:eventId/tasks` | List tasks as list, kanban or timeline | Planner, administrator with `VIEW` |
| `PUT /events/:eventId/tasks/:taskId` | Update a task | Planner, administrator with `EDIT` |
| `DELETE /events/:eventId/tasks/:taskId` | Delete a task | Planner, administrator with `EDIT` |

**Body: `PUT /tasks/:taskId/status`**

| Field | Needed | Value |
| --- | --- | --- |
| `status` | Yes | `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` |

**Body: `POST /events/:eventId/tasks`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | Yes | text, up to 200 characters |
| `description` | No | text, up to 2000 characters |
| `assigneeId` | No | id or `null` |
| `subEventId` | No | id or `null` |
| `priority` | No | `LOW`, `MEDIUM`, `HIGH`, `URGENT`. Default: `MEDIUM` |
| `startDate` | No | date or `null` |
| `dueDate` | Yes | date |
| `isMilestone` | No | `true` or `false`. Default: `false` |
| `dependencies` | No | list of: id (up to 50 entries) |
| `status` | No | `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE`. Default: `TODO` |

**Query: `GET /events/:eventId/tasks`**

| Field | Needed | Value |
| --- | --- | --- |
| `view` | No | `list`, `kanban`, `timeline`. Default: `list` |

**Body: `PUT /events/:eventId/tasks/:taskId`**

| Field | Needed | Value |
| --- | --- | --- |
| `title` | No | text, up to 200 characters |
| `description` | No | text, up to 2000 characters |
| `assigneeId` | No | id or `null` |
| `subEventId` | No | id or `null` |
| `priority` | No | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `startDate` | No | date or `null` |
| `dueDate` | No | date |
| `isMilestone` | No | `true` or `false` |
| `dependencies` | No | list of: id (up to 50 entries) |
| `status` | No | `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` |

## Communication

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /events/:eventId/conversations` | Start a direct or group chat | Planner, administrator with `VIEW` |
| `GET /events/:eventId/conversations` | List my chats for one event | Planner, administrator with `VIEW` |
| `POST /bookings/:bookingId/conversation` | Open the chat about a booking | Planner, vendor, administrator |
| `GET /conversations` | List all my chats | Planner, vendor, administrator |
| `GET /conversations/:conversationId/messages` | Read messages | Planner, vendor, administrator |
| `POST /conversations/:conversationId/messages` | Send a message | Planner, vendor, administrator |

**Body: `POST /events/:eventId/conversations`**

| Field | Needed | Value |
| --- | --- | --- |
| `type` | No | `DIRECT`, `GROUP`. Default: `DIRECT` |
| `title` | No | text, up to 100 characters |
| `participantIds` | Yes | list of: id (up to 50 entries) |

**Query: `GET /conversations/:conversationId/messages`**

| Field | Needed | Value |
| --- | --- | --- |
| `before` | No | date |

**Body: `POST /conversations/:conversationId/messages`**

| Field | Needed | Value |
| --- | --- | --- |
| `content` | No | text, up to 5000 characters |
| `attachments` | No | list, up to 5 |
| `attachments[].name` | Yes | text, up to 200 characters |
| `attachments[].url` | Yes | link from `/uploads` or a web link |

## Notifications

The list answers `{ "items", "unreadCount" }`.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /notifications` | List my notifications | Anyone logged in |
| `PUT /notifications/read-all` | Mark all as read | Anyone logged in |
| `PUT /notifications/:notificationId/read` | Mark one as read | Anyone logged in |

## Reviews

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /bookings/:bookingId/review` | Rate a vendor after the event | Planner |
| `GET /bookings/:bookingId/review` | Get the review of a booking | Planner, vendor, administrator |
| `GET /vendors/:vendorId/reviews` | List the reviews of a vendor | Planner, vendor, administrator |
| `PUT /reviews/:reviewId/reply` | Vendor replies to a review | Vendor |

**Body: `POST /bookings/:bookingId/review`**

| Field | Needed | Value |
| --- | --- | --- |
| `rating` | Yes | whole number, 1 to 5 |
| `comment` | No | text, up to 2000 characters |

**Body: `PUT /reviews/:reviewId/reply`**

| Field | Needed | Value |
| --- | --- | --- |
| `vendorReply` | Yes | text, up to 1000 characters |

## Dashboards

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /dashboard` | Get my dashboard as planner or vendor | Planner, vendor |
| `GET /events/:eventId/dashboard` | Get the dashboard of one event | Planner, administrator with `VIEW` |

## Analytics

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /events/:eventId/analytics` | Get cost, guest, task and vendor reports | Planner, administrator with `VIEW` |

## Day-of coordination

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /events/:eventId/day-plan` | Get the live plan for one day | Planner, administrator with `VIEW` |

**Query: `GET /events/:eventId/day-plan`**

| Field | Needed | Value |
| --- | --- | --- |
| `day` | No | date |

## Uploads

Send the file in the form field `file`: JPG, PNG, WebP or PDF, up to 10 MB. The answer is `{ "url", "name" }`. Use that `url` in other requests, for example as `contractUrl`.

| Request | What it does | Who may call it |
| --- | --- | --- |
| `POST /uploads` | Upload an image or PDF and get its link | Planner, vendor, administrator |

## Administration

| Request | What it does | Who may call it |
| --- | --- | --- |
| `GET /admin/vendors/pending` | List vendors waiting for approval | Administrator |
| `PUT /admin/vendors/:vendorId/approve` | Approve a vendor | Administrator |
| `PUT /admin/vendors/:vendorId/reject` | Reject a vendor with a reason | Administrator |
| `GET /admin/analytics` | Get platform analytics | Administrator |
| `GET /admin/audit-logs` | List audit logs | Administrator |
| `GET /admin/users` | List and search users | Administrator |
| `PUT /admin/users/:userId/status` | Suspend or reactivate an account | Administrator |
| `DELETE /admin/users/:userId` | Delete an account | Administrator |
| `POST /admin/event-templates` | Create an event template | Administrator |
| `PUT /admin/event-templates/:templateId` | Update an event template | Administrator |
| `DELETE /admin/event-templates/:templateId` | Delete an event template | Administrator |
| `GET /admin/config` | Get platform settings | Administrator |
| `PUT /admin/config` | Update platform settings | Administrator |

**Body: `PUT /admin/vendors/:vendorId/reject`**

| Field | Needed | Value |
| --- | --- | --- |
| `reason` | Yes | text, up to 500 characters |

**Query: `GET /admin/audit-logs`**

| Field | Needed | Value |
| --- | --- | --- |
| `page` | No | whole number, 1 or more. Default: `1` |
| `limit` | No | whole number, 1 to 100. Default: `20` |
| `resource` | No | text, up to 50 characters |

**Query: `GET /admin/users`**

| Field | Needed | Value |
| --- | --- | --- |
| `page` | No | whole number, 1 or more. Default: `1` |
| `limit` | No | whole number, 1 to 100. Default: `20` |
| `role` | No | `SUPER_ADMIN`, `PLANNER`, `VENDOR`, `GUEST` |
| `status` | No | `ACTIVE`, `SUSPENDED` |
| `search` | No | text, up to 100 characters |

**Body: `PUT /admin/users/:userId/status`**

| Field | Needed | Value |
| --- | --- | --- |
| `status` | Yes | `ACTIVE`, `SUSPENDED` |

**Body: `POST /admin/event-templates` and `PUT /admin/event-templates/:templateId`**

| Field | Needed | Value |
| --- | --- | --- |
| `name` | Yes | text, up to 100 characters |
| `type` | Yes | `WEDDING`, `CORPORATE`, `BIRTHDAY`, `SOCIAL`, `CUSTOM` |
| `subType` | No | text, up to 50 characters |
| `subEvents` | No | list, up to 20 |
| `subEvents[].title` | Yes | text, up to 200 characters |
| `subEvents[].dayOffset` | Yes | whole number, 0 to 30 |
| `subEvents[].startTime` | Yes | time as `HH:mm` |
| `subEvents[].endTime` | Yes | time as `HH:mm` |
| `checklist` | No | list, up to 100 |
| `checklist[].title` | Yes | text, up to 200 characters |
| `checklist[].daysBefore` | Yes | whole number, 0 to 730 |
| `checklist[].priority` | Yes | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `budgetSplits` | No | list |
| `budgetSplits[].category` | Yes | [category](#categories) |
| `budgetSplits[].percentage` | Yes | number, 0 to 100 |

**Body: `PUT /admin/config`**

| Field | Needed | Value |
| --- | --- | --- |
| `duplicateExpenseWindowHours` | Yes | whole number, 0 to 720 |
| `budgetAlertThresholds` | Yes | list of: whole number, 1 to 200 (up to 6 entries) |
| `paymentReminderDays` | Yes | whole number, 0 to 60 |
| `taskReminderDays` | Yes | whole number, 0 to 60 |
| `rsvpReminderDays` | Yes | whole number, 0 to 60 |
