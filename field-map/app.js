{
'use strict';
const D = window.FIELD_DATA, RULES = window.RULES, FENN = window.FENN_SPOTS, CANDS = window.CANDIDATES;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const FT = 3.28084, MILE = 1609.344;

/* ---------- views ---------- */
let map = null;
function route() {
  const v = ['map', 'rules', 'notes'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'map';
  for (const id of ['map', 'rules', 'notes']) $('#view-' + id).hidden = id !== v;
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.view === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (v === 'map') { if (!map) initMap(); else setTimeout(() => map.invalidateSize(), 0); }
}
window.addEventListener('hashchange', route);

/* ---------- rules ---------- */
function renderRules() {
  $('#rulesList').innerHTML = RULES.map(g => `<section class="group"><h2>${esc(g.group)}</h2>${g.items.map(r => `
    <div class="rule"><h3>${esc(r.title)}${r.map ? `<span class="badge">On the map: ${esc(r.map)}</span>` : ''}</h3>
    ${r.quotes.map(([q, src]) => `<p class="quote">“${esc(q)}”<cite>${esc(src)}</cite></p>`).join('')}
    ${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}</div>`).join('')}</section>`).join('');
}

/* ---------- notes ---------- */
const TOPICS = [
  ['Bride & gates', /bride|gate|her face|foot of three|twenty degree/i],
  ['The Hole & stanza 2', /\bhole\b|cast your pole|silent flight|walk near|stanza 2|round the bend/i],
  ['Ursa & realm', /ursa|realm|north star|polaris/i],
  ['Checkpoint', /checkpoint/i],
  ['Distance & access', /mile|hike|vehicle|access|car\b|walk|trail|rope|dog|snow|winter|fee|pay|wet|snorkel|water crossing/i],
  ['Land, states, elevation', /state|colorado|oregon|national park|11,000|elevation|blm|public land|border|75 mile/i],
  ['Book, photos & series', /book|memoir|photo|series|netflix|gold (&|and) greed|chapter|story|dedication|cover|tucker poem|scene/i],
  ['Treasure & container', /treasure weigh|container|coin|gold|box|buried|steward|60 pounds|items/i],
  ['Cipher & tech clue', /cipher|tech|layerv|code|frequency/i],
  ['Family & Fenn', /brandon|brother|dad|father|grandpa|family|fenn|forrest/i]
];
let topic = null;
function itemText(it) { return it.q + '\n' + it.a.join('\n'); }
function renderNotesShell() {
  $('#chips').innerHTML = TOPICS.map(([t], i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(t)}</button>`).join('');
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i; topic = topic === i ? null : i;
    document.querySelectorAll('#chips button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.i === topic)));
    renderNotes();
  });
  const ids = [['poem', 'Poem'], ...D.sections.map(s => [s.id, s.title]), ['posts', 'Website posts'], ['places', 'Places in the memoir']];
  $('#jump').innerHTML = ids.map(([id, t]) => `<a href="#notes" data-jump="${id}">${esc(t)}</a>`).join('');
  $('#jump').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById('n-' + a.dataset.jump)?.scrollIntoView({behavior: 'smooth'}); });
  let t; $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderNotes, 120); });
}
function mdLinks(text, re) {
  let out = '', last = 0; const rx = /\[([^\]]+)\]\((https?:[^)\s]+)\)/g; let m;
  while ((m = rx.exec(text))) { out += hl(text.slice(last, m.index), re) + `<a href="${esc(m[2])}" rel="noopener">${hl(m[1], re)}</a>`; last = rx.lastIndex; }
  return out + hl(text.slice(last), re);
}
function hl(text, re) { const s = esc(text); return re ? s.replace(re, m => `<mark>${m}</mark>`) : s; }
function renderNotes() {
  const raw = $('#q').value.trim();
  const words = raw ? raw.toLowerCase().split(/\s+/).filter(Boolean) : [];
  const re = words.length ? new RegExp('(' + words.map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null;
  const filt = it => { const t = itemText(it).toLowerCase(); return words.every(w => t.includes(w)) && (topic === null || TOPICS[topic][1].test(itemText(it))); };
  const filtering = words.length || topic !== null;
  let total = 0, html = '';
  if (!filtering) html += `<section class="nsec" id="n-poem"><h2>Poem</h2><p class="poem">${esc(D.poem.join('\n'))}</p>
    <p class="sub">${D.answers.map(a => `<b>${esc(a.k)}:</b> ${esc(a.v)}`).join(' · ')}</p></section>`;
  for (const s of D.sections) {
    const items = s.items.filter(filt); total += items.length;
    if (!items.length) continue;
    html += `<section class="nsec" id="n-${s.id}"><h2>${esc(s.title)}</h2>${s.note ? `<p class="sub">${esc(s.note)}</p>` : ''}${s.link ? `<p class="sub"><a href="${esc(s.link)}" rel="noopener">${esc(s.link)}</a></p>` : ''}
      ${items.map(it => `<div class="qa"><div class="q">${hl(it.q, re)}</div>${it.a.length > 3 ? `<div class="a note">${hl(it.a.join('\n'), re)}</div>` : it.a.map(a => `<p class="a${a.startsWith('Paraphrase') ? ' para' : a.startsWith('[') ? ' note' : ''}">${hl(a, re)}</p>`).join('')}</div>`).join('')}</section>`;
  }
  const posts = D.posts.filter(p => !filtering || filt({q: p.title, a: p.paras.map(x => x.t)}));
  if (posts.length) html += `<section class="nsec" id="n-posts"><h2>Website posts</h2>${posts.map(p => `<div class="qa"><div class="q">${esc(p.title)}</div>${p.paras.map((x, i) => `<p class="a">${p.bullets && p.bullets[i] ? '• ' : ''}${mdLinks(x.t, re)}</p>`).join('')}</div>`).join('')}</section>`;
  if (!filtering) html += `<section class="nsec" id="n-places"><h2>Places in the memoir</h2><div class="places">${D.places.map(p => `<div><h3>${esc(p.title)}</h3><p>${p.items.map(esc).join(' · ')}</p></div>`).join('')}</div></section>`;
  $('#notesList').innerHTML = html || '<p class="empty">No questions match. Try fewer words.</p>';
  $('#qCount').textContent = filtering ? `${total} match${total === 1 ? '' : 'es'}` : `${D.sections.reduce((n, s) => n + s.items.length, 0)} questions`;
}

/* ---------- map ---------- */
function setStatus(id, st) { const el = $('#st-' + id); if (el) el.className = 'dot ' + st; }

function initMap() {
  if (L.PM) L.PM.setOptIn(true); // only our drawings are editable, never the data layers
  map = L.map('mapCanvas', {zoomControl: false, worldCopyJump: true, preferCanvas: true, pmIgnore: false}).setView(store.get('view', [45.0, -111.9]), store.get('zoom', 7));
  map.on('moveend', () => { const c = map.getCenter(); store.set('view', [c.lat, c.lng]); store.set('zoom', map.getZoom()); });
  L.control.zoom({position: 'bottomleft'}).addTo(map);
  // Right-drag pans the map (like design apps); the right-click menu is turned off over the map.
  {
    const el = map.getContainer(); let pan = null;
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => {
      if (e.button !== 2) return;
      e.preventDefault(); e.stopPropagation();
      map.stop(); pan = {x: e.clientX, y: e.clientY, cursor: el.style.cursor, moved: false};
      el.style.cursor = 'grabbing';
    }, true);
    window.addEventListener('mousemove', e => {
      if (!pan) return;
      const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (!dx && !dy) return;
      pan.x = e.clientX; pan.y = e.clientY; pan.moved = true;
      if (map._rawPanBy) { map._rawPanBy(L.point(-dx, -dy)); map.fire('move'); } else map.panBy([-dx, -dy], {animate: false});
    });
    window.addEventListener('mouseup', e => {
      if (!pan || e.button !== 2) return;
      el.style.cursor = pan.cursor; if (pan.moved && map._rawPanBy) map.fire('moveend'); pan = null;
    });
  }
  L.control.scale({imperial: true, metric: false}).addTo(map);
  // Don't fetch tiles mid-zoom; load once the map settles.
  const calm = {updateWhenZooming: false, updateWhenIdle: true, keepBuffer: 2};

  const bases = {
    topo: L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', {maxZoom: 18, maxNativeZoom: 16, attribution: 'USGS The National Map', ...calm}),
    sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 18, attribution: 'Esri, Maxar, Earthstar Geographics', ...calm}),
    otm: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)', ...calm})
  };
  let base = store.get('base', 'topo'); if (!bases[base]) base = 'topo';
  bases[base].addTo(map);
  const seg = $('#baseSeg');
  const syncSeg = () => seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.base === base)));
  syncSeg();
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.base === base) return; map.removeLayer(bases[base]); base = b.dataset.base; bases[base].addTo(map); bases[base].bringToBack(); store.set('base', base); syncSeg(); });

  // panes so overlays stack in a sensible order
  map.createPane('land').style.zIndex = 250;
  map.createPane('elev').style.zIndex = 300;
  map.createPane('areas').style.zIndex = 350;

  /* public land (BLM Surface Management Agency) */
  const land = L.tileLayer('https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_Cached_without_PriUnk/MapServer/tile/{z}/{y}/{x}', {pane: 'land', maxZoom: 18, maxNativeZoom: 14, opacity: +$('#op-land').value, attribution: 'BLM Surface Management Agency', ...calm});
  watchTiles(land, 'land');
  $('#op-land').addEventListener('input', e => land.setOpacity(+e.target.value));

  /* elevation black-out from AWS Terrarium tiles */
  let thrFt = store.get('thr', 11000);
  $('#elevThr').value = thrFt; $('#elevLabel').textContent = thrFt.toLocaleString();
  // Decoding runs in a Web Worker so zooming and panning stay smooth.
  const worker = makeElevWorker();
  const jobs = new Map(); let jobId = 0;
  if (worker) worker.onmessage = e => {
    const j = jobs.get(e.data.id); if (!j) return; jobs.delete(e.data.id);
    if (e.data.bitmap) {
      const ctx = j.tile.getContext('2d'); ctx.clearRect(0, 0, 256, 256); ctx.drawImage(e.data.bitmap, 0, 0); e.data.bitmap.close();
      if (j.done) j.done(null, j.tile);
    } else if (j.done) j.done(new Error('elevation tile failed'), j.tile);
  };
  function request(tile, c, done) {
    const nz = Math.min(c.z, 14), dz = c.z - nz, px = c.x >> dz, py = c.y >> dz;
    const id = ++jobId; jobs.set(id, {tile, done});
    worker.postMessage({id, nz, px, py, dz, ox: c.x - (px << dz), oy: c.y - (py << dz), thr: thrFt / FT});
  }
  const ElevLayer = L.GridLayer.extend({
    createTile(c, done) {
      const tile = document.createElement('canvas'); tile.width = tile.height = 256; tile._c = c;
      if (worker) { request(tile, c, done); return tile; }
      // Fallback for browsers without OffscreenCanvas: decode on the main thread.
      const nz = Math.min(c.z, 14), dz = c.z - nz, px = c.x >> dz, py = c.y >> dz, sub = 256 >> dz;
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const ctx = tile.getContext('2d', {willReadFrequently: true}); ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, (c.x - (px << dz)) * sub, (c.y - (py << dz)) * sub, sub, sub, 0, 0, 256, 256);
          tile._raw = ctx.getImageData(0, 0, 256, 256); paintElev(tile); done(null, tile);
        } catch (err) { done(err, tile); }
      };
      img.onerror = () => done(new Error('elevation tile failed'), tile);
      img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${nz}/${px}/${py}.png`;
      return tile;
    }
  });
  function paintElev(tile) {
    const raw = tile._raw; if (!raw) return;
    const out = new ImageData(256, 256), d = raw.data, o = out.data, thrM = thrFt / FT;
    for (let i = 0; i < d.length; i += 4) {
      const m = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
      if (m > thrM) { o[i] = 12; o[i + 1] = 12; o[i + 2] = 12; o[i + 3] = 215; }
    }
    tile.getContext('2d').putImageData(out, 0, 0);
  }
  const elev = new ElevLayer({pane: 'elev', maxZoom: 18, attribution: 'Terrain Tiles on AWS (Mapzen)', ...calm});
  watchTiles(elev, 'elev');
  let thrTimer;
  $('#elevThr').addEventListener('input', e => {
    thrFt = +e.target.value; $('#elevLabel').textContent = thrFt.toLocaleString(); store.set('thr', thrFt);
    clearTimeout(thrTimer);
    thrTimer = setTimeout(() => { for (const k in elev._tiles) { const t = elev._tiles[k].el; if (worker) request(t, t._c, null); else paintElev(t); } }, 120);
  });

  /* ruled-out states */
  const states = L.layerGroup();
  setStatus('states', 'load');
  fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json').then(r => r.json()).then(us => {
    const fc = topojson.feature(us, us.objects.states);
    const out = {'08': 'Colorado: “The treasure is not in Colorado.”', '41': 'Oregon: “The treasure and all associated clues are not in Oregon.”'};
    L.geoJSON({type: 'FeatureCollection', features: fc.features.filter(f => out[f.id])}, {
      pane: 'areas', style: {color: '#c62828', weight: 2, dashArray: '6 4', fillColor: '#c62828', fillOpacity: .28},
      onEachFeature: (f, l) => l.bindPopup(`<b>Ruled out</b>${esc(out[f.id])}`)
    }).addTo(states);
    setStatus('states', 'ok');
  }).catch(() => setStatus('states', 'err'));

  /* National Park Service units */
  const nps = L.layerGroup();
  let npsLoaded = false;
  function loadNps() {
    if (npsLoaded) return; npsLoaded = true; setStatus('nps', 'load');
    const q = new URLSearchParams({where: '1=1', geometry: '-117.5,41,-103.5,49.5', geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: '*', outSR: '4326', f: 'geojson', geometryPrecision: '4', maxAllowableOffset: '0.006'});
    fetch('https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2/query?' + q)
      .then(r => r.json()).then(gj => {
        if (!gj.features) throw new Error('no features');
        L.geoJSON(gj, {pane: 'areas',
          style: f => { const p = f.properties || {}; const park = /national park/i.test(p.UNIT_TYPE || p.UNIT_NAME || ''); return {color: '#6a3d9a', weight: park ? 2.5 : 1.5, dashArray: '4 4', fillColor: '#6a3d9a', fillOpacity: park ? .12 : .06}; },
          onEachFeature: (f, l) => { const p = f.properties || {}; l.bindPopup(`<b>${esc(p.UNIT_NAME || p.PARKNAME || 'Park Service unit')}</b>${esc(p.UNIT_TYPE || '')}<br>Not officially ruled out; most units charge entry and limit dogs.`); }
        }).addTo(nps);
        setStatus('nps', 'ok');
      }).catch(() => { setStatus('nps', 'err'); npsLoaded = false; });
  }

  /* official place names (USGS GNIS), queried live from The National Map */
  const GNIS = 'https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/';
  const REGION = '-114.2,44.4,-111.0,46.1';
  function gnis(layer, where, bbox, max) {
    const q = new URLSearchParams({where, geometry: bbox, geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      outFields: 'gaz_id,gaz_name,gaz_featureclass,county_name,state_alpha', returnGeometry: 'true', outSR: '4326', resultRecordCount: String(max || 2000), f: 'json'});
    return fetch(GNIS + layer + '/query?' + q).then(r => r.json()).then(j => {
      if (j.error) throw new Error(j.error.message);
      return (j.features || []).map(f => {
        const g = f.geometry || {}, a = f.attributes, pt = g.points ? g.points[0] : g.paths ? g.paths[0][0] : [g.x, g.y];
        return {id: a.gaz_id, name: a.gaz_name, cls: a.gaz_featureclass, where: [a.county_name, a.state_alpha].filter(Boolean).join(', '), lat: pt[1], lng: pt[0]};
      }).filter(f => Number.isFinite(f.lat) && Number.isFinite(f.lng));
    });
  }
  const placePopup = f => `<b>${esc(f.name)}</b>${esc(f.cls)}${f.where ? ' · ' + esc(f.where) : ''}<br><span class="mono">${f.lat.toFixed(5)}, ${f.lng.toFixed(5)}</span>`;
  const nameRow = (f, i) => `<li><a href="#map" data-i="${i}">${esc(f.name)}</a><small>${esc(f.cls === 'Spring' ? f.where : f.cls + (f.where ? ' · ' + f.where : ''))}</small></li>`;

  const springs = L.layerGroup();
  let springData = null, springMarks = new Map(), springShown = [];
  const coded = n => /^\d/.test(n);
  function loadSprings() {
    if (springData) return Promise.resolve(springData);
    setStatus('springs', 'load');
    return gnis(7, "gaz_featureclass='Spring'", REGION).then(list => {
      const seen = new Set();
      springData = list.filter(f => !seen.has(f.id) && seen.add(f.id)).sort((a, b) => coded(a.name) - coded(b.name) || a.name.localeCompare(b.name));
      for (const f of springData) {
        const m = L.circleMarker([f.lat, f.lng], {radius: 5, color: '#064e63', weight: 1.5, fillColor: '#3cc6e8', fillOpacity: .95, pmIgnore: true});
        m.bindTooltip(f.name, {direction: 'top', offset: [0, -4]}).bindPopup(placePopup(f)); m.addTo(springs); springMarks.set(f.id, m);
      }
      setStatus('springs', 'ok'); renderSprings(); return springData;
    }).catch(e => { setStatus('springs', 'err'); $('#springCount').textContent = '(could not load, try again)'; throw e; });
  }
  function renderSprings() {
    if (!springData) return;
    const q = $('#springFilter').value.trim().toLowerCase();
    springShown = springData.filter(f => !q || (f.name + ' ' + f.where).toLowerCase().includes(q));
    $('#springCount').textContent = `(${springShown.length}${q ? ' of ' + springData.length : ''})`;
    $('#springList').innerHTML = springShown.map(nameRow).join('');
  }
  const springCb = $('#lyr-springs');
  function applySprings() {
    store.set('springsOn', springCb.checked);
    if (springCb.checked) { springs.addTo(map); loadSprings().catch(() => {}); } else map.removeLayer(springs);
  }
  springCb.checked = store.get('springsOn', false); springCb.addEventListener('change', applySprings); applySprings();
  $('#springBox').addEventListener('toggle', () => { if ($('#springBox').open) loadSprings().catch(() => {}); });
  $('#springFilter').addEventListener('input', renderSprings);
  $('#springList').addEventListener('click', e => {
    const a = e.target.closest('[data-i]'); if (!a) return; e.preventDefault();
    const f = springShown[+a.dataset.i]; if (!f) return;
    if (!springCb.checked) { springCb.checked = true; applySprings(); }
    map.setView([f.lat, f.lng], Math.max(map.getZoom(), 13)); springMarks.get(f.id).openPopup();
  });

  /* spring search: every mapped spring (USGS hydrography) pre-filtered to creek + public land + road, see springs.js */
  const scan = L.layerGroup();
  const NHD_FLOW = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6/query';
  const SCAN = window.SPRING_SCAN || {made: '', rows: []};
  const AGENCY = {F: 'Forest Service', B: 'BLM', S: 'State', N: 'Park Service', O: 'Other public'};
  const scanData = SCAN.rows.concat(SCAN.state || []).map((r, i) => ({i, lat: r[0], lng: r[1], ag: r[2], dr: r[3], d4: r[4] == null ? 99 : r[4], per: !!r[5], ft: r[6], name: r[7] || '', creek: '', src: r[8] || ''}));
  const miles = d => d < 0.1 ? 'under 0.1 mi' : d.toFixed(d < 1 ? 2 : 1) + ' mi';
  const scanTitle = f => f.name || 'Unnamed spring';
  const scanPopup = f => `<b>${esc(scanTitle(f))}</b>${esc(AGENCY[f.ag] || 'Public')} land${f.ft ? ' · ' + Math.round(f.ft).toLocaleString() + ' ft' : ''}<br>` +
    `${f.per ? 'Year-round' : 'Seasonal'} creek at the spring${f.creek ? '<br>Named water within 500 m: ' + esc(f.creek) : ''}<br>` +
    `Nearest road ${miles(f.dr)}${f.d4 < f.dr ? ', 4WD road ' + miles(f.d4) : ''}<br>${f.src ? 'Montana state record' + (f.src === 'a' ? ', location only approximate' : '') + '<br>' : ''}<span class="mono">${f.lat.toFixed(4)}, ${f.lng.toFixed(4)}</span>`;
  for (const f of scanData) {
    f.mark = L.circleMarker([f.lat, f.lng], {radius: 6, color: f.src ? '#8a4b00' : '#0b3d1e', weight: f.src ? 2.5 : 1.5, fillColor: f.per ? '#2fd16a' : '#c9f2d6', fillOpacity: .95, pmIgnore: true})
      .bindTooltip(scanTitle(f), {direction: 'top', offset: [0, -5]}).bindPopup(() => scanPopup(f));
    f.mark.on('popupopen', () => { // look up the creek's name once, when the spring is opened
      if (f.asked) return; f.asked = true;
      const q = new URLSearchParams({where: 'gnis_name IS NOT NULL', outFields: 'gnis_name', returnGeometry: 'false', distance: '500', units: 'esriSRUnit_Meter',
        geometry: f.lng + ',' + f.lat, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', f: 'json'});
      fetch(NHD_FLOW + '?' + q).then(r => r.json()).then(j => {
        f.creek = [...new Set((j.features || []).map(x => x.attributes.gnis_name))].slice(0, 2).join(' / ');
        if (f.creek) f.mark.setPopupContent(scanPopup(f));
      }).catch(() => { f.asked = false; });
    });
  }
  let scanShown = [], scanListed = [];
  const scanCb = $('#lyr-scan'), scanMi = $('#scanMi'), scanPer = $('#scanPer'), scan4 = $('#scan4wd');
  function applyScan() {
    const mi = +scanMi.value, per = scanPer.checked, four = scan4.checked;
    $('#scanMiLabel').textContent = mi;
    store.set('scan', {on: scanCb.checked, mi, per, four});
    scan.clearLayers();
    scanShown = scanData.filter(f => (four ? Math.min(f.dr, f.d4) : f.dr) <= mi && (!per || f.per)).sort((a, b) => a.dr - b.dr);
    for (const f of scanShown) f.mark.addTo(scan);
    if (scanCb.checked) scan.addTo(map); else map.removeLayer(scan);
    setStatus('scan', scanData.length ? 'ok' : 'err');
    listScan();
  }
  let scanMatch = [];
  function listScan() { // the list follows the map view unless that box is unticked
    if (scanMatch !== scanShown) scanMatch = scanShown;
    const inView = $('#scanView').checked, b = map.getBounds();
    const rows = inView ? scanMatch.filter(f => b.contains([f.lat, f.lng])) : scanMatch;
    scanListed = rows;
    $('#scanCount').textContent = inView ? `(${rows.length} in view, ${scanMatch.length} match)` : `(${scanMatch.length} of ${scanData.length})`;
    $('#scanList').innerHTML = rows.slice(0, 400).map((f, i) => `<li><a href="#map" data-i="${i}">${esc(scanTitle(f))}</a><small>${esc(AGENCY[f.ag] || 'Public')} · road ${miles(f.dr)}${f.per ? ' · year-round' : ''}</small></li>`).join('') +
      (rows.length > 400 ? `<li><small>Showing the nearest-to-road 400 of ${rows.length}. Zoom in to see the rest.</small></li>` : '');
  }
  { const s = store.get('scan', {on: false, mi: 1, per: false, four: false});
    scanCb.checked = !!s.on; scanMi.value = s.mi || 1; scanPer.checked = !!s.per; scan4.checked = !!s.four; $('#scanMade').textContent = SCAN.made || 'an earlier date';
    $('#scanView').checked = store.get('scanView', true); }
  $('#scanView').addEventListener('change', () => { store.set('scanView', $('#scanView').checked); listScan(); });
  map.on('moveend', () => { if ($('#scanBox').open || scanCb.checked) listScan(); });
  for (const el of [scanCb, scanPer, scan4]) el.addEventListener('change', applyScan);
  scanMi.addEventListener('input', applyScan);
  applyScan();
  $('#scanList').addEventListener('click', e => {
    const a = e.target.closest('[data-i]'); if (!a) return; e.preventDefault();
    const f = scanListed[+a.dataset.i]; if (!f) return;
    if (!scanCb.checked) { scanCb.checked = true; applyScan(); }
    map.setView([f.lat, f.lng], Math.max(map.getZoom(), 14)); f.mark.openPopup();
  });

  /* quiet water: flat stretches of small creeks near a road on public land, see quiet.js */
  const quiet = L.layerGroup();
  const QUIET = window.QUIET || {made: '', rows: []};
  const KIND = ['Seasonal creek', 'Year-round creek', 'Through a pond or wetland'];
  const quietData = QUIET.rows.map(r => {
    const paths = r[0].map(flat => { const out = []; let la = 0, ln = 0; for (let i = 0; i < flat.length; i += 2) { la += flat[i]; ln += flat[i + 1]; out.push([la / 1e5, ln / 1e5]); } return out; });
    return {paths, sl: r[1], kind: r[2], dr: r[3] == null ? 99 : r[3], d4: r[4] == null ? 99 : r[4], ag: r[5], name: r[6] || '', ft: r[7], spring: !!r[8], km: r[9]};
  });
  const quietPopup = f => `<b>${esc(f.name || 'Unnamed creek')}</b>${KIND[f.kind]} · slope about ${f.sl < 0.1 ? 'under 0.1' : f.sl.toFixed(1)}% (${Math.round(f.sl * 52.8)} ft per mile)<br>` +
    `${esc(AGENCY[f.ag] || 'Public')} land${f.ft ? ' · about ' + Math.round(f.ft).toLocaleString() + ' ft' : ''}${f.km ? ' · stretch ' + (f.km * 0.6214).toFixed(f.km < 1.6 ? 2 : 1) + ' mi long' : ''}<br>` +
    `Nearest road ${miles(f.dr)}${f.d4 < f.dr ? ', 4WD road ' + miles(f.d4) : ''}${f.spring ? '<br><b>A spring-search spring is on or beside it.</b>' : ''}`;
  for (const f of quietData) {
    const flat = f.sl < 0.5;
    f.line = L.polyline(f.paths, {color: flat ? '#a0005a' : '#e0408f', weight: flat ? 5 : 3.5, opacity: .9, dashArray: f.kind === 0 ? '6 5' : null, bubblingMouseEvents: false, pmIgnore: true})
      .bindTooltip(f.name || 'Unnamed creek', {sticky: true}).bindPopup(() => quietPopup(f));
  }
  const quietCb = $('#lyr-quiet'), quietSl = $('#quietSl'), quietMi = $('#quietMi'), quietPer = $('#quietPer'), quiet4 = $('#quiet4wd'), quietSp = $('#quietSpring');
  function applyQuiet() {
    const sl = +quietSl.value, mi = +quietMi.value, per = quietPer.checked, four = quiet4.checked, sp = quietSp.checked;
    $('#quietSlLabel').textContent = sl; $('#quietMiLabel').textContent = mi;
    store.set('quiet', {on: quietCb.checked, sl, mi, per, four, sp});
    quiet.clearLayers();
    let n = 0;
    for (const f of quietData) if (f.sl < sl && (four ? Math.min(f.dr, f.d4) : f.dr) <= mi && (!per || f.kind > 0) && (!sp || f.spring)) { f.line.addTo(quiet); n++; }
    if (quietCb.checked) quiet.addTo(map); else map.removeLayer(quiet);
    setStatus('quiet', quietData.length ? 'ok' : 'err');
    $('#quietCount').textContent = `${n.toLocaleString()} of ${quietData.length.toLocaleString()} stretches match.`;
  }
  { const s = store.get('quiet', {on: false, sl: 1, mi: 1, per: false, four: false, sp: false});
    quietCb.checked = !!s.on; quietSl.value = s.sl || 1; quietMi.value = s.mi || 1; quietPer.checked = !!s.per; quiet4.checked = !!s.four; quietSp.checked = !!s.sp;
    $('#quietMade').textContent = QUIET.made || 'an earlier date'; }
  for (const el of [quietCb, quietPer, quiet4, quietSp]) el.addEventListener('change', applyQuiet);
  for (const el of [quietSl, quietMi]) el.addEventListener('input', applyQuiet);
  applyQuiet();

  /* roads: Forest Service roads by maintenance level, plus USGS highways, byway, county and 4WD roads; loaded live for the view */
  const roads = L.layerGroup();
  const FS_ROADS = 'https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RoadBasic_01/MapServer/';
  const TNM_ROADS = 'https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/';
  const ROAD_MIN_ZOOM = 10;
  const roadsCb = $('#lyr-roads');
  let roadsReq = 0;
  const cap = t => String(t || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  function fsStyle(a, closed) {
    const lvl = parseInt(a.oper_maint_level, 10);
    if (closed || lvl === 1) return {kind: 'Closed to vehicles (maintenance level 1 or closed to motorized use)', style: {color: '#8a8a8a', weight: 2.5, dashArray: '5 4'}};
    if (lvl === 2) return {kind: 'High-clearance vehicles only (maintenance level 2)', style: {color: '#e8a200', weight: 3}};
    if (lvl >= 3) return {kind: 'Suitable for passenger cars (maintenance level ' + lvl + ')', style: {color: '#1f9d3a', weight: 3.5}};
    return {kind: 'Rating not recorded', style: {color: '#8a8a8a', weight: 2}};
  }
  function tnmStyle(a, layer) {
    const name = a.name || '', code = a.mtfcc_code || '';
    if (layer === 35 || code === 'S1500') return {kind: '4WD road (USGS)', style: {color: '#e8a200', weight: 2.5, dashArray: '6 4'}};
    if (code === 'S1740' || code === 'S1730' || code === 'S1780') return {kind: 'Private or service road (USGS code ' + code + '): public access not certain', style: {color: '#8b5cf6', weight: 2.5, dashArray: '6 4'}};
    if (layer <= 31 || /byway|hwy|highway/i.test(name)) return {kind: /byway/i.test(name) ? 'Scenic byway' : 'Highway', style: {color: '#4a2c12', weight: 5}};
    return {kind: 'County or local road', style: {color: '#b07a45', weight: 3.5}};
  }
  function queryRoads(url, bbox, fields, off, zoom) {
    if (zoom == null) zoom = map.getZoom();
    const q = new URLSearchParams({where: '1=1', geometry: bbox, geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      outFields: fields, returnGeometry: 'true', outSR: '4326', geometryPrecision: '5', maxAllowableOffset: String(Math.max(0.00005, 0.6 / Math.pow(2, zoom))), resultOffset: String(off || 0), resultRecordCount: '2000', f: 'json'});
    return fetch(url + '/query?' + q).then(r => r.json()).then(j => {
      if (j.error) throw new Error(j.error.message);
      const feats = j.features || [];
      return j.exceededTransferLimit && (off || 0) < 6000 ? queryRoads(url, bbox, fields, (off || 0) + 2000, zoom).then(more => feats.concat(more)) : feats;
    });
  }
  function fetchRoads(bbox, zoom) { // -> {pieces: [{paths, look, title, extra}], failed, total}
    const fsFields = 'id,name,oper_maint_level,surface_type,route_status';
    const jobs = [
      ...[29, 30, 31, 32, 35].map(l => queryRoads(TNM_ROADS + l, bbox, 'name,mtfcc_code,federal_lands_route,state_route', 0, zoom).then(fs => ({src: 'tnm', l, fs}))),
      queryRoads(FS_ROADS + '0', bbox, fsFields, 0, zoom).then(fs => ({src: 'fs', fs})),
      queryRoads(FS_ROADS + '1', bbox, fsFields, 0, zoom).then(fs => ({src: 'fsClosed', fs}))
    ];
    return Promise.allSettled(jobs).then(rs => {
      let failed = 0; const pieces = [];
      const ok = rs.filter(r => r.status === 'fulfilled' || (failed++, false)).map(r => r.value);
      for (const r of ok.filter(r => r.src === 'tnm')) for (const f of r.fs) {
        const a = f.attributes;
        pieces.push({paths: (f.geometry && f.geometry.paths) || [], look: tnmStyle(a, r.l), title: a.name || (a.federal_lands_route ? 'Forest road ' + a.federal_lands_route : 'Unnamed road'), extra: 'USGS road map'});
      }
      for (const r of ok.filter(r => r.src !== 'tnm')) for (const f of r.fs) {
        const a = f.attributes, surf = a.surface_type ? cap(String(a.surface_type).replace(/^\w+ - /, '')) : '';
        pieces.push({paths: (f.geometry && f.geometry.paths) || [], look: fsStyle(a, r.src === 'fsClosed'), title: 'Forest road ' + (a.id || '?') + (a.name ? ': ' + cap(a.name) : ''), extra: (surf ? 'Surface: ' + esc(surf) + '<br>' : '') + 'Forest Service road records'});
      }
      return {pieces, failed, total: rs.length};
    });
  }
  function drawRoad(f, look, popup) {
    for (const path of (f.geometry && f.geometry.paths) || []) {
      L.polyline(path.map(c => [c[1], c[0]]), {...look.style, opacity: .9, bubblingMouseEvents: false, pmIgnore: true})
        .bindTooltip(popup.title, {sticky: true}).bindPopup(`<b>${esc(popup.title)}</b>${esc(look.kind)}${popup.extra ? '<br>' + popup.extra : ''}`).addTo(roads);
    }
  }
  function loadRoads() {
    if (!roadsCb.checked) return;
    if (map.getZoom() < ROAD_MIN_ZOOM) { roads.clearLayers(); setStatus('roads', ''); $('#roadsMsg').textContent = 'Zoom in closer to load roads.'; return; }
    const b = map.getBounds().pad(0.15), bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map(v => v.toFixed(4)).join(',');
    const id = ++roadsReq;
    setStatus('roads', 'load'); $('#roadsMsg').textContent = 'Loading roads…';
    fetchRoads(bbox).then(({pieces, failed, total}) => {
      if (id !== roadsReq) return;
      roads.clearLayers();
      for (const pc of pieces) drawRoad({geometry: {paths: pc.paths}}, pc.look, {title: pc.title, extra: pc.extra});
      setStatus('roads', failed === total ? 'err' : 'ok');
      $('#roadsMsg').textContent = failed === total ? 'The road services did not answer. Try again in a moment.'
        : `${pieces.length.toLocaleString()} road pieces in this view.${failed ? ' Some road sources did not load.' : ''}`;
    });
  }
  function applyRoads() {
    store.set('roadsOn', roadsCb.checked);
    if (roadsCb.checked) { roads.addTo(map); loadRoads(); } else { map.removeLayer(roads); roads.clearLayers(); $('#roadsMsg').textContent = ''; setStatus('roads', ''); }
  }
  roadsCb.checked = store.get('roadsOn', false);
  roadsCb.addEventListener('change', applyRoads);
  map.on('moveend', () => { if (roadsCb.checked) loadRoads(); });
  applyRoads();

  /* 3D view: MapLibre GL draped over free AWS terrain tiles, opened at the same spot as the 2D map */
  let map3d = null, base3d = store.get('base3d', 'sat');
  const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';
  function loadML() {
    if (window.maplibregl) return Promise.resolve();
    return new Promise((res, rej) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ML + '.css'; document.head.appendChild(l);
      const sc = document.createElement('script'); sc.src = ML + '.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
  }
  function overlay3d() {
    const feats = [];
    quiet.eachLayer(l => {
      const ll = l.getLatLngs(), lines = ll.length && ll[0].lat === undefined ? ll : [ll];
      for (const line of lines) feats.push({type: 'Feature', properties: {k: 'quiet'}, geometry: {type: 'LineString', coordinates: line.map(p => [p.lng, p.lat])}});
    });
    const showOthers = map.hasLayer(cands);
    for (const c of CANDS) if (c.short || showOthers) feats.push({type: 'Feature', properties: {k: c.short ? 'short' : 'cand', name: c.name}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}});
    for (const p of store.get('pins', [])) feats.push({type: 'Feature', properties: {k: 'pin', name: p.name}, geometry: {type: 'Point', coordinates: [p.lng, p.lat]}});
    return {type: 'FeatureCollection', features: feats};
  }
  function sync3dBase() {
    document.querySelectorAll('[data-b3]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.b3 === base3d)));
    if (!map3d || !map3d.getLayer('sat')) return;
    map3d.setLayoutProperty('sat', 'visibility', base3d === 'sat' ? 'visible' : 'none');
    map3d.setLayoutProperty('topo', 'visibility', base3d === 'topo' ? 'visible' : 'none');
  }
  let roads3dReq = 0;
  function load3dRoads() {
    sync3dRoadsBtn();
    if (!map3d || !map3d.getSource('roads')) return;
    const src = map3d.getSource('roads'), empty = {type: 'FeatureCollection', features: []};
    const z = map3d.getZoom() + 1; // same scale as the 2D map's zoom
    if (!roadsCb.checked) { src.setData(empty); return; }
    if (z < ROAD_MIN_ZOOM) { src.setData(empty); $('#map3dMsg').textContent = 'Zoom in closer to load roads.'; return; }
    const c = map3d.getCenter(), b = map3d.getBounds(), dy = 0.25, dx = 0.35;
    const bbox = [Math.max(b.getWest(), c.lng - dx), Math.max(b.getSouth(), c.lat - dy), Math.min(b.getEast(), c.lng + dx), Math.min(b.getNorth(), c.lat + dy)].map(v => v.toFixed(4)).join(',');
    const id = ++roads3dReq;
    $('#map3dMsg').textContent = 'Loading roads…';
    fetchRoads(bbox, z).then(({pieces, failed, total}) => {
      if (id !== roads3dReq || !map3d) return;
      const feats = [];
      for (const pc of pieces) for (const path of pc.paths) feats.push({type: 'Feature', geometry: {type: 'LineString', coordinates: path},
        properties: {color: pc.look.style.color, width: pc.look.style.weight, dashed: pc.look.style.dashArray ? 1 : 0, title: pc.title, kind: pc.look.kind}});
      src.setData({type: 'FeatureCollection', features: feats});
      $('#map3dMsg').textContent = failed === total ? 'The road services did not answer.' : failed ? 'Some road sources did not load.' : '';
    });
  }
  function sync3dRoadsBtn() { const b = $('#roads3d'); if (b) b.setAttribute('aria-pressed', String(roadsCb.checked)); }
  async function open3d() {
    const box = $('#map3d'), msg = $('#map3dMsg');
    box.hidden = false; msg.textContent = 'Loading 3D…';
    try { await loadML(); } catch { msg.textContent = 'The 3D viewer did not load. Check the connection and try again.'; return; }
    const c = map.getCenter(), z = Math.max(map.getZoom() - 1, 3);
    if (map3d) {
      map3d.resize(); map3d.jumpTo({center: [c.lng, c.lat], zoom: z});
      map3d.getSource('over').setData(overlay3d()); msg.textContent = ''; load3dRoads(); return;
    }
    map3d = new maplibregl.Map({
      container: 'map3dCanvas', center: [c.lng, c.lat], zoom: z, pitch: 60, bearing: 0, maxPitch: 85, attributionControl: {compact: true},
      style: {
        version: 8,
        sources: {
          sat: {type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: 'Esri, Maxar, Earthstar Geographics'},
          topo: {type: 'raster', tiles: ['https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 16, attribution: 'USGS The National Map'},
          dem: {type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 15, attribution: 'Terrain Tiles on AWS'},
          over: {type: 'geojson', data: overlay3d()},
          roads: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}
        },
        layers: [
          {id: 'bg', type: 'background', paint: {'background-color': '#dfe8dc'}},
          {id: 'sat', type: 'raster', source: 'sat', layout: {visibility: base3d === 'sat' ? 'visible' : 'none'}},
          {id: 'topo', type: 'raster', source: 'topo', layout: {visibility: base3d === 'topo' ? 'visible' : 'none'}},
          {id: 'roads-solid', type: 'line', source: 'roads', filter: ['==', ['get', 'dashed'], 0], layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': ['get', 'color'], 'line-width': ['get', 'width']}},
          {id: 'roads-dash', type: 'line', source: 'roads', filter: ['==', ['get', 'dashed'], 1], paint: {'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-dasharray': [2, 1.5]}},
          {id: 'quiet', type: 'line', source: 'over', filter: ['==', ['get', 'k'], 'quiet'], paint: {'line-color': '#ff4fa3', 'line-width': 3.5}},
          {id: 'pts', type: 'circle', source: 'over', filter: ['!=', ['get', 'k'], 'quiet'],
            paint: {'circle-radius': ['match', ['get', 'k'], 'short', 8, 6], 'circle-color': ['match', ['get', 'k'], 'short', '#ffd21f', 'pin', '#2f5d3a', '#ff6a13'], 'circle-stroke-color': '#111', 'circle-stroke-width': 2}}
        ],
        terrain: {source: 'dem', exaggeration: 1.3}
      }
    });
    map3d.addControl(new maplibregl.NavigationControl({visualizePitch: true}), 'top-right');
    map3d.addControl(new maplibregl.ScaleControl({unit: 'imperial'}), 'bottom-left');
    map3d.on('click', 'pts', e => { const f = e.features[0]; new maplibregl.Popup({offset: 8}).setLngLat(e.lngLat).setText(f.properties.name || '').addTo(map3d); });
    map3d.on('mouseenter', 'pts', () => { map3d.getCanvas().style.cursor = 'pointer'; });
    map3d.on('mouseleave', 'pts', () => { map3d.getCanvas().style.cursor = ''; });
    map3d.on('load', () => { msg.textContent = ''; load3dRoads(); });
    map3d.on('moveend', load3dRoads);
    for (const lid of ['roads-solid', 'roads-dash']) {
      map3d.on('click', lid, e => { const p = e.features[0].properties; new maplibregl.Popup({offset: 6}).setLngLat(e.lngLat).setHTML(`<b>${esc(p.title)}</b><br>${esc(p.kind)}`).addTo(map3d); });
      map3d.on('mouseenter', lid, () => { map3d.getCanvas().style.cursor = 'pointer'; });
      map3d.on('mouseleave', lid, () => { map3d.getCanvas().style.cursor = ''; });
    }
    map3d.on('error', () => { if (msg.textContent === 'Loading 3D…') msg.textContent = 'Some map tiles did not load.'; });
  }
  function close3d() {
    if ($('#map3d').hidden) return;
    if (map3d) { const c = map3d.getCenter(); map.setView([c.lat, c.lng], Math.min(18, Math.round(map3d.getZoom() + 1))); }
    $('#map3d').hidden = true;
  }
  $('#open3d').addEventListener('click', open3d);
  $('#close3d').addEventListener('click', close3d);
  $('#roads3d').addEventListener('click', () => { roadsCb.checked = !roadsCb.checked; applyRoads(); load3dRoads(); });
  document.querySelectorAll('[data-b3]').forEach(b => b.addEventListener('click', () => { base3d = b.dataset.b3; store.set('base3d', base3d); sync3dBase(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close3d(); });
  sync3dBase();

  const found = L.layerGroup().addTo(map);
  let foundList = [];
  $('#nameFind').addEventListener('submit', e => {
    e.preventDefault();
    const term = $('#nameQ').value.trim().replace(/[%_]/g, ''); if (term.length < 3) return;
    const b = map.getBounds(), bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map(v => v.toFixed(4)).join(',');
    const where = `UPPER(gaz_name) LIKE '%${term.toUpperCase().replace(/'/g, "''")}%'`;
    $('#nameMsg').textContent = 'Searching…'; $('#nameList').innerHTML = ''; found.clearLayers();
    Promise.allSettled([3, 5, 6, 7, 10, 12, 13, 14].map(l => gnis(l, where, bbox, 200))).then(rs => {
      const seen = new Set(); foundList = [];
      for (const r of rs) if (r.status === 'fulfilled') for (const f of r.value) if (!seen.has(f.id)) { seen.add(f.id); foundList.push(f); }
      foundList.sort((a, b) => a.name.localeCompare(b.name));
      const failed = rs.filter(r => r.status === 'rejected').length;
      $('#nameMsg').textContent = failed === rs.length ? 'The USGS names service did not answer. Try again in a moment.'
        : foundList.length ? `${foundList.length} name${foundList.length > 1 ? 's' : ''} containing “${term}” in this view.${failed ? ' Some categories did not load.' : ''}`
        : `Nothing named “${term}” in this view. Zoom out and try again to look wider.`;
      $('#nameList').innerHTML = foundList.map(nameRow).join('');
      foundList.forEach(f => { f.mark = L.circleMarker([f.lat, f.lng], {radius: 7, color: '#111', weight: 2, fillColor: '#ff5ca8', fillOpacity: .95, pmIgnore: true}).bindTooltip(f.name, {direction: 'top', offset: [0, -6]}).bindPopup(placePopup(f)).addTo(found); });
    });
  });
  $('#nameList').addEventListener('click', e => {
    const a = e.target.closest('[data-i]'); if (!a) return; e.preventDefault();
    const f = foundList[+a.dataset.i]; if (!f) return;
    map.setView([f.lat, f.lng], Math.max(map.getZoom(), 12)); f.mark.openPopup();
  });

  /* known Fenn search spots, with optional 75-mile rings (reference only) */
  const fennSpots = L.layerGroup(), rings = L.layerGroup();
  for (const s of FENN) {
    L.circle([s.lat, s.lng], {radius: 75 * MILE, pane: 'areas', color: '#1565c0', weight: 1, dashArray: '5 5', fill: false, interactive: false}).addTo(rings);
    L.circleMarker([s.lat, s.lng], {radius: 5, color: '#fff', weight: 2, fillColor: '#1565c0', fillOpacity: 1})
      .bindPopup(`<b>${esc(s.name)}</b>Known Fenn search spot (approx.). ${esc(s.note)}`).addTo(fennSpots);
  }

  /* candidate spots: the shortlist is drawn larger with its name showing; the rest sit behind their own toggle */
  const shortlist = L.layerGroup(), cands = L.layerGroup();
  for (const s of CANDS) {
    const m = L.circleMarker([s.lat, s.lng], s.short
        ? {radius: 10, color: '#1b1b1b', weight: 3, fillColor: '#ffd21f', fillOpacity: 1}
        : {radius: 7, color: '#fff', weight: 2, fillColor: '#ff6a13', fillOpacity: 1})
      .bindPopup(`<b>${esc(s.name)}</b>${s.short ? '<i>Shortlist.</i> ' : ''}${esc(s.note)}<br><span class="mono">${s.lat.toFixed(4)}, ${s.lng.toFixed(4)} (approx.)</span>`)
      .bindTooltip(s.name, {permanent: !!s.short, direction: 'top', offset: [0, s.short ? -10 : -6], className: s.short ? 'short-label' : ''});
    m.addTo(s.short ? shortlist : cands);
  }

  /* personal labels from his book map */
  const mapLabels = L.layerGroup();
  for (const s of (window.MAP_LABELS || [])) {
    L.circleMarker([s.lat, s.lng], {radius: 7, color: '#fff', weight: 2, fillColor: '#7b1fa2', fillOpacity: 1})
      .bindPopup(`<b>${esc(s.name)}</b>Labeled on Justin's map. ${esc(s.why)}`)
      .bindTooltip(s.name.split(',')[0], {permanent: true, direction: 'right', offset: [8, 0], className: 'spot-label'}).addTo(mapLabels);
  }

  /* my pins */
  const pinsLayer = L.layerGroup();
  let pins = store.get('pins', []);
  function drawPins() {
    pinsLayer.clearLayers();
    pins.forEach((p, i) => {
      const m = L.marker([p.lat, p.lng], {draggable: true, icon: L.divIcon({className: '', html: '<div style="width:16px;height:16px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#2f5d3a;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>', iconSize: [16, 16], iconAnchor: [8, 16]})});
      m.bindPopup(`<b>${esc(p.name)}</b>${esc(p.note)}<br><span class="mono">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span>`);
      m.on('dragend', () => { const ll = m.getLatLng(); pins[i].lat = ll.lat; pins[i].lng = ll.lng; savePins(); });
      m.addTo(pinsLayer);
    });
    $('#pinList').innerHTML = pins.map((p, i) => `<li><div><a href="#map" data-go="${i}">${esc(p.name)}</a><small>${esc(p.note)}</small></div><button type="button" data-del="${i}" aria-label="Delete ${esc(p.name)}">Delete</button></li>`).join('');
    $('#pinEmpty').hidden = pins.length > 0;
  }
  function savePins() { store.set('pins', pins); drawPins(); }
  $('#pinList').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'), d = e.target.closest('[data-del]');
    if (g) { e.preventDefault(); const p = pins[+g.dataset.go]; map.setView([p.lat, p.lng], Math.max(map.getZoom(), 13)); }
    if (d) { const i = +d.dataset.del; if (d.dataset.confirm) { pins.splice(i, 1); savePins(); } else { d.dataset.confirm = '1'; d.textContent = 'Tap again'; } }
  });
  $('#pinExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({pins, drawings: store.get('drawings', [])}, null, 2)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'field-map-export.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('#pinImport').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => {
      const data = JSON.parse(t), inPins = Array.isArray(data) ? data : data.pins || [];
      if (!Array.isArray(inPins)) throw 0;
      pins = pins.concat(inPins.filter(p => isFinite(p.lat) && isFinite(p.lng)).map(p => ({name: String(p.name || 'Pin'), note: String(p.note || ''), lat: +p.lat, lng: +p.lng}))); savePins();
      if (!Array.isArray(data) && Array.isArray(data.drawings)) importDrawings(data.drawings);
    }).catch(() => { $('#toolHint').textContent = 'That file isn’t a Field Map export.'; });
    e.target.value = '';
  });

  /* toggles */
  const toggles = [['#lyr-land', land], ['#lyr-elev', elev], ['#lyr-states', states], ['#lyr-nps', nps], ['#lyr-fenn', fennSpots], ['#lyr-rings75', rings], ['#lyr-short', shortlist], ['#lyr-others', cands], ['#lyr-maplabels', mapLabels], ['#lyr-pins', pinsLayer]];
  const saved = store.get('layers', {});
  for (const [sel, lyr] of toggles) {
    const cb = $(sel); if (sel in saved) cb.checked = saved[sel];
    const apply = () => { if (cb.checked) { lyr.addTo(map); if (lyr === nps) loadNps(); } else map.removeLayer(lyr); };
    cb.addEventListener('change', () => { saved[sel] = cb.checked; store.set('layers', saved); apply(); });
    apply();
  }
  drawPins();

  /* drawings (Geoman): saved in this browser, labeled with their measurements */
  const DRAW = {color: '#c2185b', weight: 3};
  const drawn = new Set();
  if (map.pm) map.pm.setGlobalOptions({pathOptions: DRAW, templineStyle: DRAW, hintlineStyle: {...DRAW, dashArray: '5 5'}});
  function describe(l) {
    if (l instanceof L.Circle) return `Radius ${fmtDist(l.getRadius())}`;
    if (l instanceof L.Polygon) { const r = l.getLatLngs()[0]; return `${(geodesicArea(r) / 4046.856).toLocaleString(undefined, {maximumFractionDigits: 1})} acres · around ${fmtDist(pathLength([...r, r[0]]))}`; }
    if (l instanceof L.Polyline) { const p = l.getLatLngs(); return fmtDist(pathLength(p)) + (p.length === 2 ? ` · ${bearing(p[0], p[1]).toFixed(1)}°` : ''); }
    return null;
  }
  /* per-shape details: name, color, hidden. The list in the side panel edits these. */
  const COLORS = ['#c2185b', '#1565c0', '#2e7d32', '#ef6c00', '#6a1b9a', '#111111'];
  let shapeSeq = 0, selShape = null, shapeMode = null;
  const kind = l => l instanceof L.Circle ? 'Circle' : l instanceof L.Polygon ? 'Area' : l instanceof L.Polyline ? 'Line' : (l instanceof L.Marker && l.options.textMarker) ? 'Note' : 'Marker';
  const FILL = 0.2, clamp01 = (v, d) => { v = +v; return v >= 0 && v <= 1 ? v : d; };
  function meta(l) { if (!l._fm) l._fm = {id: ++shapeSeq, name: '', color: DRAW.color, hidden: false}; const m = l._fm; if (m.op == null) m.op = 1; if (m.fop == null) m.fop = FILL; return m; }
  function shapeName(l) {
    const m = meta(l); if (m.name) return m.name;
    if (kind(l) === 'Note') { const t = l.pm && l.pm.getText ? l.pm.getText() : l.options.text; if (t) return t; }
    return `${kind(l)} ${m.id}`;
  }
  function label(l) {
    const d = describe(l); if (!d) return;
    const t = (meta(l).name ? meta(l).name + ' · ' : '') + d;
    if (l.getTooltip()) l.setTooltipContent(t); else l.bindTooltip(t, {permanent: true, direction: 'center', className: 'measure-label'});
  }
  function restyle(l) {
    const m = meta(l);
    if (l.setStyle) l.setStyle({color: m.color, weight: l === selShape ? 5 : DRAW.weight, opacity: m.op, fillOpacity: m.fop});
    else if (l.setOpacity) l.setOpacity(m.op);
    const tt = l.getTooltip && l.getTooltip(); if (tt && tt.setOpacity) tt.setOpacity(Math.max(m.op, 0.35));
  }
  function saveDrawings() {
    const out = [];
    drawn.forEach(l => {
      const m = meta(l), x = {i: m.id};
      if (m.name) x.n = m.name;
      if (m.color !== DRAW.color) x.col = m.color;
      if (m.hidden) x.h = 1;
      if (m.op !== 1) x.o = +m.op.toFixed(2);
      if (m.fop !== FILL) x.fo = +m.fop.toFixed(2);
      if (l instanceof L.Circle) { const c = l.getLatLng(); out.push({t: 'circle', c: [c.lat, c.lng], r: l.getRadius(), ...x}); }
      else if (l instanceof L.Polygon) out.push({t: 'poly', p: l.getLatLngs()[0].map(q => [q.lat, q.lng]), ...x});
      else if (l instanceof L.Polyline) out.push({t: 'line', p: l.getLatLngs().map(q => [q.lat, q.lng]), ...x});
      else if (l instanceof L.Marker && l.options.textMarker) { const c = l.getLatLng(); out.push({t: 'text', c: [c.lat, c.lng], text: l.pm && l.pm.getText ? l.pm.getText() : l.options.text || '', ...x}); }
      else if (l instanceof L.Marker) { const c = l.getLatLng(); out.push({t: 'marker', c: [c.lat, c.lng], ...x}); }
    });
    store.set('drawings', out);
    renderShapes();
  }
  function attach(l) {
    drawn.add(l); meta(l); restyle(l); label(l);
    l.on('pm:edit pm:dragend pm:textchange pm:rotateend', () => { label(l); saveDrawings(); });
  }
  function makeDrawing(d) {
    const col = COLORS.includes(d.col) ? d.col : DRAW.color;
    const o = {...DRAW, color: col, pmIgnore: false};
    let l = null;
    if (d.t === 'circle') l = L.circle(d.c, {...o, radius: +d.r});
    else if (d.t === 'poly') l = L.polygon(d.p, o);
    else if (d.t === 'line') l = L.polyline(d.p, o);
    else if (d.t === 'text') l = L.marker(d.c, {pmIgnore: false, textMarker: true, text: String(d.text || '')});
    else if (d.t === 'marker') l = L.marker(d.c, {pmIgnore: false});
    if (l) { const id = Number.isInteger(d.i) && d.i > 0 ? d.i : ++shapeSeq; shapeSeq = Math.max(shapeSeq, id); l._fm = {id, name: String(d.n || '').slice(0, 60), color: col, hidden: !!d.h, op: clamp01(d.o == null ? 1 : d.o, 1), fop: clamp01(d.fo == null ? FILL : d.fo, FILL)}; }
    return l;
  }
  function addDrawing(d) { const l = makeDrawing(d); if (!l) return; if (!l._fm.hidden) l.addTo(map); attach(l); }
  function importDrawings(list) { for (const d of list) addDrawing({...d, i: undefined}); saveDrawings(); }
  for (const d of store.get('drawings', [])) addDrawing(d);
  map.on('pm:create', e => { e.layer.options.pmIgnore = false; if (L.PM.reInitLayer) L.PM.reInitLayer(e.layer); attach(e.layer); saveDrawings(); });
  map.on('pm:remove', e => { if (selShape === e.layer) { selShape = null; shapeMode = null; } drawn.delete(e.layer); saveDrawings(); });
  $('#clearDraw').onclick = e => {
    const b = e.currentTarget;
    if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Tap again to delete all'; setTimeout(() => { delete b.dataset.confirm; b.textContent = 'Delete all drawings'; }, 4000); return; }
    drawn.forEach(l => l.remove()); drawn.clear(); selShape = null; shapeMode = null; saveDrawings(); delete b.dataset.confirm; b.textContent = 'Delete all drawings';
  };

  /* shapes list in the side panel */
  const byId = id => { let hit = null; drawn.forEach(l => { if (meta(l).id === id) hit = l; }); return hit; };
  function stopShapeMode() {
    if (selShape && selShape.pm) { try { selShape.pm.disable(); } catch {} try { if (selShape.pm.disableLayerDrag) selShape.pm.disableLayerDrag(); } catch {} }
    shapeMode = null;
  }
  function selectShape(l) {
    stopShapeMode();
    const prev = selShape; selShape = l === prev ? null : l;
    if (prev) restyle(prev); if (selShape) restyle(selShape);
    renderShapes();
  }
  function zoomTo(l) {
    if (meta(l).hidden) return;
    if (l.getBounds) map.fitBounds(l.getBounds(), {padding: [40, 40], maxZoom: 15}); else map.setView(l.getLatLng(), Math.max(map.getZoom(), 13));
  }
  function renderShapes() {
    const ul = $('#shapeList'); if (!ul) return;
    const items = [...drawn].sort((a, b) => meta(a).id - meta(b).id);
    ul.innerHTML = items.map(l => {
      const m = meta(l), sel = l === selShape, nm = esc(shapeName(l)), d = describe(l);
      let edit = '';
      if (sel) {
        const circle = l instanceof L.Circle, c = circle ? l.getLatLng() : null, canEdit = !!l.pm && !m.hidden, fills = circle || l instanceof L.Polygon;
        edit = `<div class="shape-edit">
          <label>Name <input data-f="name" maxlength="60" value="${esc(m.name)}" placeholder="${esc(kind(l))} ${m.id}"></label>
          ${circle ? `<div class="row2"><label>Radius (mi) <input data-f="radius" type="number" min="0.01" step="any" inputmode="decimal" value="${+(l.getRadius() / MILE).toFixed(3)}"></label>
          <label>Center <input data-f="center" class="mono" value="${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}"></label></div>` : ''}
          ${l.setStyle ? `<div class="swatches" role="group" aria-label="Color">${COLORS.map(col => `<button type="button" data-col="${col}" style="background:${col}" aria-pressed="${col === m.color}" aria-label="Color ${col}"></button>`).join('')}</div>` : ''}
          <label class="fade">${fills ? 'Line' : 'Opacity'} <input data-f="op" type="range" min="0.05" max="1" step="0.05" value="${m.op}"><output>${Math.round(m.op * 100)}%</output></label>
          ${fills ? `<label class="fade">Fill <input data-f="fop" type="range" min="0" max="1" step="0.05" value="${m.fop}"><output>${Math.round(m.fop * 100)}%</output></label>` : ''}
          <div class="tools">
            <button type="button" class="tool ghost" data-act="zoom">Zoom to</button>
            ${canEdit ? `<button type="button" class="tool ghost" data-act="reshape" aria-pressed="${shapeMode === 'reshape'}">${kind(l) === 'Note' ? 'Edit text' : 'Reshape'}</button>
            <button type="button" class="tool ghost" data-act="move" aria-pressed="${shapeMode === 'move'}">Move</button>` : ''}
          </div>
          ${shapeMode === 'reshape' ? '<p class="hint">Drag the white handles on the map. Press Reshape again when done.</p>' : ''}
          ${shapeMode === 'move' ? '<p class="hint">Drag the shape on the map. Press Move again when done.</p>' : ''}
        </div>`;
      }
      return `<li class="${sel ? 'sel' : ''}${m.hidden ? ' off' : ''}" data-id="${m.id}">
        <div class="shape-row">
          <button type="button" class="shape-pick" data-act="select" aria-expanded="${sel}"><span class="dot" style="background:${l.setStyle ? m.color : 'var(--muted)'}"></span><span><b>${nm}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></button>
          <button type="button" data-act="toggle" aria-pressed="${m.hidden}">${m.hidden ? 'Show' : 'Hide'}</button>
          <button type="button" data-act="del" aria-label="Delete ${nm}">Delete</button>
        </div>${edit}</li>`;
    }).join('');
    $('#shapeEmpty').hidden = items.length > 0;
  }
  $('#shapeList').addEventListener('click', e => {
    const li = e.target.closest('li[data-id]'); if (!li) return;
    const l = byId(+li.dataset.id); if (!l) return;
    const colBtn = e.target.closest('[data-col]');
    if (colBtn) { meta(l).color = colBtn.dataset.col; restyle(l); saveDrawings(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'select') { const was = selShape === l; selectShape(l); if (!was) zoomTo(l); }
    else if (act === 'zoom') zoomTo(l);
    else if (act === 'toggle') {
      if (l === selShape) stopShapeMode();
      const m = meta(l); m.hidden = !m.hidden;
      if (m.hidden) l.remove(); else { l.addTo(map); restyle(l); label(l); }
      saveDrawings();
    }
    else if (act === 'del') {
      if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Tap again'; return; }
      if (l === selShape) { stopShapeMode(); selShape = null; }
      l.remove(); drawn.delete(l); saveDrawings();
    }
    else if (act === 'reshape' || act === 'move') {
      const want = shapeMode === act ? null : act;
      stopShapeMode(); setTool('inspect');
      if (want === 'reshape') { try { l.pm.enable({allowSelfIntersection: true}); shapeMode = want; } catch (err) { console.warn(err); } }
      if (want === 'move') { try { l.pm.enableLayerDrag(); shapeMode = want; } catch (err) { console.warn(err); } }
      renderShapes();
    }
  });
  $('#shapeList').addEventListener('change', e => {
    const li = e.target.closest('li[data-id]'), f = e.target.dataset.f; if (!li || !f) return;
    const l = byId(+li.dataset.id); if (!l) return;
    if (f === 'op' || f === 'fop') { saveDrawings(); return; }
    if (f === 'name') meta(l).name = e.target.value.trim().slice(0, 60);
    if (f === 'radius') { const mi = parseFloat(e.target.value); if (mi > 0) l.setRadius(mi * MILE); }
    if (f === 'center') { const c = parseCoords(e.target.value); if (c) l.setLatLng(c); }
    label(l); saveDrawings();
  });
  $('#shapeList').addEventListener('input', e => {
    const li = e.target.closest('li[data-id]'), f = e.target.dataset.f; if (!li || (f !== 'op' && f !== 'fop')) return;
    const l = byId(+li.dataset.id); if (!l) return;
    meta(l)[f] = clamp01(e.target.value, f === 'op' ? 1 : FILL); restyle(l);
    const out = e.target.parentElement.querySelector('output'); if (out) out.textContent = Math.round(meta(l)[f] * 100) + '%';
  });
  $('#shapeList').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.f) { e.preventDefault(); e.target.blur(); } });
  renderShapes();

  const pmBusy = () => !!(map.pm && (map.pm.globalDrawModeEnabled() || map.pm.globalEditModeEnabled() || map.pm.globalRemovalModeEnabled() || map.pm.globalDragModeEnabled()));

  /* tools: left rail + options bar */
  const TOOLS = {
    inspect: {name: 'Inspect', key: 'v', hint: 'Tap the map to read elevation. Drag to pan.'},
    measure: {name: 'Measure', key: 'm', hint: 'Tap points to measure. Each tap adds a leg.'},
    bearing: {name: 'Bearing line', key: 'b', hint: 'Tap the start point. Map bearings are from true north; a compass bearing of 20° is about 31–32° true in SW Montana.'},
    line: {name: 'Line', key: 'l', draw: 'Line', hint: 'Tap to add points; tap the last point again to finish.'},
    polygon: {name: 'Area', key: 'a', draw: 'Polygon', hint: 'Tap the corners; tap the first point to close the shape.'},
    rect: {name: 'Rectangle', key: 'r', draw: 'Rectangle', hint: 'Tap two opposite corners.'},
    circle: {name: 'Circle', key: 'c', draw: 'Circle', hint: 'Tap the center, then tap again at the edge.'},
    text: {name: 'Text note', key: 't', draw: 'Text', hint: 'Tap where the note goes, then type.'},
    radius: {name: 'Circle by radius', key: 'k', hint: 'Tap the center, type a radius in miles, press Enter.'},
    ring: {name: '1-mile ring', key: 'o', hint: 'Tap where you’d park to see everything within a mile.'},
    pin: {name: 'Pin', key: 'n', hint: 'Tap where the pin goes, or type coordinates.'},
    edit: {name: 'Edit shapes', key: 'e', mode: 'Edit', hint: 'Drag a shape’s points to reshape it. Labels update as you go.'},
    move: {name: 'Move shapes', key: 'g', mode: 'Drag', hint: 'Drag a shape to move it.'},
    erase: {name: 'Erase shapes', key: 'x', mode: 'Removal', hint: 'Tap a shape to delete it.'}
  };
  let tool = 'inspect';
  const mileRings = L.layerGroup().addTo(map), measures = L.layerGroup().addTo(map);
  let mPts = [], mLine = null, mMarks = [];
  function finishMeasure() { mPts = []; mLine = null; mMarks = []; $('#measureDone').hidden = true; $('#measureOut').textContent = 'Tap the first point.'; }
  function stopGeoman() {
    if (!map.pm) return;
    const safe = f => { try { f(); } catch (err) { console.warn(err); } };
    safe(() => map.pm.disableDraw());
    if (map.pm.globalEditModeEnabled()) safe(() => map.pm.disableGlobalEditMode());
    if (map.pm.globalDragModeEnabled()) safe(() => map.pm.disableGlobalDragMode());
    if (map.pm.globalRemovalModeEnabled()) safe(() => map.pm.disableGlobalRemovalMode());
  }
  function setTool(t) {
    const def = TOOLS[t]; if (!def) return;
    if (tool === 'measure' && t !== 'measure') finishMeasure();
    if (t !== 'inspect' && shapeMode) { stopShapeMode(); renderShapes(); }
    stopGeoman();
    tool = t;
    let hint = def.hint;
    if (def.draw || def.mode) {
      if (!map.pm) hint = 'The drawing tools didn’t load. Check your connection and reload.';
      else if (def.draw) map.pm.enableDraw(def.draw, {continueDrawing: true});
      else { try { map.pm['enableGlobal' + def.mode + 'Mode'](); } catch (err) { console.warn(err); hint = 'Couldn’t start that tool. Reload and try again.'; } }
    }
    document.querySelectorAll('#rail [data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
    document.querySelectorAll('#optbar [data-show]').forEach(g => { g.hidden = !g.dataset.show.split(' ').includes(t); });
    $('#optTitle').textContent = def.name; $('#toolHint').textContent = hint;
    map.getContainer().style.cursor = t === 'inspect' || def.mode ? '' : 'crosshair';
    if (t === 'measure') map.doubleClickZoom.disable(); else map.doubleClickZoom.enable();
  }
  $('#rail').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool === tool && tool !== 'inspect' ? 'inspect' : b.dataset.tool); });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]') || $('#view-map').hidden) return;
    if (e.key === 'Escape') { if (!$('#poemCard').hidden) { showPoem(false); return; } setTool('inspect'); return; }
    if (e.key.toLowerCase() === 'p') { e.preventDefault(); showPoem($('#poemCard').hidden); return; }
    if (e.key.toLowerCase() === 'h') { e.preventDefault(); showPanel($('#view-map').classList.contains('nopanel')); return; }
    const hit = Object.entries(TOOLS).find(([, d]) => d.key === e.key.toLowerCase());
    if (hit) { e.preventDefault(); setTool(hit[0]); }
  });
  map.on('pm:globaleditmodetoggled pm:globaldragmodetoggled pm:globalremovalmodetoggled', e => { if (!e.enabled && TOOLS[tool].mode) setTool('inspect'); });
  $('#measureDone').onclick = finishMeasure;
  $('#clearMeasure').onclick = () => { measures.clearLayers(); finishMeasure(); };
  $('#clearRings').onclick = () => mileRings.clearLayers();

  function addMeasurePoint(ll) {
    mPts.push(ll);
    mMarks.push(L.circleMarker(ll, {radius: 4, color: '#c2185b', weight: 2, fillColor: '#fff', fillOpacity: 1}).addTo(measures));
    if (!mLine) mLine = L.polyline(mPts, {color: '#c2185b', weight: 3, dashArray: '6 6'}).addTo(measures); else mLine.setLatLngs(mPts);
    const total = pathLength(mPts), n = mPts.length;
    let txt = `Total ${fmtDist(total)}`;
    if (n > 1) {
      const leg = map.distance(mPts[n - 2], mPts[n - 1]), brg = bearing(mPts[n - 2], mPts[n - 1]);
      txt += ` · last leg ${fmtDist(leg)} at ${brg.toFixed(1)}°`;
      if (n > 2) txt += ` · straight line start→end ${fmtDist(map.distance(mPts[0], mPts[n - 1]))}`;
      mMarks[n - 1].bindTooltip(fmtDist(total), {permanent: true, direction: 'right', offset: [6, 0], className: 'measure-label'});
    }
    $('#measureOut').textContent = n > 1 ? txt : 'Tap the next point.';
    $('#measureDone').hidden = n < 2;
  }

  function askRadius(ll) {
    const f = document.createElement('form'); f.className = 'radius-form';
    f.innerHTML = '<label>Radius <input type="number" min="0.01" step="any" inputmode="decimal" required> mi</label><button class="tool" type="submit">Place</button>';
    const inp = f.querySelector('input'); inp.value = store.get('radiusMi', 1);
    const pop = L.popup({closeButton: true, autoPan: true, minWidth: 220}).setLatLng(ll).setContent(f).openOn(map);
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const mi = parseFloat(inp.value); if (!(mi > 0)) { inp.focus(); return; }
      store.set('radiusMi', mi);
      const c = L.circle(ll, {...DRAW, radius: mi * MILE, pmIgnore: false}).addTo(map);
      attach(c); saveDrawings(); map.closePopup(pop);
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Escape') map.closePopup(pop); });
  }

  let pending = null;
  map.on('click', e => {
    const ll = e.latlng;
    if (pmBusy()) return;
    if (tool === 'measure') { addMeasurePoint(ll); return; }
    if (tool === 'bearing') {
      const deg = +$('#brgDeg').value, mi = +$('#brgDist').value;
      if (!isFinite(deg) || !(mi > 0)) { $('#toolHint').textContent = 'Enter a bearing (0–360) and a length in miles first.'; return; }
      const l = L.polyline([ll, destination(ll, deg, mi * MILE)], {...DRAW, pmIgnore: false}).addTo(map);
      attach(l); saveDrawings(); return;
    }
    if (tool === 'radius') { askRadius(ll); return; }
    if (tool === 'ring') {
      L.circle(ll, {radius: MILE, color: '#ff6a13', weight: 2, fillOpacity: .08}).addTo(mileRings);
      L.circleMarker(ll, {radius: 4, color: '#ff6a13', fillOpacity: 1}).bindPopup('Parking spot<br>Ring = 1 mile straight-line').addTo(mileRings);
    } else if (tool === 'pin') {
      pending = ll; $('#pinCoords').textContent = `${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`;
      $('#pinName').value = ''; $('#pinNote').value = ''; $('#pinForm').hidden = false; $('#pinName').focus();
    } else {
      const pop = L.popup().setLatLng(ll).setContent('Reading elevation…').openOn(map);
      elevationAt(ll).then(m => {
        const ft = Math.round(m * FT);
        pop.setContent(`<b>${ft.toLocaleString()} ft</b>${ft <= thrFt ? 'Below' : 'Above'} the ${thrFt.toLocaleString()} ft limit<br><span class="mono">${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}</span>`);
      }).catch(() => pop.setContent('Couldn’t read elevation here.'));
    }
  });
  $('#pinForm').addEventListener('submit', e => {
    e.preventDefault(); if (!pending) return;
    pins.push({name: $('#pinName').value.trim() || 'Pin', note: $('#pinNote').value.trim(), lat: pending.lat, lng: pending.lng});
    savePins(); pending = null; $('#pinForm').hidden = true; setTool('inspect');
    if (!$('#lyr-pins').checked) { $('#lyr-pins').checked = true; $('#lyr-pins').dispatchEvent(new Event('change')); }
  });
  $('#pinCancel').onclick = () => { pending = null; $('#pinForm').hidden = true; };

  /* type coordinates -> drop a pin */
  let tempMark = null;
  const clearTemp = () => { if (tempMark) { tempMark.remove(); tempMark = null; } };
  $('#pinForm').addEventListener('submit', clearTemp);
  $('#pinCancel').addEventListener('click', clearTemp);
  $('#coordForm').addEventListener('submit', e => {
    e.preventDefault();
    const ll = parseCoords($('#coordIn').value), msg = $('#coordMsg');
    if (!ll) { msg.textContent = 'Couldn’t read that. Try 45.87066 -113.22433 or 45°52\'14"N 113°13\'28"W.'; msg.hidden = false; return; }
    msg.hidden = true;
    map.setView(ll, Math.max(map.getZoom(), 14));
    clearTemp();
    tempMark = L.circleMarker(ll, {radius: 9, color: '#ff6a13', weight: 3, fillColor: '#fff', fillOpacity: .9}).addTo(map);
    pending = L.latLng(ll);
    $('#pinCoords').textContent = `${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}`;
    $('#pinName').value = `${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}`; $('#pinNote').value = '';
    $('#pinForm').hidden = false; $('#pinName').focus(); $('#pinName').select();
  });

  /* poem card: small window over the map, opened from the bottom of the rail */
  $('#poemText').textContent = D.poem.join('\n');
  function showPoem(on) { $('#poemCard').hidden = !on; $('#poemBtn').setAttribute('aria-pressed', String(on)); store.set('poem', on); }
  $('#poemBtn').onclick = () => showPoem($('#poemCard').hidden);
  $('#poemClose').onclick = () => showPoem(false);
  /* second tab: the user's own pasted text, kept in this browser only */
  function poemTab(mine) {
    $('#poemText').hidden = mine; $('#poemMine').hidden = !mine;
    $('#poemTabA').setAttribute('aria-selected', String(!mine)); $('#poemTabB').setAttribute('aria-selected', String(mine));
    store.set('poemTab', mine ? 'mine' : 'poem');
  }
  $('#poemTabA').onclick = () => poemTab(false);
  $('#poemTabB').onclick = () => poemTab(true);
  $('#poemMineText').value = store.get('myText', '');
  $('#poemMineText').addEventListener('input', e => store.set('myText', e.target.value));
  poemTab(store.get('poemTab', 'poem') === 'mine');
  showPoem(store.get('poem', false));

  /* hide / show the right panel (desktop); the map tools reflow into the freed space */
  function showPanel(on) {
    const t = $('#panelTab'), txt = on ? 'Hide side panel' : 'Show side panel';
    $('#view-map').classList.toggle('nopanel', !on); store.set('panelHidden', !on);
    t.setAttribute('aria-expanded', String(on)); t.setAttribute('aria-label', txt); t.title = txt + ' (H)';
  }
  $('#panelTab').onclick = () => showPanel($('#view-map').classList.contains('nopanel'));
  showPanel(!store.get('panelHidden', false));

  /* panel collapse (phones) */
  $('#panelToggle').onclick = () => { const p = $('#panel'); p.classList.toggle('closed'); $('#panelToggle').setAttribute('aria-expanded', String(!p.classList.contains('closed'))); };
  if (window.matchMedia('(max-width:700px)').matches) { $('#panel').classList.add('closed'); $('#panelToggle').setAttribute('aria-expanded', 'false'); }
}


