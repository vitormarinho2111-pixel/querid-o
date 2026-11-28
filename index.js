const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, VoiceConnectionStatus } = require('@discordjs/voice');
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
const SOUND_ID = '1569487154910994524';
const INTERVALO_MS = 5000;

let spamInterval = null;

setInterval(() => {
    if (process.env.RENDER_EXTERNAL_URL) {
        https.get(process.env.RENDER_EXTERNAL_URL).on('error', () => {});
    }
}, 300000);

async function tocarEfeitoSonoro(guildId) {
    try {
        await client.rest.post(`/channels/${CANAL_VOZ_ID}/send-soundboard-sound`, {
            body: {
                sound_id: SOUND_ID,
                source_guild_id: guildId
            }
        });
    } catch (error) {
        console.error('[ERRO SOUNDBOARD]:', error.message);
    }
}

function conectarCanal() {
    try {
        const channel = client.channels.cache.get(CANAL_VOZ_ID);
        if (!channel) return;

        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: false,
            selfMute: false
        });

        if (spamInterval) clearInterval(spamInterval);
        spamInterval = setInterval(() => {
            tocarEfeitoSonoro(channel.guild.id);
        }, INTERVALO_MS);

        connection.on('stateChange', (oldState, newState) => {
            if (newState.status === VoiceConnectionStatus.Disconnected) {
                clearInterval(spamInterval);
                setTimeout(() => conectarCanal(), 1000);
            }
        });
    } catch (error) {
        setTimeout(() => conectarCanal(), 5000);
    }
}

client.on('voiceStateUpdate', (oldState, newState) => {
    if (newState.member.id === client.user.id && newState.channelId !== CANAL_VOZ_ID) {
        conectarCanal();
    }
});

client.once('clientReady', () => {
    console.log(`Online: ${client.user.tag}`);
    conectarCanal();
});

client.login(TOKEN);
