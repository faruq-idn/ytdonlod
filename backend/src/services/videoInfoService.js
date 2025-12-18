import YTDlpWrapModule from 'yt-dlp-wrap';
import logger from '../utils/logger.js';
import config from '../config/index.js';

const YTDlpWrap = YTDlpWrapModule.default || YTDlpWrapModule;

class VideoInfoService {
    constructor() {
        this.ytDlp = new YTDlpWrap();
    }

    /**
     * Get comprehensive video information from a YouTube URL
     * @param {string} url - YouTube video URL
     * @returns {Promise<Object>} Video metadata and available formats
     */
    async getVideoInfo(url) {
        try {
            logger.info(`Fetching video info for: ${url}`);

            const videoInfo = await this.ytDlp.getVideoInfo(url);

            // Parse and structure the response
            const result = {
                id: videoInfo.id,
                title: videoInfo.title,
                description: videoInfo.description,
                thumbnail: this.getBestThumbnail(videoInfo.thumbnails),
                thumbnails: videoInfo.thumbnails || [],
                duration: videoInfo.duration,
                durationFormatted: this.formatDuration(videoInfo.duration),
                channel: {
                    name: videoInfo.channel || videoInfo.uploader,
                    id: videoInfo.channel_id || videoInfo.uploader_id,
                    url: videoInfo.channel_url || videoInfo.uploader_url
                },
                viewCount: videoInfo.view_count,
                likeCount: videoInfo.like_count,
                uploadDate: videoInfo.upload_date,
                categories: videoInfo.categories || [],
                tags: videoInfo.tags || [],
                isLive: videoInfo.is_live || false,
                formats: this.parseFormats(videoInfo.formats),
                subtitles: this.parseSubtitles(videoInfo.subtitles, videoInfo.automatic_captions),
                webpage_url: videoInfo.webpage_url
            };

            logger.info(`Successfully fetched info for: ${result.title}`);
            return result;
        } catch (error) {
            logger.error(`Failed to fetch video info: ${error.message}`);
            throw new Error(`Failed to fetch video info: ${error.message}`);
        }
    }

    /**
     * Get available formats for download
     * @param {string} url - YouTube video URL
     * @returns {Promise<Object>} Available video and audio formats
     */
    async getAvailableFormats(url) {
        try {
            const videoInfo = await this.ytDlp.getVideoInfo(url);
            return {
                video: this.getVideoFormats(videoInfo.formats),
                audio: this.getAudioFormats(videoInfo.formats),
                combined: this.getCombinedFormats(videoInfo.formats)
            };
        } catch (error) {
            logger.error(`Failed to get formats: ${error.message}`);
            throw new Error(`Failed to get formats: ${error.message}`);
        }
    }

    /**
     * Parse raw formats into structured format
     */
    parseFormats(formats) {
        if (!formats) return { video: [], audio: [], combined: [] };

        return {
            video: this.getVideoFormats(formats),
            audio: this.getAudioFormats(formats),
            combined: this.getCombinedFormats(formats)
        };
    }

    /**
     * Extract video-only formats
     */
    getVideoFormats(formats) {
        if (!formats) return [];

        return formats
            .filter(f => f.vcodec !== 'none' && f.acodec === 'none')
            .map(f => ({
                formatId: f.format_id,
                ext: f.ext,
                resolution: f.resolution || `${f.width}x${f.height}`,
                width: f.width,
                height: f.height,
                fps: f.fps,
                vcodec: f.vcodec,
                filesize: f.filesize || f.filesize_approx,
                filesizeFormatted: this.formatFileSize(f.filesize || f.filesize_approx),
                quality: f.quality,
                qualityLabel: this.getQualityLabel(f.height)
            }))
            .sort((a, b) => (b.height || 0) - (a.height || 0));
    }

    /**
     * Extract audio-only formats
     */
    getAudioFormats(formats) {
        if (!formats) return [];

        return formats
            .filter(f => f.acodec !== 'none' && f.vcodec === 'none')
            .map(f => ({
                formatId: f.format_id,
                ext: f.ext,
                acodec: f.acodec,
                abr: f.abr, // Audio bitrate
                asr: f.asr, // Audio sample rate
                filesize: f.filesize || f.filesize_approx,
                filesizeFormatted: this.formatFileSize(f.filesize || f.filesize_approx),
                quality: f.quality
            }))
            .sort((a, b) => (b.abr || 0) - (a.abr || 0));
    }

    /**
     * Extract combined video+audio formats
     */
    getCombinedFormats(formats) {
        if (!formats) return [];

        return formats
            .filter(f => f.vcodec !== 'none' && f.acodec !== 'none')
            .map(f => ({
                formatId: f.format_id,
                ext: f.ext,
                resolution: f.resolution || `${f.width}x${f.height}`,
                width: f.width,
                height: f.height,
                fps: f.fps,
                vcodec: f.vcodec,
                acodec: f.acodec,
                filesize: f.filesize || f.filesize_approx,
                filesizeFormatted: this.formatFileSize(f.filesize || f.filesize_approx),
                qualityLabel: this.getQualityLabel(f.height)
            }))
            .sort((a, b) => (b.height || 0) - (a.height || 0));
    }

    /**
     * Parse subtitles information
     */
    parseSubtitles(subtitles, autoCaptions) {
        const result = {
            manual: [],
            automatic: []
        };

        if (subtitles) {
            result.manual = Object.keys(subtitles).map(lang => ({
                language: lang,
                formats: subtitles[lang].map(s => s.ext)
            }));
        }

        if (autoCaptions) {
            result.automatic = Object.keys(autoCaptions).map(lang => ({
                language: lang,
                formats: autoCaptions[lang].map(s => s.ext)
            }));
        }

        return result;
    }

    /**
     * Get the best quality thumbnail
     */
    getBestThumbnail(thumbnails) {
        if (!thumbnails || thumbnails.length === 0) return null;

        // Sort by preference (maxresdefault > hqdefault > mqdefault > default)
        const sorted = thumbnails.sort((a, b) => {
            const aSize = (a.width || 0) * (a.height || 0);
            const bSize = (b.width || 0) * (b.height || 0);
            return bSize - aSize;
        });

        return sorted[0]?.url || null;
    }

    /**
     * Format duration from seconds to HH:MM:SS
     */
    formatDuration(seconds) {
        if (!seconds) return '00:00';

        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);

        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Format file size to human readable format
     */
    formatFileSize(bytes) {
        if (!bytes) return 'Unknown';

        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;

        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }

        return `${size.toFixed(2)} ${units[unitIndex]}`;
    }

    /**
     * Get quality label from height
     */
    getQualityLabel(height) {
        if (!height) return 'Unknown';
        if (height >= 2160) return '4K';
        if (height >= 1440) return '2K';
        if (height >= 1080) return '1080p';
        if (height >= 720) return '720p';
        if (height >= 480) return '480p';
        if (height >= 360) return '360p';
        if (height >= 240) return '240p';
        return '144p';
    }

    /**
     * Check if URL is a valid YouTube URL
     */
    isValidYouTubeUrl(url) {
        const patterns = [
            /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+/,
            /^https?:\/\/youtu\.be\/[\w-]+/,
            /^https?:\/\/(www\.)?youtube\.com\/shorts\/[\w-]+/,
            /^https?:\/\/(www\.)?youtube\.com\/playlist\?list=[\w-]+/
        ];

        return patterns.some(pattern => pattern.test(url));
    }

    /**
     * Check if URL is a playlist
     */
    isPlaylist(url) {
        return /[?&]list=/.test(url);
    }
}

export default new VideoInfoService();
