import React, { useState } from 'react';
import { CheckSquare, Square, Download, Filter, Film, Music } from 'lucide-react';

const PlaylistBrowser = ({ playlistData, onDownload }) => {
    const [selectedVideos, setSelectedVideos] = useState(
        playlistData.entries.map(v => v.id) // Default all selected
    );

    const [filter, setFilter] = useState('');

    const toggleVideo = (id) => {
        setSelectedVideos(prev =>
            prev.includes(id)
                ? prev.filter(v => v !== id)
                : [...prev, id]
        );
    };

    const toggleAll = () => {
        if (selectedVideos.length === playlistData.entries.length) {
            setSelectedVideos([]);
        } else {
            setSelectedVideos(playlistData.entries.map(v => v.id));
        }
    };

    const filteredVideos = playlistData.entries.filter(v =>
        v.title.toLowerCase().includes(filter.toLowerCase())
    );

    const handleBatchDownload = () => {
        const videosToDownload = playlistData.entries.filter(v => selectedVideos.includes(v.id));
        onDownload(videosToDownload);
    };

    return (
        <div className="space-y-4 animate-in fade-in zoom-in-95 duration-300">
            {/* Header Info */}
            <div className="flex gap-4 p-4 bg-neutral-800/50 rounded-xl border border-neutral-700">
                <div className="w-32 aspect-video bg-neutral-900 rounded-lg overflow-hidden shrink-0">
                    {playlistData.entries[0]?.thumbnail ? (
                        <img src={playlistData.entries[0].thumbnail} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <Film className="w-8 h-8 text-neutral-600" />
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded textxs font-medium bg-red-600 text-white uppercase text-[10px]">
                            {playlistData._type || 'Playlist'}
                        </span>
                        <h2 className="text-lg font-bold text-white truncate" title={playlistData.title}>
                            {playlistData.title}
                        </h2>
                    </div>
                    <p className="text-neutral-400 text-sm mb-2">
                        {playlistData.uploader} • {playlistData.entries.length} videos
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={toggleAll}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-sm font-medium transition-colors"
                        >
                            {selectedVideos.length === playlistData.entries.length ? (
                                <><CheckSquare className="w-4 h-4" /> Deselect All</>
                            ) : (
                                <><Square className="w-4 h-4" /> Select All</>
                            )}
                        </button>
                        <div className="relative flex-1 max-w-sm">
                            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="text"
                                placeholder="Filter videos..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-9 pr-3 py-1.5 text-sm text-white focus:border-red-500 outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Video List */}
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden max-h-[500px] overflow-y-auto">
                <table className="w-full text-left">
                    <thead className="bg-neutral-800 sticky top-0 z-10">
                        <tr>
                            <th className="w-12 px-4 py-3 text-center">
                                <div className="w-4 h-4 border-2 border-neutral-600 rounded mx-auto" />
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold text-neutral-400 uppercase">Video</th>
                            <th className="px-4 py-3 text-xs font-semibold text-neutral-400 uppercase w-24">Duration</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                        {filteredVideos.map((video, index) => {
                            const isSelected = selectedVideos.includes(video.id);
                            return (
                                <tr
                                    key={video.id}
                                    onClick={() => toggleVideo(video.id)}
                                    className={`cursor-pointer transition-colors ${isSelected ? 'bg-red-900/10 hover:bg-red-900/20' : 'hover:bg-neutral-800/50'}`}
                                >
                                    <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                                        <button
                                            onClick={() => toggleVideo(video.id)}
                                            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${isSelected ? 'bg-red-600 text-white' : 'border-2 border-neutral-600 hover:border-neutral-500'}`}
                                        >
                                            {isSelected && <CheckSquare className="w-3.5 h-3.5" />}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <span className="text-neutral-500 font-mono text-xs w-6 text-right">{index + 1}</span>
                                            <div className="font-medium text-neutral-200 line-clamp-1">{video.title}</div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs font-mono text-neutral-400">
                                        {new Date(video.duration * 1000).toISOString().substr(11, 8).replace(/^00:/, '')}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between p-4 bg-neutral-800/50 rounded-xl border border-neutral-700">
                <div className="text-sm">
                    <span className="text-white font-bold">{selectedVideos.length}</span>
                    <span className="text-neutral-400"> videos selected</span>
                </div>
                <button
                    onClick={handleBatchDownload}
                    disabled={selectedVideos.length === 0}
                    className="flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg font-bold transition-all shadow-lg shadow-red-600/20"
                >
                    <Download className="w-4 h-4" />
                    Download Selected
                </button>
            </div>
        </div>
    );
};

export default PlaylistBrowser;
