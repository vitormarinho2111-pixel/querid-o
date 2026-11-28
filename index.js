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

async function tocarEfeitoSonoro(guildId) {
    try {
        await client.rest.post(`/channels/${CANAL_VOZ_ID}/send-soundboard-sound`, {
            body: {
                sound_id: SOUND_ID,
                source_guild_id: guildId
            }
        });
    } catch (error) {
        console.error('[ERRO SOM]:', error.rawError?.message || error.message);
    }
}

function conectarCanal() {
    const channel = client.channels.cache.get(CANAL_VOZ_ID);
    if (!channel) return;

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

    connection.on(VoiceConnectionStatus.Ready, () => {
        console.log(`[CALL] Conectado fixo em: ${channel.name}`);
        if (spamInterval) clearInterval(spamInterval);
        tocarEfeitoSonoro(channel.guild.id);
        spamInterval = setInterval(() => tocarEfeitoSonoro(channel.guild.id), 5000);
    });

    connection.on(VoiceConnectionStatus.Disconnected, () => {
        clearInterval(spamInterval);
        try { connection.destroy(); } catch {}
        setTimeout(() => conectarCanal(), 3000);
    });
}

client.on('voiceStateUpdate', (oldState, newState) => {
    if (newState.member.id === client.user.id && !newState.channelId) {
        clearInterval(spamInterval);
        setTimeout(() => conectarCanal(), 3000);
    }
});

client.once('clientReady', () => {
    console.log(`Online: ${client.user.tag}`);
    conectarCanal();
});

client.login(TOKEN);
