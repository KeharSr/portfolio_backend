import profileRepository from '../repositories/profile.repository.js';
import * as crud from './crud.services.js';
import projectService from './project.service.js';
import sectionService from './section.service.js';
import siteSettingService from './siteSetting.service.js';

// Aggregates every visible section so the frontend can render the site in one request.
class PortfolioService {
  async getPublicPortfolio() {
    const [
      profile,
      settings,
      socialLinks,
      skills,
      experiences,
      educations,
      projects,
      certifications,
      services,
      testimonials,
      sections,
    ] = await Promise.all([
      profileRepository.findFirst(),
      siteSettingService.asMap(),
      crud.socialLinkService.list(),
      crud.skillService.list(),
      crud.experienceService.list(),
      crud.educationService.list(),
      projectService.list(),
      crud.certificationService.list(),
      crud.serviceService.list(),
      crud.testimonialService.list(),
      sectionService.list(),
    ]);

    return {
      profile,
      settings,
      socialLinks,
      skills,
      experiences,
      educations,
      projects,
      certifications,
      services,
      testimonials,
      sections,
    };
  }
}

export default new PortfolioService();
