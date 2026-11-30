'use strict';

// Préparation du moteur Instant Replay. Ce module ne démarre aucune capture.
const fs = require('node:fs');
const path = require('node:path');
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
        const [filterResult, encoderResult] = await Promise.all([
            run(executable, ['-hide_banner', '-filters'], options),
            run(executable, ['-hide_banner', '-encoders'], options)
        ]);
        const filters = String(filterResult.stdout || '');
        const encoders = String(encoderResult.stdout || '');
        const hasDesktopDuplication = /\\bddagrab\\b/i.test(filters);
        const hasAmdAmf = /\\bh264_amf\\b/i.test(encoders);
        const hasSoftwareH264 = /\\blibx264\\b/i.test(encoders);
        if (!hasDesktopDuplication) return { available: false, reason: 'missing-ddagrab', hasAmdAmf, hasSoftwareH264 };
        if (!hasAmdAmf) return { available: false, reason: 'missing-h264-amf', hasAmdAmf, hasSoftwareH264 };
        return { available: true, capture: 'ddagrab', encoder: 'h264_amf', hasSoftwareH264 };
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
        '-f', 'lavfi', '-i', `ddagrab=output_idx=${displayIndex}:framerate=${fps}`,
        '-an',
        '-c:v', 'h264_amf', '-quality', 'speed', '-rc', 'cbr',
        '-b:v', '8M', '-maxrate', '8M', '-bufsize', '16M',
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
        .filter(segment => segment.mtimeMs <= now && segment.mtimeMs >= now - retentionMs)
        .sort((a, b) => a.mtimeMs - b.mtimeMs);
}

function buildConcatManifest(filePaths) {
    if (!Array.isArray(filePaths) || filePaths.length === 0) throw new TypeError('Au moins un segment est requis');
    const lines = filePaths.map(filePath => {
        if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) throw new TypeError('Chaque segment doit avoir un chemin absolu');
        // Le format concat FFmpeg utilise des chemins entre apostrophes simples.
        const normalized = filePath.replace(/\\\\/g, '/').replace(/'/g, `'\\\\''`);
        return `file '${normalized}'`;
    });
    return lines.join('\\n') + '\\n';
}

function buildExportArgs({ manifestPath, outputPath } = {}) {
    if (typeof manifestPath !== 'string' || !path.isAbsolute(manifestPath)) throw new TypeError('manifestPath doit être absolu');
    if (typeof outputPath !== 'string' || !path.isAbsolute(outputPath)) throw new TypeError('outputPath doit être absolu');
    return ['-hide_banner', '-loglevel', 'warning', '-f', 'concat', '-safe', '0', '-i', manifestPath, '-c', 'copy', '-movflags', '+faststart', outputPath];
}

module.exports = { resolveFfmpegPath, probeFfmpeg, buildCaptureArgs, selectRecentSegments, buildConcatManifest, buildExportArgs };
