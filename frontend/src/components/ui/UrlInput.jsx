import React, { useState } from 'react';
import { Link, Plus } from 'lucide-react';

const UrlInput = ({ onUrlSubmit, isLoading }) => {
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!url.trim()) return;

        if (!isValidUrl(url)) {
            setError('Please enter a valid YouTube URL');
            return;
        }

        setError('');
        onUrlSubmit(url);
        setUrl('');
    };

    const isValidUrl = (string) => {
        try {
            const url = new URL(string);
            return url.hostname.includes('youtube.com') || url.hostname.includes('youtu.be');
        } catch (_) {
            return false;
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto">
            <form onSubmit={handleSubmit} className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    <Link className="h-5 w-5 text-neutral-500 group-focus-within:text-red-500 transition-colors" />
                </div>

                <input
                    type="text"
                    value={url}
                    onChange={(e) => {
                        setUrl(e.target.value);
                        if (error) setError('');
                    }}
                    placeholder="Paste YouTube link here..."
                    className={`w-full card border-2 ${error ? 'border-red-500' : 'border-neutral-700 focus:border-red-600'} rounded-xl py-4 pl-12 pr-32 text-lg placeholder-neutral-500 outline-none transition-all shadow-xl shadow-black/5`}
                    disabled={isLoading}
                />

                <button
                    type="submit"
                    disabled={!url || isLoading}
                    className="absolute right-2 top-2 bottom-2 bg-red-600 hover:bg-red-700 disabled:bg-neutral-700 disabled:text-neutral-500 text-white px-6 rounded-lg font-medium transition-all flex items-center gap-2"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <>
                            <Plus className="w-5 h-5" />
                            <span>Add</span>
                        </>
                    )}
                </button>
            </form>

            {error && (
                <div className="mt-2 text-red-500 text-sm ml-4 animate-in fade-in slide-in-from-top-1">
                    {error}
                </div>
            )}
        </div>
    );
};

export default UrlInput;
