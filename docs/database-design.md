# Database design

EventCraft uses MongoDB through Mongoose. There are 20 collections. The structure of each one is in a `*.model.ts` file in `server/src/modules`.

## How the records are connected

![The main collections and how they are connected](images/database-relations.svg)

- An event belongs to one planner. Ceremonies, bookings, guests, tasks, expenses and chats point to their event with `eventId`.
- A user with the role `VENDOR` has one vendor profile. Bookings point to the profile, not to the user.
- Records point to each other by id. Mongoose loads the other record when a page needs it.

## Main decisions

| Decision | Reason |
| --- | --- |
| Offers and payments are inside the booking | They are always read together, and one save changes the status and the payments at the same time |
| Co-planners and the invitation design are inside the event | They are small, and every access check needs the co-planners |
| Guests, tasks and expenses have their own collections | There can be hundreds of them, and pages filter and sort them |
| `spent` is stored for each budget category | The budget page opens quickly. The number is added up again from the expenses after each change, so it cannot drift |
| Secrets are stored as hashes | A copy of the database does not reveal passwords, login tokens or reset codes. The exception is `invitationToken`, because planners must be able to copy the link again |
| No transactions | They need a MongoDB replica set, and the app should run on a simple local installation. Booking steps and payments are written so that only the first of two simultaneous changes to the same booking succeeds |

## Deleting

- **An event** takes its ceremonies, bookings, guests, tables, tasks, budget, expenses, updates, chats and activity with it. Reviews stay, because they describe the vendor. The event itself is deleted last, so a failed delete can be repeated.
- **A user** is not removed. The name, email address, phone number, picture and password are erased, and the status becomes `DELETED`. The audit log keeps the name it recorded at the time.
- **Old records** disappear by themselves: notifications after 90 days, logins after 7 days and password codes after 10 minutes.

## Collections

Every record also has an `_id`, which the API sends as `id`. Unless noted, it also has `createdAt` and `updatedAt`. A name such as `offers[].amount` means the field `amount` in each entry of the list `offers`.

