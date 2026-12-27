import type { Request, Response } from 'express';
import { getActor, getParam, getQuery } from '../../shared/http/requestContext';
import type { PageRequest } from '../../shared/utils/pagination';
import { analyticsService } from '../analytics/analytics.service';
import { auditService } from '../audit/audit.service';
import { eventTemplateService } from '../event/eventTemplate.service';
import type { ListUsersInput } from './admin.validation';
import { systemConfigService } from './systemConfig.service';
import { userAdminService } from './userAdmin.service';
import { vendorApprovalService } from './vendorApproval.service';

export const listPendingVendors = async (_request: Request, response: Response) => {
  response.json(await vendorApprovalService.listPendingVendors());
};

export const approveVendor = async (request: Request, response: Response) => {
  response.json(await vendorApprovalService.approveVendor(getActor(request), getParam(request, 'vendorId')));
};

export const rejectVendor = async (request: Request, response: Response) => {
  const vendorId = getParam(request, 'vendorId');
  response.json(await vendorApprovalService.rejectVendor(getActor(request), vendorId, request.body.reason));
};

export const getPlatformAnalytics = async (_request: Request, response: Response) => {
  response.json(await analyticsService.getPlatformAnalytics());
};

export const listAuditLogs = async (request: Request, response: Response) => {
  response.json(await auditService.listAuditLogs(getQuery<PageRequest & { resource?: string }>(request)));
};

export const listUsers = async (request: Request, response: Response) => {
  response.json(await userAdminService.listUsers(getQuery<ListUsersInput>(request)));
};

export const setAccountStatus = async (request: Request, response: Response) => {
  response.json(await userAdminService.setAccountStatus(getActor(request), getParam(request, 'userId'), request.body.status));
};

export const deleteUser = async (request: Request, response: Response) => {
  await userAdminService.deleteUser(getActor(request), getParam(request, 'userId'));
  response.json({ message: 'The account has been deleted.' });
};

export const createTemplate = async (request: Request, response: Response) => {
  response.status(201).json(await eventTemplateService.createTemplate(request.body));
};

export const updateTemplate = async (request: Request, response: Response) => {
  response.json(await eventTemplateService.updateTemplate(getParam(request, 'templateId'), request.body));
};

export const deleteTemplate = async (request: Request, response: Response) => {
  await eventTemplateService.deleteTemplate(getParam(request, 'templateId'));
  response.json({ message: 'The template has been deleted.' });
};

export const getSystemConfig = async (_request: Request, response: Response) => {
  response.json(await systemConfigService.getConfig());
};

export const updateSystemConfig = async (request: Request, response: Response) => {
  response.json(await systemConfigService.updateConfig(request.body));
};
