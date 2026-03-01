import { Controller, Post, Body, Res, Logger } from '@nestjs/common';
import { Response } from 'express';

/**
 * Each agent has a unique ElevenLabs voice for differentiation.
 * - SABA (Research): "George" — deep, authoritative male voice
 * - Mamba (Counterpoint): "Rachel" — clear, articulate female voice
 * - Magistral (Verdict): "Adam" — calm, decisive male voice
 */
const AGENT_VOICES: Record<string, { voiceId: string; name: string }> = {
    researcher: { voiceId: 'JBFqnCBsd6RMkjVDRZzb', name: 'SABA' },       // George — deep male
    counterpoint: { voiceId: 'pFZP5JQG7iQjIQuC4Bku', name: 'Mamba' },      // Lily — elegant British female
    verdict: { voiceId: 'pNInz6obpgDQGcFmaJgB', name: 'Magistral' },  // Adam — calm male
};

@Controller('briefing-audio')
export class VoiceController {
    private readonly logger = new Logger(VoiceController.name);

    /**
     * POST /api/briefing-audio
     * Converts agent speech to audio via ElevenLabs TTS.
     * Accepts optional `agent` field to select per-agent voice.
     * Prepends agent name introduction on first speech.
     */
    @Post()
    async generateBriefingAudio(
        @Body() body: { text: string; agent?: string; isFirst?: boolean },
        @Res() res: Response,
    ) {
        const { text, agent, isFirst } = body;
        if (!text) {
            res.status(400).json({ error: 'Text is required' });
            return;
        }

        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) {
            res.status(503).json({ error: 'ElevenLabs API key not configured' });
            return;
        }

        try {
            // Select voice based on agent role, default to George
            const agentConfig = agent ? AGENT_VOICES[agent] : undefined;
            const voiceId = agentConfig?.voiceId || 'JBFqnCBsd6RMkjVDRZzb';
            const agentName = agentConfig?.name || 'Agent';

            // Prepend introduction if this is the agent's first speech
            let speechText = text;
            if (isFirst && agentConfig) {
                speechText = `This is ${agentName}. ${text}`;
            }

            this.logger.log(`🔊 ${agentName} speaking (${speechText.length} chars, voice: ${voiceId.slice(0, 8)}...)`);

            const response = await fetch(
                `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
                {
                    method: 'POST',
                    headers: {
                        'xi-api-key': apiKey,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        text: speechText.slice(0, 3000),
                        model_id: 'eleven_flash_v2_5',
                        voice_settings: {
                            stability: 0.65,
                            similarity_boost: 0.8,
                            style: 0.1,
                            use_speaker_boost: true,
                        },
                    }),
                },
            );

            if (!response.ok) {
                const errBody = await response.text();
                this.logger.error(`ElevenLabs API error: ${response.status} - ${errBody}`);
                throw new Error(`ElevenLabs API error: ${response.status}`);
            }

            const audioBuffer = Buffer.from(await response.arrayBuffer());
            this.logger.log(`Audio generated: ${audioBuffer.length} bytes`);

            res.setHeader('Content-Type', 'audio/mpeg');
            res.setHeader('Content-Length', audioBuffer.length.toString());
            res.send(audioBuffer);
        } catch (error) {
            this.logger.error('TTS generation failed', error);
            res.status(500).json({ error: 'Failed to generate audio briefing' });
        }
    }
}
