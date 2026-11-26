import BaseService from './base.service.js';
import contactMessageRepository from '../repositories/contactMessage.repository.js';

class ContactMessageService extends BaseService {
  constructor() {
    super(contactMessageRepository, {
      name: 'Message',
      filterableFields: ['isRead'],
      booleanFields: ['isRead'],
      hasVisibility: false,
    });
  }

  markRead(id, isRead = true) {
    return this.update(id, { isRead });
  }
}

export default new ContactMessageService();