- People and logins: [User](#user), [RefreshToken](#refreshtoken), [PasswordReset](#passwordreset)
- Events: [Event](#event), [SubEvent](#subevent), [EventTemplate](#eventtemplate)
- Vendors and bookings: [Vendor](#vendor), [Booking](#booking), [Review](#review)
- Guests: [Guest](#guest), [SeatingTable](#seatingtable), [Broadcast](#broadcast)
- Budget and tasks: [BudgetItem](#budgetitem), [Expense](#expense), [Task](#task)
- Messages: [Conversation](#conversation), [Message](#message), [Notification](#notification)
- Platform: [SystemConfig](#systemconfig), [AuditLog](#auditlog)

## People and logins

### User

Everyone who logs in. Guests are not stored here, because they use their invitation link. Collection: `users`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `name` | text | Yes |  |
| `email` | text | Yes |  |
| `passwordHash` | text | No | Made with bcrypt. Empty for people who only use Google. Never sent to the client |
| `role` | `SUPER_ADMIN`, `PLANNER`, `VENDOR`, `GUEST` | Yes |  |
| `phone` | text | No |  |
| `avatarUrl` | text | No |  |
| `oauthProvider` | `GOOGLE` | No |  |
| `oauthId` | text | No | The id of the Google account |
| `status` | `ACTIVE`, `SUSPENDED`, `DELETED` | No | Default: `ACTIVE` |
| `emailNotifications` | true or false | No | If `false`, the user gets notifications only inside the app. Default: `true` |

Indexes:

- `email`: unique
- `role` + `status`

### RefreshToken

One open login on one device. Only a hash of the token is stored. Collection: `refreshtokens`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `userId` | id of User | Yes |  |
| `tokenHash` | text | Yes |  |
| `familyId` | text | Yes | Shared by all tokens of one login. If an old one is used again, the whole family is closed |
| `expiresAt` | date | Yes | 7 days after it was made |
| `revokedAt` | date | No | Set when the token was used or the user logged out |

Indexes:

- `userId`
- `tokenHash`: unique
- `familyId`
- `expiresAt`: the record is deleted at this time

### PasswordReset

The code that was emailed to someone who forgot the password. There is at most one for each user. Collection: `passwordresets`.

It has no `createdAt` or `updatedAt`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `userId` | id of User | Yes |  |
| `codeHash` | text | Yes | Hash of the 6 digits |
| `attemptCount` | number | No | After 5 wrong tries the code stops working. Default: `0` |
| `expiresAt` | date | Yes | 10 minutes after it was made |

Indexes:

- `userId`: unique
- `expiresAt`: the record is deleted at this time

## Events

### Event

A wedding, conference or other occasion. Almost everything else belongs to an event. Collection: `events`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `title` | text | Yes |  |
| `type` | `WEDDING`, `CORPORATE`, `BIRTHDAY`, `SOCIAL`, `CUSTOM` | Yes |  |
| `subType` | text | No | For example Hindu wedding. Helps to choose the template |
| `description` | text | No |  |
| `startDate` | date | Yes |  |
| `endDate` | date | Yes |  |
| `venue` | text | Yes |  |
| `ownerId` | id of User | Yes |  |
| `collaborators` | list | No | Co-planners |
| `collaborators[].userId` | id of User | Yes |  |
| `collaborators[].permission` | `VIEW`, `EDIT`, `ADMIN` | Yes |  |
| `status` | `PLANNING`, `IN_PROGRESS`, `COMPLETED`, `ARCHIVED` | No | Default: `PLANNING` |
| `totalBudget` | number | No | Default: `0` |
| `budgetAlertThresholds` | list of number | No | Percentages at which the planners are warned. Default: `50, 80, 100` |
| `lastBudgetAlert` | number | No | The last percentage that was reported, so nobody is warned twice. Default: `0` |
| `guestCountEstimate` | number | No | Expected guests. Default: `0` |
| `rsvpDeadline` | date | No |  |
| `shareCode` | text | Yes | Part of the address of the public page |
| `emergencyContacts` | list | No |  |
| `emergencyContacts[].name` | text | Yes |  |
| `emergencyContacts[].role` | text | Yes |  |
| `emergencyContacts[].phone` | text | Yes |  |
| `invitation` | object | No | The chosen design and texts |
| `invitation.templateKey` | text | No |  |
| `invitation.subject` | text | No |  |
| `invitation.heading` | text | No |  |
| `invitation.message` | text | No |  |

Indexes:

- `shareCode`: unique
- `ownerId` + `status`
- `collaborators.userId`
- `startDate`

### SubEvent

A ceremony or part of the event, with its own day, time and run of show. Collection: `subevents`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `title` | text | Yes |  |
| `date` | date | Yes |  |
| `startTime` | text | Yes | `HH:mm` |
| `endTime` | text | Yes | `HH:mm` |
| `venue` | text | No |  |
| `description` | text | No |  |
| `scheduleItems` | list | No | The run of show |
| `scheduleItems[].title` | text | Yes |  |
| `scheduleItems[].startTime` | text | Yes | `HH:mm` |
| `scheduleItems[].responsiblePerson` | text | No |  |
| `scheduleItems[].status` | `PENDING`, `IN_PROGRESS`, `DONE` | No | Default: `PENDING` |

Indexes:

- `eventId` + `date`

### EventTemplate

What a new event starts with: ceremonies, checklist and budget split. Collection: `eventtemplates`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `name` | text | Yes |  |
| `type` | `WEDDING`, `CORPORATE`, `BIRTHDAY`, `SOCIAL`, `CUSTOM` | Yes |  |
| `subType` | text | No |  |
| `subEvents` | list | No |  |
| `subEvents[].title` | text | Yes |  |
| `subEvents[].dayOffset` | number | No | Days after the first day of the event |
| `subEvents[].startTime` | text | No |  |
| `subEvents[].endTime` | text | No |  |
| `checklist` | list | No |  |
| `checklist[].title` | text | Yes |  |
| `checklist[].daysBefore` | number | Yes | Days before the event when the task is due |
| `checklist[].priority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | No | Default: `MEDIUM` |
| `budgetSplits` | list | No |  |
| `budgetSplits[].category` | [budget category](#budget-categories) | No |  |
| `budgetSplits[].percentage` | number | No |  |

Indexes:

- `name`: unique
- `type` + `subType`

## Vendors and bookings

### Vendor

The business profile of a vendor. A user has at most one. Collection: `vendors`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `userId` | id of User | Yes |  |
| `businessName` | text | Yes |  |
| `category` | [vendor category](#vendor-categories) | Yes |  |
| `description` | text | No |  |
| `phone` | text | No |  |
| `services` | list of text | No |  |
| `priceRange.min` | number | Yes |  |
| `priceRange.max` | number | Yes |  |
| `priceRange.unit` | text | No | Default: `per event` |
| `serviceArea` | list of text | No | Cities |
| `packages` | list | No |  |
| `packages[].name` | text | Yes |  |
| `packages[].description` | text | No |  |
| `packages[].price` | number | Yes |  |
| `portfolio` | list | No |  |
| `portfolio[].title` | text | Yes |  |
| `portfolio[].url` | text | Yes |  |
| `documents` | list | No | Proof for the administrator. Only the vendor and administrators see them |
| `documents[].title` | text | Yes |  |
| `documents[].url` | text | Yes |  |
| `blockedDates` | list of date | No | Days the vendor marked as not available |
| `dailyCapacity` | number | No | How many bookings the vendor accepts on one day. Default: `1` |
| `ratingAverage` | number | No | Calculated again after each review. Default: `0` |
| `ratingCount` | number | No | Calculated again after each review. Default: `0` |
| `status` | `PENDING`, `APPROVED`, `REJECTED` | No | Default: `PENDING` |
| `rejectionReason` | text | No |  |

Indexes:

- `userId`: unique
- Text search over `businessName`, `services`, `serviceArea`
- `status` + `category` + `ratingAverage` (highest first)

### Booking

One vendor for one event, from the request to the last payment. Offers and payments are kept inside. Collection: `bookings`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `vendorId` | id of Vendor | Yes |  |
| `subEventId` | id of SubEvent | No | Empty when the vendor is for the whole event |
| `requestedBy` | id of User | Yes |  |
| `category` | [vendor category](#vendor-categories) | Yes | Copied from the vendor when the request is sent |
| `package` | text | No |  |
| `message` | text | No |  |
| `requestedDate` | date | Yes |  |
| `status` | [booking status](#booking-statuses) | No | Default: `REQUESTED` |
| `offers` | list | No | Every price that was named, oldest first |
| `offers[].offeredBy` | `VENDOR`, `PLANNER` | Yes |  |
| `offers[].amount` | number | Yes |  |
| `offers[].note` | text | No |  |
| `offers[].createdAt` | date | No |  |
| `quoteAmount` | number | No | The latest price from the vendor |
| `contractUrl` | text | No |  |
| `milestones` | list | No | The payment plan |
| `milestones[].title` | text | Yes |  |
| `milestones[].amount` | number | Yes |  |
| `milestones[].dueDate` | date | Yes |  |
| `milestones[].status` | `PENDING`, `PAID`, `CANCELLED` | No | Default: `PENDING` |
| `milestones[].paidAt` | date | No |  |
| `milestones[].paymentMethod` | `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE` | No |  |
| `milestones[].paymentReference` | text | No |  |
| `checkedInAt` | date | No | When the vendor arrived on the day |
| `cancellationReason` | text | No |  |

Indexes:

- `eventId` + `status`
- `vendorId` + `requestedDate` + `status`
- `milestones.status` + `milestones.dueDate`

### Review

The rating of a vendor after a completed booking. There is at most one for each booking. Collection: `reviews`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `vendorId` | id of Vendor | Yes |  |
| `userId` | id of User | Yes |  |
| `eventId` | id of Event | Yes |  |
| `bookingId` | id of Booking | Yes |  |
| `rating` | number | Yes |  |
| `comment` | text | No |  |
| `vendorReply` | text | No |  |

Indexes:

- `vendorId`
- `bookingId`: unique

## Guests

### Guest

An invited person or family, with the answer and the seat. Collection: `guests`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `name` | text | Yes |  |
| `email` | text | No |  |
| `phone` | text | No |  |
| `side` | `BRIDE`, `GROOM`, `BOTH`, `HOST` | No | Whose guest it is. Default: `BOTH` |
| `group` | text | No | Free text, for example Family |
| `priority` | `LOW`, `MEDIUM`, `HIGH` | No | Default: `MEDIUM` |
| `plusOnes` | number | No | How many people the guest may bring. Default: `0` |
| `rsvpStatus` | `PENDING`, `ATTENDING`, `DECLINED` | No | Default: `PENDING` |
| `attendingPlusOnes` | number | No | How many the guest will bring. Default: `0` |
| `mealPreference` | `VEGETARIAN`, `NON_VEGETARIAN`, `VEGAN`, `JAIN` | No |  |
| `dietaryNotes` | text | No |  |
| `respondedAt` | date | No |  |
| `tableId` | id of SeatingTable | No |  |
| `invitationToken` | text | Yes | The secret part of the private link. Never sent in guest lists |
| `invitationSentAt` | date | No |  |

Indexes:

- `invitationToken`: unique
- `eventId` + `email`: unique, when `email` is filled in
- `eventId` + `rsvpStatus`

### SeatingTable

A table and how many seats it has. Guests point to their table. Collection: `seatingtables`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `name` | text | Yes |  |
| `capacity` | number | Yes |  |

Indexes:

- `eventId` + `name`: unique

### Broadcast

An update that was sent to a group of guests. Collection: `broadcasts`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `subject` | text | Yes |  |
| `message` | text | Yes |  |
| `recipientIds` | list of ids of Guest | No |  |

Indexes:

- `eventId`

## Budget and tasks

### BudgetItem

The money planned and spent in one category of one event. Collection: `budgetitems`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `category` | [budget category](#budget-categories) | Yes |  |
| `allocated` | number | No | Default: `0` |
| `spent` | number | No | Sum of the expenses in this category, calculated again after each change. Default: `0` |

Indexes:

- `eventId` + `category`: unique

### Expense

Money that was paid. Booking payments create these by themselves. Collection: `expenses`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `title` | text | Yes |  |
| `amount` | number | Yes |  |
| `category` | [budget category](#budget-categories) | Yes |  |
| `vendorId` | id of Vendor | No |  |
| `bookingId` | id of Booking | No | Set when the expense comes from a booking payment. Such an expense cannot be deleted |
| `paymentMethod` | `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE` | Yes |  |
| `receipt` | text | No | Address of the file |
| `date` | date | Yes |  |
| `createdBy` | id of User | Yes |  |

Indexes:

- `eventId` + `date` (newest first)
- `eventId` + `category`

### Task

A piece of work with a due date. Tasks can wait for other tasks. Collection: `tasks`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `subEventId` | id of SubEvent | No |  |
| `title` | text | Yes |  |
| `description` | text | No |  |
| `assigneeId` | id of User | No |  |
| `status` | `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` | No | Default: `TODO` |
| `priority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | No | Default: `MEDIUM` |
| `startDate` | date | No |  |
| `dueDate` | date | Yes |  |
| `isMilestone` | true or false | No | Shown as an important point on the timeline. Default: `false` |
| `dependencies` | list of ids of Task | No | Tasks that must be done first |
| `completedAt` | date | No |  |

Indexes:

- `eventId` + `status`
- `assigneeId` + `status`
- `status` + `dueDate`

## Messages

### Conversation

A chat between two people or a group, always about one event. Collection: `conversations`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `eventId` | id of Event | Yes |  |
| `type` | `DIRECT`, `GROUP` | Yes |  |
| `title` | text | No |  |
| `participantIds` | list of ids of User | No |  |
| `lastMessageText` | text | No |  |
| `lastMessageAt` | date | No |  |
| `unreadCounts` | Map | No | Unread messages for each user id |

Indexes:

- `participantIds` + `lastMessageAt` (newest first)
- `eventId`

### Message

One message in a chat. Collection: `messages`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `conversationId` | id of Conversation | Yes |  |
| `senderId` | id of User | Yes |  |
| `content` | text | No |  |
| `attachments` | list | No |  |
| `attachments[].name` | text | No |  |
| `attachments[].url` | text | No |  |

Indexes:

- `conversationId` + `createdAt` (newest first)

### Notification

A message from the app to one user. Collection: `notifications`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `userId` | id of User | Yes |  |
| `type` | [notification type](#notification-types) | Yes |  |
| `title` | text | Yes |  |
| `message` | text | Yes |  |
| `link` | text | No | The page that opens |
| `read` | true or false | No | Default: `false` |
| `dedupeKey` | text | No | Stops the same reminder from being sent twice |

Indexes:

- `userId` + `read` + `createdAt` (newest first)
- `createdAt`: the record is deleted after 90 days
- `userId` + `dedupeKey`: unique, when `dedupeKey` is filled in

## Platform

### SystemConfig

The platform settings. There is exactly one record. Collection: `systemconfigs`.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `key` | text | No | Always `GLOBAL`. Default: `GLOBAL` |
| `duplicateExpenseWindowHours` | number | No | How long the same expense counts as a repeat. Default: `24` |
| `budgetAlertThresholds` | list of number | No | Default: `50, 80, 100` |
| `paymentReminderDays` | number | No | Default: `3` |
| `taskReminderDays` | number | No | Default: `1` |
| `rsvpReminderDays` | number | No | Default: `3` |

Indexes:

- `key`: unique

### AuditLog

Who did what, and when. Also feeds the activity list of an event. Collection: `auditlogs`.

It has only `createdAt`, because entries are never changed.

| Field | Type | Needed | Meaning |
| --- | --- | --- | --- |
| `userId` | id | No |  |
| `userName` | text | Yes | Copied, so the log can still be read after the account is deleted |
| `action` | text | Yes | For example `EVENT_CREATED` |
| `resource` | text | Yes |  |
| `resourceId` | id | No |  |
| `eventId` | id | No |  |
| `details` | text | Yes | One readable sentence |

Indexes:

- `eventId` + `createdAt` (newest first)
- `createdAt` (newest first)

## Lists of values

These lists are in `server/src/constants/index.ts`.

### Booking statuses

`REQUESTED`, `QUOTED`, `NEGOTIATING`, `CONFIRMED`, `CONTRACT_SIGNED`, `DEPOSIT_PAID`, `COMPLETED`, `CANCELLED`

### Vendor categories

`VENUE`, `CATERING`, `PHOTOGRAPHY`, `VIDEOGRAPHY`, `DECORATION`, `DJ_MUSIC`, `MAKEUP`, `MEHENDI`, `TRANSPORT`, `PANDIT_OFFICIANT`, `INVITATION_DESIGN`, `CHOREOGRAPHY`

### Budget categories

All vendor categories, and also `ATTIRE` and `MISCELLANEOUS`.

### Notification types

`BUDGET_ALERT`, `PAYMENT_REMINDER`, `TASK_ASSIGNED`, `TASK_REMINDER`, `TASK_OVERDUE`, `RSVP_DEADLINE`, `RSVP_RECEIVED`, `BOOKING_UPDATE`, `EVENT_COUNTDOWN`, `EVENT_SHARED`, `VENDOR_REVIEW`, `VENDOR_APPROVAL`

## Changing the structure

MongoDB does not need a migration for a new optional field. For a new required field, give it a default in the model, or write a small script that fills it in for the existing records. New indexes are created when the server starts.
