# Testing guide

## Automated tests

MongoDB must be running. Run these in the main folder:

| Command | What it does |
| --- | --- |
| `npm test` | All tests |
| `npm run test -w server` | Only the server |
| `npm run test -w client` | Only the client |
| `npm run test -w server -- bookings` | One file, by a part of its name |
| `npm run test -w server -- -t "seats"` | Only tests whose name contains this text |
| `npm run test:coverage -w server` | The server tests, and how much code they reach |

There are 91 server tests and 22 client tests. The server tests reach 96% of the statements and 80% of the branches. The run fails if statements, lines or functions fall below 80%. The client has no such measurement yet.

### What they cover

| File | Covers |
| --- | --- |
| `server/tests/integration/auth.test.ts` | Registration, login, sessions, suspended accounts, password reset, Google login with a stand-in for Google |
| `server/tests/integration/events.test.ts` | Templates, date rules, co-planner access, ceremonies, day-of plan, public page, dashboards, deleting |
| `server/tests/integration/bookings.test.ts` | Every booking step, payments, cancelling, all booking rules, vendor search and profile |
| `server/tests/integration/guests.test.ts` | Guest list, import, RSVP, deadline, seating, invitations and updates |
| `server/tests/integration/budgetAndTasks.test.ts` | Budget, repeated expenses, alerts, reports, task dependencies and views |
| `server/tests/integration/platform.test.ts` | Chat, live updates, administration, reminders, notifications, uploads, documentation |
| `server/tests/unit/businessLogic.test.ts` | Business rules and small helpers without a database |
| `client/src/lib/format.test.ts` | Money, dates and words |
| `client/src/pages/**/*.test.tsx` | Login, booking steps, budget, seating, chat, profile picture, RSVP |

### How they work

- **Server tests** send real requests to the app and use a real MongoDB. Each worker has its own database, such as `eventcraft_test_1`, and deletes it at the end. Your data is not touched.
- **No outside service is used.** Email, Cloudinary and Google settings are switched off in `server/tests/helpers/testEnvironment.ts`. Request limits are off as well, so check them by hand.
- **Client tests** open real pages with a stand-in for the server. `client/src/test/renderApp.tsx` holds the helpers.

### Add a test

1. For a new address, add a test to the file of that feature in `server/tests/integration`. Use `call`, `createUser`, `createVendor` and `createEvent` from `server/tests/helpers/testApp.ts`.
2. Test one thing that works, one thing that a rule refuses, and one user who has no access.
3. For a bug, write the failing test first and then correct the code.

## Checklist for testing by hand

Use a fresh database, so that the results match:

1. In `server/.env`, end `MONGODB_URI` with a new name, such as `/eventcraft_check`.
2. Run `npm run seed` and then `npm run dev`.
3. Open <http://localhost:5173>. Use a private window for the second user.

