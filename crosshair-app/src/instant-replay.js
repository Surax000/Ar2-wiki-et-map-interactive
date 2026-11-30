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

module.exports = { resolveFfmpegPath, probeFfmpeg };
