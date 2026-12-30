const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const qrcode = require('qrcode-terminal')
const pino = require('pino')
async function start(){
 const { state, saveCreds } = await useMultiFileAuthState('auth_info')
 const sock = makeWASocket({ auth: state, logger: pino({level:'silent'}) })
 sock.ev.on('creds.update', saveCreds)
 sock.ev.on('connection.update', (u) => {
   const { connection, lastDisconnect, qr } = u
   if(qr){ console.log('SCAN QR'); qrcode.generate(qr, {small:true}) }
   if(connection === 'open') console.log('BOT ONLINE')
   if(connection === 'close'){ const s = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut; if(s) start() }
 })
 sock.ev.on('messages.upsert', async ({messages}) => {
   const m = messages[0]; if(!m.message) return
   let text = m.message.conversation || m.message.extendedTextMessage?.text || ''
   if(text.startsWith('شغل')) text='.'+text;
   const jid = m.key.remoteJid
   let cmd = text.trim().split(' ')[0].slice(1).toLowerCase()
if(cmd=='شغل') cmd='play';
   const args = text.trim().split(' ').slice(1).join(' ')
   const react = async (e) => { try{ await sock.sendMessage(jid, { react: { text: e, key: m.key } }) }catch{} }
   try{
     await react('\u23F3')
     if(cmd === 'ping'){ await sock.sendMessage(jid, { text: 'Pong! Bot is online' }) }
     else if(cmd === 'help'){ await sock.sendMessage(jid, { text: 'Commands: .ping .help .time .id .say .joke .dice .coin .profile .song .sticker .mention' }) }
     else if(cmd === 'time'){ await sock.sendMessage(jid, { text: new Date().toLocaleString('en-EG',{timeZone:'Africa/Cairo'}) }) }
     else if(cmd === 'id'){ await sock.sendMessage(jid, { text: 'Your ID: ' + (m.key.participant || m.key.remoteJid) }) }
     else if(cmd === 'say'){ await sock.sendMessage(jid, { text: args || 'Write something after .say' }) }
     else if(cmd === 'joke'){ const j=['Why did PC go to doctor? Virus lol','One day I slept and woke up sleeping lol']; await sock.sendMessage(jid, { text: j[Math.floor(Math.random()*j.length)] }) }
     else if(cmd === 'dice'){ await sock.sendMessage(jid, { text: 'Dice: ' + (Math.floor(Math.random()*6)+1) }) }
     else if(cmd === 'coin'){ await sock.sendMessage(jid, { text: Math.random()>0.5 ? 'Heads' : 'Tails' }) }
     else if(cmd === 'profile'){ const pp = await sock.profilePictureUrl(m.key.participant || m.key.remoteJid, 'image').catch(()=>null); if(pp) await sock.sendMessage(jid, { image:{url:pp}, caption:'Your profile' }); else await sock.sendMessage(jid, { text:'No profile pic' }) }
     else if(cmd === 'song'){ const r = await fetch('https://download.samplelib.com/mp3/sample-3s.mp3'); const buf = Buffer.from(await r.arrayBuffer()); await sock.sendMessage(jid, { audio: buf, mimetype:'audio/mpeg', ptt:true }) }
     else if(cmd === 'mention'){ try{ const meta = await sock.groupMetadata(jid); const mentions = meta.participants.map(p=>p.id); await sock.sendMessage(jid, { text:'Mention all', mentions }) }catch{ await sock.sendMessage(jid, { text:'Groups only' }) } }
     else if(cmd === 'sticker'){ const q = m.message.extendedTextMessage?.contextInfo?.quotedMessage; const img = q?.imageMessage || m.message.imageMessage; if(img){ const b = await sock.downloadMediaMessage({key:m.key, message:{imageMessage:img}}); await sock.sendMessage(jid, { sticker: b }) } else await sock.sendMessage(jid, { text:'Reply to image with .sticker' }) }
     else if(cmd === 'play'){ await sock.sendMessage(jid, { text: 'جاري تحميل: ' + args }); try{ const { execSync } = require('child_process'); execSync(`yt-dlp -x --audio-format mp3 -o "song.mp3" "ytsearch1:${args}"`); const fs2 = require('fs'); await sock.sendMessage(jid, { audio: fs2.readFileSync('song.mp3'), mimetype: 'audio/mpeg' }) }catch(e){ await sock.sendMessage(jid, { text: 'مش لاقيها' }) } }else { await react('\u274C'); await sock.sendMessage(jid, { text:'Unknown command, send .help' }); return }
     await react('\u2705')
   }catch(e){ await react('\u274C'); await sock.sendMessage(jid, { text:'Error: '+e.message }) }
 })
}
start()
