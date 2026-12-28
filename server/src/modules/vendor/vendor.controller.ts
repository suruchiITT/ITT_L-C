import type { Request, Response } from 'express';
import { getActor, getParam, getQuery } from '../../shared/http/requestContext';
import { vendorService } from './vendor.service';
import type { SearchVendorsInput } from './vendor.validation';
import { searchVendors as runVendorSearch } from './vendorSearch.service';

export const registerVendor = async (request: Request, response: Response) => {
  response.status(201).json(await vendorService.registerVendor(getActor(request), request.body));
};

export const searchVendors = async (request: Request, response: Response) => {
  response.json(await runVendorSearch(getQuery<SearchVendorsInput>(request)));
};

export const getOwnVendor = async (request: Request, response: Response) => {
  response.json(await vendorService.getOwnVendor(getActor(request)));
};

export const updateOwnVendor = async (request: Request, response: Response) => {
  response.json(await vendorService.updateOwnVendor(getActor(request), request.body));
};

export const updateAvailability = async (request: Request, response: Response) => {
  response.json(await vendorService.updateAvailability(getActor(request), request.body.blockedDates));
};

export const getVendorProfile = async (request: Request, response: Response) => {
  response.json(await vendorService.getVendorProfile(getActor(request), getParam(request, 'vendorId')));
};

export const getVendorAvailability = async (request: Request, response: Response) => {
  const vendor = await vendorService.getVendorProfile(getActor(request), getParam(request, 'vendorId'));
  response.json(await vendorService.getAvailability(vendor));
};
