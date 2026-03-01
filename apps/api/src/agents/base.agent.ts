import { Logger } from '@nestjs/common';
import { MistralService } from '../mistral/mistral.service';
import type { AgentRole, AgentEvent } from '../types';

/**
 * Safe JSON parser that handles markdown code blocks and malformed JSON
 */
export function safeParseJSON(text: string): any {
    try {
        return JSON.parse(text);
    } catch {
        // Try extracting JSON from markdown code block
        const match = text.match(/```json?\s*([\s\S]*?)```/);
        if (match) {
            try { return JSON.parse(match[1]); }
            catch { /* fall through */ }
        }
        // Last resort: return as-is wrapped in an object
        return { raw: text, parse_failed: true };
    }
}

export type EventEmitter = (event: AgentEvent) => void;

export abstract class BaseAgent {
    protected readonly logger = new Logger(BaseAgent.name);
    protected mistralService: MistralService;
    public role: AgentRole;
    protected model: string;

    constructor(mistralService: MistralService, role: AgentRole, model = 'mistral-small-latest') {
        this.mistralService = mistralService;
        this.role = role;
        this.model = model;
    }

    protected abstract getSystemPrompt(): string;

    /**
     * Whether this agent uses web search (collection agents) or plain chat (reasoning agents)
     */
    protected get usesWebSearch(): boolean {
        return false;
    }

    async run(brief: string, onEvent: EventEmitter): Promise<any> {
        // Emit "working" status
        onEvent({
            type: 'status',
            agent: this.role,
            data: { status: 'working', brief },
            timestamp: Date.now(),
        });

        try {
            let rawResult: string;

            if (this.usesWebSearch) {
                rawResult = await this.mistralService.agentWithWebSearch(
                    this.model,
                    this.getSystemPrompt(),
                    brief,
                );
            } else {
                rawResult = await this.mistralService.chatComplete(
                    this.model,
                    this.getSystemPrompt(),
                    brief,
                );
            }

            const result = safeParseJSON(rawResult);

            // Emit findings
            onEvent({
                type: 'finding',
                agent: this.role,
                data: result,
                timestamp: Date.now(),
            });

            // Emit "complete" status
            onEvent({
                type: 'status',
                agent: this.role,
                data: { status: 'complete' },
                timestamp: Date.now(),
            });

            return result;
        } catch (error) {
            this.logger.error(`Error in agent ${this.role}: ${error}`);
            onEvent({
                type: 'error',
                agent: this.role,
                data: { error: String(error) },
                timestamp: Date.now(),
            });
            // Emit "error" status to clear UI spinners
            onEvent({
                type: 'status',
                agent: this.role,
                data: { status: 'error' },
                timestamp: Date.now(),
            });
            // Return empty findings instead of crashing the whole pipeline
            return { findings: [], summary: `Agent ${this.role} encountered an error.`, error: true };
        }
    }
}
