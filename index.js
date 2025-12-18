const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
const delay = require('delay');
const fs = require('fs');
const path = require('path');

const cache = new NodeCache({ stdTTL: 3600 }); // 1 hour
const saveDir = path.join(__dirname, 'comics');

if (!fs.existsSync(saveDir)) {
    fs.mkdirSync(saveDir);
}

async function scrapeCommitStrip(lastPages = 10) {
    const baseUrl = 'https://www.commitstrip.com/en/comic/';
    let page = 1;

    while (page <= lastPages) {
        const url = `${baseUrl}${page}/`;
        let html = cache.get(url);

        if (!html) {
            console.log(`Downloading page ${page}: ${url}`);
            try {
                const response = await axios.get(url);
                html = response.data;
                cache.set(url, html);
            } catch (err) {
                console.log(`Failed to fetch page ${page}: ${err.message}`);
                page++;
                continue;
            }
            await delay(1200); 
        } else {
            console.log(`Using cache for page ${page}`);
        }

        const $ = cheerio.load(html);
        const img = $('.entry-content img').first().attr('src');

        if (img) {
            const imgUrl = img.startsWith('http') ? img : `https:${img}`;
            const fileName = path.basename(imgUrl);
            const filePath = path.join(saveDir, fileName);

            if (!fs.existsSync(filePath)) {
                const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
                fs.writeFileSync(filePath, imgRes.data);
                console.log(`Saved image: ${fileName}`);
            } else {
                console.log(`Already have: ${fileName}`);
            }
        }

        page++;
    }
}

scrapeCommitStrip(10);
