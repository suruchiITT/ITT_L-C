# EventCraft

An event and wedding management system built with MongoDB, Express, React and Node.js, in TypeScript.

There are four kinds of users:

| User | What they do |
| --- | --- |
| **Planner** | Plans events: ceremonies, budget, guests, seating, tasks, vendor bookings, day-of plan and reports |
| **Vendor** | Keeps a business profile and calendar, answers requests with quotes, chats with planners |
| **Administrator** | Approves vendors, manages users, event templates and settings, reads the audit log |
| **Guest** | Opens a private invitation link and answers it. No account needed |

**On this page:** [Set up](#set-up) · [Run](#run) · [Check that it works](#check-that-it-works) · [How the flow works](#how-the-flow-works) · [How the code is organised](#how-the-code-is-organised) · [Settings](#settings) · [Put it online](#put-it-online) · [Common problems](#common-problems)

**More documents**, in the `docs` folder:

| Document | Read it for |
| --- | --- |
| [EventCraft-SRS.docx](docs/EventCraft-SRS.docx) | What the system must do: numbered requirements, business rules, and what is not included |
| [System design](docs/system-design.md) | How the parts fit together, and why |
| [Database design](docs/database-design.md) | Every collection, field, relation and index |
| [API reference](docs/api-reference.md) | Every address the server answers, who may call it and what to send |
| [Testing guide](docs/testing-guide.md) | What the automated tests cover, and a checklist for testing by hand |
| [User guide](docs/user-guide.md) | How planners, vendors, administrators and guests use the app |

## Set up

You need:

- [Node.js](https://nodejs.org) 22.12 or newer. It was built and tested with version 26.
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running on your computer, or a MongoDB Atlas connection string. It was tested with MongoDB 8.2.

Run every command in the main folder, the one that contains this file.

1. Install the packages for the server and the client:

   ```
   npm install
   ```

   Newer versions of npm list a few install scripts that they did not run. You can ignore this; the app works without them.

2. Copy the example settings file.

   Windows:

   ```
   copy server\.env.example server\.env
   ```

   macOS or Linux:

   ```
   cp server/.env.example server/.env
   ```

3. Create a secret key. This command prints one:

   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Open `server/.env` and fill in two values:

   - `JWT_ACCESS_SECRET`: the key from step 3
   - `ADMIN_PASSWORD`: a password for the first administrator

   If you use MongoDB Atlas, also change `MONGODB_URI`. Every setting is explained under [Settings](#settings).

5. Add the event templates, the administrator and the sample data:

   ```
   npm run seed
   ```

   It is safe to run this again. It only adds what is missing and never deletes anything.

## Run

Start the server and the client together:

```
npm run dev
```

| Address | What it is |
| --- | --- |
| <http://localhost:5173> | The app |
| <http://localhost:5000/api/docs> | API documentation where you can try each request |
| <http://localhost:5000/api/health> | Answers `{"status":"ok"}` when the server is running |

Both parts restart by themselves when you change the code. Press `Ctrl+C` to stop them.

### Logins

| Who | Login |
| --- | --- |
| Administrator | `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env` |
| Planner who owns the sample events | `planner@eventcraft.local` |
| Co-planner of the sample wedding | `coplanner@eventcraft.local` |
| Vendors | `photographer@eventcraft.local`, `caterer@eventcraft.local`, `mehendi@eventcraft.local` and others |

All sample accounts share one password. It is at the top of `server/src/seed/sampleData.ts`, together with the full list of vendors. Sample accounts are never created when `NODE_ENV` is `production`.

### All commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and the client for development |
| `npm run seed` | Adds templates, the administrator and sample data |
| `npm test` | Runs all server and client tests |
| `npm run lint` | Checks the code style |
| `npm run typecheck -w server` | Checks the TypeScript types of the server. Use `-w client` for the client |
| `npm run test:coverage -w server` | Runs the server tests and shows how much code they reach |
| `npm run build` | Builds the client and the server |
| `npm start` | Runs the built app on port 5000, with the client included |

## Check that it works

### Automated checks

```
npm test
```

```
npm run lint
```

```
npm run build
```

Expect 91 server tests and 22 client tests to pass, no lint errors, and a build that ends without errors. The server tests need MongoDB running. They use their own databases, named `eventcraft_test_1` and so on, and delete them afterwards, so your data is safe.

### Try the main flow by hand

This takes about ten minutes with the sample data. Use a private browser window for the second user, so that both stay logged in.

1. **Planner.** Log in as `planner@eventcraft.local` and open **Priya & Karan Wedding**.
2. **Confirm a vendor.** Open the **Vendors** tab, then the booking of **Lotus Lens Studio**. Press **Confirm for ₹1,90,000**. Three payments appear.
3. **Pay the deposit.** Press **Upload contract** and choose any PDF, then press **Record payment** for the first payment. The booking moves to *Deposit paid*.
4. **See the budget change.** Open the event again and its **Budget** tab. The payment is listed as a photography expense.
5. **Answer as a guest.** Open the **Guests** tab and press the link button next to a guest who has not answered. Open the copied link in the private window and send an answer. The guest list shows it without a reload.
6. **Quote as a vendor.** In the private window, log in as `mehendi@eventcraft.local`, open the wedding request and send a quote. The planner sees a new notification at once.
7. **Approve a vendor.** Log in as the administrator, open **Vendor approvals** and approve **Royal Baraat Cars**. Planners can now find it.

The [testing guide](docs/testing-guide.md) has a longer checklist that covers every part of the app.

## How the flow works

### From a new event to the event day

1. A planner creates an event. A template adds the usual ceremonies, a checklist with due dates and a budget split.
2. The planner searches approved vendors and sends requests. Vendors answer with quotes, and both sides can negotiate.
3. The planner confirms one quote. The app checks the budget and the vendor's calendar, then creates the payment plan.
4. After the contract is uploaded, the planner records each payment. Every payment becomes an expense in the budget.
5. The planner adds or imports guests and sends invitations. Guests answer on their private page, and the planner seats them at tables.
6. Tasks and hourly reminders keep everyone on time.
7. On the event day, the day-of plan shows ceremonies, vendor arrivals, open tasks and emergency contacts.
8. After the work is done, the planner completes the bookings and rates the vendors.

### The steps of a booking

![Booking steps, from requested to completed](docs/images/booking-flow.svg)

| Step | Who does it | What the app checks |
| --- | --- | --- |
| Request | Planner | The vendor is approved and free that day, the date is inside the event, the budget category has money left and nobody is confirmed for it yet |
| Quote | Vendor | The request is still open |
| Offer another price | Planner | There is a quote to answer |
| Confirm | Planner | Every request check again, and that the price fits the budget |
| Contract | Either side | The booking is confirmed |
| Record a payment | Planner | The contract is uploaded and this payment is still open |
| Complete | Planner | The deposit is paid and the booking date has come |
| Cancel | Either side | A reason is given and the booking is not completed. Unpaid payments are dropped |

### A request from the browser to the database

1. A page asks for data through `client/src/api`. The login token is added there.
2. The server gives the request a tracking number and applies the security headers and request limits.
3. The route checks who the user is, then what they may do on this event, then the data they sent.
4. The controller passes the data to a service. All business rules are in the services.
5. The service reads and writes through a repository, the only place that talks to MongoDB.
6. The service saves an audit log entry, sends notifications and tells other open screens to reload that part.

### Logging in

- After login the browser gets an access token for 15 minutes and a refresh token for 7 days.
- When the access token runs out, the client gets a new pair by itself. Each refresh token works once.
- If an old refresh token is used again, the whole session is closed, because someone may have copied it.
- Guests do not log in. Their invitation link gives them access to their own invitation only.

### Live updates and reminders

- Open screens stay connected with Socket.io. When something changes, the server sends a short message and the screen reloads only that part.
- The server checks for reminders when it starts and then every hour: payments, tasks, unanswered invitations and the countdown to the event. Nobody gets the same reminder twice.

## How the code is organised

```
server/
  src/
    config/       environment, database, logger, login setup
    constants/    lists of allowed values, such as booking statuses
    modules/      one folder per feature
    shared/       code used by many features: errors, access checks, rules, live updates, email, storage
    jobs/         hourly reminders
    seed/         administrator and sample data
  tests/
    unit/         business rules on their own
    integration/  requests against a real database
client/
  src/
    api/          every request to the server (RTK Query)
    app/          Redux store and login state
    components/   shared interface parts
    hooks/        shared logic, such as live updates and forms
    lib/          formatting, form rules and option lists
    pages/        one file per screen, grouped by area
docs/             SRS, design, API, testing and user documents
```

A larger server module is split like this:

| File | Job |
| --- | --- |
| `booking.routes.ts` | Addresses, who may call them and what they accept |
| `booking.validation.ts` | The shape of the data, written with Zod |
| `booking.controller.ts` | Reads the request and sends the answer |
| `booking.service.ts` | Business logic |
| `booking.rules.ts` | Business rules that give a clear message when broken |
| `booking.repository.ts` | Database queries |
| `booking.model.ts` | The database structure |

### Code style

- Names are in camelCase and say what the thing is or does. Components and types start with a capital letter.
- Functions are kept to about 20 lines. The linter warns above 25 lines on the server and 45 in the client, where markup takes more room.
- Comments explain why something is done, not what the line does.

### Add a feature

1. Add or extend a folder in `server/src/modules`. Start with the model and the validation.
2. Put the business logic in the service, and the route in `*.routes.ts` with `createModuleRouter`. This also adds it to the API documentation.
3. Add a new router to the list in `server/src/app.ts`.
4. Add the request to a file in `client/src/api`, with the tags that tell which data must reload.
5. Add the page in `client/src/pages` and its address in `client/src/App.tsx`.
6. Add a test, then run `npm test`, `npm run lint` and `npm run build`.

## Settings

All settings are in `server/.env`. The server refuses to start when a value is wrong and says which one.

| Setting | Needed | Meaning |
| --- | --- | --- |
| `NODE_ENV` | No | `development` or `production` |
| `PORT` | No | Port of the server. The default is 5000 |
| `CLIENT_URL` | No | Address of the app, used in emails and links. The default is `http://localhost:5173` |
| `MONGODB_URI` | No | Database address. The default is the local database `eventcraft` |
| `JWT_ACCESS_SECRET` | **Yes** | Signs the logins. At least 32 characters |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | For the first seed | The first administrator. Changing them later does not change the account |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | No | Sends real email. **Without them, emails are printed in the server log** |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Keeps uploads in Cloudinary. **Without them, files are saved in `server/uploads`** |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | No | Google login. **Without them, the Google button is hidden** |

Never share `server/.env` or add it to Git. It is already listed in `.gitignore`.

Real email, Cloudinary and Google login are built but have not been tried with real accounts, because that needs keys. Test them after you add yours.

## Put it online

1. On the server computer, install Node.js, copy the project and run `npm install`.
2. Create `server/.env` with `NODE_ENV=production`, a new `JWT_ACCESS_SECRET`, the live `MONGODB_URI`, and your public address in `CLIENT_URL`, for example `https://events.example.com`. For Google login, set `GOOGLE_CALLBACK_URL` to `https://events.example.com/api/auth/google/callback`.
3. Run `npm run seed`. In production this adds only the templates and the administrator.
4. Run `npm run build` and then `npm start`. One process serves the app, the API and the live updates.
5. Put it behind a web server that provides HTTPS and passes on WebSocket connections.

Before real users arrive:

- **Email.** Fill in the SMTP settings. Without them, whole emails are written to the server log, with password codes and private guest links.
- **Request limits behind a web server.** Limits are counted per network address. Behind a web server, all visitors look like one address until you add `app.set('trust proxy', 1)` to `createApp` in `server/src/app.ts`.
- **Files.** Without Cloudinary, uploads are on the disk of the server, so include `server/uploads` in your backups. Anyone who has a file's address can open it, and this includes contracts.
- **Backups.** Back up the MongoDB database every day.
- **One process only.** Live updates, request limits and the hourly reminders run inside the server process. Running several copies needs a shared store such as Redis.

## Common problems

| Problem | What to do |
| --- | --- |
| `Invalid server/.env settings` | Fill in the setting named in the message. `JWT_ACCESS_SECRET` needs at least 32 characters |
| `The server could not start` with `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. On Windows, open **Services** and start **MongoDB Server** |
| `EADDRINUSE` or `Port 5173 is already in use` | Another program uses the port. Close it. If you change `PORT`, also change `apiServer` in `client/vite.config.ts` |
| The app opens but every action fails | Check that <http://localhost:5000/api/health> answers |
| The administrator cannot log in | The account was created with the first password in `server/.env`. Use **Forgot password**; the code is printed in the server log |
| No email arrives | Without SMTP settings, emails are only printed in the server log |
| `Too many requests` | Login, registration and password recovery allow 30 tries in 15 minutes. Wait, or restart the server while developing |
| Tests fail to connect | The server tests need MongoDB on `127.0.0.1:27017` |

When the app shows an error, the answer contains a `correlationId`. Search for it in the server log to find that request.

## Not included

- Payments are made outside the app and recorded in it. There is no payment gateway.
- There are no SMS messages. A guest's private link can be copied and sent in any messaging app.
- There are no browser tests that click through the whole app. The list above under [Try the main flow by hand](#try-the-main-flow-by-hand) covers this for now.

The [SRS](docs/EventCraft-SRS.docx) lists every difference from the original problem statement.
