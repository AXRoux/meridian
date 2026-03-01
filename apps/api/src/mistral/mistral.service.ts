import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mistral } from '@mistralai/mistralai';

@Injectable()
export class MistralService {
    private client: Mistral;

    constructor(private configService: ConfigService) {
        const apiKey = this.configService.get<string>('MISTRAL_API_KEY');
        if (!apiKey) throw new Error('MISTRAL_API_KEY not configured');
        this.client = new Mistral({ apiKey });
    }

    getClient(): Mistral {
        return this.client;
    }

    /**
     * Simple chat completion
     */
    async chatComplete(
        model: string,
        systemPrompt: string,
        userMessage: string,
        jsonMode = true,
    ): Promise<string> {
        const response = await this.client.chat.complete({
            model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userMessage },
            ],
            ...(jsonMode && { responseFormat: { type: 'json_object' } }),
        });
        return response.choices?.[0]?.message?.content as string ?? '';
    }

    /**
     * Agent with web search — uses Mistral's built-in web search connector.
     * Falls back to regular chat if web search isn't available.
     */
    async agentWithWebSearch(
        model: string,
        instructions: string,
        userMessage: string,
    ): Promise<string> {
        try {
            // Try with Mistral's web_search tool connector (REST API format)
            const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.configService.get<string>('MISTRAL_API_KEY')}`,
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: 'system', content: instructions },
                        { role: 'user', content: userMessage },
                    ],
                    tools: [{ type: 'web_search' }],
                    response_format: { type: 'json_object' },
                }),
            });

            if (response.ok) {
                const data = await response.json();
                return data.choices?.[0]?.message?.content ?? '';
            }
        } catch { /* fall through to regular chat */ }

        // Fallback: regular chat completion
        return this.chatComplete(model, instructions, userMessage, true);
    }
}
