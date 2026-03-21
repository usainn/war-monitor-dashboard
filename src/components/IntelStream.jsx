import React from 'react';

const IntelStream = () => {
    // 24/7 Live News Channels covering the Middle East region
    // Using permanent broadcast IDs. Sky News, TRT, and Al Jazeera keep these active for years.
    const streams = [
        { videoId: "9Auq9mYxFEE", title: "Sky News Live" },
        { videoId: "J_Vz7zKq1gQ", title: "TRT World Live" },
        { videoId: "bByqxCqT3nE", title: "Al Jazeera Live" }
    ];

    return (
        /* w-80 yerine w-full yaparak sağ panelin genişliğine uyum sağlamasını sağladık */
        <div className="flex flex-col gap-3 p-4 bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-lg overflow-hidden">
            <h2 className="text-red-500 font-bold text-sm border-b border-red-900/30 pb-2 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
                LIVE INTEL FEEDS
            </h2>

            <div className="flex flex-col gap-3 overflow-y-auto max-h-[180px] pr-2 custom-scrollbar">
                {streams.map((stream, idx) => (
                    <div key={idx} className="flex flex-col gap-1 shrink-0">
                        <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-mono">
                            [{stream.title}]
                        </span>
                        <div className="aspect-video w-full overflow-hidden rounded-md border border-slate-800 hover:border-red-600/50 transition-all duration-300 shadow-lg shadow-black/50">
                            <iframe
                                width="100%"
                                height="100%"
                                src={`https://www.youtube.com/embed/${stream.videoId}?autoplay=1&mute=1&modestbranding=1&rel=0`}
                                title={stream.title}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            ></iframe>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default IntelStream;