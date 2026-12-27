import { createModuleRouter } from '../../shared/http/routeRegistry';
import * as controller from './guest.controller';
import * as schemas from './guest.validation';

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;

export const guestRouter = createModuleRouter('Guests', [
  { method: 'get', path: '/guest-portal', summary: 'Open my invitation as a guest', access: ['GUEST'], handler: controller.openGuestPortal },
  { method: 'get', path: '/events/:eventId/guests', summary: 'List and filter guests', access: planners, eventPermission: 'VIEW', query: schemas.listGuestsSchema, handler: controller.listGuests },
  { method: 'post', path: '/events/:eventId/guests', summary: 'Add a guest', access: planners, eventPermission: 'EDIT', body: schemas.guestSchema, handler: controller.addGuest },
  { method: 'post', path: '/events/:eventId/guests/import', summary: 'Import guests from CSV or Excel', access: planners, eventPermission: 'EDIT', upload: 'SPREADSHEET', handler: controller.importGuests },
  { method: 'get', path: '/events/:eventId/guests/rsvp-summary', summary: 'Count the RSVP answers', access: planners, eventPermission: 'VIEW', handler: controller.getRsvpSummary },
  { method: 'post', path: '/events/:eventId/guests/broadcast', summary: 'Send an update to guests', access: planners, eventPermission: 'EDIT', body: schemas.broadcastSchema, handler: controller.sendBroadcast },
  { method: 'get', path: '/events/:eventId/guests/broadcast', summary: 'List the updates sent', access: planners, eventPermission: 'VIEW', handler: controller.listBroadcasts },
  { method: 'put', path: '/events/:eventId/guests/:guestId', summary: 'Update a guest', access: planners, eventPermission: 'EDIT', body: schemas.guestSchema, handler: controller.updateGuest },
  { method: 'delete', path: '/events/:eventId/guests/:guestId', summary: 'Remove a guest', access: planners, eventPermission: 'EDIT', handler: controller.deleteGuest },
  { method: 'get', path: '/events/:eventId/guests/:guestId/invitation-link', summary: 'Get the private invitation link', access: planners, eventPermission: 'EDIT', handler: controller.getInvitationLink },
  { method: 'put', path: '/events/:eventId/guests/:guestId/rsvp', summary: 'Answer an invitation', access: ['GUEST', 'PLANNER', 'SUPER_ADMIN'], body: schemas.rsvpSchema, handler: controller.submitRsvp },
  { method: 'get', path: '/events/:eventId/invitations', summary: 'Get the invitation design', access: planners, eventPermission: 'VIEW', handler: controller.getInvitation },
  { method: 'put', path: '/events/:eventId/invitations', summary: 'Save the invitation design', access: planners, eventPermission: 'EDIT', body: schemas.invitationDesignSchema, handler: controller.saveInvitation },
  { method: 'post', path: '/events/:eventId/invitations/send', summary: 'Email the invitations', access: planners, eventPermission: 'EDIT', body: schemas.sendInvitationsSchema, handler: controller.sendInvitations },
  { method: 'get', path: '/events/:eventId/tables', summary: 'List seating tables', access: planners, eventPermission: 'VIEW', handler: controller.listTables },
  { method: 'post', path: '/events/:eventId/tables', summary: 'Add a table', access: planners, eventPermission: 'EDIT', body: schemas.seatingTableSchema, handler: controller.addTable },
  { method: 'put', path: '/events/:eventId/tables/:tableId', summary: 'Update a table', access: planners, eventPermission: 'EDIT', body: schemas.seatingTableSchema, handler: controller.updateTable },
  { method: 'delete', path: '/events/:eventId/tables/:tableId', summary: 'Remove a table', access: planners, eventPermission: 'EDIT', handler: controller.deleteTable },
  { method: 'put', path: '/events/:eventId/seating', summary: 'Seat a guest at a table', access: planners, eventPermission: 'EDIT', body: schemas.assignSeatSchema, handler: controller.assignSeat },
]);
