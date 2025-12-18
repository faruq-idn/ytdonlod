import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import logger from '../utils/logger.js';
import config from '../config/index.js';

/**
 * Format Converter Service - FFmpeg integration for video/audio conversion
 */
class FormatConverter {
    constructor() {
        this.ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
        this.ffprobePath = process.env.FFPROBE_PATH || 'ffprobe';
    }

    /**
     * Convert video to specified format
     * @param {string} inputPath - Input file path
     * @param {string} outputPath - Output file path
     * @param {Object} options - Conversion options
     */
    async convertVideo(inputPath, outputPath, options = {}) {
        const {
            format = 'mp4',
            videoCodec = 'libx264',
            audioCodec = 'aac',
            videoBitrate = null,
            audioBitrate = '192k',
            resolution = null,
            crf = 23 // Constant Rate Factor for quality (lower = better)
        } = options;

        return new Promise((resolve, reject) => {
            const args = ['-i', inputPath, '-y']; // -y to overwrite

            // Video codec
            args.push('-c:v', videoCodec);

            // CRF for quality
            if (videoCodec === 'libx264' || videoCodec === 'libx265') {
                args.push('-crf', crf.toString());
            }

            // Video bitrate (optional)
            if (videoBitrate) {
                args.push('-b:v', videoBitrate);
            }

            // Resolution scaling
            if (resolution) {
                args.push('-vf', `scale=-2:${resolution}`);
            }

            // Audio codec and bitrate
            args.push('-c:a', audioCodec);
            args.push('-b:a', audioBitrate);

            // Output file
            args.push(outputPath);

            logger.info(`Converting video: ${inputPath} -> ${outputPath}`);
            logger.debug(`FFmpeg args: ${args.join(' ')}`);

            const process = spawn(this.ffmpegPath, args);
            let stderr = '';

            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    logger.info(`Video conversion completed: ${outputPath}`);
                    resolve({ success: true, outputPath });
                } else {
                    logger.error(`FFmpeg error: ${stderr}`);
                    reject(new Error(`FFmpeg exited with code ${code}`));
                }
            });

            process.on('error', (err) => {
                logger.error(`FFmpeg process error: ${err.message}`);
                reject(err);
            });
        });
    }

    /**
     * Extract audio from video
     * @param {string} inputPath - Input video file
     * @param {string} outputPath - Output audio file
     * @param {Object} options - Extraction options
     */
    async extractAudio(inputPath, outputPath, options = {}) {
        const {
            format = 'mp3',
            bitrate = '320k',
            sampleRate = '44100'
        } = options;

        const codecMap = {
            'mp3': 'libmp3lame',
            'aac': 'aac',
            'm4a': 'aac',
            'flac': 'flac',
            'wav': 'pcm_s16le',
            'ogg': 'libvorbis'
        };

        return new Promise((resolve, reject) => {
            const args = [
                '-i', inputPath,
                '-y',
                '-vn', // No video
                '-c:a', codecMap[format] || 'libmp3lame',
                '-b:a', bitrate,
                '-ar', sampleRate,
                outputPath
            ];

            logger.info(`Extracting audio: ${inputPath} -> ${outputPath}`);

            const process = spawn(this.ffmpegPath, args);
            let stderr = '';

            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    logger.info(`Audio extraction completed: ${outputPath}`);
                    resolve({ success: true, outputPath });
                } else {
                    logger.error(`FFmpeg error: ${stderr}`);
                    reject(new Error(`FFmpeg exited with code ${code}`));
                }
            });

            process.on('error', (err) => {
                reject(err);
            });
        });
    }

    /**
     * Get media file info using ffprobe
     * @param {string} filePath - Path to media file
     */
    async getMediaInfo(filePath) {
        return new Promise((resolve, reject) => {
            const args = [
                '-v', 'quiet',
                '-print_format', 'json',
                '-show_format',
                '-show_streams',
                filePath
            ];

            const process = spawn(this.ffprobePath, args);
            let stdout = '';
            let stderr = '';

            process.stdout.on('data', (data) => {
                stdout += data.toString();
            });

            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    try {
                        const info = JSON.parse(stdout);
                        resolve(info);
                    } catch (e) {
                        reject(new Error('Failed to parse ffprobe output'));
                    }
                } else {
                    reject(new Error(`ffprobe exited with code ${code}`));
                }
            });

            process.on('error', (err) => {
                reject(err);
            });
        });
    }

    /**
     * Check if FFmpeg is available
     */
    async checkFFmpeg() {
        return new Promise((resolve) => {
            const process = spawn(this.ffmpegPath, ['-version']);

            process.on('close', (code) => {
                resolve(code === 0);
            });

            process.on('error', () => {
                resolve(false);
            });
        });
    }

    /**
     * Merge video and audio streams
     * @param {string} videoPath - Video file path
     * @param {string} audioPath - Audio file path
     * @param {string} outputPath - Output file path
     */
    async mergeVideoAudio(videoPath, audioPath, outputPath) {
        return new Promise((resolve, reject) => {
            const args = [
                '-i', videoPath,
                '-i', audioPath,
                '-y',
                '-c:v', 'copy',
                '-c:a', 'aac',
                '-strict', 'experimental',
                outputPath
            ];

            logger.info(`Merging video and audio: ${outputPath}`);

            const process = spawn(this.ffmpegPath, args);

            process.on('close', (code) => {
                if (code === 0) {
                    resolve({ success: true, outputPath });
                } else {
                    reject(new Error(`FFmpeg merge failed with code ${code}`));
                }
            });

            process.on('error', (err) => {
                reject(err);
            });
        });
    }
}

export default new FormatConverter();
