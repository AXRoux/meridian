import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { MistralModule } from '../mistral/mistral.module';

@Module({
    imports: [MistralModule],
    controllers: [ChatController],
})
export class ChatModule { }
