// server.js
import 'dotenv/config';
import http from 'http';
import { WebSocketServer } from 'ws';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import CustomerServiceAgent from './agent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create HTTP server that serves the HTML file
const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        const html = readFileSync(join(__dirname, 'index.html'), 'utf8');
        res.end(html);
    } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    }
});

const wss = new WebSocketServer({ server });

const agent = new CustomerServiceAgent(process.env.MURF_API_KEY);

wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', async (message) => {
        const userQuery = message.toString();
        console.log('User query:', userQuery);

        try {
            console.log('Calling agent.handleQuery()...');
            const response = await agent.handleQuery(userQuery);
            console.log('Received response:', { textLength: response.text.length, audioLength: response.audio.length });

            // Send text response
            console.log('Sending text response...');
            ws.send(JSON.stringify({ type: 'text', data: response.text }));

            // Send audio response
            console.log('Sending audio response...');
            ws.send(JSON.stringify({
                type: 'audio',
                data: response.audio.toString('base64')
            }));
            console.log('Response sent successfully');

        } catch (error) {
            console.error('Error details:', error);
            console.error('Error stack:', error.stack);
            ws.send(JSON.stringify({ type: 'error', message: error.message }));
        }
    });
});

server.listen(3000, () => {
    console.log('Voice agent server running on port 3000');
    console.log('Open http://localhost:3000 in your browser to use the web interface');
});