# System design

This explains how EventCraft is built and why. The [README](../README.md) covers setup, the main flow and the folders. The [database design](database-design.md) and the [API reference](api-reference.md) have the details.

## The parts

![The browser, the server, the database and the optional outside services](images/system-overview.svg)

| Part | Built with | Job |
| --- | --- | --- |
| Client | React 18, TypeScript, Vite, Tailwind CSS, Radix, Redux Toolkit with RTK Query, React Hook Form, Zod | Shows the pages and keeps loaded data in a cache |
| Server | Node.js, Express 5, TypeScript, Zod, Passport | Checks every request and runs the business logic |
| Live updates | Socket.io | Tells open screens what has changed |
| Reminders | node-cron | Looks for due payments, tasks and answers every hour |
| Database | MongoDB with Mongoose | Keeps all data |

During development, the client and the server run as two programs, and Vite passes `/api` and `/uploads` on to the server. After `npm run build`, the server also delivers the client, so only one program runs.

## Inside the server

Each feature has its own folder in `server/src/modules`. A request always goes through the same layers:

| Layer | May do | May not do |
| --- | --- | --- |
| Route | Say who may call it and which data it accepts | Contain logic |
| Controller | Read the request, call one service, send the answer | Decide anything about the business |
| Service | Apply rules, change data, write the audit log, send notifications | Know about HTTP |
| Repository | Read and write MongoDB | Decide anything about the business |

All repositories share `shared/repositories/baseRepository.ts`. Small features, such as reviews and the day-of plan, keep the controller inside the routes file.

### What happens to a request

`server/src/app.ts` sets the order for every request:

1. `requestLogger` gives it a tracking number and writes one line to the log.
2. Helmet adds safe headers, and CORS allows only the address in `CLIENT_URL`.
3. `apiLimiter` allows 300 requests a minute for each network address. Login, registration and password recovery allow 30 in 15 minutes.
4. The JSON is read, up to 1 MB. `sanitizeInput` removes HTML tags and refuses MongoDB operators.

`createModuleRouter` in `shared/http/routeRegistry.ts` then sets the order for the route:

1. Is the user logged in, and does the role fit?
2. Are the ids in the address valid?
3. Does the user have enough access to this event?
4. Is the data complete and correct?
5. The controller runs.

Errors go to `errorHandler`, which turns them into one common shape. Unknown errors are logged in full, but the user only sees a general message and the tracking number.

The same route list also creates the pages at `/api/docs`, so the documentation always matches the code.

## Who may do what

There are two checks:

- **Role:** planner, vendor, guest or administrator. Each route lists the roles it accepts.
- **Access to the event:** `VIEW`, `EDIT` or `ADMIN`. The owner and administrators always have `ADMIN`. Co-planners have what the owner gave them. See `shared/middlewares/eventAccess.ts`.

Vendors have no access to events. They reach only their own bookings, tasks and chats, and the service checks that each one is really theirs. Guests reach only their own invitation.

The client also hides buttons that a user may not use. That is only for comfort. The server decides.

## Logging in

| Token | Lives for | Kept in the browser | Kept on the server |
| --- | --- | --- | --- |
| Access token (JWT) | 15 minutes | In memory only | Not stored |
| Refresh token | 7 days | `localStorage`, key `eventcraft.refreshToken` | Only a hash |

- The client asks for a new pair when a request answers `401`. This is in `client/src/api/baseApi.ts` and `session.ts`.
- A refresh token works once. If a used one appears again, someone may have copied it, so all tokens of that login are closed.
- Every request loads the user again. A suspended account stops working at once, even with a valid access token.
- `localStorage` can be read by scripts on the page. The safe headers and the input cleaning lower that risk. For more protection, move the refresh token to an `httpOnly` cookie.

## Bookings

A booking may only move along the steps in `bookingStateMachine.ts`. The picture is in the [README](../README.md#the-steps-of-a-booking).

- **Rules** are small functions in `booking.rules.ts`. `ruleEngine.ts` runs all of them and lists every broken one, so the user can correct everything together. They run when the request is sent and again when the quote is confirmed, because the situation may have changed.
- **Two people at once:** a step is saved only if the booking still has the status that was read before. The second person gets a message to reload. Payments work the same way.
- **Payments** become expenses. An expense made by a payment cannot be deleted, so the budget and the booking always agree.

## Live updates

1. The browser opens a Socket.io connection with the access token and joins the room of the user.
2. When an event page opens, it also joins the room of that event, if the user has access.
3. After a change, the service sends a short message, such as `event:changed` with `BUDGET`.
4. `client/src/hooks/useRealtime.ts` marks that part of the cache as old, and RTK Query loads it again.

The messages carry almost no data. The browser gets the data through the normal API, so the access checks always apply.

## Notifications and reminders

`notificationService.notify` saves a notification and passes it to every channel in `notificationChannels.ts`: inside the app and by email. To add another way, such as SMS, add a class there.

`jobs/reminderJobs.ts` runs when the server starts and then every hour. Each reminder has a `dedupeKey` with a unique index, so nobody gets the same one twice, even after a restart.

## Services that can be replaced

Each of these has an interface. The rest of the code does not know which version is active.

| Interface | Today | Chosen by |
| --- | --- | --- |
| `EmailService` | SMTP, or the server log | `SMTP_HOST` |
| `StorageService` | Cloudinary, or the folder `server/uploads` | The Cloudinary settings |
| `PaymentService` | Records payments that were made outside the app | Fixed in `paymentService.ts` |

## Inside the client

- `App.tsx` lists all pages. Each page is loaded when it is first opened, so the first visit stays small.
- `api/` holds every request. Each one names its *tags*, which say what must load again after a change.
- Redux keeps only the login and the short messages at the bottom of the screen. Everything else is in the RTK Query cache.
- Forms use React Hook Form and Zod. If the server refuses a field, the message appears next to that field.
- `components/ui` has the shared buttons, fields and dialogs. Colours and fonts are at the top of `index.css`.

## Security

| Risk | What the app does |
| --- | --- |
| Stolen passwords | Hashed with bcrypt. The answer is the same for an unknown email and a wrong password |
| Guessing | Limits on login and recovery. A reset code allows 5 tries and works for 10 minutes |
| Injection | Zod checks all data, MongoDB operators are refused, HTML tags are removed |
| Reading other people's data | Role and event access are checked on every request |
| Dangerous files | Only images and PDFs. The content decides, not the file name. Names on the disk are random |
| Formulas in exported CSV files | Cells that could start a formula are made harmless |
| Secrets in the log | Passwords, tokens, login headers and private guest links are not logged. The exception: without SMTP settings, whole emails are written to the log, with their codes and links. So set up SMTP before real people use the app |

## Known limits

- **One server process.** Live updates, request limits and reminders keep their state in memory. More processes need Redis for Socket.io and the limits, and one place that runs the reminders.
- **Emails go out inside the server process.** A long run stops if the server restarts. Only guests who were really sent an email are marked as invited, so the rest can be sent again.
- **Uploaded files are not behind a login.** Their addresses are long and random, but anyone who has one can open the file.
- **Suspended vendors stay in the search.** They cannot log in, but planners still find the profile and can send a request. Deleted vendors are hidden.
- **Two quotes confirmed at the same moment.** If two co-planners confirm two different vendors of the same category within a split second, both could succeed. Preventing this needs transactions, and so a MongoDB replica set.
