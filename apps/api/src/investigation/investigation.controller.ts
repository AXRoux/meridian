import { Controller, Post, Body, Res, Logger } from '@nestjs/common';
import { Response } from 'express';
import { OrchestratorService } from './orchestrator.service';
import type { AgentEvent } from '../types';

@Controller('investigate')
export class InvestigationController {
    private readonly logger = new Logger(InvestigationController.name);

    constructor(private orchestratorService: OrchestratorService) { }

    @Post()
    async investigate(
        @Body() body: { query: string },
        @Res() res: Response,
    ) {
        const { query } = body;
        if (!query || typeof query !== 'string' || query.trim().length === 0) {
            res.status(400).json({ error: 'Query is required' });
            return;
        }

        this.logger.log(`Investigation request: "${query}"`);

        // Set SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
        res.flushHeaders();

        // Stream events via SSE
        const sendEvent = (event: AgentEvent) => {
            try {
                const eventType = event.type;
                const data = JSON.stringify(event);
                res.write(`event: ${eventType}\ndata: ${data}\n\n`);
            } catch (err) {
                this.logger.error('Failed to send SSE event', err);
            }
        };

        try {
            await this.orchestratorService.runInvestigation(query, sendEvent);
        } catch (error) {
            this.logger.error('Investigation failed', error);
            sendEvent({
                type: 'error',
                agent: 'verdict',
                data: { error: 'Investigation failed. Please try again.' },
                timestamp: Date.now(),
            });
        } finally {
            res.end();
        }
    }
}