/* distance helpers */
function fmtDist(m) { const mi = m / 1609.344, ft = Math.round(m * 3.28084); return mi < 0.1 ? `${ft.toLocaleString()} ft` : `${mi.toFixed(2)} mi (${ft.toLocaleString()} ft)`; }
function pathLength(pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += L.latLng(pts[i - 1]).distanceTo(pts[i]); return d; }
function bearing(a, b) {
  const r = Math.PI / 180, p1 = a.lat * r, p2 = b.lat * r, dl = (b.lng - a.lng) * r;
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function destination(ll, brg, dist) {
  const R = 6371008.8, r = Math.PI / 180, d = dist / R, t = brg * r, p1 = ll.lat * r, l1 = ll.lng * r;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(t));
  const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return L.latLng(p2 / r, ((l2 / r + 540) % 360) - 180);
}
function geodesicArea(pts) {
  const R = 6378137, r = Math.PI / 180; let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += (b.lng - a.lng) * r * (2 + Math.sin(a.lat * r) + Math.sin(b.lat * r)); }
  return Math.abs(area * R * R / 2);
}

/* reads "45.87066 -113.22433", "45.87066, -113.22433", "45.87066N 113.22433W" or degrees-minutes-seconds */
function parseCoords(s) {
  s = String(s || '').trim(); if (!s) return null;
  const hemis = (s.match(/[NSEW]/gi) || []).map(h => h.toUpperCase());
  let lat, lng;
  if (/[°'′"″]/.test(s)) {
    const parts = [...s.matchAll(/(-?\d+(?:\.\d+)?)\s*°\s*(?:(\d+(?:\.\d+)?)\s*['′]\s*)?(?:(\d+(?:\.\d+)?)\s*["″]\s*)?([NSEW])?/gi)];
    if (parts.length < 2) return null;
    const val = p => { const d = +p[1]; const v = Math.abs(d) + (+p[2] || 0) / 60 + (+p[3] || 0) / 3600; return (d < 0 || /[SW]/i.test(p[4] || '')) ? -v : v; };
    [lat, lng] = [val(parts[0]), val(parts[1])];
    if (/[EW]/i.test(parts[0][4] || '') && /[NS]/i.test(parts[1][4] || '')) [lat, lng] = [lng, lat];
  } else {
    const nums = s.match(/-?\d+(?:\.\d+)?/g); if (!nums || nums.length < 2) return null;
    lat = +nums[0]; lng = +nums[1];
    if (hemis[0] === 'S') lat = -Math.abs(lat);
    if (hemis[1] === 'W' || hemis[0] === 'W') lng = -Math.abs(lng);
    if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) [lat, lng] = [lng, lat];
  }
  // This map covers the American West: a positive longitude without an "E" almost certainly means west.
  if (lng > 60 && !hemis.includes('E')) lng = -lng;
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lat, lng];
}

/* elevation worker: fetches Terrarium tiles, keeps decoded heights, returns the black-out mask as an ImageBitmap */
function makeElevWorker() {
  if (!(window.Worker && window.OffscreenCanvas && window.createImageBitmap)) return null;
  const src = `
    const cache = new Map();
    function heights(nz, px, py) {
      const key = nz + '/' + px + '/' + py;
      let p = cache.get(key);
      if (p) { cache.delete(key); cache.set(key, p); return p; }
      p = fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + key + '.png')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(b => createImageBitmap(b))
        .then(bmp => {
          const c = new OffscreenCanvas(256, 256), ctx = c.getContext('2d');
          ctx.drawImage(bmp, 0, 0); bmp.close();
          const d = ctx.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
          for (let i = 0, j = 0; j < 65536; i += 4, j++) h[j] = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
          return h;
        });
      cache.set(key, p); p.catch(() => cache.delete(key));
      while (cache.size > 120) cache.delete(cache.keys().next().value);
      return p;
    }
    onmessage = async e => {
      const {id, nz, px, py, dz, ox, oy, thr} = e.data;
      try {
        const h = await heights(nz, px, py), sub = 256 >> dz, out = new Uint8ClampedArray(262144);
        for (let y = 0; y < 256; y++) {
          const row = (oy * sub + Math.floor(y * sub / 256)) * 256;
          for (let x = 0; x < 256; x++) {
            if (h[row + ox * sub + Math.floor(x * sub / 256)] > thr) { const i = (y * 256 + x) * 4; out[i] = 12; out[i + 1] = 12; out[i + 2] = 12; out[i + 3] = 215; }
          }
        }
        const bitmap = await createImageBitmap(new ImageData(out, 256, 256));
        postMessage({id, bitmap}, [bitmap]);
      } catch (err) { postMessage({id, err: String(err)}); }
    };`;
  try { return new Worker(URL.createObjectURL(new Blob([src], {type: 'text/javascript'}))); } catch { return null; }
}

/* elevation lookup at a point (zoom 14 Terrarium tile) */
const tileCache = new Map();
function elevationAt(ll) {
  const z = 14, n = 2 ** z, lat = ll.lat * Math.PI / 180;
  const xf = (ll.lng + 180) / 360 * n, yf = (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * n;
  const x = Math.floor(xf), y = Math.floor(yf), key = `${x}/${y}`;
  let p = tileCache.get(key);
  if (!p) {
    p = new Promise((res, rej) => {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d', {willReadFrequently: true}); ctx.drawImage(img, 0, 0); res(ctx.getImageData(0, 0, 256, 256)); };
      img.onerror = rej; img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
    });
    tileCache.set(key, p); p.catch(() => tileCache.delete(key));
  }
  return p.then(d => { const px = Math.min(255, Math.floor((xf - x) * 256)), py = Math.min(255, Math.floor((yf - y) * 256)), i = (py * 256 + px) * 4; return d.data[i] * 256 + d.data[i + 1] + d.data[i + 2] / 256 - 32768; });
}

function watchTiles(layer, id) {
  let errs = 0, oks = 0;
  layer.on('loading', () => { if (!oks) setStatus(id, 'load'); });
  layer.on('tileload', () => { oks++; setStatus(id, 'ok'); });
  layer.on('tileerror', () => { errs++; if (!oks && errs > 3) setStatus(id, 'err'); });
}

renderRules();
renderNotesShell();
renderNotes();
route();
}
