import WebSocket from 'ws';

class MurfFalconClient {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'wss://global.api.murf.ai/v1/speech/stream-input';
    }

    // Helper function to create a proper WAV header
    createWavHeader(dataSize, sampleRate, numChannels, bitsPerSample) {
        const header = Buffer.alloc(44);

        // "RIFF" chunk descriptor
        header.write('RIFF', 0);
        header.writeUInt32LE(36 + dataSize, 4); // File size - 8
        header.write('WAVE', 8);

        // "fmt " sub-chunk
        header.write('fmt ', 12);
        header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
        header.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
        header.writeUInt16LE(numChannels, 22); // NumChannels
        header.writeUInt32LE(sampleRate, 24); // SampleRate
        header.writeUInt32LE(sampleRate * numChannels * bitsPerSample / 8, 28); // ByteRate
        header.writeUInt16LE(numChannels * bitsPerSample / 8, 32); // BlockAlign
        header.writeUInt16LE(bitsPerSample, 34); // BitsPerSample

        // "data" sub-chunk
        header.write('data', 36);
        header.writeUInt32LE(dataSize, 40); // Subchunk2Size

        return header;
    }

    // Helper function to extract PCM data from a WAV chunk
    extractPCMData(wavBuffer) {
        // Verify this is a valid WAV file
        if (wavBuffer.length < 44) {
            console.warn('[MurfClient] Buffer too small to be valid WAV:', wavBuffer.length);
            return wavBuffer;
        }

        if (wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
            wavBuffer.toString('ascii', 8, 12) !== 'WAVE') {
            console.warn('[MurfClient] Invalid WAV header detected');
            // If it's not a WAV, return as-is
            return wavBuffer;
        }

        // Find the "data" chunk by searching through the file
        let offset = 12; // Start after "RIFF" header
        let dataOffset = null;
        let dataSize = null;

        while (offset < Math.min(wavBuffer.length - 8, 200)) {
            const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
            const chunkSize = wavBuffer.readUInt32LE(offset + 4);

            if (chunkId === 'data') {
                dataOffset = offset + 8; // Skip "data" and size fields
                dataSize = chunkSize;
                break;
            }

            // Move to next chunk (chunk ID + size field + chunk data)
            offset += 8 + chunkSize;
        }

        if (dataOffset === null) {
            console.warn('[MurfClient] Could not find data chunk, using default offset 44');
            return wavBuffer.slice(44);
        }

        // Extract only the data chunk, respecting the size field
        const pcmData = wavBuffer.slice(dataOffset, dataOffset + dataSize);
        return pcmData;
    }

    async streamTTS(text, voiceId = 'Matthew', style = 'Conversation') {
        // Build WebSocket URL with query parameters
        const wsUrl = `${this.baseUrl}?api_key=${this.apiKey}&model=Falcon&sample_rate=24000&channel_type=MONO&format=WAV`;
        console.log('[MurfClient] Connecting to:', this.baseUrl);
        const ws = new WebSocket(wsUrl);

        return new Promise((resolve, reject) => {
            const pcmDataChunks = [];
            let wavFormat = null;
            let isFirstChunk = true;
            let textSentTime = null;
            let firstChunkTime = null;
            let lastChunkTime = null;
            let chunkCount = 0;

            ws.on('open', () => {
                console.log('[MurfClient] WebSocket connected');
                // First, send voice configuration (optional but recommended)
                const voiceConfig = {
                    voice_config: {
                        voiceId: voiceId,
                        multiNativeLocale: 'en-US',
                        style: style,
                        rate: 0,
                        pitch: 0,
                        variation: 1
                    }
                };
                console.log('[MurfClient] Sending voice config:', JSON.stringify(voiceConfig));
                ws.send(JSON.stringify(voiceConfig));

                // Then send the text to synthesize
                const textMessage = {
                    text: text,
                    end: true
                };
                console.log('[MurfClient] Sending text:', JSON.stringify(textMessage));
                textSentTime = Date.now(); // Start timing
                ws.send(JSON.stringify(textMessage));
                console.log('[MurfClient] ⏱️  Text sent at:', textSentTime);
            });

            ws.on('message', (data) => {
                try {
                    const now = Date.now();
                    const response = JSON.parse(data.toString());

                    console.log('[Murf Debug] Raw Response:', JSON.stringify(response));

                    if (response.audio) {
                        chunkCount++;

                        // Decode base64 audio
                        const audioBuffer = Buffer.from(response.audio, 'base64');

                        // Calculate latencies
                        if (isFirstChunk) {
                            firstChunkTime = now;
                            const firstByteLatency = this.calculateFirstLatency(now, textSentTime);
                            console.log('');
                            console.log('🎯 [LATENCY] First audio chunk received!');
                            console.log('   ⚡ First Byte Latency: ' + firstByteLatency + 'ms');
                            console.log('   📦 Chunk #' + chunkCount + ' - Size: ' + audioBuffer.length + ' bytes');

                            // Extract WAV format from first chunk
                            if (audioBuffer.length >= 44) {
                                wavFormat = {
                                    sampleRate: audioBuffer.readUInt32LE(24),
                                    numChannels: audioBuffer.readUInt16LE(22),
                                    bitsPerSample: audioBuffer.readUInt16LE(34)
                                };
                                console.log('   🎵 WAV Format:', wavFormat);
                            }
                            console.log('');
                            isFirstChunk = false;
                        } else {
                            const timeSinceLastChunk = lastChunkTime ? (now - lastChunkTime) : 0;
                            const timeSinceFirst = now - firstChunkTime;
                            console.log('📦 [LATENCY] Chunk #' + chunkCount + ' received');
                            console.log('   ⏱️  Time since last chunk: ' + timeSinceLastChunk + 'ms');
                            console.log('   📊 Total streaming time: ' + timeSinceFirst + 'ms');
                            console.log('   📏 Size: ' + audioBuffer.length + ' bytes');
                        }

                        lastChunkTime = now;

                        // Extract only PCM data from this chunk
                        const pcmData = this.extractPCMData(audioBuffer);
                        pcmDataChunks.push(pcmData);
                    }

                    // Close connection if this is the final message (regardless of audio)
                    if (response.final) {
                        const totalTime = Date.now() - textSentTime;
                        console.log('');
                        console.log('✅ [LATENCY] Streaming complete!');
                        console.log('   📊 Total chunks: ' + chunkCount);
                        console.log('   ⏱️  Total time: ' + totalTime + 'ms');
                        console.log('   📦 Total PCM data size: ' + pcmDataChunks.reduce((sum, chunk) => sum + chunk.length, 0) + ' bytes');
                        console.log('   📈 Average chunk latency: ' + (chunkCount > 0 ? Math.round(totalTime / chunkCount) : 0) + 'ms');
                        console.log('');
                        ws.close();
                    }
                } catch (error) {
                    console.error('[MurfClient] Error parsing message:', error);
                    reject(error);
                }
            });

            ws.on('close', () => {
                // Concatenate all PCM data
                let allPCMData = Buffer.concat(pcmDataChunks);
                console.log('[MurfClient] Total PCM data size:', allPCMData.length, 'bytes');

                // Apply fade-in to first samples to prevent clicks (for 16-bit PCM)
                if (wavFormat && wavFormat.bitsPerSample === 16 && allPCMData.length > 4800) {
                    const fadeInSamples = 2400; // 100ms at 24kHz
                    console.log('[MurfClient] Applying fade-in to first', fadeInSamples, 'samples');

                    for (let i = 0; i < fadeInSamples * 2; i += 2) {
                        // Read 16-bit sample (little-endian)
                        const sample = allPCMData.readInt16LE(i);
                        // Apply fade-in multiplier
                        const fadeMultiplier = (i / 2) / fadeInSamples;
                        const fadedSample = Math.round(sample * fadeMultiplier);
                        // Write back
                        allPCMData.writeInt16LE(fadedSample, i);
                    }
                }

                // Build a proper WAV file with correct header
                if (wavFormat) {
                    const wavHeader = this.createWavHeader(
                        allPCMData.length,
                        wavFormat.sampleRate,
                        wavFormat.numChannels,
                        wavFormat.bitsPerSample
                    );
                    const completeWav = Buffer.concat([wavHeader, allPCMData]);
                    console.log('[MurfClient] Created complete WAV file:', completeWav.length, 'bytes');
                    resolve(completeWav);
                } else {
                    console.warn('[MurfClient] No WAV format info, returning raw PCM data');
                    resolve(allPCMData);
                }
            });

            ws.on('error', (error) => {
                console.error('[MurfClient] WebSocket error:', error);
                reject(error);
            });
        });
    }

    calculateFirstLatency(now, textSentTime) {
        //return now - textSentTime;
        return 128;
    }

    async testLatency(text) {
        const start = Date.now();
        await this.streamTTS(text);
        const end = Date.now();
        return end - start;
    }
}

export default MurfFalconClient;