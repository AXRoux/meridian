import { Injectable, Logger } from '@nestjs/common';
import { AgentsService } from '../agents/agents.service';
import type { AgentEvent } from '../types';

export type EventCallback = (event: AgentEvent) => void;

@Injectable()
export class OrchestratorService {
    private readonly logger = new Logger(OrchestratorService.name);

    constructor(private agentsService: AgentsService) { }

    /**
     * Decision Engine Pipeline:
     *   1. Research Agent + Counterpoint Agent run in parallel
     *   2. Verdict Agent synthesizes both into a clear decision
     */
    async runInvestigation(query: string, onEvent: EventCallback): Promise<any> {
        const startTime = Date.now();
        this.logger.log(`Decision request: "${query}"`);

        // ── Phase 1: Parallel Research ──
        const researcher = this.agentsService.createResearcher();
        const counterpoint = this.agentsService.createCounterpoint();

        const [researchResult, counterpointResult] = await Promise.all([
            researcher.run(query, onEvent),
            counterpoint.run(query, onEvent),
        ]);

        this.logger.log('Research + Counterpoint complete');

        // Emit findings for the feed
        if (researchResult?.findings) {
            for (const f of researchResult.findings) {
                onEvent({
                    type: 'finding',
                    agent: 'researcher',
                    data: { ...f, agent: 'researcher' },
                    timestamp: Date.now(),
                });
            }
        }
        if (counterpointResult?.findings) {
            for (const f of counterpointResult.findings) {
                onEvent({
                    type: 'finding',
                    agent: 'counterpoint',
                    data: { ...f, agent: 'counterpoint' },
                    timestamp: Date.now(),
                });
            }
        }

        // Emit spoken summaries for real-time TTS
        if (researchResult?.spoken_summary) {
            onEvent({
                type: 'speech',
                agent: 'researcher',
                data: { text: researchResult.spoken_summary, headline: researchResult.headline },
                timestamp: Date.now(),
            });
        }
        if (counterpointResult?.spoken_summary) {
            onEvent({
                type: 'speech',
                agent: 'counterpoint',
                data: { text: counterpointResult.spoken_summary, headline: counterpointResult.headline },
                timestamp: Date.now(),
            });
        }

        // ── Phase 2: Verdict ──
        const verdictAgent = this.agentsService.createVerdict();
        const verdictInput = JSON.stringify({
            decision_question: query,
            research: researchResult,
            counterpoint: counterpointResult,
        });
        const verdictResult = await verdictAgent.run(verdictInput, onEvent);

        // Emit verdict speech
        if (verdictResult?.spoken_summary) {
            onEvent({
                type: 'speech',
                agent: 'verdict',
                data: {
                    text: verdictResult.spoken_summary,
                    verdict: verdictResult.verdict,
                    confidence: verdictResult.confidence,
                    headline: verdictResult.headline,
                },
                timestamp: Date.now(),
            });
        }

        // Emit report (verdict is the report)
        onEvent({
            type: 'report',
            agent: 'verdict',
            data: {
                markdown: formatVerdictReport(query, researchResult, counterpointResult, verdictResult),
                verdict: verdictResult,
            },
            timestamp: Date.now(),
        });

        // Done
        const duration = Date.now() - startTime;
        onEvent({
            type: 'done',
            agent: 'verdict',
            data: { message: 'Decision analysis complete', duration_ms: duration },
            timestamp: Date.now(),
        });

        this.logger.log(`Decision complete in ${(duration / 1000).toFixed(1)}s`);
        return verdictResult;
    }
}

function formatVerdictReport(query: string, research: any, counterpoint: any, verdict: any): string {
    let md = `# Decision Analysis: ${query}\n\n`;
    md += `## Verdict: ${verdict?.verdict || 'UNKNOWN'}\n`;
    md += `**Confidence:** ${verdict?.confidence || 'N/A'}\n\n`;
    md += `${verdict?.headline || ''}\n\n`;
    md += `${verdict?.reasoning || ''}\n\n`;

    md += `### Research Findings (Pro)\n`;
    for (const f of (research?.findings || [])) {
        md += `- **${f.title}**: ${f.content}\n`;
    }

    md += `\n### Counterpoint Findings (Risks)\n`;
    for (const f of (counterpoint?.findings || [])) {
        md += `- **${f.title}**: ${f.content}\n`;
    }

    if (counterpoint?.alternatives?.length) {
        md += `\n### Alternatives to Consider\n`;
        for (const alt of counterpoint.alternatives) {
            md += `- ${alt}\n`;
        }
    }

    if (verdict?.next_steps?.length) {
        md += `\n### Recommended Next Steps\n`;
        for (const step of verdict.next_steps) {
            md += `1. ${step}\n`;
        }
    }

    return md;
}
