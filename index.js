const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, VoiceConnectionStatus, getVoiceConnection } = require('@discordjs/voice');
const http = require('http');
const https = require('https');

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]
});

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot Online 24/7\n');
});
server.listen(process.env.PORT || 3000, () => console.log('Servidor HTTP ativo'));

const TOKEN = process.env.DISCORD_TOKEN;
const CANAL_VOZ_ID = '1445838749845029087';
const SOUND_ID = '1576315120273858602';

let spamInterval = null;

setInterval(() => {
    if (process.env.RENDER_EXTERNAL_URL) {
        https.get(process.env.RENDER_EXTERNAL_URL).on('error', () => {});
    }
}, 240000);

async function tocarEfeitoSonoro() {
    try {
        await client.rest.post(`/channels/${CANAL_VOZ_ID}/send-soundboard-sound`, {
            body: { sound_id: SOUND_ID }
        });
        console.log('[OK] Som enviado!');
    } catch (error) {
        console.error('[ERRO SOM]:', error.status, JSON.stringify(error.rawError || error.message));
    }
}

async function conectarCanal() {
    console.log('[1] Buscando canal...');
    try {
        const channel = await client.channels.fetch(CANAL_VOZ_ID);
        if (!channel) {
            console.error('[ERRO] Canal retornou nulo');
            return;
        }
        console.log(`[2] Canal encontrado: ${channel.name}`);

        const existing = getVoiceConnection(channel.guild.id);
        if (existing && existing.state.status !== VoiceConnectionStatus.Destroyed) {
            return;
        }

        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false,
            selfMute: false
        });

        console.log('[3] Comando de entrar na call enviado!');

        if (spamInterval) clearInterval(spamInterval);
        setTimeout(() => {
            tocarEfeitoSonoro();
            spamInterval = setInterval(() => tocarEfeitoSonoro(), 5000);
        }, 2500);

        connection.on(VoiceConnectionStatus.Disconnected, () => {
            clearInterval(spamInterval);
            try { connection.destroy(); } catch {}
            setTimeout(() => conectarCanal(), 3000);
        });
    } catch (error) {
        console.error('[ERRO CALL]:', error.message);
        setTimeout(() => conectarCanal(), 5000);
    }
}

client.on('voiceStateUpdate', (oldState, newState) => {
    if (newState.member.id === client.user.id && !newState.channelId) {
        clearInterval(spamInterval);
        setTimeout(() => conectarCanal(), 3000);
    }
});

client.once('ready', () => {
    console.log(`Online: ${client.user.tag}`);
    conectarCanal();
});

client.login(TOKEN);
