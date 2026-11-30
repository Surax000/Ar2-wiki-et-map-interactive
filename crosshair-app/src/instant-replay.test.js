'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveFfmpegPath, probeFfmpeg, buildCaptureArgs, buildExportArgs } = require('./instant-replay');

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

test('construit une commande de capture AMD segmentée sans audio', () => {
    const args = buildCaptureArgs({ displayIndex: 1, fps: 30, segmentSeconds: 2, outputPattern: 'C:/clips/segment-%Y%m%d-%H%M%S.mp4' });
    assert.ok(args.includes('ddagrab=output_idx=1:framerate=30'));
    assert.ok(args.includes('h264_amf'));
    assert.ok(args.includes('-an'));
    assert.ok(args.includes('2'));
    assert.equal(args.at(-1), 'C:/clips/segment-%Y%m%d-%H%M%S.mp4');
});

test('refuse les paramètres de capture hors limites ou un chemin relatif', () => {
    assert.throws(() => buildCaptureArgs({ fps: 120, outputPattern: 'C:/clips/a.mp4' }), /fps/);
    assert.throws(() => buildCaptureArgs({ displayIndex: -1, outputPattern: 'C:/clips/a.mp4' }), /displayIndex/);
    assert.throws(() => buildCaptureArgs({ outputPattern: 'clips/a.mp4' }), /absolu/);
});

test('construit une commande concat sans réencoder la vidéo', () => {
    const args = buildExportArgs({ manifestPath: 'C:/clips/list.txt', outputPath: 'C:/clips/replay.mp4' });
    assert.deepEqual(args.slice(-9), ['-safe', '0', '-i', 'C:/clips/list.txt', '-c', 'copy', '-movflags', '+faststart', 'C:/clips/replay.mp4']);
    assert.ok(args.includes('copy'));
    assert.equal(args.at(-1), 'C:/clips/replay.mp4');
});
