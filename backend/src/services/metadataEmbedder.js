/**
 * Metadata Embedder Service
 * Embeds thumbnails and metadata into downloaded files
 */

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import logger from '../utils/logger.js';
import config from '../config/index.js';

class MetadataEmbedder {
    constructor() {
        this.tempDir = path.join(config.downloadPath, '.temp');
        this.ensureTempDir();
    }

    ensureTempDir() {
        if (!fs.existsSync(this.tempDir)) {
            fs.mkdirSync(this.tempDir, { recursive: true });
        }
    }

    /**
     * Download thumbnail from URL to temp file
     * @param {string} url - Thumbnail URL
     * @param {string} videoId - Video ID for filename
     * @returns {Promise<string>} Path to downloaded thumbnail
     */
    async downloadThumbnail(url, videoId) {
        return new Promise((resolve, reject) => {
            const thumbnailPath = path.join(this.tempDir, `${videoId}_thumb.jpg`);
            const file = fs.createWriteStream(thumbnailPath);

            const protocol = url.startsWith('https') ? https : http;

            protocol.get(url, (response) => {
                if (response.statusCode === 302 || response.statusCode === 301) {
                    // Follow redirect
                    this.downloadThumbnail(response.headers.location, videoId)
                        .then(resolve)
                        .catch(reject);
                    return;
                }

                response.pipe(file);
                file.on('finish', () => {
                    file.close();
                    logger.debug(`Thumbnail downloaded: ${thumbnailPath}`);
                    resolve(thumbnailPath);
                });
            }).on('error', (err) => {
                fs.unlink(thumbnailPath, () => { });
                reject(err);
            });
        });
    }

    /**
     * Embed thumbnail and metadata into MP3 file using FFmpeg
     * @param {string} audioPath - Path to audio file
     * @param {Object} metadata - Video metadata
     * @returns {Promise<string>} Path to output file
     */
    async embedMP3Metadata(audioPath, metadata) {
        const { title, channel, thumbnail, description, uploadDate, videoId } = metadata;

        let thumbnailPath = null;
        if (thumbnail) {
            try {
                thumbnailPath = await this.downloadThumbnail(thumbnail, videoId || 'temp');
            } catch (error) {
                logger.warn(`Failed to download thumbnail: ${error.message}`);
            }
        }

        const outputPath = audioPath.replace(/\.mp3$/i, '_tagged.mp3');

        const args = ['-i', audioPath];

        // Add thumbnail as album art if available
        if (thumbnailPath && fs.existsSync(thumbnailPath)) {
            args.push('-i', thumbnailPath);
            args.push('-map', '0:a', '-map', '1:0');
            args.push('-c:v', 'mjpeg');
        } else {
            args.push('-map', '0:a');
        }

        args.push('-c:a', 'copy');

        // Add ID3 metadata
        if (title) args.push('-metadata', `title=${title}`);
        if (channel?.name) args.push('-metadata', `artist=${channel.name}`);
        if (channel?.name) args.push('-metadata', `album_artist=${channel.name}`);
        if (description) args.push('-metadata', `comment=${description.substring(0, 500)}`);
        if (uploadDate) {
            const year = uploadDate.substring(0, 4);
            args.push('-metadata', `date=${year}`);
        }
        args.push('-metadata', `genre=YouTube`);

        // ID3v2.3 for better compatibility
        args.push('-id3v2_version', '3');
        args.push('-y', outputPath);

        return new Promise((resolve, reject) => {
            const ffmpeg = spawn('ffmpeg', args);

            let stderr = '';
            ffmpeg.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            ffmpeg.on('close', (code) => {
                // Cleanup thumbnail
                if (thumbnailPath && fs.existsSync(thumbnailPath)) {
                    fs.unlinkSync(thumbnailPath);
                }

                if (code === 0) {
                    // Replace original with tagged version
                    fs.unlinkSync(audioPath);
                    fs.renameSync(outputPath, audioPath);
                    logger.info(`Embedded metadata into: ${path.basename(audioPath)}`);
                    resolve(audioPath);
                } else {
                    logger.error(`FFmpeg metadata embedding failed: ${stderr}`);
                    reject(new Error('Metadata embedding failed'));
                }
            });

            ffmpeg.on('error', (error) => {
                if (thumbnailPath && fs.existsSync(thumbnailPath)) {
                    fs.unlinkSync(thumbnailPath);
                }
                reject(error);
            });
        });
    }

    /**
     * Embed metadata into video file (MP4)
     * @param {string} videoPath - Path to video file
     * @param {Object} metadata - Video metadata
     * @returns {Promise<string>} Path to output file
     */
    async embedVideoMetadata(videoPath, metadata) {
        const { title, channel, description, uploadDate } = metadata;

        const outputPath = videoPath.replace(/\.(mp4|mkv|webm)$/i, '_meta.$1');

        const args = [
            '-i', videoPath,
            '-c', 'copy'
        ];

        // Add metadata
        if (title) args.push('-metadata', `title=${title}`);
        if (channel?.name) args.push('-metadata', `artist=${channel.name}`);
        if (description) args.push('-metadata', `comment=${description.substring(0, 500)}`);
        if (uploadDate) {
            args.push('-metadata', `date=${uploadDate}`);
        }

        args.push('-y', outputPath);

        return new Promise((resolve, reject) => {
            const ffmpeg = spawn('ffmpeg', args);

            let stderr = '';
            ffmpeg.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    fs.unlinkSync(videoPath);
                    fs.renameSync(outputPath, videoPath);
                    logger.info(`Embedded video metadata: ${path.basename(videoPath)}`);
                    resolve(videoPath);
                } else {
                    logger.error(`Video metadata embedding failed`);
                    reject(new Error('Video metadata embedding failed'));
                }
            });

            ffmpeg.on('error', reject);
        });
    }

    /**
     * Auto-embed metadata based on file type
     * @param {string} filePath - Path to media file
     * @param {Object} metadata - Video metadata
     * @returns {Promise<string>} Path to processed file
     */
    async autoEmbed(filePath, metadata) {
        const ext = path.extname(filePath).toLowerCase();

        try {
            if (ext === '.mp3') {
                return await this.embedMP3Metadata(filePath, metadata);
            } else if (['.mp4', '.mkv', '.webm'].includes(ext)) {
                return await this.embedVideoMetadata(filePath, metadata);
            }

            logger.debug(`Skipping metadata embedding for ${ext} file`);
            return filePath;
        } catch (error) {
            logger.error(`Auto-embed failed: ${error.message}`);
            return filePath; // Return original path on error
        }
    }

    /**
     * Cleanup temp files
     */
    cleanup() {
        try {
            const files = fs.readdirSync(this.tempDir);
            for (const file of files) {
                fs.unlinkSync(path.join(this.tempDir, file));
            }
        } catch (error) {
            logger.warn(`Cleanup failed: ${error.message}`);
        }
    }
}

const metadataEmbedder = new MetadataEmbedder();
export default metadataEmbedder;
