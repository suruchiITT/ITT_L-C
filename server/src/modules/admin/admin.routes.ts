import { createModuleRouter } from '../../shared/http/routeRegistry';
import { eventTemplateSchema } from '../event/event.validation';
import * as controller from './admin.controller';
import * as schemas from './admin.validation';

const access = ['SUPER_ADMIN'] as const;

export const adminRouter = createModuleRouter('Administration', [
  { method: 'get', path: '/admin/vendors/pending', summary: 'List vendors waiting for approval', access, handler: controller.listPendingVendors },
  { method: 'put', path: '/admin/vendors/:vendorId/approve', summary: 'Approve a vendor', access, handler: controller.approveVendor },
  { method: 'put', path: '/admin/vendors/:vendorId/reject', summary: 'Reject a vendor with a reason', access, body: schemas.rejectVendorSchema, handler: controller.rejectVendor },
  { method: 'get', path: '/admin/analytics', summary: 'Get platform analytics', access, handler: controller.getPlatformAnalytics },
  { method: 'get', path: '/admin/audit-logs', summary: 'List audit logs', access, query: schemas.auditLogsSchema, handler: controller.listAuditLogs },
  { method: 'get', path: '/admin/users', summary: 'List and search users', access, query: schemas.listUsersSchema, handler: controller.listUsers },
  { method: 'put', path: '/admin/users/:userId/status', summary: 'Suspend or reactivate an account', access, body: schemas.accountStatusSchema, handler: controller.setAccountStatus },
  { method: 'delete', path: '/admin/users/:userId', summary: 'Delete an account', access, handler: controller.deleteUser },
  { method: 'post', path: '/admin/event-templates', summary: 'Create an event template', access, body: eventTemplateSchema, handler: controller.createTemplate },
  { method: 'put', path: '/admin/event-templates/:templateId', summary: 'Update an event template', access, body: eventTemplateSchema, handler: controller.updateTemplate },
  { method: 'delete', path: '/admin/event-templates/:templateId', summary: 'Delete an event template', access, handler: controller.deleteTemplate },
  { method: 'get', path: '/admin/config', summary: 'Get platform settings', access, handler: controller.getSystemConfig },
  { method: 'put', path: '/admin/config', summary: 'Update platform settings', access, body: schemas.systemConfigSchema, handler: controller.updateSystemConfig },
]);
