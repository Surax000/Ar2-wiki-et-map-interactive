'use strict';

// Moteur local Instant Replay. La capture ne démarre que sur demande explicite.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execFileAsync = promisify(execFile);

function resolveFfmpegPath({ appPath, resourcesPath, platform = process.platform, existsSync = fs.existsSync } = {}) {
    if (platform !== 'win32') return null;
    const candidates = [
        resourcesPath && path.join(resourcesPath, 'native', 'ffmpeg.exe'),
        appPath && path.join(appPath, 'native', 'ffmpeg.exe'),
        appPath && path.join(appPath, 'src', 'native', 'ffmpeg.exe')
    ].filter(Boolean);
    return candidates.find(candidate => existsSync(candidate)) || null;
}

async function probeFfmpeg(executable, { run = execFileAsync, timeout = 8000 } = {}) {
    if (!executable) return { available: false, reason: 'missing-binary' };
    const options = { timeout, windowsHide: true, maxBuffer: 2 * 1024 * 1024 };
    try {
        const [filterResult, encoderResult, deviceResult] = await Promise.all([
            run(executable, ['-hide_banner', '-filters'], options),
            run(executable, ['-hide_banner', '-encoders'], options),
            run(executable, ['-hide_banner', '-devices'], options)
        ]);
        const filters = String(filterResult.stdout || '') + '\n' + String(filterResult.stderr || '');
        const encoders = String(encoderResult.stdout || '') + '\n' + String(encoderResult.stderr || '');
        const devices = String(deviceResult.stdout || '') + '\n' + String(deviceResult.stderr || '');
        const hasDesktopDuplication = /\bddagrab\b/i.test(filters);
        const hasAmdAmf = /\bh264_amf\b/i.test(encoders);
        const hasSoftwareH264 = /\blibx264\b/i.test(encoders);
        const hasWasapi = /\bwasapi\b/i.test(devices);
        if (!hasDesktopDuplication) return { available: false, reason: 'missing-ddagrab', hasAmdAmf, hasSoftwareH264, hasWasapi };
        if (!hasAmdAmf) return { available: false, reason: 'missing-h264-amf', hasAmdAmf, hasSoftwareH264, hasWasapi };
        if (!hasWasapi) return { available: false, reason: 'missing-wasapi', hasAmdAmf, hasSoftwareH264, hasWasapi };
        return { available: true, capture: 'ddagrab', encoder: 'h264_amf', audio: 'wasapi-loopback', hasSoftwareH264, hasWasapi };
    } catch (error) {
        return { available: false, reason: 'probe-failed', message: String(error && error.message || error).slice(0, 300) };
    }
}

function buildCaptureArgs({ displayIndex = 0, fps = 30, segmentSeconds = 2, outputPattern } = {}) {
    if (!Number.isInteger(displayIndex) || displayIndex < 0 || displayIndex > 15) throw new RangeError('displayIndex invalide');
    if (!Number.isInteger(fps) || fps < 15 || fps > 60) throw new RangeError('fps doit être compris entre 15 et 60');
    if (!Number.isInteger(segmentSeconds) || segmentSeconds < 2 || segmentSeconds > 10) throw new RangeError('segmentSeconds doit être compris entre 2 et 10');
    if (typeof outputPattern !== 'string' || !path.isAbsolute(outputPattern)) throw new TypeError('outputPattern doit être un chemin absolu');
    return [
        '-hide_banner', '-loglevel', 'warning',
        '-thread_queue_size', '512',
        '-f', 'lavfi', '-i', `ddagrab=output_idx=${displayIndex}:framerate=${fps}`,
        '-thread_queue_size', '512',
        '-f', 'wasapi', '-loopback', '1', '-i', 'default',
        '-map', '0:v:0', '-map', '1:a:0',
        '-c:v', 'h264_amf', '-quality', 'speed', '-rc', 'cbr',
        '-b:v', '8M', '-maxrate', '8M', '-bufsize', '16M',
        '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
        '-g', String(fps * segmentSeconds),
        '-f', 'segment', '-segment_time', String(segmentSeconds),
        '-reset_timestamps', '1', '-segment_format', 'mp4',
        '-strftime', '1', outputPattern
    ];
}

