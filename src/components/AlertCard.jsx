import React, { useEffect } from 'react';
import { ShieldAlert, BellRing } from 'lucide-react';

const AlertCard = ({ alert }) => {
    // Ses Sentezleyici (Beep Synthesis)
    useEffect(() => {
        // Kullanıcı etkileşimi olmadan bazı tarayıcılar ses çalmayabilir, 
        // ancak dashboard açıkken bir alert gelirse bu mantık çalışacaktır.
        if (alert) {
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.type = 'square';
                // Askeri siren benzeri iki tonlu ses
                oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
                oscillator.frequency.setValueAtTime(440, audioCtx.currentTime + 0.1);
                oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2);

                gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime); // Sesi biraz makul seviyeye çektik
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);

                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.5);
            } catch (e) {
                console.warn("Audio Context başlatılamadı (Kullanıcı etkileşimi gerekiyor olabilir):", e);
            }
        }
    }, [alert?.id]); // Sadece yeni bir alert ID'si gelirse çal

    // Sistem Normal Durumu
    if (!alert) {
        return (
            <div className="glass-panel p-4 h-full flex flex-col justify-center items-center opacity-70 border border-neon-green/10">
                <ShieldAlert className="text-neon-green mb-2 opacity-50 animate-pulse" size={32} />
                <p className="terminal-text text-sm font-mono tracking-tighter">STATUS: SYSTEM_NOMINAL</p>
                <p className="text-[10px] text-green-800 uppercase tracking-[0.3em] mt-2">Scanning Global Feed...</p>
            </div>
        );
    }

    // Alarm Durumu
    return (
        <div className="glass-panel p-4 border-2 border-red-600 bg-red-950/20 animate-alert-flash flex flex-col justify-center relative overflow-hidden h-full">
            {/* Üst Kırmızı Çizgi Animasyonu */}
            <div className="absolute top-0 left-0 w-full h-1 bg-red-600 animate-pulse"></div>

            <div className="flex items-center gap-3 z-10">
                <div className="p-2 bg-red-600 rounded-full animate-bounce">
                    <BellRing className="text-white" size={24} />
                </div>
                <div>
                    <h2 className="text-red-500 text-lg font-black uppercase tracking-tighter leading-none">
                        {alert.type || 'INCOMING_THREAT'}
                    </h2>
                    <p className="text-white font-mono text-xs mt-1 bg-red-900/40 px-1 inline-block">
                        LOC: {alert.location}
                    </p>
                </div>
            </div>

            <div className="mt-4 border-t border-red-600/30 pt-2 flex flex-col gap-1 z-10">
                <div className="flex justify-between items-center">
                    <span className="text-[10px] text-red-400 font-bold uppercase">Zone: {alert.threat || 'RED_ZONE'}</span>
                    <span className="text-[10px] text-red-400 font-mono">
                        {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'NOW'}
                    </span>
                </div>
                <div className="text-[9px] text-red-700 uppercase tracking-widest text-right">
                    AUTH: {alert.source || 'OSINT_PRIMARY'}
                </div>
            </div>

            {/* Arka plan tarama efekti */}
            <div className="absolute inset-0 bg-gradient-to-t from-red-600/10 to-transparent pointer-events-none"></div>
        </div>
    );
};

export default AlertCard;