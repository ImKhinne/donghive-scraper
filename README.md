# donghive-scraper

Scraper Node.js buat ambil katalog, detail, episode, dan link stream donghua dari donghive.vip.

## Install

```bash
npm i axios cheerio
```

## Pakai

```js
import { ongoing, search, detail, episode, stream } from './donghive.js';

const list = await ongoing(1);
const found = await search('swallowed star');
const info = await detail(found.results[0].slug);
const eps = await episode(info.slug);
const links = await stream(eps.episodes[0].url);

console.log(links.servers);
```

## Fungsi

- `ongoing(page = 1)` — katalog donghua ongoing
- `completed(page = 1)` — katalog donghua completed
- `search(query)` — cari judul
- `detail(id)` — detail series (judul, poster, status, genre, sinopsis, dll)
- `episode(id)` — daftar episode
- `stream(episodeUrl)` — link embed tiap server (dailymotion, d.tube, odysee, dll)
