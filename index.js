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
server.listen(process.env.PORT || 3000);

const TOKEN = process.env.DISCORD_TOKEN;
const CANAL_VOZ_ID = 'COLE_AQUI_O_ID_DO_CANAL_DE_VOZ';

setInterval(() => {
    if (process.env.RENDER_EXTERNAL_URL) {
        https.get(process.env.RENDER_EXTERNAL_URL).on('error', () => {});
    }
}, 300000);

function conectarCanal() {
    try {
        const channel = client.channels.cache.get(CANAL_VOZ_ID);
        if (!channel) return;

        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: channel.guild.id,
            adapterCreator: channel.guild.voiceAdapterCreator,
            selfDeaf: true,
            selfMute: false
        });

        connection.on('stateChange', (oldState, newState) => {
            if (newState.status === VoiceConnectionStatus.Disconnected) {
                setTimeout(() => conectarCanal(), 1000);
            }
        });
    } catch {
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
