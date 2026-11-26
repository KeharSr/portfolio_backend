import portfolioService from '../services/portfolio.service.js';
import { success } from '../utils/response.js';

const getPortfolio = async (req, res) => {
  success(res, await portfolioService.getPublicPortfolio());
};

export { getPortfolio };
