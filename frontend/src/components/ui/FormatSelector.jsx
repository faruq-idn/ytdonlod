import React, { useState } from 'react';
import { Film, Music, Download, Check, Folder, MapPin } from 'lucide-react';
import clsx from 'clsx';
import DirectoryPicker from './DirectoryPicker';

const FormatSelector = ({ formats, onDownload }) => {
    const [selectedType, setSelectedType] = useState('video');
    const [selectedFormat, setSelectedFormat] = useState(null);
    const [showPicker, setShowPicker] = useState(false);
    const [customPath, setCustomPath] = useState(null);
    const [useDefaultLocation, setUseDefaultLocation] = useState(true);

    const videoFormats = formats?.video || [];
    const audioFormats = formats?.audio || [];

    // Group video formats by resolution
    const uniqueVideoFormats = videoFormats.reduce((acc, current) => {
        const existing = acc.find(f => f.height === current.height);
        if (!existing || (current.filesize > existing.filesize)) {
            if (existing) {
                acc[acc.indexOf(existing)] = current;
            } else {
                acc.push(current);
            }
        }
        return acc;
    }, []).sort((a, b) => b.height - a.height);

    const handleDownload = () => {
        if (!selectedFormat) return;

        // If not using default location and no custom path selected, show picker
        if (!useDefaultLocation && !customPath) {
            setShowPicker(true);
            return;
        }

        onDownload({
            formatId: selectedFormat.formatId,
            type: selectedType,
            ext: selectedFormat.ext,
            item: selectedFormat,
            downloadPath: useDefaultLocation ? null : customPath
        });
    };

    const handlePathSelected = (path) => {
        setCustomPath(path);
        setShowPicker(false);
        // Auto-start download after path selection
        onDownload({
            formatId: selectedFormat.formatId,
            type: selectedType,
            ext: selectedFormat.ext,
            item: selectedFormat,
            downloadPath: path
        });
    };

    return (
        <div className="card border rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-500 shadow-lg relative">
            {showPicker && (
                <DirectoryPicker
                    onSelect={handlePathSelected}
                    onClose={() => setShowPicker(false)}
                    initialPath={customPath}
                />
            )}

            {/* Tabs */}
            <div className="flex border-b border-neutral-200 dark:border-neutral-700">
                <button
                    onClick={() => setSelectedType('video')}
                    className={clsx(
                        "flex-1 py-4 flex items-center justify-center gap-2 font-medium transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-700/50",
                        selectedType === 'video' ? "text-red-500 border-b-2 border-red-500 bg-red-500/5" : "text-neutral-500 dark:text-neutral-400"
                    )}
                >
                    <Film className="w-4 h-4" />
                    Video
                </button>
                <button
                    onClick={() => setSelectedType('audio')}
                    className={clsx(
                        "flex-1 py-4 flex items-center justify-center gap-2 font-medium transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-700/50",
                        selectedType === 'audio' ? "text-red-500 border-b-2 border-red-500 bg-red-500/5" : "text-neutral-500 dark:text-neutral-400"
                    )}
                >
                    <Music className="w-4 h-4" />
                    Audio Only
                </button>
            </div>

            {/* List */}
            <div className="max-h-[300px] overflow-y-auto p-2 scrollbar-thin">
                <div className="space-y-1">
                    {(selectedType === 'video' ? uniqueVideoFormats : audioFormats).map((item) => (
                        <button
                            key={item.formatId}
                            onClick={() => setSelectedFormat(item)}
                            className={clsx(
                                "w-full flex items-center justify-between p-3 rounded-lg transition-all",
                                selectedFormat?.formatId === item.formatId
                                    ? "bg-red-600 text-white shadow-lg shadow-red-600/20"
                                    : "hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300"
                            )}
                        >
                            <div className="flex items-center gap-3">
                                <div className={clsx(
                                    "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs border",
                                    selectedFormat?.formatId === item.formatId
                                        ? "bg-white/20 border-white/20"
                                        : "bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-500"
                                )}>
                                    {selectedType === 'video' ? (
                                        item.qualityLabel || `${item.height}p`
                                    ) : (
                                        item.ext.toUpperCase()
                                    )}
                                </div>
                                <div className="text-left">
                                    <div className="font-medium text-sm">
                                        {selectedType === 'video' ? `MP4 • ${item.resolution}` : `${item.ext.toUpperCase()} • ${item.abr}kbps`}
                                    </div>
                                    <div className={clsx(
                                        "text-xs",
                                        selectedFormat?.formatId === item.formatId ? "text-white/70" : "text-neutral-500"
                                    )}>
                                        {item.filesizeFormatted !== 'Unknown' ? item.filesizeFormatted : 'Size unknown'}
                                    </div>
                                </div>
                            </div>

                            {selectedFormat?.formatId === item.formatId && (
                                <Check className="w-5 h-5" />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Action Bar */}
            <div className="p-4 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 space-y-4">

                {/* Save Location Option */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                            type="checkbox"
                            checked={useDefaultLocation}
                            onChange={(e) => {
                                setUseDefaultLocation(e.target.checked);
                                if (e.target.checked) setCustomPath(null);
                            }}
                            className="w-5 h-5 rounded border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-red-600 focus:ring-red-500 focus:ring-offset-0 cursor-pointer"
                        />
                        <div className="flex items-center gap-2 text-sm">
                            <MapPin className="w-4 h-4 text-neutral-400" />
                            <span className="text-neutral-600 dark:text-neutral-300 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors">
                                Save to default location
                            </span>
                        </div>
                    </label>

                    {!useDefaultLocation && (
                        <button
                            onClick={() => setShowPicker(true)}
                            className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600 font-medium transition-colors"
                        >
                            <Folder className="w-4 h-4" />
                            {customPath ? `.../${customPath.split('\\').pop()}` : 'Choose folder...'}
                        </button>
                    )}
                </div>

                {/* Download Button */}
                <div className="flex justify-end">
                    <button
                        onClick={handleDownload}
                        disabled={!selectedFormat}
                        className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-red-600/20 hover:shadow-red-600/30"
                    >
                        <Download className="w-5 h-5" />
                        {!useDefaultLocation && !customPath ? 'Choose Location & Download' : 'Download Now'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FormatSelector;
