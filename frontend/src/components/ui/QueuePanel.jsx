import React from 'react';
import { Play, Pause, X, FileVideo, Music, FolderOpen } from 'lucide-react';
import clsx from 'clsx';
import { useSocket } from '../../hooks/useSocket';

const DownloadItem = ({ download }) => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    const handleAction = async (action) => {
        try {
            if (action === 'delete') {
                await fetch(`${apiUrl}/download/${download.id}`, { method: 'DELETE' });
            } else {
                await fetch(`${apiUrl}/download/${download.id}/${action}`, { method: 'POST' });
            }
        } catch (error) {
            console.error(`Failed to ${action} download:`, error);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-500';
            case 'failed': return 'bg-red-500';
            case 'paused': return 'bg-yellow-500';
            case 'downloading': return 'bg-blue-500';
            default: return 'bg-neutral-500';
        }
    };

    return (
        <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-xl p-4 flex gap-4 animate-in fade-in slide-in-from-bottom-2">
            {/* Thumbnail */}
            <div className="w-32 aspect-video rounded-lg overflow-hidden bg-neutral-900 flex-shrink-0 relative">
                {download.thumbnail ? (
                    <img src={download.thumbnail} alt={download.title} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600">
                        {download.audioOnly ? <Music /> : <FileVideo />}
                    </div>
                )}
                <div className="absolute inset-0 bg-black/20" />

                {/* Status Badge */}
                <div className={clsx(
                    "absolute top-2 left-2 text-[10px] font-bold px-1.5 py-0.5 rounded text-white uppercase",
                    getStatusColor(download.status)
                )}>
                    {download.status}
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                <div>
                    <h3 className="font-bold text-white line-clamp-1 mb-1" title={download.title}>
                        {download.title}
                    </h3>
                    <div className="text-xs text-neutral-400 flex items-center gap-2">
                        <span className="bg-neutral-700 px-1.5 py-0.5 rounded text-neutral-300">
                            {download.outputFormat.toUpperCase()}
                        </span>
                        <span>•</span>
                        <span>{download.quality}</span>
                        {download.filesize > 0 && (
                            <>
                                <span>•</span>
                                <span>{download.filesize}</span>
                            </>
                        )}
                    </div>
                </div>

                {/* Progress */}
                <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-neutral-400">
                        <span>{download.status === 'completed' ? 'Done' : download.speed || '0 B/s'}</span>
                        <div className="flex gap-2">
                            {download.eta && <span>ETA: {download.eta}</span>}
                            <span>{Math.round(download.progress)}%</span>
                        </div>
                    </div>
                    <div className="h-2 bg-neutral-700 rounded-full overflow-hidden">
                        <div
                            className={clsx(
                                "h-full rounded-full transition-all duration-300",
                                getStatusColor(download.status)
                            )}
                            style={{ width: `${download.progress}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 justify-center ml-2">
                {download.status === 'downloading' && (
                    <button
                        onClick={() => handleAction('pause')}
                        className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-lg text-white transition-colors"
                        title="Pause"
                    >
                        <Pause className="w-4 h-4" />
                    </button>
                )}
                {download.status === 'paused' && (
                    <button
                        onClick={() => handleAction('resume')}
                        className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-lg text-white transition-colors"
                        title="Resume"
                    >
                        <Play className="w-4 h-4" />
                    </button>
                )}
                {download.status === 'completed' && (
                    <button
                        onClick={() => handleAction('open-folder')}
                        className="p-2 bg-neutral-700 hover:bg-green-500/20 hover:text-green-500 rounded-lg text-white transition-colors"
                        title="Open Folder"
                    >
                        <FolderOpen className="w-4 h-4" />
                    </button>
                )}
                <button
                    onClick={() => handleAction(download.status === 'downloading' ? 'cancel' : 'delete')}
                    className="p-2 bg-neutral-700 hover:bg-red-500/20 hover:text-red-500 rounded-lg text-white transition-colors"
                    title={download.status === 'downloading' ? 'Cancel' : 'Delete'}
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

const QueuePanel = () => {
    const { downloads, isConnected } = useSocket();
    const activeDownloads = downloads.filter(d => ['pending', 'downloading', 'paused'].includes(d.status));
    const completedDownloads = downloads.filter(d => ['completed', 'failed', 'cancelled'].includes(d.status));

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Active Queue</h2>
                <div className={clsx("w-2.5 h-2.5 rounded-full animate-pulse", isConnected ? "bg-green-500" : "bg-red-500")} title={isConnected ? "Connected" : "Disconnected"} />
            </div>

            {activeDownloads.length === 0 ? (
                <div className="text-center py-12 bg-neutral-800/30 rounded-xl border border-neutral-800 border-dashed">
                    <p className="text-neutral-500">No active downloads</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {activeDownloads.map(download => (
                        <DownloadItem key={download.id} download={download} />
                    ))}
                </div>
            )}

            {completedDownloads.length > 0 && (
                <>
                    <h2 className="text-xl font-bold text-white pt-4">Recent</h2>
                    <div className="space-y-4 opacity-75">
                        {completedDownloads.map(download => (
                            <DownloadItem key={download.id} download={download} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default QueuePanel;
