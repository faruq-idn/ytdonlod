import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { ToastProvider } from '../ui/ToastProvider';
import { ThemeProvider } from '../ui/ThemeProvider';

const MainLayout = () => {
    return (
        <ThemeProvider>
            <ToastProvider>
                <div className="app-container flex h-screen overflow-hidden font-sans transition-colors duration-300">
                    <Sidebar />
                    <div className="flex-1 flex flex-col min-w-0">
                        <Header />
                        <main className="flex-1 overflow-auto p-6 scroll-smooth">
                            <div className="max-w-6xl mx-auto w-full">
                                <Outlet />
                            </div>
                        </main>
                    </div>
                </div>
            </ToastProvider>
        </ThemeProvider>
    );
};

export default MainLayout;
