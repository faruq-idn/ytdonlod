import React from 'react';
import { Clock, Eye, Calendar, User } from 'lucide-react';

const VideoPreview = ({ info }) => {
    if (!info) return null;

    return (
        <div className="card border rounded-xl overflow-hidden flex flex-col md:flex-row gap-6 p-4 animate-in fade-in slide-in-from-bottom-4 shadow-lg transition-colors duration-300">
            {/* Thumbnail */}
            <div className="relative w-full md:w-64 flex-shrink-0 aspect-video rounded-lg overflow-hidden group">
                <img
                    src={info.thumbnail}
                    alt={info.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                    {info.durationFormatted}
                </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 py-1">
                <h3 className="text-xl font-bold mb-2 line-clamp-2 leading-tight">
                    {info.title}
                </h3>

                <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center gap-2 text-neutral-400 text-sm">
                        <User className="w-4 h-4" />
                        <a href={info.channel.url} target="_blank" rel="noopener noreferrer" className="hover:text-red-500 transition-colors font-medium">
                            {info.channel.name}
                        </a>
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-neutral-400 bg-neutral-900/5 dark:bg-neutral-900/50 p-3 rounded-lg border border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{parseInt(info.viewCount).toLocaleString()} views</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(info.uploadDate).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VideoPreview;
