import React, { useState } from 'react';
import UrlInput from '../components/ui/UrlInput';
import VideoPreview from '../components/ui/VideoPreview';
import FormatSelector from '../components/ui/FormatSelector';
import PlaylistBrowser from '../components/ui/PlaylistBrowser';
import QueuePanel from '../components/ui/QueuePanel';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

const Home = () => {
    const { videoInfo, setVideoInfo, playlistInfo, setPlaylistInfo, clearVideoInfo } = useApp();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    const handleUrlSubmit = async (url) => {
        setLoading(true);
        setError(null);
        setVideoInfo(null);
        setPlaylistInfo(null);
        setSuccessMessage(null);

        try {
            const isPlaylist = url.includes('list=');
            const endpoint = isPlaylist ? '/playlist/info' : '/video/info';

            const res = await fetch(`${apiUrl}${endpoint}?url=${encodeURIComponent(url)}`);
            const data = await res.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch info');
            }

            if (isPlaylist) {
                setPlaylistInfo(data.data);
            } else {
                setVideoInfo(data.data);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSingleDownload = async (selection) => {
        try {
            setLoading(true);
            const isAudio = selection.type === 'audio';

            const res = await fetch(`${apiUrl}/download/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    url: videoInfo.url || videoInfo.webpage_url,
                    format: selection.type,
                    quality: selection.item?.qualityLabel || selection.item?.height + 'p' || 'best',
                    audioOnly: isAudio,
                    outputFormat: isAudio ? 'mp3' : 'mp4',
                    title: videoInfo.title,
                    thumbnail: videoInfo.thumbnail,
                    videoFormatId: !isAudio ? selection.formatId : null,
                    audioFormatId: isAudio ? selection.formatId : null,
                    downloadPath: selection.downloadPath || null
                })
            });

            const data = await res.json();
            if (data.success) {
                setSuccessMessage('Download started successfully!');
                clearVideoInfo();
            } else {
                setError(data.error || 'Failed to start download');
            }
        } catch (err) {
            setError('Failed to start download: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleBatchDownload = async (videos) => {
        try {
            setLoading(true);
            const res = await fetch(`${apiUrl}/download/batch`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    videos: videos.map(v => ({ url: v.url, title: v.title })),
                    options: { quality: 'best', format: 'video' }
                })
            });

            const data = await res.json();
            if (data.success) {
                setSuccessMessage(`Started ${videos.length} downloads!`);
                clearVideoInfo();
            } else {
                setError(data.error || 'Failed to start batch download');
            }
        } catch (err) {
            setError('Failed to start batch download: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full">
            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto pb-32">
                <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">

                    {/* Header - Only show when no content */}
                    {!videoInfo && !playlistInfo && (
                        <div className="text-center py-16 space-y-4 animate-in fade-in">
                            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neutral-900 to-neutral-600 dark:from-white dark:to-neutral-400">
                                YouTube Downloader
                            </h1>
                            <p className="text-neutral-500 dark:text-neutral-400 text-lg">
                                Paste a YouTube link below to get started
                            </p>
                        </div>
                    )}

                    {/* Messages/Notifications */}
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                            <AlertCircle className="w-5 h-5 flex-shrink-0" />
                            <p>{error}</p>
                        </div>
                    )}

                    {successMessage && (
                        <div className="bg-green-500/10 border border-green-500/20 text-green-500 p-4 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                            <CheckCircle className="w-5 h-5 flex-shrink-0" />
                            <p>{successMessage}</p>
                        </div>
                    )}

                    {/* Video Preview & Format Selector */}
                    {videoInfo && !playlistInfo && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <VideoPreview info={videoInfo} />
                            <div className="bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
                                <h3 className="text-lg font-bold mb-4">Select Format</h3>
                                <FormatSelector
                                    formats={videoInfo.formats}
                                    onDownload={handleSingleDownload}
                                />
                            </div>
                        </div>
                    )}

                    {/* Playlist Browser */}
                    {playlistInfo && (
                        <PlaylistBrowser
                            playlistData={playlistInfo}
                            onDownload={handleBatchDownload}
                        />
                    )}

                    {/* Queue Panel */}
                    <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
                        <QueuePanel />
                    </div>
                </div>
            </div>

            {/* Fixed Bottom Input Bar - Chat Style */}
            <div className="fixed bottom-0 left-64 right-0 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-xl border-t border-neutral-200 dark:border-neutral-800 p-4 z-40">
                <div className="max-w-4xl mx-auto">
                    <UrlInput onUrlSubmit={handleUrlSubmit} isLoading={loading} />
                </div>
            </div>
        </div>
    );
};

export default Home;
