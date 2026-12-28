import { createModuleRouter } from '../../shared/http/routeRegistry';
import * as controller from './vendor.controller';
import * as schemas from './vendor.validation';

const members = ['PLANNER', 'VENDOR', 'SUPER_ADMIN'] as const;

// "/vendors/me" comes before "/vendors/:vendorId", otherwise "me" would be read as an id.
export const vendorRouter = createModuleRouter('Vendors', [
  { method: 'post', path: '/vendors/register', summary: 'Create a vendor profile for approval', access: ['VENDOR'], body: schemas.registerVendorSchema, handler: controller.registerVendor },
  { method: 'get', path: '/vendors', summary: 'Search approved vendors', access: members, query: schemas.searchVendorsSchema, handler: controller.searchVendors },
  { method: 'get', path: '/vendors/me', summary: 'Get my vendor profile', access: ['VENDOR'], handler: controller.getOwnVendor },
  { method: 'put', path: '/vendors/me', summary: 'Update my vendor profile', access: ['VENDOR'], body: schemas.updateVendorSchema, handler: controller.updateOwnVendor },
  { method: 'put', path: '/vendors/me/availability', summary: 'Set the days I am not available', access: ['VENDOR'], body: schemas.availabilitySchema, handler: controller.updateAvailability },
  { method: 'get', path: '/vendors/:vendorId', summary: 'Get a vendor profile', access: members, handler: controller.getVendorProfile },
  { method: 'get', path: '/vendors/:vendorId/availability', summary: 'Get blocked and booked days', access: members, handler: controller.getVendorAvailability },
]);