function selectRecentSegments(segments, { now = Date.now(), retentionMs = 60_000 } = {}) {
    if (!Array.isArray(segments)) throw new TypeError('segments doit être un tableau');
    if (!Number.isFinite(now) || !Number.isFinite(retentionMs) || retentionMs <= 0) throw new RangeError('fenêtre de rétention invalide');
    return segments
        .filter(segment => segment && typeof segment.path === 'string' && path.isAbsolute(segment.path) && Number.isFinite(segment.mtimeMs))
        .filter(segment => segment.mtimeMs <= now && segment.mtimeMs > now - retentionMs)
        .sort((a, b) => a.mtimeMs - b.mtimeMs);
}

function buildConcatManifest(filePaths) {
    if (!Array.isArray(filePaths) || filePaths.length === 0) throw new TypeError('Au moins un segment est requis');
    const lines = filePaths.map(filePath => {
        if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) throw new TypeError('Chaque segment doit avoir un chemin absolu');
        const normalized = filePath.replace(/\\/g, '/').replace(/'/g, "'\\''");
        return "file '" + normalized + "'";
    });
    return lines.join('\n') + '\n';
}

function buildExportArgs({ manifestPath, outputPath } = {}) {
    if (typeof manifestPath !== 'string' || !path.isAbsolute(manifestPath)) throw new TypeError('manifestPath doit être absolu');
    if (typeof outputPath !== 'string' || !path.isAbsolute(outputPath)) throw new TypeError('outputPath doit être absolu');
    return ['-hide_banner', '-loglevel', 'warning', '-f', 'concat', '-safe', '0', '-i', manifestPath, '-c', 'copy', '-movflags', '+faststart', outputPath];
}

