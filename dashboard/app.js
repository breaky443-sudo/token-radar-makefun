// Token Radar's page: a static dashboard over the sealed snapshot's board.
// No framework, no network: it reads window.RADAR from data.js beside the page.
(function () {
  'use strict';
  var DATA = window.RADAR;
  var app = document.getElementById('board');
  var detailRoot = document.getElementById('detail-root');

  var state = { tab: 'board', q: '', category: 'all', chain: 'all', watchlist: false, sort: 'rank', dir: -1, limit: 50, detail: null };

  function fmtUsd(n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return '$' + Math.round(n);
  }
  function fmtMoney(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function fmtPct(n) {
    if (n === null || n === undefined) return '—';
    var s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
    return s;
  }
  function pctClass(n) { return n === null || n === undefined ? '' : (n >= 0 ? 'up' : 'down'); }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
      else if (k === 'class') node.className = v;
      else node.setAttribute(k, v);
    });
    if (children) {
      if (!Array.isArray(children)) children = [children];
      children.forEach(function (c) { if (c !== null && c !== undefined) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    }
    return node;
  }

  /* ---- farm plan, regenerated in the page from the same fields the board used ---- */
  function chainOf(r) { return r.chains && r.chains.length > 0 ? r.chains[0] : 'its main chain'; }
  function capitalFor(r) {
    if (r.tvl_usd >= 5e9) return 250;
    if (r.tvl_usd >= 1e9) return 150;
    if (r.tvl_usd >= 1e8) return 100;
    return 50;
  }
  function holdDaysFor(age) { if (age === null || age === undefined) return 30; if (age < 180) return 60; if (age < 365) return 45; return 30; }
  function actionFor(r, capital, chain) {
    var c = (r.category || '').toLowerCase(), name = r.name;
    if (/lend|cdp|collateral/.test(c)) return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ' and keep the position open, borrowing a small amount against it once a week.';
    if (/dex|leveraged farm/.test(c)) return 'Provide $' + capital + ' of liquidity to ' + name + "'s main pool on " + chain + ' and keep the position open through at least one fee cycle.';
    if (/yield|curator|allocator|vault/.test(c)) return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and keep the shares for the full season.';
    if (/bridge|cross chain/.test(c)) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and use the bridged funds in its app.';
    if (/staking|restak/.test(c)) return 'Stake $' + capital + " of the chain's staking asset through " + name + ' and keep the receipt token.';
    if (/perpetual|derivative|basis/.test(c)) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position.';
    if (/prediction/.test(c)) return 'Fund $' + capital + ' and place one market position on ' + name + ', then settle it.';
    if (/stable/.test(c)) return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + ' and hold it.';
    if (/rwa/.test(c)) return 'Mint $' + capital + " of the protocol's yield-bearing asset on " + chain + ' and hold it.';
    if (/insurance/.test(c)) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active.';
    if (/privacy/.test(c)) return 'Run one private transaction of about $' + capital + ' through ' + name + ' on ' + chain + ' and keep the receipt.';
    if (/index/.test(c)) return 'Buy $' + capital + ' of the ' + name + ' index on ' + chain + ' and hold the position.';
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
  }
  function weeklyFor(r) {
    var c = (r.category || '').toLowerCase();
    if (/lend|cdp/.test(c)) return 'a supply top-up, a small borrow and a repay';
    if (/dex/.test(c)) return 'a swap in the main pool and a liquidity rebalance';
    if (/bridge/.test(c)) return 'one bridge transfer in each direction';
    if (/perpetual|derivative|basis/.test(c)) return 'one small trade and a funding check';
    if (/prediction/.test(c)) return 'one market position and a settlement';
    if (/yield|curator|allocator/.test(c)) return 'a vault deposit and a rewards-page check';
    return 'a deposit, a swap or a vote';
  }
  function farmSteps(r) {
    var chain = chainOf(r), capital = capitalFor(r), hold = holdDaysFor(r.age_days);
    var steps = [
      { text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: 'under $3 of gas for the first transaction', time: '5 minutes' },
      { text: actionFor(r, capital, chain), cost: '$' + capital + ' of capital and about $' + (capital >= 150 ? 8 : 4) + ' of gas', time: '15 minutes to set up' },
      { text: 'Do one qualifying action each week on ' + chain + ', such as ' + weeklyFor(r) + '.', cost: 'about $2 of gas a week', time: '10 minutes a week' },
      { text: 'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot, and check the protocol\'s own points or rewards page each week.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
      { text: 'Before you withdraw, claim only from the link the protocol itself publishes, and never pay anyone to claim for you.', cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
      { text: 'Write the wallet, the dates and every transaction in a farm log, and plan your exit before the token launches so you are not forced to sell into the first hour.', cost: 'nothing but the log', time: '5 minutes' }
    ];
    return steps.map(function (s) {
      var t = s.text + ' Cost: ' + s.cost + '. Time: ' + s.time + '.';
      return { text: t, cost: s.cost, time: s.time };
    });
  }

  /* ---- hash state: the board, the filter and the detail view are all linkable ---- */
  function readHash() {
    var h = location.hash.replace(/^#/, '');
    var p = {};
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    if (p.tab) state.tab = p.tab;
    if (p.q !== undefined) state.q = p.q;
    if (p.cat) state.category = p.cat;
    if (p.chain) state.chain = p.chain;
    if (p.wl) state.watchlist = p.wl === '1';
    if (p.sort) state.sort = p.sort;
    if (p.detail) state.detail = p.detail;
  }
  function writeHash() {
    var parts = [];
    if (state.tab !== 'board') parts.push('tab=' + state.tab);
    if (state.q) parts.push('q=' + encodeURIComponent(state.q));
    if (state.category !== 'all') parts.push('cat=' + encodeURIComponent(state.category));
    if (state.chain !== 'all') parts.push('chain=' + encodeURIComponent(state.chain));
    if (state.watchlist) parts.push('wl=1');
    if (state.sort !== 'rank') parts.push('sort=' + state.sort);
    if (state.detail) parts.push('detail=' + state.detail);
    history.replaceState(null, '', parts.length ? '#' + parts.join('&') : '#');
  }

  function filteredRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.watchlist && !isWatchlist(r)) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (q && (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function isWatchlist(r) { return DATA.watchlist_slugs && DATA.watchlist_slugs.indexOf(r.slug) >= 0; }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var d = 0;
      if (key === 'implied') d = b.implied_value_usd - a.implied_value_usd;
      else if (key === 'tvl') d = b.tvl_usd - a.tvl_usd;
      else if (key === 'growth') d = (b.change_7d || 0) - (a.change_7d || 0);
      else if (key === 'age') d = (b.age_days || 0) - (a.age_days || 0);
      else d = a.rank - b.rank;
      return d || (a.rank - b.rank);
    });
  }
  function rowBySlug(slug) { return DATA.rows.filter(function (r) { return r.slug === slug; })[0] || null; }

  function header() {
    return el('div', { class: 'top' }, [
      el('div', { class: 'brand' }, [el('span', { class: 'mark' }), el('div', {}, [
        el('div', { class: 'brand-name', text: 'Token Radar' }),
        el('h1', { text: 'Which pre-token protocol is worth farming next?' })
      ])]),
      el('div', { class: 'top-meta' }, [
        el('span', { html: 'Snapshot <b>' + esc(DATA.as_of) + '</b>' }),
        el('span', { html: '<b>' + DATA.rows.length + '</b> ranked' }),
        el('span', { html: 'Model <b>' + esc(DATA.model_version) + '</b>' })
      ])
    ]);
  }
  function lede() {
    var top = DATA.rows[0];
    return el('div', { class: 'lede' }, [
      el('div', {}, [
        el('h2', { text: 'The board, ranked by implied value' }),
        el('p', { html: 'Every protocol DefiLlama tracks that <b>records no token yet</b> — the watchlist of ' + DATA.watchlist_size + ' plus the early field below it — scored by what its launch would be worth, <b>not</b> by size alone. Implied value comes from the snapshot\u2019s own figures: TVL times the market-cap-to-TVL of live-token peers in the same category, adjusted for seven-day growth, time running with no token, and chain reach.' }),
        el('p', { html: 'Click any row for the full farm plan. The <span class="accent">gold badge</span> marks the watchlist: protocols at or above $50M of TVL that record no token and are not a wrapped, staked or bridged product.' })
      ]),
      el('div', { class: 'facts' }, [
        fact('Watchlist', String(DATA.watchlist_size), 'protocols at $50M+ TVL'),
        fact('Board', String(DATA.board_size), DATA.early_size + ' early finds below the floor'),
        fact('Top implied value', fmtUsd(top.implied_value_usd), top.name),
        fact('Live tokens set aside', String(DATA.live_size), 'shown for comparison only')
      ])
    ]);
  }
  function fact(k, v, d) {
    return el('div', { class: 'fact' }, [el('div', { class: 'k', text: k }), el('div', { class: 'v', text: v }), el('div', { class: 'd', text: d })]);
  }
  function tabs() {
    function tab(id, label) {
      return el('button', { type: 'button', class: 'tab', 'aria-pressed': state.tab === id ? 'true' : 'false', text: label, onclick: function () { state.tab = id; state.detail = null; writeHash(); render(); } });
    }
    return el('div', { class: 'tabs' }, [tab('board', 'Pre-token board'), tab('live', 'Live tokens'), tab('model', 'Model & method')]);
  }
  function controls() {
    var wrap = el('div', { class: 'controls' });
    var search = el('input', { type: 'search', placeholder: 'Search name or slug…', value: state.q, 'aria-label': 'Search protocols' });
    search.addEventListener('input', function () { state.q = search.value; state.limit = 50; writeHash(); render(); });
    wrap.appendChild(search);
    var cats = ['all'].concat(Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; })))).sort();
    var cs = el('select', { 'aria-label': 'Category' });
    cats.forEach(function (c) { var o = el('option', { value: c, text: c === 'all' ? 'All categories' : c }); if (c === state.category) o.selected = true; cs.appendChild(o); });
    cs.addEventListener('change', function () { state.category = cs.value; state.limit = 50; writeHash(); render(); });
    wrap.appendChild(cs);
    var chains = ['all'].concat(Array.from(new Set(DATA.rows.reduce(function (a, r) { return a.concat(r.chains); }, [])))).sort();
    var hs = el('select', { 'aria-label': 'Chain' });
    chains.forEach(function (c) { var o = el('option', { value: c, text: c === 'all' ? 'All chains' : c }); if (c === state.chain) o.selected = true; hs.appendChild(o); });
    hs.addEventListener('change', function () { state.chain = hs.value; state.limit = 50; writeHash(); render(); });
    wrap.appendChild(hs);
    var wl = el('label', { class: 'check' }, [el('input', { type: 'checkbox', checked: state.watchlist ? 'checked' : null }), document.createTextNode('Watchlist only')]);
    wl.querySelector('input').addEventListener('change', function (e) { state.watchlist = e.target.checked; state.limit = 50; writeHash(); render(); });
    wrap.appendChild(wl);
    var sorts = [['rank', 'Sort: rank'], ['implied', 'Sort: implied value'], ['tvl', 'Sort: TVL'], ['growth', 'Sort: 7d growth'], ['age', 'Sort: age']];
    var ss = el('select', { 'aria-label': 'Sort' });
    sorts.forEach(function (s) { var o = el('option', { value: s[0], text: s[1] }); if (s[0] === state.sort) o.selected = true; ss.appendChild(o); });
    ss.addEventListener('change', function () { state.sort = ss.value; writeHash(); render(); });
    wrap.appendChild(ss);
    var list = sortedRows(filteredRows());
    wrap.appendChild(el('span', { class: 'count', html: '<b>' + list.length + '</b> of ' + DATA.rows.length + ' protocols' }));
    return wrap;
  }
  function boardTable() {
    var list = sortedRows(filteredRows());
    if (list.length === 0) return el('div', { class: 'empty' }, [el('p', { text: 'Nothing matches these filters.' }), el('button', { class: 'more', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.watchlist = false; writeHash(); render(); } })]);
    var shown = list.slice(0, state.limit);
    var maxImp = DATA.rows[0].implied_value_usd;
    var table = el('table', { class: 'board' });
    var head = el('thead', {}, [el('tr', {}, [
      el('th', { text: '#' }), el('th', { text: 'Protocol' }), el('th', { text: 'Category' }), el('th', { text: 'Chains' }),
      el('th', { text: 'TVL' }), el('th', { text: '7d' }), el('th', { text: 'Age' }), el('th', { text: 'Implied value' }), el('th', { text: '' })
    ])]);
    table.appendChild(head);
    var body = el('tbody', {});
    shown.forEach(function (r) {
      var tr = el('tr', { tabindex: '0', onclick: function () { openDetail(r.slug); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } } });
      tr.appendChild(el('td', {}, [el('span', { class: 'rank' + (r.rank <= 3 ? ' top3' : ''), text: String(r.rank) })]));
      var nameCell = el('td', {});
      nameCell.appendChild(el('div', { class: 'pname', text: r.name }));
      nameCell.appendChild(el('div', { class: 'pslug', text: r.slug }));
      if (isWatchlist(r)) nameCell.appendChild(el('span', { class: 'badge', text: 'Watchlist' }));
      tr.appendChild(nameCell);
      tr.appendChild(el('td', { class: 'cat', text: r.category || '—' }));
      tr.appendChild(el('td', { class: 'chains', text: r.chains.slice(0, 3).join(', ') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') }));
      tr.appendChild(el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }));
      var ch = el('td', { class: 'num ' + pctClass(r.change_7d), text: fmtPct(r.change_7d) });
      tr.appendChild(ch);
      tr.appendChild(el('td', { class: 'num', text: fmtAge(r.age_days) }));
      var vc = el('td', {});
      vc.appendChild(el('div', { class: 'val', text: fmtUsd(r.implied_value_usd) }));
      var bar = el('div', { class: 'valbar' });
      bar.appendChild(el('i', { style: 'width:' + Math.max(2, Math.round(100 * r.implied_value_usd / maxImp)) + '%' }));
      vc.appendChild(bar);
      tr.appendChild(vc);
      tr.appendChild(el('td', {}, [el('button', { class: 'farm-btn', type: 'button', text: 'Farm plan', onclick: function (e) { e.stopPropagation(); openDetail(r.slug); } })]));
      body.appendChild(tr);
    });
    table.appendChild(body);
    var wrap = el('div', {});
    wrap.appendChild(table);
    if (list.length > shown.length) {
      wrap.appendChild(el('button', { class: 'more', type: 'button', text: 'Show all ' + list.length + ' rows', onclick: function () { state.limit = list.length; render(); } }));
    }
    return wrap;
  }
  function liveTable() {
    var table = el('table', { class: 'board' });
    table.appendChild(el('thead', {}, [el('tr', {}, [
      el('th', { text: 'Protocol' }), el('th', { text: 'Category' }), el('th', { text: 'TVL' }), el('th', { text: 'Market cap' }), el('th', { text: 'MCap / TVL' }), el('th', { text: '7d' })
    ])]));
    var body = el('tbody', {});
    DATA.live.forEach(function (r) {
      var tr = el('tr', {});
      tr.appendChild(el('td', {}, [el('div', { class: 'pname', text: r.name }), el('div', { class: 'pslug', text: r.slug })]));
      tr.appendChild(el('td', { class: 'cat', text: r.category || '—' }));
      tr.appendChild(el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }));
      tr.appendChild(el('td', { class: 'num', text: r.mcap_usd ? fmtUsd(r.mcap_usd) : '—' }));
      tr.appendChild(el('td', { class: 'num', text: r.multiple !== null && r.multiple !== undefined ? r.multiple.toFixed(3) + '×' : '—' }));
      tr.appendChild(el('td', { class: 'num ' + pctClass(r.change_7d), text: fmtPct(r.change_7d) }));
      body.appendChild(tr);
    });
    table.appendChild(body);
    return el('div', {}, [
      el('div', { class: 'panel' }, [
        el('h2', { text: 'Already trading — shown for comparison, never ranked' }),
        el('p', { html: 'These protocols already have a token, so the board does not rank them. Their market-cap-to-TVL is the yardstick the model prices pre-token launches against: the median multiple of the live peers in a category is what a launch in that category is worth per dollar of TVL.' })
      ]),
      table
    ]);
  }
  function modelPanel() {
    var m = DATA.model;
    var rows = DATA.peers.map(function (p) {
      return el('tr', {}, [
        el('td', { text: p.category }), el('td', { class: 'num', text: String(p.peers) }),
        el('td', { class: 'num', text: p.median_multiple.toFixed(3) + '×' }), el('td', { class: 'num', text: p.used.toFixed(3) + '×' })
      ]);
    });
    var table = el('table', { class: 'peers' });
    table.appendChild(el('thead', {}, [el('tr', {}, [el('th', { text: 'Category' }), el('th', { text: 'Live peers' }), el('th', { text: 'Median MCap / TVL' }), el('th', { text: 'Multiple used' })])]));
    var body = el('tbody', {});
    rows.forEach(function (r) { body.appendChild(r); });
    table.appendChild(body);
    return el('div', {}, [
      el('div', { class: 'panel' }, [
        el('h2', { text: 'The model: comparables, not vibes' }),
        el('p', { html: 'A launch is priced the way a market prices one: against live-token protocols doing the same thing. For each category, the model takes the <b>median market-cap-to-TVL</b> of the live-token protocols in that category (at least 3 peers, otherwise the median across all live tokens), clamped to 0.05×–1.00× so a thin peer set can neither zero a value nor explode it.' }),
        el('div', { class: 'formula', html: 'implied = TVL × <b>peer multiple</b> × (1 + growth × 0.5) × (0.6 + age/1095 × 0.4) × (1 + 0.02 × chains)' }),
        el('p', { html: '<b>Growth</b> is the seven-day TVL change, clamped to −60%…+120%. <b>Maturity</b> rises with the days a protocol has run with no token, up to 3 years. <b>Chain reach</b> adds 2% per extra chain, up to 10. No protocol name is ever special-cased: the same function scores every row, and the board is sorted by the implied value it produces.' }),
        el('p', { class: 'note', text: 'An implied value is this entry\u2019s own claim about what a token would be worth if the protocol\u2019s record stayed as it is. It does not predict whether or when a token is issued, and \u2018records no token\u2019 means DefiLlama\u2019s record carries none — a protocol may still have a token its record does not carry.' })
      ]),
      el('div', { class: 'panel' }, [
        el('h2', { text: 'Peer multiples by category' }),
        el('p', { text: 'Computed from the same sealed snapshot the board reads. Categories with fewer than 3 live peers fall back to the global median.' }),
        table
      ]),
      el('div', { class: 'panel' }, [
        el('h2', { text: 'How the board was built' }),
        el('p', { html: 'The watchlist (' + DATA.watchlist_size + ' protocols at $50M+ TVL, no token recorded, not a wrapped, staked or bridged product) is the floor. The board adds every other pre-token protocol the snapshot\u2019s own fields keep — ' + DATA.early_size + ' early finds below the floor — and ranks all ' + DATA.board_size + ' by implied value. Wrapped, staked and bridged products are left out by the same rule, because WBTC is Bitcoin on Ethereum, not a protocol waiting on a launch of its own.' }),
        el('p', { class: 'note', text: 'Source: DefiLlama public protocols data, fetched ' + DATA.as_of + '. The snapshot is sealed: every run of this program reads the same bytes.' })
      ])
    ]);
  }
  function openDetail(slug) { state.detail = slug; writeHash(); renderDetail(); }
  function closeDetail() { state.detail = null; writeHash(); renderDetail(); }
  function renderDetail() {
    detailRoot.innerHTML = '';
    if (!state.detail) return;
    var r = rowBySlug(state.detail);
    if (!r) return;
    var steps = farmSteps(r);
    var base = r.tvl_usd * r.peer_multiple;
    var sheet = el('div', { class: 'sheet' });
    sheet.appendChild(el('button', { class: 'close', type: 'button', text: '✕', 'aria-label': 'Close', onclick: closeDetail }));
    sheet.appendChild(el('h2', { text: '#' + r.rank + '  ' + r.name }));
    sheet.appendChild(el('div', { class: 'sub', text: r.slug + '  ·  ' + (r.category || 'Uncategorised') + '  ·  ' + r.chains.join(', ') + (isWatchlist(r) ? '  ·  Watchlist' : '') }));
    var grid = el('div', { class: 'grid' });
    grid.appendChild(fact('Implied value', fmtUsd(r.implied_value_usd), 'if it launched today'));
    grid.appendChild(fact('TVL', fmtUsd(r.tvl_usd), '7d ' + fmtPct(r.change_7d)));
    grid.appendChild(fact('Age, no token', fmtAge(r.age_days), r.listed_at ? 'tracked since ' + r.listed_at : 'first seen unknown'));
    grid.appendChild(fact('Peer multiple', r.peer_multiple.toFixed(3) + '×', r.peer_count > 0 ? r.peer_count + ' live peers in ' + (r.category || 'category') : 'global median, few peers'));
    sheet.appendChild(grid);
    var math = el('div', { class: 'math' });
    function mrow(label, value) { math.appendChild(el('div', { class: 'row' }, [el('span', { text: label }), el('span', { class: 'num', text: value })])); }
    mrow('TVL × peer multiple', fmtMoney(r.tvl_usd) + ' × ' + r.peer_multiple.toFixed(3) + ' = ' + fmtMoney(base));
    mrow('Growth ×' + r.growth_multiplier.toFixed(2), fmtPct(r.change_7d) + ' over 7 days');
    mrow('Maturity ×' + r.maturity_multiplier.toFixed(2), fmtAge(r.age_days) + ' with no token recorded');
    mrow('Chain reach ×' + r.chain_multiplier.toFixed(2), r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's'));
    var total = el('div', { class: 'row total' }, [el('span', { text: 'Implied value' }), el('span', { text: fmtMoney(r.implied_value_usd) })]);
    math.appendChild(total);
    sheet.appendChild(el('h3', { text: 'Why this value' }));
    sheet.appendChild(math);
    sheet.appendChild(el('h3', { text: 'Farm plan — six steps' }));
    var ol = el('ol', { class: 'steps' });
    steps.forEach(function (s) {
      var li = el('li', {});
      li.appendChild(el('div', { text: s.text }));
      var meta = el('div', { class: 'meta' });
      meta.appendChild(el('span', { class: 'chip', html: 'Cost <b>' + esc(s.cost) + '</b>' }));
      meta.appendChild(el('span', { class: 'chip', html: 'Time <b>' + esc(s.time) + '</b>' }));
      li.appendChild(meta);
      ol.appendChild(li);
    });
    sheet.appendChild(ol);
    var peers = DATA.live.filter(function (l) { return l.category === r.category; }).slice(0, 3);
    if (peers.length) {
      sheet.appendChild(el('h3', { text: 'Live comparables in ' + (r.category || 'this category') }));
      var pt = el('table', { class: 'peers' });
      pt.appendChild(el('thead', {}, [el('tr', {}, [el('th', { text: 'Protocol' }), el('th', { text: 'TVL' }), el('th', { text: 'Market cap' }), el('th', { text: 'MCap / TVL' })])]));
      var pb = el('tbody', {});
      peers.forEach(function (l) {
        pb.appendChild(el('tr', {}, [
          el('td', { text: l.name }), el('td', { class: 'num', text: fmtUsd(l.tvl_usd) }),
          el('td', { class: 'num', text: l.mcap_usd ? fmtUsd(l.mcap_usd) : '—' }),
          el('td', { class: 'num', text: l.multiple !== null && l.multiple !== undefined ? l.multiple.toFixed(3) + '×' : '—' })
        ]));
      });
      pt.appendChild(pb);
      sheet.appendChild(pt);
    }
    var overlay = el('div', { class: 'overlay', onclick: function (e) { if (e.target === overlay) closeDetail(); } });
    overlay.appendChild(sheet);
    detailRoot.appendChild(overlay);
  }
  function footer() {
    return el('div', { class: 'footer' }, [
      el('p', { html: '<b>Token Radar</b> · model ' + esc(DATA.model_version) + ' · snapshot ' + esc(DATA.as_of) + ' · ' + DATA.rows.length + ' protocols ranked, ' + DATA.watchlist_size + ' on the watchlist.' }),
      el('p', { text: 'Implied values are this entry\u2019s own claims, computed from the sealed snapshot alone. This page makes no network requests and holds no live prices.' })
    ]);
  }
  function render() {
    app.setAttribute('aria-busy', 'false');
    app.innerHTML = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(tabs());
    if (state.tab === 'board') { shell.appendChild(controls()); shell.appendChild(boardTable()); }
    else if (state.tab === 'live') shell.appendChild(liveTable());
    else shell.appendChild(modelPanel());
    shell.appendChild(footer());
    app.appendChild(shell);
    renderDetail();
  }
  window.addEventListener('hashchange', function () { readHash(); render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.detail) closeDetail(); });
  readHash();
  render();
})();
