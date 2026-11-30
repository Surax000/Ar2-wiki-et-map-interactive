'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveFfmpegPath, probeFfmpeg, buildCaptureArgs, buildExportArgs, InstantReplayController } = require('./instant-replay');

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
        : args.includes('-encoders')
            ? { stdout: ' V....D h264_amf AMD AMF H.264 Encoder\\n V....D libx264' }
            : { stdout: ' D  wasapi Windows Audio Session API' };
    const result = await probeFfmpeg('ffmpeg.exe', { run });
    assert.deepEqual(result, { available: true, capture: 'ddagrab', encoder: 'h264_amf', audio: 'wasapi-loopback', hasSoftwareH264: true, hasWasapi: true });
});

test('la sonde refuse un binaire sans encodeur AMD', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: ' ... ddagrab ...' }
        : args.includes('-encoders') ? { stdout: ' V....D libx264' } : { stdout: ' D  wasapi' };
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

test('construit une commande de capture AMD segmentée avec le son du PC', () => {
    const args = buildCaptureArgs({ displayIndex: 1, fps: 30, segmentSeconds: 2, outputPattern: 'C:/clips/segment-%Y%m%d-%H%M%S.mp4' });
    assert.ok(args.includes('ddagrab=output_idx=1:framerate=30'));
    assert.ok(args.includes('h264_amf'));
    assert.ok(args.includes('wasapi'));
    assert.ok(args.includes('-loopback'));
    assert.ok(args.includes('default'));
    assert.ok(args.includes('-map'));
    assert.ok(args.includes('1:a:0'));
    assert.ok(args.includes('aac'));
    assert.ok(args.includes('160k'));
    assert.ok(!args.includes('-an'));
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


test('sélectionne uniquement les segments des 60 dernières secondes et les trie', () => {
    const { selectRecentSegments } = require('./instant-replay');
    const now = 100_000;
    const segments = [
        { path: 'C:/clips/c.mp4', mtimeMs: 99_000 },
        { path: 'C:/clips/a.mp4', mtimeMs: 40_000 },
        { path: 'C:/clips/b.mp4', mtimeMs: 80_000 },
        { path: 'relative.mp4', mtimeMs: 98_000 },
        { path: 'C:/clips/future.mp4', mtimeMs: 101_000 }
    ];
    assert.deepEqual(selectRecentSegments(segments, { now }).map(item => item.path), [
        'C:/clips/b.mp4', 'C:/clips/c.mp4'
    ]);
});

test('génère un manifeste concat sûr pour les chemins Windows', () => {
    const { buildConcatManifest } = require('./instant-replay');
    assert.equal(
        buildConcatManifest(["C:\\clips\\one.mp4", "C:\\clips\\two's.mp4"]),
        "file 'C:/clips/one.mp4'\nfile 'C:/clips/two'\\''s.mp4'\n"
    );
});

test('refuse un manifeste vide ou des chemins relatifs', () => {
    const { buildConcatManifest } = require('./instant-replay');
    assert.throws(() => buildConcatManifest([]), /segment/);
    assert.throws(() => buildConcatManifest(['clips/a.mp4']), /absolu/);
});


test('le contrôleur démarre seulement sur demande et exporte les segments terminés', async () => {
    const fs = require('node:fs/promises');
    const os = require('node:os');
    const path = require('node:path');
    const { EventEmitter } = require('node:events');
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ar2-replay-test-'));
    const workDir = path.join(root, 'buffer');
    const outputDir = path.join(root, 'saved');
    const now = Date.now();
    const calls = [];
    const spawnProcess = (exe, args) => {
        calls.push({ exe, args });
        const child = new EventEmitter();
        child.kill = () => setImmediate(() => child.emit('close', 0));
        if (args.includes('concat')) setImmediate(() => child.emit('close', 0));
        else setImmediate(() => child.emit('spawn'));
        return child;
    };
    try {
        const controller = new InstantReplayController({
            ffmpegPath: process.execPath, workDir, outputDir, spawnProcess, clock: () => now
        });
        assert.equal(controller.running, false);
        const started = await controller.start();
        assert.equal(started.started, true);
        assert.equal(controller.running, true);
        const segment = path.join(workDir, 'segment-old.mp4');
        await fs.writeFile(segment, 'fake-mp4');
        await fs.utimes(segment, new Date(now - 5000), new Date(now - 5000));
        const saved = await controller.save();
        assert.equal(saved.segments, 1);
        assert.ok(saved.path.startsWith(outputDir));
        assert.equal(calls.length, 2);
        assert.ok(calls[1].args.includes('concat'));
        await controller.stop();
        assert.equal(controller.running, false);
    } finally {
        await fs.rm(root, { recursive: true, force: true });
    }
});

test('la sonde reconnaît les noms FFmpeg sans caractères d’échappement parasites', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: ' ... ddagrab ...' }
        : args.includes('-encoders') ? { stdout: ' V....D h264_amf' } : { stdout: ' D  wasapi' };
    assert.equal((await probeFfmpeg('ffmpeg.exe', { run })).available, true);
});


test('la sonde refuse un FFmpeg sans capture audio WASAPI', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: ' ... ddagrab ...' }
        : args.includes('-encoders') ? { stdout: ' V....D h264_amf' } : { stdout: ' D  dshow' };
    const result = await probeFfmpeg('ffmpeg.exe', { run });
    assert.equal(result.available, false);
    assert.equal(result.reason, 'missing-wasapi');
});

test('les erreurs d’export incluent le diagnostic FFmpeg', async () => {
    const { EventEmitter } = require('node:events');
    const { runProcess } = require('./instant-replay');
    await assert.rejects(
        runProcess('ffmpeg.exe', [], {
            spawnProcess: () => {
                const child = new EventEmitter();
                child.stderr = new EventEmitter();
                setImmediate(() => {
                    child.stderr.emit('data', Buffer.from('Encoder initialization failed'));
                    child.emit('close', 1);
                });
                return child;
            }
        }),
        /code 1 : Encoder initialization failed/
    );
});

test('la sonde lit aussi les diagnostics FFmpeg envoyés sur stderr', async () => {
    const run = async (_exe, args) => args.includes('-filters')
        ? { stdout: '', stderr: ' ... ddagrab ...' }
        : args.includes('-encoders')
            ? { stdout: '', stderr: ' V....D h264_amf' }
            : { stdout: '', stderr: ' D  wasapi' };
    const result = await probeFfmpeg('ffmpeg.exe', { run });
    assert.equal(result.available, true);
});