function runProcess(executable, args, { spawnProcess = spawn } = {}) {
    return new Promise((resolve, reject) => {
        let child;
        try {
            child = spawnProcess(executable, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
        } catch (error) {
            reject(error);
            return;
        }
        let stderr = '';
        if (child.stderr && typeof child.stderr.on === 'function') {
            child.stderr.on('data', chunk => {
                stderr = (stderr + String(chunk)).slice(-6000);
            });
        }
        child.once('error', reject);
        child.once('close', code => {
            if (code === 0) return resolve();
            const detail = stderr.trim();
            reject(new Error('FFmpeg s’est arrêté avec le code ' + code + (detail ? ' : ' + detail : '')));
        });
    });
}

class InstantReplayController {
    constructor({ ffmpegPath, workDir, outputDir, spawnProcess = spawn, fsPromises = fs.promises, clock = Date.now, displayIndex = 0, fps = 30, segmentSeconds = 2 } = {}) {
        if (!ffmpegPath || !path.isAbsolute(ffmpegPath)) throw new TypeError('Chemin FFmpeg absolu requis');
        if (!workDir || !path.isAbsolute(workDir) || !outputDir || !path.isAbsolute(outputDir)) throw new TypeError('Dossiers de replay absolus requis');
        this.ffmpegPath = ffmpegPath;
        this.workDir = workDir;
        this.outputDir = outputDir;
        this.spawnProcess = spawnProcess;
        this.fs = fsPromises;
        this.clock = clock;
        this.displayIndex = displayIndex;
        this.fps = fps;
        this.segmentSeconds = segmentSeconds;
        this.child = null;
        this.cleanupTimer = null;
        this.stopping = false;
        this.lastError = null;
    }

    get running() { return !!this.child && !this.stopping; }

    async start() {
        if (this.running) return { started: false, reason: 'already-running' };
        await this.fs.mkdir(this.workDir, { recursive: true });
        await this.fs.mkdir(this.outputDir, { recursive: true });
        await this.prune();
        const pattern = path.join(this.workDir, 'segment-%Y%m%d-%H%M%S.mp4');
        const args = buildCaptureArgs({ displayIndex: this.displayIndex, fps: this.fps, segmentSeconds: this.segmentSeconds, outputPattern: pattern });
        const child = this.spawnProcess(this.ffmpegPath, args, { windowsHide: true, stdio: 'ignore' });
        this.child = child;
        this.stopping = false;
        this.lastError = null;
        child.once('error', error => { this.lastError = error; if (this.child === child) this.child = null; });
        child.once('close', code => { if (this.child === child) this.child = null; if (code && code !== 0) this.lastError = new Error(`FFmpeg s'est arrêté avec le code ${code}`); });
        await new Promise((resolve, reject) => {
            const onSpawn = () => { child.removeListener('error', onError); resolve(); };
            const onError = error => { child.removeListener('spawn', onSpawn); reject(error); };
            child.once('spawn', onSpawn);
            child.once('error', onError);
        });
        if (this.child !== child) throw this.lastError || new Error('FFmpeg s’est arrêté avant le démarrage.');
        this.cleanupTimer = setInterval(() => { this.prune().catch(error => { this.lastError = error; }); }, 5000);
        if (this.cleanupTimer.unref) this.cleanupTimer.unref();
        return { started: true };
    }

    async prune() {
        const entries = await this.fs.readdir(this.workDir, { withFileTypes: true });
        const cutoff = this.clock() - 75_000;
        await Promise.all(entries.filter(entry => entry.isFile() && /^segment-.*\.mp4$/i.test(entry.name)).map(async entry => {
            const fullPath = path.join(this.workDir, entry.name);
            try {
                const stat = await this.fs.stat(fullPath);
                if (stat.mtimeMs < cutoff) await this.fs.unlink(fullPath);
            } catch (error) { if (error.code !== 'ENOENT') throw error; }
        }));
    }

    async save() {
        if (!this.running) throw new Error('Instant Replay n’est pas en cours de capture.');
        await this.fs.mkdir(this.outputDir, { recursive: true });
        const now = this.clock();
        const entries = await this.fs.readdir(this.workDir, { withFileTypes: true });
        const segments = [];
        for (const entry of entries) {
            if (!entry.isFile() || !/^segment-.*\.mp4$/i.test(entry.name)) continue;
            const fullPath = path.join(this.workDir, entry.name);
            try {
                const stat = await this.fs.stat(fullPath);
                // On ignore le segment actuellement écrit : MP4 pas encore finalisé.
                if (stat.mtimeMs <= now - this.segmentSeconds * 1000) segments.push({ path: fullPath, mtimeMs: stat.mtimeMs });
            } catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        const selected = selectRecentSegments(segments, { now, retentionMs: 62_000 });
        if (!selected.length) throw new Error('Pas encore assez de segments terminés. Réessaie dans quelques secondes.');
        const stamp = new Date(now).toISOString().replace(/[:.]/g, '-');
        const outputPath = path.join(this.outputDir, `AR2-Replay-${stamp}.mp4`);
        const manifestPath = path.join(this.workDir, `export-${stamp}.txt`);
        await this.fs.writeFile(manifestPath, buildConcatManifest(selected.map(segment => segment.path)), 'utf8');
        try {
            await runProcess(this.ffmpegPath, buildExportArgs({ manifestPath, outputPath }), { spawnProcess: this.spawnProcess });
        } finally {
            try { await this.fs.unlink(manifestPath); } catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        return { path: outputPath, segments: selected.length, approximateSeconds: selected.length * this.segmentSeconds };
    }

    async stop() {
        if (this.cleanupTimer) { clearInterval(this.cleanupTimer); this.cleanupTimer = null; }
        const child = this.child;
        if (!child) { this.stopping = false; return; }
        this.stopping = true;
        await new Promise(resolve => {
            let settled = false;
            let fallback;
            const finish = () => { if (settled) return; settled = true; if (fallback) clearTimeout(fallback); resolve(); };
            child.once('close', finish);
            try { child.kill(); } catch (_) { finish(); }
            fallback = setTimeout(finish, 3000);
            if (fallback.unref) fallback.unref();
        });
        if (this.child === child) this.child = null;
        this.stopping = false;
    }
}

module.exports = {
    resolveFfmpegPath, probeFfmpeg, buildCaptureArgs, selectRecentSegments,
    buildConcatManifest, buildExportArgs, runProcess, InstantReplayController
};
