// 1. GERÇEK UÇUŞ VERİLERİ (OPENSKY NETWORK)
export const fetchFlights = async () => {
    // SINIRLAR: BÖLGESEL ODAK (İsrail - Lübnan - Suriye - Irak Odaklı)
    // Batı: Akdeniz/İsrail kıyıları (33), Doğu: Irak/İran Sınırı (48)
    // Güney: Suudi Kuzeyi/Mısır Tih (29), Kuzey: Türkiye Güneyi (38)
    const lamin = 29.0;
    const lomin = 33.0;
    const lamax = 38.0;
    const lomax = 48.0;

    const baseURL = import.meta.env.VITE_OPENSKY_API_URL || 'https://opensky-network.org/api/states/all';
    const url = `${baseURL}?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;

    try {
        const response = await fetch(url);
        if (response.status === 429) return [];
        const data = await response.json();

        if (!data || !data.states) return [];

        return data.states
            .map(plane => {
                const callsign = plane[1] ? plane[1].trim() : 'UNK';

                // 1. ASKERİ VE HÜKÜMET ÇAĞRI KODLARI (Genişletilmiş Liste)
                // HAF: Hellenic, FAF/CTM: French, CFC: Canadian, UAF: UAE vb.
                const isMilitaryOrGov = /^(RCH|IAF|RRR|KAF|QAF|BAF|IAM|GAF|PLF|TUR|AME|ASY|NAF|VIP|LNV|HAF|FAF|CTM|CFC|UAF)/.test(callsign);

                // 2. BİLİNMEYEN UÇAKLAR (Callsign boş veya UNK olanlar)
                const isUnknown = callsign === 'UNK' || callsign === '';

                return {
                    id: plane[0],
                    callsign: callsign,
                    country: plane[2],
                    lng: plane[5],
                    lat: plane[6],
                    altitude: Math.round(plane[7] * 3.28084) || 0,
                    velocity: Math.round(plane[9] * 1.94384) || 0,
                    heading: plane[10] || 0,
                    isMilitary: isMilitaryOrGov,
                    isUnknown: isUnknown
                };
            })
            // FİLTRELEME: Sadece askeri/hükümet uçaklarını VEYA bilinmeyenleri göster
            .filter(p => p.lat && p.lng && (p.isMilitary || p.isUnknown));

    } catch (error) {
        console.error("OSINT Flight Fetch Error:", error);
        return [];
    }
};
// 2. TWEET AKIŞI (NODE SERVER PROXY)
export const fetchNews = async () => {
    const baseURL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:3001';
    const url = `${baseURL}/api/tweets`;

    try {
        const response = await fetch(url, {
            headers: { 'Cache-Control': 'no-cache' }
        });

        if (!response.ok) return [];

        const data = await response.json();

        if (!Array.isArray(data)) return [];

        return data.map(item => ({
            id: item.id,
            handle: item.handle,
            name: item.user,
            content: item.text,
            timestamp: item.created_at,
            attachedImage: item.media && item.media.length > 0 ? item.media[0] : null,
            avatar: item.avatar,
            link: `https://twitter.com/${item.handle.replace('@', '')}/status/${item.id}`
        }));
    } catch (error) {
        console.error("Intelligence Feed Error:", error);
        return [];
    }
};

// 3. GERÇEK ZAMANLI SİRENLER (NODE SERVER PROXY)
export const fetchAlerts = async () => {
    // Local Proxy server üzerinden çekiyoruz
    const baseURL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:3001';
    const url = `${baseURL}/api/alerts`;

    try {
        const response = await fetch(url, {
            headers: { 'Cache-Control': 'no-cache' } // Önbelleği (cache) devre dışı bırakıyoruz
        });

        if (!response.ok) return null;

        const data = await response.json();

        // Eğer data bir dizi ise ve boş değilse aktif siren var demektir
        if (Array.isArray(data) && data.length > 0) {
            const latest = data[0]; // En güncel siren
            return {
                id: latest.id || Date.now(),
                type: 'RED ALERT',
                location: latest.city || 'Multiple Areas',
                threat: latest.threat || 'Missile Attack',
                timestamp: latest.time || new Date().toISOString(),
                // Haritayı odaklamak için gelen verideki koordinatları kullanıyoruz (yoksa undefined)
                lat: latest.lat || undefined,
                lng: latest.lng || undefined,
                source: 'Home Front Command (Proxy)'
            };
        }
        return null;
    } catch (error) {
        console.error("Red Alert Fetch Error:", error);
        return null;
    }
};

// YARDIMCI: HTML İçinden Resim URL'sini Ayıklar
const extractImage = (html) => {
    const match = html.match(/<img[^>]+src="([^">?]+)"/);
    return match ? match[1] : null;
};