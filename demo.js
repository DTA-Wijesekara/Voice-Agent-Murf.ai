import 'dotenv/config';

// List available voices
const voices = await fetch('https://api.murf.ai/v1/speech/voices', {
    method: 'GET',
    headers: { 'api-key': process.env.MURF_API_KEY }
});

console.log(await voices.json());