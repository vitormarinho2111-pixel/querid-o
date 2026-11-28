const { Client, GatewayIntentBits } = require('discord.js');
const {
    joinVoiceChannel,
    VoiceConnectionStatus,
    getVoiceConnection,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    NoSubscriberBehavior
} = require('@discordjs/voice');
const fs = require('fs');
const path = require('path');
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

function acharAudio() {
    const opcoes = ['audio.mp3', 'audio.ogg', 'audio.wav', '1576315120273858602.ogg', '1576315120273858602.mp3'];
    for (const nome of opcoes) {
        const caminho = path.join(__dirname, nome);
        if (fs.existsSync(caminho)) return caminho;
    }
    return null;
}

const player = createAudioPlayer({
    behaviors: { noSubscriber: NoSubscriberBehavior.Play }
});

function tocarLoop() {
    const arquivo = acharAudio();
    if (!arquivo) {
        console.error('[ERRO AUDIO]: Nenhum arquivo audio.mp3 ou audio.ogg encontrado no GitHub!');
        return;
    }
    const resource = createAudioResource(arquivo);
    player.play(resource);
}

player.on(AudioPlayerStatus.Playing, () => {
    console.log('[AUDIO] Tocando na call agora!');
});

player.on(AudioPlayerStatus.Idle, () => {
    setTimeout(() => tocarLoop(), 2000);
});

player.on('error', (error) => {
    console.error('[ERRO PLAYER]:', error.message);
    setTimeout(() => tocarLoop(), 3000);
});

setInterval(() => {
    if (process.env.RENDER_EXTERNAL_URL) {
        https.get(process.env.RENDER_EXTERNAL_URL).on('error', () => {});
    }
}, 240000);

async function conectarCanal() {
    try {
        const channel = await client.channels.fetch(CANAL_VOZ_ID);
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
            console.log(`[CALL] Conectado em: ${channel.name}`);
            connection.subscribe(player);
            tocarLoop();
        });

        connection.on(VoiceConnectionStatus.Disconnected, () => {
            player.stop();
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
        player.stop();
        setTimeout(() => conectarCanal(), 3000);
    }
});

client.once('clientReady', () => {
    console.log(`Online: ${client.user.tag}`);
    conectarCanal();
});

client.login(TOKEN);
