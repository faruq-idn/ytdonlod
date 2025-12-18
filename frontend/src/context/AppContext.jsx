import React, { createContext, useContext, useState } from 'react';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
    // Video/Playlist info state - persists across navigation
    const [videoInfo, setVideoInfo] = useState(null);
    const [playlistInfo, setPlaylistInfo] = useState(null);

    // Clear video info after download starts
    const clearVideoInfo = () => {
        setVideoInfo(null);
        setPlaylistInfo(null);
    };

    const value = {
        videoInfo,
        setVideoInfo,
        playlistInfo,
        setPlaylistInfo,
        clearVideoInfo
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};

export default AppContext;
