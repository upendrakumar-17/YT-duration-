import dotenv from "dotenv";
import express from "express";
import axios from "axios";
import cors from "cors";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.YOUTUBE_API_KEY;

// Convert ISO8601 YouTube durations (PT1H2M30S) → seconds
function parseYTDuration(duration) {
    const regex = /PT(\d+H)?(\d+M)?(\d+S)?/;
    const parts = duration.match(regex);

    const hours = parts[1] ? parseInt(parts[1]) : 0;
    const minutes = parts[2] ? parseInt(parts[2]) : 0;
    const seconds = parts[3] ? parseInt(parts[3]) : 0;

    return (hours * 3600 + minutes * 60 + seconds);
}

// Format seconds → "HH:MM:SS"
function formatTime(sec) {
    return new Date(sec * 1000).toISOString().substring(11, 19);
}

// MAIN ENDPOINT
app.get("/watchtime", async (req, res) => {
    try {
        const url = req.query.url;
        if (!url) return res.json({ error: "URL is required" });

        const videoId = url.match(/v=([^&]+)/)?.[1];
        const playlistId = url.match(/list=([^&]+)/)?.[1];

        // ------------------------------------------
        // 1️⃣ HANDLE SINGLE VIDEO
        // ------------------------------------------
          if (playlistId) {
            let nextPageToken = "";
            let totalSeconds = 0;

            while (true) {
                const playlistURL = `https://www.googleapis.com/youtube/v3/playlistItems?playlistId=${playlistId}&part=contentDetails&maxResults=50&pageToken=${nextPageToken}&key=${API_KEY}`;
                
                const playlistRes = await axios.get(playlistURL);
                console.log(playlistRes);

                const videoIds = playlistRes.data.items.map(
                    item => item.contentDetails.videoId
                );

                const detailsURL = `https://www.googleapis.com/youtube/v3/videos?id=${videoIds.join(",")}&part=snippet,contentDetails,statistics&key=${API_KEY}`;
                const detailsRes = await axios.get(detailsURL);

                detailsRes.data.items.forEach(item => {
                    totalSeconds += parseYTDuration(item.contentDetails.duration);
                });

                nextPageToken = playlistRes.data.nextPageToken;
                if (!nextPageToken) break;
            }

            return res.json({
                type: "playlist",
                seconds: totalSeconds,
                minutes: totalSeconds/60,
                readable: formatTime(totalSeconds)
            });
         
        }
        else if (videoId) {
            const apiURL = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,contentDetails,statistics&key=${API_KEY}`;

            const response = await axios.get(apiURL);
            console.log(response); 
            
            if (!response.data.items.length)
                return res.json({ error: "Video not found" });

            const duration = response.data.items[0].contentDetails.duration;
            const sec = parseYTDuration(duration);

            return res.json({
                type: "video",
                seconds: sec,
                minutes: sec/60,
                readable: formatTime(sec/60)
            });
        }

      

        res.json({ error: "Not a valid YouTube video or playlist URL" });
    } catch (err) {
        console.error(err);
        res.json({ error: "Server error" });
    }
});

app.listen(5000, () => console.log("Server running on port 5000..."));