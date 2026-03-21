import IntelStream from './components/IntelStream';
import React, { useState, useEffect } from 'react';
import { ShieldCheck, Activity } from 'lucide-react';
import MapPanel from './components/MapPanel';
import AlertCard from './components/AlertCard';
import NewsFeed from './components/NewsFeed';
import { fetchFlights, fetchAlerts, fetchNews } from './services/mockData';

function App() {
  const [flights, setFlights] = useState([]);
  const [alert, setAlert] = useState(null);
  const [news, setNews] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  const lastAlertIdRef = React.useRef(null);
  const lastAlertTimeRef = React.useRef(0);

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    const executePoll = async () => {
      try {
        const [newFlights, newAlert, newNews] = await Promise.all([
          fetchFlights(),
          fetchAlerts(),
          fetchNews()
        ]);

        if (!isMounted) return;

        setFlights(newFlights);

        const now = Date.now();

        // Handling Alerts Deduplication and Expiration
        if (newAlert) {
          // Only trigger if it's a genuinely new alert (different ID)
          if (newAlert.id !== lastAlertIdRef.current) {
            setAlert(newAlert);
            lastAlertIdRef.current = newAlert.id;
            lastAlertTimeRef.current = now;
          }
        } else {
          // If fetchAlerts returns null, there are no active threats within the timeframe.
          if (alert !== null) {
            setAlert(null); // Clear the alert card
          }
        }

        setNews(prev => {
          // Deduplicate news based on ID
          const existingIds = new Set(prev.map(i => i.id));
          const freshNews = newNews.filter(n => !existingIds.has(n.id));
          return [...freshNews, ...prev].slice(0, 20);
        });

        setLastUpdate(now);

        // Dynamic Polling Logic:
        // If an alert was received within the last 60 seconds, poll every 5 seconds.
        // Otherwise, revert to the nominal 30 seconds.
        const timeSinceLastAlert = now - lastAlertTimeRef.current;
        const nextInterval = (lastAlertTimeRef.current > 0 && timeSinceLastAlert < 60000) ? 5000 : 30000;

        timeoutId = setTimeout(executePoll, nextInterval);
      } catch (error) {
        console.error("Polling error:", error);
        if (isMounted) {
          timeoutId = setTimeout(executePoll, 30000);
        }
      }
    };

    executePoll();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="flex flex-col h-screen p-4 gap-4 bg-pitch-black text-neon-green overflow-hidden font-display">
      {/* Header */}
      <header className="glass-panel p-3 flex justify-between items-center rounded-lg h-16 shrink-0">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-neon-green" size={28} />
          <h1 className="terminal-text text-xl font-bold tracking-widest hidden sm:block">CONFLICT AWARENESS DASHBOARD</h1>
          <h1 className="terminal-text text-xl font-bold tracking-widest sm:hidden">C.A.D.</h1>
        </div>
        <div className="flex items-center gap-4 text-sm font-mono text-green-700">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-green opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-neon-green"></span>
            </span>
            <span>LIVE LINK</span>
          </div>
          <div className="hidden md:flex items-center gap-1">
            <Activity size={16} />
            UPDATED: {new Date(lastUpdate).toTimeString().split(' ')[0]}
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 min-h-0">

        <div className="md:col-span-3 h-[40vh] md:h-full relative z-0">
          <MapPanel flights={flights} alert={alert} />
        </div>

        {/* Right Panels: Alerts, News and Streams */}
        <div className="md:col-span-1 h-full flex flex-col gap-4 min-h-0 pr-2 pb-2">

          {/* Top Right: Alert Card */}
          <div className="shrink-0 z-20">
            <AlertCard alert={alert} />
          </div>

          {/* Middle Right: News Feed (Scrollable) */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <NewsFeed news={news} />
          </div>

          {/* Bottom Right: Intel Streams (Fixed) */}
          <div className="shrink-0 z-10">
            <IntelStream />
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;
