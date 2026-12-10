import { ongoing, completed, search, detail, episode, stream } from './donghive.js';

const log = (label, data) => console.log(`\n## ${label}\n` + JSON.stringify(data, null, 2));

const on = await ongoing(1);
log('ongoing', { page: on.page, count: on.results.length, sample: on.results[0] });

const comp = await completed(1);
log('completed', { page: comp.page, count: comp.results.length, sample: comp.results[0] });

const s = await search('swallowed');
log('search', { query: s.query, count: s.results.length, sample: s.results[0] });

const slug = on.results[0].slug;
const d = await detail(slug);
log('detail', d);

const e = await episode(slug);
log('episode', { id: e.id, count: e.count, sample: e.episodes[0] });

if (e.episodes[0]) {
  const st = await stream(e.episodes[0].url);
  log('stream', st);
}
