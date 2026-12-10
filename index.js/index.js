const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const pino = require('pino');
const settings = require('./config');

async function startBot() {
    const pairingCode = process.env.PAIRING_CODE === 'true';
    const phoneNumber = process.env.PHONE_NUMBER;
    const sessionPath = path.join(__dirname, 'session');
    if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState('session');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: !pairingCode,
        logger: pino({ level: 'silent' }),
        browser: ['KHEUCHA-MD', 'Chrome', '1.0.0']
    });

    if (pairingCode && !sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(phoneNumber);
                console.log('PAIRING CODE:', code);
            } catch (e) { console.log('Pairing error:', e.message); }
        }, 3000);
    }

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error instanceof Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting:', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('✅ KHEUCHA-MD CONNECTED');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message) return;

        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || '';
        const command = body.trim().split(' ')[0].toLowerCase();

        console.log('Message:', command, 'from:', from);

        if (command === '.ping') {
            await sock.sendMessage(from, { text: 'Pong! 🏓 KHEUCHA-MD est en ligne' });
        }

        if (command === '.menu') {
            await sock.sendMessage(from, { text: '🤖 *KHEUCHA-MD MENU*\n\n.ping - Tester le bot\n.menu - Voir ce menu\n.owner - Voir le proprio' });
        }

        if (command === '.owner') {
            await sock.sendMessage(from, { text: '👑 Owner: ' + (settings.ownerNumber || '221...') });
        }
    });
}

startBot();
