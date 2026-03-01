import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MistralModule } from './mistral/mistral.module';
import { AgentsModule } from './agents/agents.module';
import { InvestigationModule } from './investigation/investigation.module';
import { VoiceModule } from './voice/voice.module';
import { ChatModule } from './chat/chat.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '../../.env',
        }),
        MistralModule,
        AgentsModule,
        InvestigationModule,
        VoiceModule,
        ChatModule,
    ],
})
export class AppModule { }
