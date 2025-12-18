import React from 'react';
import { Wifi, WifiOff, Bell } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import { useSocket } from '../../hooks/useSocket';

const Header = () => {
    const { isConnected } = useSocket();

    return (
        <header className="header h-16 border-b backdrop-blur-md flex items-center justify-between px-6 transition-colors duration-300">
            <div className="flex items-center gap-4">
                {/* Breadcrumbs or Page Title could go here */}
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
                    <span className="text-sm text-neutral-400">System {isConnected ? 'Online' : 'Offline'}</span>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <ThemeToggle />
                <button className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors relative">
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-neutral-900"></span>
                </button>
                <div className="h-6 w-px bg-neutral-800"></div>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-red-500 to-orange-500 flex items-center justify-center text-xs font-bold ring-2 ring-neutral-800 text-white">
                        U
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
