import BaseService from './base.service.js';
import normaliseDateRange from './dateRange.js';
import socialLinkRepository from '../repositories/socialLink.repository.js';
import skillRepository from '../repositories/skill.repository.js';
import experienceRepository from '../repositories/experience.repository.js';
import educationRepository from '../repositories/education.repository.js';
import certificationRepository from '../repositories/certification.repository.js';
import serviceRepository from '../repositories/service.repository.js';
import testimonialRepository from '../repositories/testimonial.repository.js';

class DateRangeService extends BaseService {
  async prepareData(data, existing) {
    return normaliseDateRange(data, existing);
  }
}

export const socialLinkService = new BaseService(socialLinkRepository, { name: 'Social link' });
export const skillService = new BaseService(skillRepository, { name: 'Skill', filterableFields: ['category'] });
export const experienceService = new DateRangeService(experienceRepository, { name: 'Experience' });
export const educationService = new DateRangeService(educationRepository, { name: 'Education' });
export const certificationService = new BaseService(certificationRepository, { name: 'Certification' });
export const serviceService = new BaseService(serviceRepository, { name: 'Service' });
export const testimonialService = new BaseService(testimonialRepository, { name: 'Testimonial' });