The logins are in the [README](../README.md#logins). The numbers in the last column belong to the [SRS](EventCraft-SRS.docx).

### Accounts

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Register a new planner with the password `password` | A message about the password rules, and no account | AUTH-02 |
| ☐ | Register with a correct password | The dashboard opens | AUTH-01 |
| ☐ | Log out, then log in with a wrong password | One message that does not say which part is wrong | AUTH-03 |
| ☐ | Use **Forgot your password?** and take the code from the server log | The new password works and the old one does not | AUTH-06 |
| ☐ | Open **Profile** by clicking your name, then upload a picture | It appears in the menu at once | AUTH-08 |
| ☐ | As a planner, open `/admin/users` | The page stays closed | AUTH-10 |
| ☐ | Enter a wrong password 31 times | "Too many requests". Restart the server to go on | QR-04 |

### Events

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | As a planner, create a Hindu wedding with the usual ceremonies | Ceremonies, tasks with due dates and a budget split are there | EVT-01, EVT-02 |
| ☐ | Create an event whose last day is before the first day | A clear message, and no event | BR-01 |
| ☐ | Add a ceremony outside the event dates | It is refused | EVT-03 |
| ☐ | In **Settings**, add `coplanner@eventcraft.local` with **Can look** | This user sees the event but no buttons to change it | EVT-04 |
| ☐ | Open the link under **Public page** in the private window | Dates, place and programme, but no budget or guests | EVT-06 |
| ☐ | Change the status to **In progress** | The label at the top changes | EVT-07 |
| ☐ | Delete the sample wedding | It is refused, because vendors are confirmed | EVT-08 |

### Vendors and bookings

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Register a vendor and send the business profile for approval | It waits, and is not in the search | VEN-01, VEN-06 |
| ☐ | As the administrator, reject it with a reason | The vendor sees the reason and can send it again | VEN-02, ADM-01 |
| ☐ | Search vendors by category, city, price and free day | Only matching vendors | VEN-05 |
| ☐ | As a vendor, block a day in **Availability** | A planner cannot book that day | VEN-04 |
| ☐ | Send a request, answer with a quote, offer another price, send a new quote | Both sides see every offer | BKG-01 to BKG-03 |
| ☐ | Confirm the quote | Three payments: 30%, 40% and 30% | BKG-04 |
| ☐ | Look for **Record payment** before the contract is uploaded | It is not possible yet | BKG-05 |
| ☐ | Upload a contract and record the first payment | *Deposit paid*, and a new expense in the budget | BKG-06 |
| ☐ | Cancel another booking without a reason | A reason is needed | BKG-08 |
| ☐ | Open the finished event **Mehra Silver Anniversary** and one of its bookings | The booking is completed, and there is a review or a place to write one | BKG-09 |

### Guests

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Import the file below | 2 guests are added, and row 4 is listed as wrong | GST-02 |
| ☐ | Choose another template and save the design in **Invitations** | The preview changes | GST-04 |
| ☐ | Press **Send invitations** | The emails appear in the server log | GST-05 |
| ☐ | Open a guest's private link and answer | The guest list changes without a reload | GST-07, MSG-05 |
| ☐ | Add a table with 2 seats and seat a party of 3 | It is refused | GST-09 |
| ☐ | Send an update to all guests | It appears on the private page | GST-10 |

```
name,email,phone,side,group,plus ones
Meera Nair,meera@example.com,+91 98000 11111,Bride,Family,1
Dev Rao,dev@example.com,,Groom,Friends,0
Wrong Row,not-an-email,,Bride,Friends,0
```

### Budget and tasks

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Add an expense and choose a vendor | The vendor's name is under the title | BDG-02 |
| ☐ | Add the same expense again | A question first, then **Add it anyway** | BDG-03 |
| ☐ | Add expenses until half of the budget is spent | One notification about 50% | BDG-05 |
| ☐ | Press **PDF report** and **CSV** | Both files open and show the same totals | BDG-07 |
| ☐ | Let a task wait for another one, then try to start it | It is refused until the first one is done | TSK-04 |
| ☐ | Move a task on the **Board**, then look at **List** and **Timeline** | All three agree | TSK-02 |

### Messages, event day and administration

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Open a chat from a booking and send a text and a file | The other side sees both at once, with an unread number | MSG-01 to MSG-03 |
| ☐ | Turn off emails in **Profile** and let someone change a booking | A notification in the app, but no email in the log | NTF-04 |
| ☐ | Open **Day-of plan** and choose a day of the sample wedding | Ceremonies, vendor arrivals, open tasks, emergency contacts | DAY-01 |
| ☐ | Start and finish an item, and check in a vendor | The marks stay after a reload | DAY-02 |
| ☐ | Press **Print this plan** | The paper shows the plan without menus | DAY-03 |
| ☐ | Open **Reports** | Charts for spending, answers, meals and tasks | DAY-04 |
| ☐ | As the administrator, suspend a user who is logged in | That user is logged out at the next click | ADM-02 |
| ☐ | Open **Audit log** | The last actions are there with name and time | ADM-07 |
| ☐ | Open the app on a phone, or make the window 375 pixels wide | Nothing is cut off, and the menu opens | QR-09 |

### Only with real accounts

These need your own keys in `server/.env`. Nobody has tried them yet.

| | Do this | Expect | Number |
| --- | --- | --- | --- |
| ☐ | Send an invitation and a password code with real SMTP settings | Both emails arrive, and their links open the app | GST-05, AUTH-06 |
| ☐ | Upload a picture with Cloudinary settings | The address of the picture starts with `https://res.cloudinary.com` | AUTH-08 |
| ☐ | Log in with Google | A new account opens, and the same account opens the next time | AUTH-07 |

Afterwards, change `MONGODB_URI` back.

## Report a bug

Write down what you did, what you expected and what happened. Add the time and the `correlationId` from the answer of the server, which you find in the **Network** tab of the browser tools. The same number is in the server log.
