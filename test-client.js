import WebSocket from 'ws';

const ws = new WebSocket('ws://localhost:3000');

ws.on('open', () => {
    console.log('Connected to server');
    console.log('Sending message: "What\'s your return policy?"');
    ws.send("What's your return policy?");
});

ws.on('message', (data) => {
    const message = JSON.parse(data.toString());
    console.log('Received message type:', message.type);
    if (message.type === 'text') {
        console.log('Text response:', message.data);
    } else if (message.type === 'audio') {
        console.log('Audio response received, length:', message.data.length);
    } else if (message.type === 'error') {
        console.log('Error:', message.message);
    }
});

ws.on('error', (error) => {
    console.error('WebSocket error:', error);
});

ws.on('close', () => {
    console.log('Connection closed');
});

// Close after 10 seconds
setTimeout(() => {
    ws.close();
    process.exit(0);
}, 10000);
