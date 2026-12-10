// donghive-scraper — scrape Donghive (donghive.vip) donghua catalog, search, detail, episodes & stream embeds.
// Base: https://donghive.vip
// Author: Khinne

import axios from 'axios';
import * as cheerio from 'cheerio';

const BASE = 'https://donghive.vip';
const http = axios.create({
  baseURL: BASE,
  timeout: 25000,
  headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36' },
});

const abs = (u) => (u ? new URL(u, BASE).href : '');

function cardList(html) {
  const $ = cheerio.load(html);
  const items = [];
  $('article.bs').each((_, el) => {
    const a = $(el).find('a.tip').first();
    const href = a.attr('href');
    if (!href) return;
    items.push({
      title: $(el).find('.tt h2').text().trim() || a.attr('title')?.trim() || '',
      slug: href.replace(BASE, '').replace(/^\/|\/$/g, ''),
      url: abs(href),
      poster: abs($(el).find('img.ts-post-image').attr('src')),
      type: $(el).find('.typez').text().trim(),
      status: $(el).find('.epx').text().trim(),
    });
  });
  return items;
}

async function catalog(status, page = 1) {
  const { data } = await http.get('/anime/', {
    params: { status, type: '', order: 'update', page },
  });
  return { page, status, results: cardList(data) };
}

export async function ongoing(page = 1) {
  return catalog('ongoing', page);
}

export async function completed(page = 1) {
  return catalog('completed', page);
}

export async function search(query) {
  if (!query) return { query, results: [] };
  const { data } = await http.get('/anime/', { params: { s: query } });
  const $ = cheerio.load(data);
  const results = [];
  const seen = new Set();
  $('div.listupd li, .serieslist li, ul li').each((_, el) => {
    const a = $(el).find('a.series').first();
    const href = a.attr('href');
    if (!href || !/^https?:\/\/donghive\.vip\/[^/]+\/?$/.test(href)) return;
    const slug = href.replace(BASE, '').replace(/^\/|\/$/g, '');
    if (!slug || seen.has(slug) || slug === 'anime') return;
    seen.add(slug);
    results.push({
      title: a.text().trim() || $(el).find('img').attr('title') || '',
      slug,
      url: abs(href),
      poster: abs($(el).find('img').attr('src')),
      genres: $(el)
        .find('.leftseries span a, .genxed a')
        .map((__, g) => $(g).text().trim())
        .get()
        .filter(Boolean),
    });
  });
  return { query, results };
}

export async function detail(id) {
  const slug = String(id).replace(BASE, '').replace(/^\/|\/$/g, '');
  const { data } = await http.get(`/${slug}/`);
  const $ = cheerio.load(data);

  const title = $('h1.entry-title').first().text().trim();
  if (!title) throw new Error(`not found: ${slug}`);

  const meta = {};
  $('.spe span').each((_, el) => {
    const key = $(el).find('b').text().replace(':', '').trim();
    const val = $(el).clone().children('b').remove().end().text().trim();
    if (key && val) meta[key] = val;
  });

  return {
    id: slug,
    slug,
    url: `${BASE}/${slug}/`,
    title,
    poster: abs($('.thumb img.ts-post-image').attr('src')),
    rating: $('.rating strong').text().replace(/rating/i, '').trim() || null,
    status: meta.Status || null,
    type: meta.Type || null,
    network: meta.Network || null,
    country: meta.Country || null,
    synopsis: $('.synp .entry-content').text().trim() || null,
    genres: $('.genxed a')
      .map((_, a) => $(a).text().trim())
      .get()
      .filter(Boolean),
  };
}

export async function episode(id) {
  const slug = String(id).replace(BASE, '').replace(/^\/|\/$/g, '');
  const { data } = await http.get(`/${slug}/`);
  const $ = cheerio.load(data);

  const episodes = [];
  $('.eplister ul li a').each((_, a) => {
    const href = $(a).attr('href');
    if (!href) return;
    episodes.push({
      number: $(a).find('.epl-num').text().trim() || null,
      title: $(a).find('.epl-title').text().trim() || '',
      url: abs(href),
      date: $(a).find('.epl-date').text().trim() || null,
    });
  });

  return { id: slug, count: episodes.length, episodes };
}

// Resolve stream embeds for an episode URL (the loader stores base64-encoded iframes in <option>).
export async function stream(episodeUrl) {
  const url = abs(episodeUrl);
  const { data } = await http.get(new URL(url).pathname);
  const $ = cheerio.load(data);

  const servers = [];
  $('select.mirror option').each((_, el) => {
    const raw = $(el).attr('value');
    if (!raw) return;
    let iframe = '';
    try { iframe = Buffer.from(raw, 'base64').toString('utf8'); } catch { return; }
    const src = iframe.match(/src="([^"]+)"/)?.[1];
    if (!src) return;
    servers.push({
      host: new URL(src).hostname,
      embed: src.replace(/&amp;/g, '&'),
    });
  });

  return {
    title: $('h1.entry-title').first().text().trim() || $('title').text().trim(),
    url,
    servers,
  };
}
