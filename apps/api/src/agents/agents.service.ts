import { Injectable } from '@nestjs/common';
import { MistralService } from '../mistral/mistral.service';
import { ResearchAgent } from './research.agent';
import { CounterpointAgent } from './counterpoint.agent';
import { VerdictAgent } from './verdict.agent';

@Injectable()
export class AgentsService {
    constructor(private mistralService: MistralService) { }

    createResearcher() { return new ResearchAgent(this.mistralService); }
    createCounterpoint() { return new CounterpointAgent(this.mistralService); }
    createVerdict() { return new VerdictAgent(this.mistralService); }
}
