'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveFfmpegPath, probeFfmpeg } = require('./instant-replay');

test('Instant Replay ne cherche pas de binaire Windows sur une autre plateforme', () => {
    assert.equal(resolveFfmpegPath({ appPath: '/app', platform: 'linux', existsSync: () => true }), null);
});

test('Instant Replay trouve le binaire empaqueté dans resources/native', () => {
    const result = resolveFfmpegPath({
        resourcesPath: 'C:/app/resources',
        appPath: 'C:/app',
        platform: 'win32',
        existsSync: candidate => candidate.replace(/\\/g, '/') === 'C:/app/resources/native/ffmpeg.exe'
    });
    assert.equal(result && result.replace(/\\/g, '/'), 'C:/app/resources/native/ffmpeg.exe');
});

test('la sonde accepte seulement un FFmpeg avec ddagrab et h264_amf', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: ' ... ddagrab Windows Desktop Duplication ...' }
        : { stdout: ' V....D h264_amf AMD AMF H.264 Encoder\n V....D libx264' };
    const result = await probeFfmpeg('ffmpeg.exe', { run });
    assert.deepEqual(result, { available: true, capture: 'ddagrab', encoder: 'h264_amf', hasSoftwareH264: true });
});

test('la sonde refuse un binaire sans encodeur AMD', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: ' ... ddagrab ...' }
        : { stdout: ' V....D libx264' };
    const result = await probeFfmpeg('ffmpeg.exe', { run });
    assert.equal(result.available, false);
    assert.equal(result.reason, 'missing-h264-amf');
});

test('la sonde signale un binaire absent sans lancer de processus', async () => {
    let called = false;
    const result = await probeFfmpeg(null, { run: async () => { called = true; } });
    assert.equal(result.reason, 'missing-binary');
    assert.equal(called, false);
});
