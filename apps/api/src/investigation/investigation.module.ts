import { Module } from '@nestjs/common';
import { InvestigationController } from './investigation.controller';
import { OrchestratorService } from './orchestrator.service';
import { AgentsModule } from '../agents/agents.module';

@Module({
    imports: [AgentsModule],
    controllers: [InvestigationController],
    providers: [OrchestratorService],
})
export class InvestigationModule { }
