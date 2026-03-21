const axios = require('axios');

async function testSyndication() {
    try {
        const username = 'IDF';
        require('dotenv').config({ path: '../.env' });
        const baseUrl = process.env.TWITTER_SYNDICATION_URL || 'https://syndication.twitter.com/srv/timeline-profile/screen-name';
        const url = `${baseUrl}/${username}`;

        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
            }
        });

        const html = response.data;
        const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/);

        if (match && match[1]) {
            const data = JSON.parse(match[1]);
            // The tweets are usually deep within props.pageProps.timeline.entries
            const entries = data?.props?.pageProps?.timeline?.entries || [];

            console.log(`Found ${entries.length} raw entries.`);

            const tweets = [];
            for (const entry of entries) {
                if (entry.type === 'tweet') {
                    const tweet = entry.content.tweet;
                    tweets.push({
                        id: tweet.id_str,
                        text: tweet.full_text,
                        user: tweet.user.screen_name,
                        media: tweet.media?.map(m => m.media_url_https) || [],
                        created_at: tweet.created_at
                    });
                }
            }

            console.log("Successfully extracted tweets:", JSON.stringify(tweets, null, 2));
        } else {
            console.log("Could not find __NEXT_DATA__ script block.");
        }

    } catch (err) {
        console.error("Fetch failed:", err.message);
    }
}

testSyndication();
