/**
 * talk-map.js: draws the talk-location map on the Talks page.
 *
 * Reads the talks that _includes/talk-map.html wrote into
 * <script id="talk-map-data"> as JSON: [{title, venue, location, date, sort,
 * lat, lng}, ...]. Talks at the same coordinates share one marker whose
 * popup lists them, newest first. Markers merge into numbered clusters when
 * zoomed out, and the view starts fitted to all markers.
 *
 * Requires Leaflet and Leaflet.markercluster (loaded by the include).
 */
(function () {
  'use strict';

  var TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
  var TILE_ATTRIBUTION = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors';

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** Round blue marker showing how many talks it stands for. */
  function countIcon(n) {
    var size = n < 10 ? 34 : 40;
    return L.divIcon({
      html: '<span>' + n + '</span>',
      className: 'talk-map__marker',
      iconSize: [size, size]
    });
  }

  /** Group talks that share coordinates into one place. */
  function groupByPlace(talks) {
    var places = {};
    talks.forEach(function (t) {
      var key = t.lat.toFixed(4) + ',' + t.lng.toFixed(4);
      (places[key] = places[key] || { lat: t.lat, lng: t.lng, location: t.location, talks: [] }).talks.push(t);
    });
    return Object.keys(places).map(function (k) {
      var p = places[k];
      p.talks.sort(function (a, b) { return a.sort < b.sort ? 1 : -1; });
      return p;
    });
  }

  function popupHtml(place) {
    var items = place.talks.map(function (t) {
      return '<li><strong>' + escapeHtml(t.title) + '</strong><br>' +
        escapeHtml(t.venue) + '<br><span class="talk-map__date">' + escapeHtml(t.date) + '</span></li>';
    }).join('');
    return '<div class="talk-map__popup"><p class="talk-map__place">' + escapeHtml(place.location) +
      '</p><ul>' + items + '</ul></div>';
  }

  function init() {
    var el = document.getElementById('talk-map');
    var dataEl = document.getElementById('talk-map-data');
    if (!el || !dataEl || typeof L === 'undefined' || !L.markerClusterGroup) return;

    var talks;
    try { talks = JSON.parse(dataEl.textContent); } catch (e) { return; }
    if (!talks.length) { el.parentNode.removeChild(el); return; }

    var map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, minZoom: 1 });
    L.tileLayer(TILE_URL, { maxZoom: 16, attribution: TILE_ATTRIBUTION }).addTo(map);

    var cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 60,
      iconCreateFunction: function (c) {
        // Count talks, not places, so the numbers add up to the caption.
        var n = c.getAllChildMarkers().reduce(function (s, m) { return s + m.options.talkCount; }, 0);
        return countIcon(n);
      }
    });

    var bounds = [];
    groupByPlace(talks).forEach(function (place) {
      var marker = L.marker([place.lat, place.lng], {
        icon: countIcon(place.talks.length),
        talkCount: place.talks.length,
        title: place.location,
        alt: place.location + ': ' + place.talks.length + ' talk' + (place.talks.length === 1 ? '' : 's')
      });
      marker.bindPopup(popupHtml(place), { maxWidth: 300 });
      cluster.addLayer(marker);
      bounds.push([place.lat, place.lng]);
    });
    map.addLayer(cluster);

    if (bounds.length === 1) map.setView(bounds[0], 5);
    else map.fitBounds(bounds, { padding: [40, 40], maxZoom: 5 });

    // Let the wheel zoom only after the visitor clicks into the map, so the
    // page scrolls normally past it.
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    map.on('mouseout', function () { map.scrollWheelZoom.disable(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
