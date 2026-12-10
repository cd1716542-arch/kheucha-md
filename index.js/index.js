const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();
app.get('/', (req,res)=>res.send('KHEUCHA-MD ONLINE'));
app.listen(3000);
async function start(){
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({ logger: pino({level:'silent'}), auth: state, printQRInTerminal:false });
  sock.ev.on('creds.update', saveCreds);
  if(!sock.authState.creds.registered){
    const num = process.env.PHONE_NUMBER || '221754417422';
    setTimeout(async ()=>{
      const code = await sock.requestPairingCode(num);
      console.log('PAIRING CODE :', code);
    }, 3000);
  }
  sock.ev.on('connection.update', (u)=>{
    if(u.connection==='open') console.log('CONNECTE !');
    if(u.connection==='close') start();
  });
  sock.ev.on('messages.upsert', async (m)=>{
    const msg = m.messages[0];
    if(!msg.message || msg.key.fromMe) return;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if(text.toLowerCase()==='.ping'){
      await sock.sendMessage(msg.key.remoteJid, {text:'Pong ! KHEUCHA-MD en ligne'});
    }
  });
}
start();
