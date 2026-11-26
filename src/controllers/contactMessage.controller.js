import BaseController from './base.controller.js';
import contactMessageService from '../services/contactMessage.service.js';
import { success } from '../utils/response.js';

class ContactMessageController extends BaseController {
  create = async (req, res) => {
    await this.service.create(req.body);
    success(res, null, 201, 'Thanks! Your message has been sent.');
  };

  markRead = async (req, res) => {
    const data = await this.service.markRead(req.params.id, req.body.isRead ?? true);
    success(res, data);
  };
}

export default new ContactMessageController(contactMessageService);
