// Vercel Serverless Function to proxy economic calendar API
export default async function handler(req, res) {
    try {
        const response = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json');

        if (!response.ok) {
            throw new Error(`API responded with status: ${response.status}`);
        }

        const data = await response.json();

        // Set CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate'); // Cache for 5 min

        return res.status(200).json(data);
    } catch (error) {
        console.error('News API Error:', error);
        return res.status(500).json({ error: 'Failed to fetch news data' });
    }
}
