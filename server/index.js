require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3001;

// Allow all requests for local development
app.use(cors());

// Base Tzeva Adom proxy endpoint
app.get('/api/alerts', async (req, res) => {
    try {
        // Using a reliable 3rd party open-source aggregator to get latest alerts
        const alertsUrl = process.env.TZEVA_ADOM_API_URL || 'https://api.tzevaadom.co.il/alerts-history';
        const response = await axios.get(alertsUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
                'Accept': 'application/json'
            },
            timeout: 5000
        });

        // The API returns an array of alert groups sorted by most recent
        const allAlertsGroups = response.data || [];

        // 1. Flatten the alert groups to get individual alerts
        let activeAlerts = [];
        const THRESHOLD_SECONDS = 180; // Only consider alerts from the last 3 minutes (180s)
        const currentUnixTime = Math.floor(Date.now() / 1000);

        for (const group of allAlertsGroups) {
            if (!group.alerts || !Array.isArray(group.alerts)) continue;

            for (const alert of group.alerts) {
                // If it's older than 3 minutes, ignore it
                if (currentUnixTime - alert.time > THRESHOLD_SECONDS) {
                    continue;
                }

                // For each city in the alert, create a separate alert object
                const cities = alert.cities || ['Unknown Location'];
                for (const city of cities) {
                    let threatStr = 'Incoming Projectile';
                    if (alert.threat === 5) threatStr = 'Hostile Aircraft Intrusion';

                    // Generate a stable ID based on time and city to avoid re-triggering the same alert on frontend
                    const stableId = `alert_${alert.time}_${Buffer.from(city).toString('base64').substring(0, 10)}`;

                    activeAlerts.push({
                        id: stableId,
                        time: new Date(alert.time * 1000).toISOString(),
                        city: city,
                        threat: threatStr
                    });
                }
            }
        }

        // Return the active alerts (empty array if none in the last 3 minutes)
        res.json(activeAlerts);
    } catch (error) {
        console.error('Error fetching alerts from proxy source:', error.message);
        // Fallback or error response for the frontend to handle gracefully
        res.status(502).json({ error: 'Failed to fetch alert data', details: error.message });
    }
});

// Target Twitter Accounts for Intelligence Feed
const TARGET_ACCOUNTS = [
    'realDonaldTrump', 'IDF', 'Iran_Presidency', 'khamenei_ir',
    'Sentdefender', 'TheStudyofWar', 'IranIntlbrk', 'FarsNews_eng',
    'AhmadVahidi', 'MoD_UAE', 'ModGovSa', 'MOD_Qatar', 'BDF_Bahrain',
    'CENTCOM', 'KuwaitMilitary', 'Osint613', 'tcsavunma'
];

// Function to scrape a single account using Twitter's internal Syndication API
async function fetchAccountTweets(username) {
    try {
        const baseUrl = process.env.TWITTER_SYNDICATION_URL || 'https://syndication.twitter.com/srv/timeline-profile/screen-name';
        const url = `${baseUrl}/${username}`;
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            },
            timeout: 8000
        });

        const match = response.data.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);
        if (!match || !match[1]) return [];

        const data = JSON.parse(match[1]);
        const entries = data?.props?.pageProps?.timeline?.entries || [];

        const tweets = [];
        for (const entry of entries) {
            if (entry.type === 'tweet') {
                const tweet = entry.content.tweet;
                tweets.push({
                    id: tweet.id_str,
                    text: tweet.full_text,
                    user: tweet.user.name,
                    handle: `@${tweet.user.screen_name}`,
                    avatar: tweet.user.profile_image_url_https,
                    media: tweet.media?.map(m => m.media_url_https) || [],
                    created_at: tweet.created_at
                });
            }
        }
        return tweets;
    } catch (error) {
        console.error(`Failed to fetch tweets for ${username}:`, error.message);
        return [];
    }
}

// Global in-memory cache for all tweets
let allTweetsCache = [
    {
        id: "seed_1",
        text: "The Institute for the Study of War is monitoring real-time developments in the Middle East. Check back for updates. #OSINT",
        user: "Institute for the Study of War",
        handle: "@TheStudyofWar",
        avatar: "https://pbs.twimg.com/profile_images/1603099901597528065/eWe57nGu_normal.jpg",
        media: [],
        created_at: new Date().toISOString()
    }
];
let accountIndex = 0;

// Background worker: Harvest one account every 30 seconds to avoid 429 rate limits
setInterval(async () => {
    if (TARGET_ACCOUNTS.length === 0) return;

    // Pick the next account in line
    const account = TARGET_ACCOUNTS[accountIndex];
    accountIndex = (accountIndex + 1) % TARGET_ACCOUNTS.length;

    try {
        const freshTweets = await fetchAccountTweets(account);
        if (freshTweets && freshTweets.length > 0) {

            // Remove any old tweets from the same account that we are about to update
            const accountHandle = freshTweets[0].handle;
            allTweetsCache = allTweetsCache.filter(t => t.handle !== accountHandle);

            // Add new ones
            allTweetsCache.push(...freshTweets);

            // Housekeeping: Filter out tweets older than 48 hours to keep memory clean
            const now = Date.now();
            const fortyEightHoursAgo = now - (48 * 60 * 60 * 1000);
            allTweetsCache = allTweetsCache.filter(t => new Date(t.created_at).getTime() >= fortyEightHoursAgo);

            // Sort by most recent
            allTweetsCache.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            // Cap absolute size of cache to 150 items to prevent huge objects
            if (allTweetsCache.length > 150) {
                allTweetsCache = allTweetsCache.slice(0, 150);
            }
        }
    } catch (err) {
        console.error(`[Background Worker] Error fetching ${account}:`, err.message);
    }
}, 30000); // Poll 1 account every 30 seconds

// Endpoint to scrape the current Live Video ID of a YouTube Channel
app.get('/api/live-stream/:channelId', async (req, res) => {
    try {
        const { channelId } = req.params;
        const baseUrl = process.env.YOUTUBE_CHANNEL_URL || 'https://www.youtube.com/channel';
        const response = await axios.get(`${baseUrl}/${channelId}/live`, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });

        // Find canonical link which contains the watch?v=VIDEO_ID
        const match = response.data.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([^"]+)">/);

        if (match && match[1]) {
            res.json({ videoId: match[1] });
        } else {
            res.status(404).json({ error: 'Live stream not found or not active.' });
        }
    } catch (error) {
        console.error("Error scraping live stream ID:", error.message);
        res.status(500).json({ error: 'Failed to retrieve live stream ID' });
    }
});

// Endpoint to get aggregated Twitter Intel (instantly returns whatever the background worker has harvested)
app.get('/api/tweets', (req, res) => {
    try {
        const now = Date.now();

        // Filter out tweets older than 24 hours just before sending to frontend
        const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000);
        let currentFeed = allTweetsCache.filter(t => new Date(t.created_at).getTime() >= twentyFourHoursAgo);

        // Limit to 40 most recent
        currentFeed = currentFeed.slice(0, 40);

        res.json(currentFeed);

    } catch (error) {
        console.error('Error serving global tweets:', error.message);
        res.status(500).json({ error: 'Failed to aggregate Twitter data' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Conflict Awareness Proxy Server running on http://localhost:${PORT}`);
});
