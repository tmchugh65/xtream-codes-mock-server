const fs = require('fs');
const path = require('path');

const catalog = require('../data/media_catalog.json');
const write = (name, data) =>
  fs.writeFileSync(path.join(__dirname, '../data', name + '.json'), JSON.stringify(data, null, 2) + '\n');

// Separate items by their "type" field in media_catalog.json
const movieItems = catalog.filter(item => (item.type || 'movie') === 'movie');
const seriesItems = catalog.filter(item => item.type === 'series');

// Categories for each section
const vodCategories = movieItems.length
  ? [{ category_id: '1', category_name: 'Movies', parent_id: 0 }]
  : [];

const seriesCategories = seriesItems.length
  ? [{ category_id: '2', category_name: 'TV Shows', parent_id: 0 }]
  : [];

const liveCategories = [];

const formatDuration = secs => new Date((secs || 0) * 1000).toISOString().slice(11, 19);

// Build VOD (Movies)
const vod = movieItems.map((f, i) => ({
  num: i + 1,
  name: f.title,
  stream_type: 'movie',
  stream_id: f.stream_id,
  stream_icon: f.cover || '',
  cover: f.cover || '',
  backdrop_path: f.backdrop_path || [],
  category_id: '1',
  container_extension: f.container_extension || 'mp4',
  stream_url: f.stream_url,
  plot: f.plot || '',
  cast: f.cast || '',
  director: f.director || '',
  genre: f.genre || 'Movies',
  release_date: f.release_date || '',
  rating: f.rating || '',
  duration_secs: f.duration || 0,
  duration: formatDuration(f.duration),
}));

// Keep Live TV empty
const live = [];

// Build Series (TV Shows) — grouped by series_name or title
const seriesInfo = {};
const series = [];
const seriesGroups = {};

for (const item of seriesItems) {
  const key = item.series_name || item.title;
  if (!seriesGroups[key]) seriesGroups[key] = [];
  seriesGroups[key].push(item);
}

Object.entries(seriesGroups).forEach(([seriesName, episodes], idx) => {
  const seriesId = 3000 + idx + 1;
  const first = episodes[0];

  series.push({
    num: idx + 1,
    series_id: seriesId,
    name: seriesName,
    category_id: '2',
    cover: first.series_cover || first.cover || '',
    backdrop_path: first.backdrop_path || [],
    genre: first.genre || 'TV Shows',
    plot: first.plot || '',
    cast: first.cast || '',
    rating: first.rating || '',
    release_date: first.release_date || '',
  });

  seriesInfo[seriesId] = {
    seasons: [{ id: 1, season_number: 1, name: 'Season 1', episode_count: episodes.length, cover: first.cover || '' }],
    episodes: {
      '1': episodes.map((ep, epIdx) => ({
        id: ep.episode_id || ep.stream_id,
        episode_num: ep.episode_num || epIdx + 1,
        season: ep.season || 1,
        title: ep.title,
        container_extension: ep.container_extension || 'mp4',
        stream_url: ep.stream_url,
        info: {
          movie_image: ep.cover || '',
          cover_big: ep.cover || '',
          backdrop_path: ep.backdrop_path || [],
          plot: ep.plot || '',
          duration_secs: ep.duration || 0,
          duration: formatDuration(ep.duration),
        },
      })),
    },
  };
});

write('live_categories', liveCategories);
write('vod_categories', vodCategories);
write('series_categories', seriesCategories);
write('vod_streams', vod);
write('live_streams', live);
write('series', series);
write('series_info', seriesInfo);

console.log(`Generated ${vod.length} movies, ${series.length} TV series, and 0 live channels.`);
