import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, Repository } from 'typeorm';
import { MessageEntity, MessageSender } from './entities/message.entity';

@Injectable()
export class MessageService {




constructor(
  @InjectRepository(MessageEntity)
  private messageRepository: Repository<MessageEntity>,
) {}


save(message: MessageEntity) {
  return this.messageRepository.save(message);
}



find(arg0: FindManyOptions<MessageEntity>): Promise<MessageEntity[]> {
  return this.messageRepository.find(arg0);
}

create(arg0: MessageEntity) {
  return this.messageRepository.create(arg0);
}


 
}
