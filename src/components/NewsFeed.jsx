import React from 'react';
import { Rss, Terminal } from 'lucide-react';

const NewsFeed = ({ news }) => {
    return (
        <div className="glass-panel h-full flex flex-col overflow-hidden p-0 relative">
            <div className="bg-pitch-black/80 border-b border-glass-border p-3 flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                    <Terminal className="text-neon-green" size={18} />
                    <h3 className="terminal-text font-bold text-sm tracking-widest">INTEL FEED</h3>
                </div>
                <Rss className="text-neon-green animate-pulse" size={16} />
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {news.length === 0 ? (
                    <p className="text-green-800 text-xs text-center uppercase mt-4">Awaiting Intel...</p>
                ) : (
                    news.map((item) => (
                        <div key={item.id} className="border-b border-glass-border pb-4 last:border-0 relative group hover:bg-neon-green/5 transition-colors p-2 rounded-lg">
                            <div className="flex gap-3">
                                {/* Avatar */}
                                <div className="shrink-0 mt-1">
                                    <img src={item.avatar} alt={item.name} className="w-10 h-10 rounded-full border border-neon-green/30 bg-pitch-black p-0.5" />
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <div className="flex items-center gap-1.5 truncate">
                                            <span className="text-neon-green text-xs font-bold truncate">{item.name}</span>
                                            <span className="text-green-700 text-[10px] truncate">{item.handle}</span>
                                        </div>
                                        <span className="text-green-700 text-[9px] shrink-0 ml-2">{new Date(item.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    <p className="text-gray-300 text-sm font-display leading-snug">{item.content}</p>

                                    {/* Attached Image */}
                                    {item.attachedImage && (
                                        <div className="mt-3 rounded-md overflow-hidden border border-neon-green/20 bg-black/50 flex justify-center">
                                            <img src={item.attachedImage} alt="Intel attachment" className="max-w-full h-auto object-contain max-h-48 opacity-90 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default NewsFeed;
