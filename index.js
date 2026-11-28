const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, VoiceConnectionStatus, entersState } = require('@discordjs/voice');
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
let connection = null;

// Keep-alive 24/7 para a Render não hibernar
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
    } catch (error) {
        console.error('[ERRO SOUNDBOARD]:', error.rawError?.message || error.message);
    }
}

async function conectarCanal() {
    try {
        const channel = client.channels.cache.get(CANAL_VOZ_ID);
        if (!channel) {
            console.log('[AVISO] Canal não encontrado.');
            return;
        }

        if (connection) {
            try { connection.destroy(); } catch {}
        }

        connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false,
            selfMute: false
        });

        await entersState(connection, VoiceConnectionStatus.Ready, 15000);
        console.log(`[CALL] Travado 24/7 em: ${channel.name}`);

        if (spamInterval) clearInterval(spamInterval);
        tocarEfeitoSonoro();
        spamInterval = setInterval(() => tocarEfeitoSonoro(), 5000);

        connection.on(VoiceConnectionStatus.Disconnected, async () => {
            clearInterval(spamInterval);
            try {
                await Promise.race([
                    entersState(connection, VoiceConnectionStatus.Signalling, 5000),
                    entersState(connection, VoiceConnectionStatus.Connecting, 5000),
                ]);
            } catch {
                setTimeout(() => conectarCanal(), 2000);
            }
        });
    } catch (error) {
        console.error('[ERRO CALL]:', error.message);
        setTimeout(() => conectarCanal(), 5000);
    }
}

// Vigia a cada 15 segundos se o bot saiu da call e puxa de volta na hora
setInterval(() => {
    const channel = client.channels.cache.get(CANAL_VOZ_ID);
    if (channel && !channel.members.has(client.user.id)) {
        console.log('[RECONEXÃO] Bot fora da call, voltando...');
        conectarCanal();
    }
}, 15000);

client.on('voiceStateUpdate', (oldState, newState) => {
    if (newState.member.id === client.user.id && newState.channelId !== CANAL_VOZ_ID) {
        setTimeout(() => conectarCanal(), 1000);
    }
});

client.once('clientReady', () => {
