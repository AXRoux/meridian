/**
 * Global Audio Manager — singleton that prevents overlapping TTS playback.
 * Only one audio can play at a time across the entire app.
 */
class AudioManagerSingleton {
    private currentAudio: HTMLAudioElement | null = null;
    private currentAbort: AbortController | null = null;
    private isPlaying = false;

    /** Stop any currently playing audio immediately */
    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.currentTime = 0;
            if (this.currentAudio.src.startsWith('blob:')) {
                URL.revokeObjectURL(this.currentAudio.src);
            }
            this.currentAudio = null;
        }
        if (this.currentAbort) {
            this.currentAbort.abort();
            this.currentAbort = null;
        }
        this.isPlaying = false;
    }

    /** Play audio from TTS for a specific agent */
    async speak(text: string, agent: string, isFirst = false): Promise<void> {
        // Stop any current playback first
        this.stop();

        const abort = new AbortController();
        this.currentAbort = abort;

        try {
            const res = await fetch('/api/briefing-audio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, agent, isFirst }),
                signal: abort.signal,
            });

            if (!res.ok || abort.signal.aborted) return;

            const blob = await res.blob();
            if (abort.signal.aborted) return;

            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            this.currentAudio = audio;
            this.isPlaying = true;

            return new Promise<void>((resolve) => {
                audio.onended = () => {
                    URL.revokeObjectURL(url);
                    this.isPlaying = false;
                    this.currentAudio = null;
                    resolve();
                };
                audio.onerror = () => {
                    URL.revokeObjectURL(url);
                    this.isPlaying = false;
                    this.currentAudio = null;
                    resolve();
                };
                audio.play().catch(() => {
                    this.isPlaying = false;
                    resolve();
                });
            });
        } catch (err: any) {
            if (err.name !== 'AbortError') {
                console.error('AudioManager speak failed:', err);
            }
        }
    }

    getIsPlaying(): boolean {
        return this.isPlaying;
    }
}

// Singleton instance
export const audioManager = new AudioManagerSingleton();
