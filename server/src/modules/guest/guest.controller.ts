import type { Request, Response } from 'express';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { getUploadedFile } from '../../shared/middlewares/uploadFile';
import { broadcastService } from './broadcast.service';
import { guestService } from './guest.service';
import type { GuestSegment } from './guest.validation';
import { importGuests as runGuestImport } from './guestImport.service';
import { getGuestPortal } from './guestPortal.service';
import { invitationService } from './invitation.service';
import { rsvpService } from './rsvp.service';
import { seatingService } from './seating.service';

export const listGuests = async (request: Request, response: Response) => {
  response.json(await guestService.listGuests(getEvent(request), getQuery<GuestSegment>(request)));
};

export const addGuest = async (request: Request, response: Response) => {
  response.status(201).json(await guestService.addGuest(getEvent(request), getActor(request), request.body));
};

export const updateGuest = async (request: Request, response: Response) => {
  const guestId = getParam(request, 'guestId');
  response.json(await guestService.updateGuest(getEvent(request), getActor(request), guestId, request.body));
};

export const deleteGuest = async (request: Request, response: Response) => {
  await guestService.deleteGuest(getEvent(request), getActor(request), getParam(request, 'guestId'));
  response.json({ message: 'The guest has been removed.' });
};

export const importGuests = async (request: Request, response: Response) => {
  response.status(201).json(await runGuestImport(getEvent(request), getActor(request), getUploadedFile(request)));
};

export const getInvitationLink = async (request: Request, response: Response) => {
  response.json(await guestService.getInvitationLink(getEvent(request), getParam(request, 'guestId')));
};

export const getRsvpSummary = async (request: Request, response: Response) => {
  response.json(await rsvpService.getRsvpSummary(getEvent(request)));
};

export const submitRsvp = async (request: Request, response: Response) => {
  const [eventId, guestId] = [getParam(request, 'eventId'), getParam(request, 'guestId')];
  response.json(await rsvpService.submitRsvp(eventId, guestId, getActor(request), request.body));
};

export const getInvitation = (request: Request, response: Response) => {
  response.json(invitationService.getInvitation(getEvent(request)));
};

export const saveInvitation = async (request: Request, response: Response) => {
  response.json(await invitationService.saveInvitation(getEvent(request), getActor(request), request.body));
};

export const sendInvitations = async (request: Request, response: Response) => {
  const result = await invitationService.sendInvitations(getEvent(request), getActor(request), request.body.guestIds);
  response.status(202).json(result);
};

export const listBroadcasts = async (request: Request, response: Response) => {
  response.json(await broadcastService.listBroadcasts(getEvent(request)));
};

export const sendBroadcast = async (request: Request, response: Response) => {
  response.status(201).json(await broadcastService.sendBroadcast(getEvent(request), getActor(request), request.body));
};

export const listTables = async (request: Request, response: Response) => {
  response.json(await seatingService.listTables(getEvent(request)));
};

export const addTable = async (request: Request, response: Response) => {
  response.status(201).json(await seatingService.addTable(getEvent(request), request.body));
};

export const updateTable = async (request: Request, response: Response) => {
  response.json(await seatingService.updateTable(getEvent(request), getParam(request, 'tableId'), request.body));
};

export const deleteTable = async (request: Request, response: Response) => {
  await seatingService.deleteTable(getEvent(request), getParam(request, 'tableId'));
  response.json({ message: 'The table has been removed.' });
};

export const assignSeat = async (request: Request, response: Response) => {
  const { guestId, tableId } = request.body;
  response.json(await seatingService.assignSeat(getEvent(request), guestId, tableId));
};

export const openGuestPortal = async (request: Request, response: Response) => {
  response.json(await getGuestPortal(getActor(request)));
};
