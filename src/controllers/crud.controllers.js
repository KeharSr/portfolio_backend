import BaseController from './base.controller.js';
import * as services from '../services/crud.services.js';

export const socialLinkController = new BaseController(services.socialLinkService);
export const skillController = new BaseController(services.skillService);
export const experienceController = new BaseController(services.experienceService);
export const educationController = new BaseController(services.educationService);
export const certificationController = new BaseController(services.certificationService);
export const serviceController = new BaseController(services.serviceService);
export const testimonialController = new BaseController(services.testimonialService);
