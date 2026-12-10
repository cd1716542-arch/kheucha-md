const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();
app.get('/', (req,res)=>res.send('KHEUCHA-MD ONLINE'));
app.listen(3000);

async function start(){
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({ logger: pino({level:'silent'}), printQRInTerminal:true, auth: state });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u)=>{
    if(u.connection==='open') console.log('CONNECTE !');
    if(u.connection==='close') start();
  });
  sock.ev.on('messages.upsert', async (m)=>{
    const msg = m.messages[0];
    if(!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if(text.toLowerCase()==='.ping'){
      await sock.sendMessage(msg.key.remoteJid, {text:'Pong ! KHEUCHA-MD est en ligne ✅'});
    }
  });
}
start();
