const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
const delay = require('delay');
const fs = require('fs');
const path = require('path');

const cache = new NodeCache({ stdTTL: 3600 }); // кеш на 1 час

async function scrapeSMBC(lastPages = 10) {
    const baseUrl = 'https://www.smbc-comics.com/comic/';
    let currentPage = 0;

    while (currentPage < lastPages) {
        const url = `${baseUrl}${currentPage}`;
        let html = cache.get(url);

        if (!html) {
            console.log(`Fetching ${url}`);
            try {
                const res = await axios.get(url);
                html = res.data;
                cache.set(url, html);
            } catch (err) {
                console.log(`Error fetching ${url}:`, err.message);
                currentPage++;
                continue;
            }
            await delay(1000); // задержка 1 секунда
        } else {
            console.log(`Cache hit: ${url}`);
        }

        const $ = cheerio.load(html);
        const img = $('#cc-comic').attr('src');
        if (img) {
            const imgUrl = img.startsWith('http') ? img : `https:${img}`;
            const fileName = path.basename(imgUrl);
            const filePath = path.join(__dirname, fileName);

            if (!fs.existsSync(filePath)) {
                const imgRes = await axios.get(imgUrl, { responseType: 'arraybuffer' });
                fs.writeFileSync(filePath, imgRes.data);
                console.log(`Saved ${fileName}`);
            } else {
                console.log(`${fileName} already exists`);
            }
        }

        currentPage++;
    }
}

scrapeSMBC(10);
