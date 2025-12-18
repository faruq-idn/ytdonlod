import YTDlpWrapModule from 'yt-dlp-wrap';
import logger from '../utils/logger.js';

const YTDlpWrap = YTDlpWrapModule.default || YTDlpWrapModule;

/**
 * Playlist & Channel Handler - Parse and manage playlist/channel downloads
 */
class PlaylistHandler {
    constructor() {
        this.ytDlp = new YTDlpWrap();
    }

    /**
     * Get playlist information
     * @param {string} url - Playlist URL
     * @returns {Promise<Object>} Playlist metadata and video list
     */
    async getPlaylistInfo(url) {
        try {
            logger.info(`Fetching playlist info: ${url}`);

            const result = await this.ytDlp.execPromise([
                url,
                '--flat-playlist',
                '--dump-json',
                '-i' // Ignore errors
            ]);

            // Parse JSON lines (each line is a video)
            const videos = result
                .trim()
                .split('\n')
                .filter(line => line.trim())
                .map(line => {
                    try {
                        return JSON.parse(line);
                    } catch {
                        return null;
                    }
                })
                .filter(Boolean);

            // Get playlist metadata
            const playlistMeta = videos.length > 0 ? {
                id: videos[0].playlist_id,
                title: videos[0].playlist_title,
                channel: videos[0].playlist_channel,
                channelId: videos[0].playlist_channel_id,
                count: videos.length
            } : null;

            const videoList = videos.map((v, index) => ({
                id: v.id,
                title: v.title,
                url: v.url || `https://www.youtube.com/watch?v=${v.id}`,
                duration: v.duration,
                durationFormatted: this.formatDuration(v.duration),
                thumbnail: v.thumbnails?.[0]?.url || null,
                index: index + 1
            }));

            logger.info(`Found ${videoList.length} videos in playlist`);

            return {
                playlist: playlistMeta,
                videos: videoList,
                totalCount: videoList.length
            };
        } catch (error) {
            logger.error(`Failed to fetch playlist: ${error.message}`);
            throw new Error(`Failed to fetch playlist: ${error.message}`);
        }
    }

    /**
     * Get channel videos
     * @param {string} url - Channel URL
     * @param {Object} options - Filter options
     */
    async getChannelVideos(url, options = {}) {
        const {
            limit = 50,
            sortBy = 'date', // date, views, rating
            dateAfter = null,
            dateBefore = null
        } = options;

        try {
            logger.info(`Fetching channel videos: ${url}`);

            const args = [
                url,
                '--flat-playlist',
                '--dump-json',
                '-i',
                '--playlist-end', limit.toString()
            ];

            // Date filters
            if (dateAfter) {
                args.push('--dateafter', dateAfter);
            }
            if (dateBefore) {
                args.push('--datebefore', dateBefore);
            }

            const result = await this.ytDlp.execPromise(args);

            const videos = result
                .trim()
                .split('\n')
                .filter(line => line.trim())
                .map(line => {
                    try {
                        return JSON.parse(line);
                    } catch {
                        return null;
                    }
                })
                .filter(Boolean);

            // Sort if needed
            if (sortBy === 'views') {
                videos.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
            }

            const videoList = videos.map((v, index) => ({
                id: v.id,
                title: v.title,
                url: v.url || `https://www.youtube.com/watch?v=${v.id}`,
                duration: v.duration,
                durationFormatted: this.formatDuration(v.duration),
                thumbnail: v.thumbnails?.[0]?.url || null,
                viewCount: v.view_count,
                uploadDate: v.upload_date,
                index: index + 1
            }));

            return {
                channel: {
                    name: videos[0]?.channel,
                    id: videos[0]?.channel_id
                },
                videos: videoList,
                totalCount: videoList.length
            };
        } catch (error) {
            logger.error(`Failed to fetch channel: ${error.message}`);
            throw new Error(`Failed to fetch channel: ${error.message}`);
        }
    }

    /**
     * Filter videos by criteria
     * @param {Array} videos - Video list
     * @param {Object} filters - Filter criteria
     */
    filterVideos(videos, filters = {}) {
        const {
            minDuration = null,
            maxDuration = null,
            titleContains = null,
            titleNotContains = null
        } = filters;

        return videos.filter(video => {
            // Duration filter
            if (minDuration && video.duration < minDuration) return false;
            if (maxDuration && video.duration > maxDuration) return false;

            // Title filter
            if (titleContains && !video.title.toLowerCase().includes(titleContains.toLowerCase())) {
                return false;
            }
            if (titleNotContains && video.title.toLowerCase().includes(titleNotContains.toLowerCase())) {
                return false;
            }

            return true;
        });
    }

    /**
     * Check if URL is a playlist
     */
    isPlaylistUrl(url) {
        return /[?&]list=/.test(url);
    }

    /**
     * Check if URL is a channel
     */
    isChannelUrl(url) {
        return /youtube\.com\/(c\/|channel\/|user\/|@)/.test(url);
    }

    /**
     * Format duration
     */
    formatDuration(seconds) {
        if (!seconds) return '0:00';
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);

        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}

export default new PlaylistHandler();
