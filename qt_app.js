// =====================================================================
// QUY TẮC PHƯỜNG HÒA KHÁNH – BẢN ĐỒ, VỤ VIỆC, NHIỆM VỤ (01/12/2026)
// - Nền Google: Vệ tinh, Giao thông, Địa hình (như bản đồ số). Nút định vị GPS.
// - Ranh phường, đường TTQLHT, cầu, cọc Km, điểm PCTT; kiệt, hẻm OSM (bật khi cần).
// - Vụ việc: vị trí, hành vi, khung phạt, các bước xử lý có hạn, ảnh hiện trường (Google Drive).
// - Nhiệm vụ: hạn, người phụ trách, gắn vụ việc, vị trí; danh sách đến hạn 14 ngày.
// - Dữ liệu qua máy chủ Apps Script (QuyTac.gs, thao tác qt_*), dùng chung đăng nhập với bản đồ số.
// =====================================================================
(function () {
'use strict';
const API = String(window.SUCO_API_URL || '').trim();
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ST = ['Đã lập biên bản', 'Đang xử lý', 'Đã xong'], STC = ['#b3122e', '#c26a00', '#1f6b3a'], TST = ['Chưa làm', 'Đang làm', 'Xong'];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtN = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
const side = $('#side');
let cases = [], tasks = [], D = null, curCase = null, draft = null, me = null, loaded = false;

// nhãn cột bảng trên điện thoại
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document.body, { childList: true, subtree: true });

// ---------------- đăng nhập (dùng chung sc_session với bản đồ số) ----------------
function session() { try { const s = JSON.parse(localStorage.getItem('sc_session') || 'null'); return s && s.token && Date.parse(s.expires) > Date.now() ? s : null; } catch (e) { return null; } }
const isMgr = () => !!(me && (me.vai_tro === 'quan_ly' || me.vai_tro === 'admin'));
const ROLE = { tuan_tra: 'Tuần tra', quan_ly: 'Quản lý', admin: 'Quản trị' };
async function call(body) {
  if (!API) throw new Error('Chưa cấu hình máy chủ (su_co_config.js)');
  const s = session(); if (body.action !== 'login' && !s) throw Object.assign(new Error('Cần đăng nhập'), { code: 'AUTH_REQUIRED' });
  const r = await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign(s && body.action !== 'login' ? { token: s.token } : {}, body)) });
  const d = await r.json();
  if (!d.ok) {
    if (/^AUTH_/.test(d.code || '')) { try { localStorage.removeItem('sc_session'); } catch (e) { } me = null; renderWho(); }
    throw Object.assign(new Error(d.code === 'UNKNOWN_ACTION' ? 'Máy chủ Apps Script chưa có QuyTac.gs (xem HUONG_DAN_QUY_TAC.md)' : (d.message || d.code)), { code: d.code });
  }
  return d;
}
function renderWho() {
  const s = session(); me = s ? s.user : null;
  $('#who').innerHTML = me ? `<span>${esc(me.ho_ten || me.username)} · ${esc(ROLE[me.vai_tro] || me.vai_tro)}</span><button type="button" class="lo" id="logout">Đăng xuất</button>` : `<button type="button" data-login>Đăng nhập</button>`;
  $('#needLogin').hidden = !!me; $('#caseArea').hidden = !me;
}
document.addEventListener('click', e => { if (e.target.closest('[data-login]')) openLogin(); if (e.target.closest('#logout')) { try { localStorage.removeItem('sc_session'); } catch (x) { } cases = []; tasks = []; renderWho(); refresh(); showHome(); } });
function openLogin() { $('#loginBox').hidden = false; $('#lgMsg').textContent = ''; $('#lgU').focus(); }
$('#lgX').addEventListener('click', () => { $('#loginBox').hidden = true; });
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#lgMsg').textContent = 'Đang đăng nhập…';
  try { const d = await call({ action: 'login', username: $('#lgU').value.trim(), password: $('#lgP').value }); localStorage.setItem('sc_session', JSON.stringify({ token: d.token, expires: d.expires, user: d.user })); $('#lgP').value = ''; $('#loginBox').hidden = true; renderWho(); load(); }
  catch (err) { $('#lgMsg').textContent = err.message; }
});

// ---------------- bản đồ ----------------
const map = L.map('qtMap', { center: [16.062, 108.14], zoom: 14, zoomControl: true });
const g = (t, a) => L.tileLayer('https://{s}.google.com/vt/lyrs=' + t + '&x={x}&y={y}&z={z}', { maxZoom: 21, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'], attribution: a });
const BASE = { 'Giao thông': g('m', 'Google'), 'Vệ tinh': g('y', 'Google Hybrid'), 'Địa hình': g('p', 'Google Terrain') };
let baseName = 'Giao thông'; try { const v = localStorage.getItem('qt_nen'); if (BASE[v]) baseName = v; } catch (e) { }
BASE[baseName].addTo(map);
map.on('baselayerchange', e => { try { localStorage.setItem('qt_nen', e.name); } catch (x) { } });
const L_RANH = L.layerGroup().addTo(map), L_DUONG = L.layerGroup().addTo(map), L_DIEM = L.layerGroup().addTo(map), L_KIET = L.layerGroup(), L_VV = L.layerGroup().addTo(map), L_NV = L.layerGroup().addTo(map), L_SEL = L.layerGroup().addTo(map);
const ctrl = L.control.layers(BASE, { 'Ranh phường': L_RANH, 'Đường TTQLHT, ĐT': L_DUONG, 'Cầu, cọc Km, PCTT': L_DIEM, 'Kiệt, hẻm (OSM – bấm xem tên, chiều dài)': L_KIET, 'Vụ việc': L_VV, 'Nhiệm vụ': L_NV }, { collapsed: window.innerWidth < 900 }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);
// GPS
let gpsMk = null, gpsAcc = null, gpsPos = null, gpsWatch = null;
const Gps = L.Control.extend({ options: { position: 'topleft' }, onAdd() { const b = L.DomUtil.create('button', 'leaflet-bar qt-gps'); b.type = 'button'; b.title = 'Vị trí của tôi'; b.setAttribute('aria-label', 'Vị trí của tôi'); b.textContent = '◎'; L.DomEvent.on(b, 'click', e => { L.DomEvent.stop(e); locate(true); }); return b; } });
map.addControl(new Gps());
function locate(fly, cb) {
  if (!navigator.geolocation) { alertSide('Thiết bị không hỗ trợ định vị.'); return; }
  const ok = p => { gpsPos = [p.coords.latitude, p.coords.longitude];
    if (!gpsMk) { gpsMk = L.circleMarker(gpsPos, { radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(map).bindTooltip('Vị trí của tôi'); gpsAcc = L.circle(gpsPos, { radius: p.coords.accuracy, color: '#1a73e8', weight: 1, fillOpacity: .1 }).addTo(map); }
    else { gpsMk.setLatLng(gpsPos); gpsAcc.setLatLng(gpsPos).setRadius(p.coords.accuracy); }
    if (fly) { map.setView(gpsPos, Math.max(map.getZoom(), 18)); fly = false; } if (cb) { const f = cb; cb = null; f(gpsPos, p.coords.accuracy); } };
  const bad = e => alertSide(e.code === 1 ? 'Chưa cho phép trình duyệt dùng vị trí. Bật quyền vị trí cho trang này rồi thử lại.' : 'Chưa lấy được vị trí. Ra chỗ thoáng hoặc bật GPS rồi thử lại.');
  if (gpsWatch === null) gpsWatch = navigator.geolocation.watchPosition(ok, bad, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  else if (gpsPos) ok({ coords: { latitude: gpsPos[0], longitude: gpsPos[1], accuracy: gpsAcc ? gpsAcc.getRadius() : 30 } });
  if (cb && !gpsPos) navigator.geolocation.getCurrentPosition(ok, bad, { enableHighAccuracy: true, timeout: 20000 });
}
function alertSide(t) { const m = side.querySelector('#sMsg'); if (m) m.textContent = t; else side.insertAdjacentHTML('afterbegin', `<p class="warn">${esc(t)}</p>`); }

// dữ liệu nền
const LOP = { do_thi: 'Đường đô thị TTQLHT quản lý', do_thi_doan: 'Đoạn đường đô thị (theo danh mục)', dt_doan: 'Đường tỉnh – đoạn theo danh mục', tuyen_moi: 'Đường tỉnh', cau: 'Cầu', coc_km: 'Cọc Km tính toán', nguy_hiem: 'Điểm nguy hiểm mùa mưa bão', tap_ket: 'Điểm tập kết vật tư, thiết bị', tuyen_tranh: 'Tuyến tránh, phân luồng', coc_h: 'Cọc H hiện trạng' };
const ll = c => [c[1], c[0]];
const nhom = f => { const r = (f.tt || []).find(x => x[0] === 'Nhóm đường (DT 2027-2029)'); return r ? String(r[1]) : ''; };
fetch('quy_tac/hoa_khanh.json').then(r => r.json()).then(j => {
  D = j;
  for (const w of j.lang) L.polygon(w.c.map(p => p[0].map(ll)), { color: '#8a8d99', weight: 1, fill: false, dashArray: '4 4', interactive: false }).addTo(L_RANH);
  const hk = L.polygon(j.ranh.c.map(p => p.map(r => r.map(ll))), { color: '#b3122e', weight: 3, dashArray: '10 5 2 5', fill: false, interactive: false }).addTo(L_RANH);
  map.fitBounds(hk.getBounds(), { padding: [10, 10] });
  for (const f of j.kcht) {
    if (f.g === 'P') {
      const col = f.l === 'cau' ? '#7a3fb0' : '#6f727d';
      const m = L.circleMarker(ll(f.c), { radius: f.l === 'cau' ? 6 : 3, color: '#fff', weight: 1, fillColor: col, fillOpacity: 1 }).addTo(L_DIEM);
      m.on('click', e => { L.DomEvent.stop(e); showFeature(f, e.latlng); });
      if (f.l === 'coc_km') m.bindTooltip(f.n, { permanent: false });
      continue;
    }
    let col = '#3b78e7', w = 4; if (f.l === 'do_thi' && /^I(?!I)/.test(nhom(f))) { col = '#1a4fb5'; w = 5; }
    if (f.l === 'dt_doan' || f.l === 'tuyen_moi') { col = '#7a3fb0'; w = 4; }
    if (f.l === 'do_thi_doan') { col = '#00b8d4'; w = 3; }
    const ln = L.polyline(f.c.map(r => r.map(ll)), { color: col, weight: w, opacity: .85, dashArray: f.l === 'do_thi_doan' ? '6 5' : null }).addTo(L_DUONG);
    ln.bindTooltip(f.n, { sticky: true }); ln.on('click', e => { L.DomEvent.stop(e); showFeature(f, e.latlng, ln); });
  }
  for (const f of j.pctt) {
    const p = f.p;
    if (f.g === 'P') {
      const col = p.nhom === 'nguy_hiem' ? '#0a8bd1' : p.nhom === 'tap_ket' ? '#1f6b3a' : '#6f727d';
      const m = L.circleMarker(ll(f.c), { radius: p.nhom === 'nguy_hiem' ? 8 : 6, color: '#fff', weight: 2, fillColor: col, fillOpacity: 1 }).addTo(L_DIEM);
      m.on('click', e => { L.DomEvent.stop(e); showFeature({ n: p.ten || p.ma || '', l: p.nhom, p, g: 'P', c: f.c, src: 'pctt' }, e.latlng); });
    } else {
      const ln = L.polyline(f.c.map(r => r.map(ll)), { color: '#0a8bd1', weight: 3, dashArray: '6 5' }).addTo(L_DIEM);
      ln.on('click', e => { L.DomEvent.stop(e); showFeature({ n: p.ten || p.ma || '', l: p.nhom, p, g: 'L', c: f.c, src: 'pctt' }, e.latlng, ln); });
    }
  }
  showHome(); refresh();
}).catch(() => { side.innerHTML = '<p class="warn">Không tải được dữ liệu bản đồ phường. Tải lại trang.</p>'; });
// kiệt OSM: chỉ tải khi bật lớp
let osm = null;
map.on('overlayadd', e => { if (e.layer === L_KIET && !osm) loadOsm(); });
const OL = { chinh: 'Đường chính', nhanh: 'Đường nhánh, khu dân cư', kiet: 'Kiệt, hẻm, đường nội bộ', loidi: 'Lối đi bộ, đường mòn' };
const SURF = { asphalt: 'Nhựa', concrete: 'Bê tông', 'concrete:plates': 'Tấm bê tông', paved: 'Đã trải mặt', paving_stones: 'Gạch lát', unpaved: 'Chưa trải mặt', gravel: 'Cấp phối, sỏi', dirt: 'Đất', ground: 'Đất', compacted: 'Đất nện', sand: 'Cát' };
function loadOsm() {
  fetch('quy_tac/osm_hk.json').then(r => r.json()).then(j => {
    osm = j.f || [];
    for (const f of osm) {
      const ln = L.polyline(f.c.map(r => r.map(ll)), { color: f.l === 'kiet' ? '#ff6d00' : f.l === 'loidi' ? '#8d6e63' : '#f9a825', weight: f.l === 'kiet' ? 3 : 4, opacity: .8, dashArray: f.l === 'loidi' ? '3 4' : null }).addTo(L_KIET);
      if (f.n) ln.bindTooltip(f.n, { sticky: true });
      ln.on('click', e => { L.DomEvent.stop(e); showOsm(f, e.latlng, ln); });
    }
    const dl = $('#qtRoads'); if (dl) dl.innerHTML = [...new Set(osm.filter(x => x.n).map(x => x.n))].sort((a, b) => a.localeCompare(b, 'vi')).map(n => `<option value="${esc(n)}">`).join('');
  }).catch(() => { });
}

// ---------------- bảng bên ----------------
const gmap = (la, lo) => `<a href="https://www.google.com/maps?q=${la.toFixed(6)},${lo.toFixed(6)}" target="_blank" rel="noopener">Mở Google Maps tại điểm này</a>`;
function hl(layer) { L_SEL.clearLayers(); if (!layer) return; if (layer.getLatLngs) L.polyline(layer.getLatLngs(), { color: '#ffcc00', weight: 12, opacity: .6, interactive: false }).addTo(L_SEL); }
function showHome() {
  curCase = null; hl(null); if (!D) return; const p = D.ranh.p; const roads = D.kcht.filter(f => f.l === 'do_thi');
  side.innerHTML = `<h4>Phường Hòa Khánh</h4><p class="sub">Bấm vào đường, điểm, vụ việc trên bản đồ để xem thông tin. Đổi nền Vệ tinh / Giao thông / Địa hình ở nút lớp góc phải bản đồ.</p>
  <table class="kv"><tr><td>Dân số</td><td>${Number(p.dan_so).toLocaleString('vi-VN')} người</td></tr><tr><td>Diện tích</td><td>${Number(p.dtich_km2).toLocaleString('vi-VN')} km²</td></tr><tr><td>Mật độ</td><td>${Math.round(p.matdo_km2).toLocaleString('vi-VN')} người/km²</td></tr><tr><td>Giáp ranh</td><td>Liên Chiểu, Hải Vân, Thanh Khê, An Khê, Hòa Vang</td></tr></table>
  ${me ? `<div class="actions"><button class="btn" type="button" data-newcase>＋ Ghi vụ việc</button><button class="btn ghost" type="button" data-newcase="gps">Ghi tại vị trí của tôi</button></div>` : `<div class="actions"><button class="btn" type="button" data-login>Đăng nhập để ghi vụ việc</button></div>`}
  <label for="qtFind">Tìm đường, kiệt</label><input id="qtFind" list="qtRoads" placeholder="Nguyễn Sinh Sắc, Kiệt 142 Tô Hiệu…"><datalist id="qtRoads">${roads.map(f => `<option value="${esc(f.n)}">`).join('')}</datalist>
  <details class="sec"><summary>Đường TTQLHT quản lý (${roads.length})</summary><table class="kv">${roads.map(f => `<tr data-road="${esc(f.n)}" style="cursor:pointer"><td>${esc(f.n)}</td><td>Nhóm ${esc(nhom(f) || '–')}</td></tr>`).join('')}</table></details>`;
  if (osm) { const dl = $('#qtRoads'); dl.innerHTML += [...new Set(osm.filter(x => x.n).map(x => x.n))].map(n => `<option value="${esc(n)}">`).join(''); }
}
function showFeature(f, at, layer) {
  curCase = null; hl(layer); let rows = [];
  if (f.src === 'pctt') { const p = f.p; rows = p.thong_tin && typeof p.thong_tin === 'object' ? Object.entries(p.thong_tin) : [['Tuyến', p.tuyen], ['Lý trình', p.ly_trinh], ['Mô tả', p.mo_ta]].filter(r => r[1]); }
  else rows = (f.tt || []).filter(r => !/^(Nguồn|Mã đối tượng|Cơ quan chủ quản|— Thông tin|Cập nhật danh mục)/.test(r[0]));
  const tr = r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`, main = rows.slice(0, 9), more = rows.slice(9);
  side.innerHTML = `<h4>${esc(f.n)}</h4><p class="sub">${esc(LOP[f.l] || f.l)}</p><table class="kv">${main.map(tr).join('')}</table>${more.length ? `<details class="sec"><summary>Thông tin khác (${more.length})</summary><table class="kv">${more.map(tr).join('')}</table></details>` : ''}
  <p>${gmap(at.lat, at.lng)}</p><div class="actions">${me ? `<button class="btn" type="button" data-addhere="${at.lat},${at.lng}">Ghi vụ việc tại đây</button>` : ''}<button class="btn ghost" type="button" data-home>Về thông tin phường</button></div>`;
}
function showOsm(f, at, layer) {
  curCase = null; hl(layer);
  const rows = [['Loại', OL[f.l] || ''], ['Chiều dài trong phường', f.m.toLocaleString('vi-VN') + ' m'], ['Bề rộng', f.w ? f.w + ' m' : 'Chưa có'], ['Mặt đường', SURF[f.s] || f.s || ''], ['Một chiều', f.o === 'yes' ? 'Có' : '']].filter(r => r[1]);
  side.innerHTML = `<h4>${esc(f.n || 'Kiệt, hẻm chưa có tên')}</h4><p class="sub">Đường, kiệt từ OpenStreetMap – chưa phải số liệu quản lý chính thức</p><table class="kv">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
  <p>${gmap(at.lat, at.lng)}</p><div class="actions">${me ? `<button class="btn" type="button" data-addhere="${at.lat},${at.lng}">Ghi vụ việc tại đây</button>` : ''}<button class="btn ghost" type="button" data-home>Về thông tin phường</button></div>`;
}

// ---------------- quy trình xử lý ----------------
const TPL = {
  gp: [['kt', 'Kiểm tra hiện trường, chụp ảnh'], ['bb', 'Lập biên bản; buộc chấm dứt hành vi (Đ87.1 NĐ 339)'], ['dk', 'Xác định đủ / không đủ điều kiện cấp phép (Đ85.1–2)'], ['qd', 'Ra quyết định xử phạt hoặc chuyển hồ sơ UBND TP'], ['gp', 'Chủ đầu tư xuất trình giấy phép xây dựng', { from: 'qd', days: 35, note: '35 ngày (nhà ở riêng lẻ, công trình khác) hoặc 120 ngày (công trình BC KT-KT, NCKT) kể từ ngày ban hành quyết định – Đ85.2.a. Sửa hạn nếu là công trình lớn.' }], ['kths', 'Kiểm tra hiện trạng, lập biên bản kiểm tra', { from: 'gp', days: 5, note: 'Tối đa 05 ngày kể từ ngày xuất trình giấy phép – Đ85.2.d.' }], ['pd', 'Không có giấy phép: thông báo tự phá dỡ, cưỡng chế', { note: 'Đ85.2.c, Đ85.2.đ–e.' }], ['xong', 'Kết thúc hồ sơ']],
  lun: [['kt', 'Kiểm tra hiện trường, chụp ảnh nhà lân cận'], ['bb', 'Lập biên bản; yêu cầu tạm dừng thi công; báo UBND phường (Đ87.2.a)'], ['gd', 'Trưng cầu giám định (nếu cần); di dời người, tài sản khi nguy cơ sập'], ['tt', 'UBND phường tổ chức thỏa thuận bồi thường (Đ87.2.b)'], ['qd', 'Ra quyết định xử phạt hoặc chuyển hồ sơ'], ['vb', 'Nhận đủ văn bản đã bồi thường và đã chấp hành quyết định'], ['tb', 'Thông báo cho tiếp tục thi công', { from: 'vb', days: 3, note: 'Trong 03 ngày kể từ ngày nhận đủ văn bản – Đ87.2.c.' }], ['xong', 'Kết thúc hồ sơ']],
  chung: [['kt', 'Kiểm tra hiện trường, chụp ảnh'], ['bb', 'Lập biên bản vi phạm hành chính'], ['xm', 'Xác minh: đo đạc, ranh giới, hồ sơ cấp phép, loại đất'], ['qd', 'Ra quyết định xử phạt hoặc chuyển hồ sơ UBND TP'], ['np', 'Theo dõi nộp phạt'], ['kp', 'Thực hiện biện pháp khắc phục hậu quả'], ['xong', 'Kết thúc hồ sơ']]
};
const tplFor = hv => ['25-4', '25-6', '25-7', '25-8'].includes(hv) ? 'gp' : hv === '25-5' ? 'lun' : 'chung';
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function dueOf(c, k) { const tp = TPL[c.tpl || tplFor(c.hv)] || TPL.chung, b = c.b || {}, st = b[k] || {}; if (st.h) return st.h; const cfg = (tp.find(x => x[0] === k) || [])[2]; if (cfg && cfg.from && cfg.days && b[cfg.from] && b[cfg.from].d) return addDays(b[cfg.from].d, cfg.days); return ''; }
function dueTxt(d) { if (!d) return null; const n = Math.round((new Date(d + 'T00:00:00Z') - new Date(today() + 'T00:00:00Z')) / 864e5); return n < 0 ? { late: 1, t: `Quá hạn ${-n} ngày` } : n === 0 ? { late: 0, t: 'Đến hạn hôm nay' } : { late: 0, t: `Còn ${n} ngày` }; }
function autoTt(c) { const b = c.b || {}; if (b.xong && b.xong.x) return 2; const tp = TPL[c.tpl || tplFor(c.hv)] || TPL.chung; return tp.slice(2).some(x => b[x[0]] && b[x[0]].x) ? 1 : 0; }
const caseById = id => cases.find(c => c.id === id);
const canEditCase = c => !!me && (isMgr() || c.nguoi_tao === me.username);

// ---------------- dữ liệu ----------------
async function load() {
  if (!session()) { renderWho(); refresh(); return; }
  $('#dbNote').textContent = 'Đang tải vụ việc, nhiệm vụ…';
  try { const d = await call({ action: 'qt_list' }); cases = d.vuviec || []; tasks = d.nhiemvu || []; loaded = true; $('#dbNote').textContent = `Lưu trong Google Sheet của Trung tâm · cập nhật lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.`; }
  catch (err) { $('#dbNote').textContent = 'Chưa tải được: ' + err.message; }
  refresh(); if (curCase) { const c = caseById(curCase); if (c && !side.contains(document.activeElement)) showCase(c); }
}
setInterval(() => { if (document.visibilityState === 'visible' && session()) load(); }, Math.max(30, Number(window.SUCO_REFRESH_SECONDS) || 60) * 1000);
function putCase(it) { cases = cases.filter(c => c.id !== it.id).concat(it); refresh(); return it; }
function putTask(it) { tasks = tasks.filter(t => t.id !== it.id).concat(it); refresh(); return it; }
let busy = Promise.resolve();
const saveCase = (rec, onlySteps) => (busy = busy.then(() => call({ action: 'qt_vv_save', data: rec, onlySteps: !!onlySteps })).then(d => putCase(d.item)));
const saveTask = rec => call({ action: 'qt_nv_save', data: rec }).then(d => putTask(d.item));

// ---------------- vẽ vụ việc, nhiệm vụ ----------------
function drawPins() {
  L_VV.clearLayers(); L_NV.clearLayers();
  for (const c of cases) { if (!isFinite(c.lat)) continue; const m = L.circleMarker([c.lat, c.lng], { radius: 9, color: '#fff', weight: 3, fillColor: STC[c.tt | 0], fillOpacity: 1 }).addTo(L_VV); m.bindTooltip(c.dc || c.hvT || 'Vụ việc'); m.on('click', e => { L.DomEvent.stop(e); showCase(c); }); }
  for (const t of tasks) { if ((t.tt | 0) === 2 || t.lat == null) continue; const late = t.han && t.han < today(); const m = L.circleMarker([t.lat, t.lng], { radius: 7, color: '#fff', weight: 2, dashArray: '2 2', fillColor: late ? '#b3122e' : '#5b3fc4', fillOpacity: 1 }).addTo(L_NV); m.bindTooltip('Nhiệm vụ: ' + t.ten); m.on('click', e => { L.DomEvent.stop(e); showTask(t); }); }
  if (draft && draft.lat != null) L.circleMarker([draft.lat, draft.lng], { radius: 11, color: '#b3122e', weight: 3, dashArray: '3 3', fill: false }).addTo(L_VV);
}
function refresh() {
  drawPins(); renderList(); renderTasks(); renderDue();
  const open = cases.filter(c => (c.tt | 0) < 2).length, lateN = dueItems().filter(x => x.late).length;
  $('#kpi').innerHTML = me ? `<span><b>${cases.length}</b> vụ việc</span><span><b>${open}</b> chưa xong</span><span><b${lateN ? ' style="color:var(--red)"' : ''}>${lateN}</b> việc quá hạn</span><span><b>${tasks.filter(t => (t.tt | 0) < 2).length}</b> nhiệm vụ đang mở</span>` : '';
}
function listed() { const q = $('#cQ').value.trim().toLowerCase(), s = $('#cSt').value; return cases.filter(c => (s === '' || String(c.tt | 0) === s) && (!q || [c.dc, c.hvT, c.ghi, c.dtg, c.cc].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.ngay || '').localeCompare(a.ngay || '') || String(b.t).localeCompare(String(a.t))); }
function renderList() { const L2 = listed(); $('#cTb').innerHTML = L2.length ? L2.map(c => `<tr data-c="${esc(c.id)}" tabindex="0"><td>${esc(fmtN(c.ngay))}</td><td>${esc(c.dc || '–')}</td><td>${esc(c.hvT)}</td><td class="n">${esc(c.khung || '–')}</td><td><span class="st st${c.tt | 0}">${ST[c.tt | 0]}</span></td></tr>`).join('') : `<tr><td colspan="5">${loaded ? (cases.length ? 'Không có vụ việc khớp bộ lọc.' : 'Chưa có vụ việc. Bấm “Ghi vụ việc mới” rồi chạm vị trí trên bản đồ, hoặc “Ghi vụ này lên bản đồ” ở phần tính phạt.') : ''}</td></tr>`; }
function goCase(c) { map.setView([c.lat, c.lng], Math.max(map.getZoom(), 18)); showCase(c); $('#ban-do').scrollIntoView({ behavior: 'smooth' }); }

function showCase(c) {
  curCase = c.id; hl(null); const tp = TPL[c.tpl || tplFor(c.hv)] || TPL.chung, b = c.b || {}; const done = tp.filter(x => b[x[0]] && b[x[0]].x).length, ed = me ? '' : ' disabled';
  const steps = tp.map(([k, name, cfg]) => { const st = b[k] || {}, due = dueOf(c, k), dl = st.x ? null : dueTxt(due);
    return `<div class="stp${st.x ? ' ok' : ''}${dl && dl.late ? ' late' : ''}"><label class="chk"><input type="checkbox" data-sx="${k}"${st.x ? ' checked' : ''}${ed}> ${esc(name)}</label>
    <div class="stpm">${st.x ? `<span>Ngày làm <input type="date" data-sd="${k}" value="${esc(st.d || '')}"${ed}></span>` : `<span>Hạn <input type="date" data-sh="${k}" value="${esc(due || '')}"${ed}></span>`}${dl ? `<b class="${dl.late ? 'lt' : 'ok2'}">${esc(dl.t)}</b>` : ''}</div>${cfg && cfg.note && !st.x ? `<p class="hint" style="margin:2px 0 0;padding-left:32px">${esc(cfg.note)}</p>` : ''}</div>`; }).join('');
  const anh = (c.anh || []).map((a, i) => `<button type="button" class="thumb" data-ph="${i}" aria-label="Xem ảnh ${i + 1}"><img src="${esc(a.thumb)}" alt="Ảnh hiện trường ${i + 1}" loading="lazy" referrerpolicy="no-referrer"></button>`).join('');
  const tk = tasks.filter(x => x.vv === c.id);
  side.innerHTML = `<h4>${esc(c.dc || 'Vụ việc chưa ghi địa chỉ')}</h4><p class="sub"><span class="st st${c.tt | 0}">${ST[c.tt | 0]}</span> · ${esc(c.id)} · lập ${esc(fmtN(c.ngay))} · ${done}/${tp.length} bước</p>
  <table class="kv"><tr><td>Hành vi</td><td>${esc(c.hvT)}</td></tr><tr><td>Căn cứ</td><td>${esc(c.cc)}</td></tr><tr><td>Khung phạt</td><td>${esc(c.khung || '–')}</td></tr><tr><td>Đối tượng</td><td>${esc(c.dtg || '–')}</td></tr><tr><td>Ghi chú</td><td>${esc(c.ghi || '–')}</td></tr><tr><td>Người ghi</td><td>${esc(c.tao || '–')}${c.sua_boi ? ' · sửa: ' + esc(c.sua_boi) : ''}</td></tr></table>
  <details open class="sec"><summary>Các bước xử lý</summary><div class="steps">${steps}</div></details>
  <details open class="sec"><summary>Ảnh hiện trường (${(c.anh || []).length})</summary><div class="thumbs">${anh || '<p class="hint" style="margin:0">Chưa có ảnh.</p>'}</div>
  ${me ? `<label class="btn ghost upl">＋ Chụp / thêm ảnh<input type="file" accept="image/*" multiple data-up="${esc(c.id)}" hidden></label>` : ''}<p class="hint" id="upMsg" role="status"></p></details>
  <details open class="sec"><summary>Nhiệm vụ liên quan (${tk.length})</summary>${tk.map(x => `<p style="margin:4px 0"><button type="button" class="lnk" data-task="${esc(x.id)}">${esc(x.ten)}</button> · <span class="st ts${x.tt | 0}">${TST[x.tt | 0]}</span>${x.han ? ' · hạn ' + esc(fmtN(x.han)) : ''}</p>`).join('')}
  ${me ? `<button class="btn ghost" type="button" data-newtask="${esc(c.id)}" style="margin-top:6px">＋ Giao nhiệm vụ cho vụ này</button>` : ''}</details>
  <p>${gmap(c.lat, c.lng)}</p><div class="actions">${canEditCase(c) ? `<button class="btn" type="button" data-edit="${esc(c.id)}">Sửa</button>` : ''}<button class="btn ghost" type="button" data-calc="${esc(c.id)}">Mở ở phần tính phạt</button>${isMgr() ? `<button class="btn ghost" type="button" data-del="${esc(c.id)}">Xóa</button>` : ''}</div><p class="hint" id="sMsg" role="status"></p>`;
}
function showForm(c) {
  curCase = null; const H = window.QTP ? QTP.H : [], LV = window.QTP ? QTP.LV : {};
  side.innerHTML = `<h4>${c.id ? 'Sửa vụ việc' : 'Ghi vụ việc mới'}</h4><p class="sub">Tọa độ ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)} · ${gmap(c.lat, c.lng)}</p>
  <form id="fCase"><label for="fDc">Vị trí, địa chỉ</label><input id="fDc" value="${esc(c.dc || '')}" placeholder="Số nhà, tên đường, tổ dân phố">
  <label for="fHv">Hành vi vi phạm</label><select id="fHv">${Object.entries(LV).map(([k, v]) => `<optgroup label="${esc(v)}">${H.filter(h => h.lv === k).map(h => `<option value="${h.id}"${h.id === c.hv ? ' selected' : ''}>${esc(h.t)}</option>`).join('')}</optgroup>`).join('')}</select>
  <label for="fKh">Khung phạt</label><input id="fKh" value="${esc(c.khung || '')}" placeholder="Lấy từ phần tính phạt">
  <label for="fDt">Đối tượng (tên, địa chỉ)</label><input id="fDt" value="${esc(c.dtg || '')}">
  <div class="row2"><div><label for="fNg">Ngày lập biên bản</label><input id="fNg" type="date" value="${esc(c.ngay || today())}"></div><div><label for="fTt">Tình trạng</label><select id="fTt">${ST.map((s, i) => `<option value="${i}"${(c.tt | 0) === i ? ' selected' : ''}>${s}</option>`).join('')}</select></div></div>
  <label for="fGh">Ghi chú</label><textarea id="fGh">${esc(c.ghi || '')}</textarea>
  <div class="actions"><button class="btn" type="submit">Lưu vụ việc</button><button class="btn ghost" type="button" id="fCancel">Hủy</button></div><p class="hint" id="fMsg" role="status"></p></form>`;
  $('#fHv').addEventListener('change', e => { $('#fKh').value = window.QTP && e.target.value === QTP.S.hv ? $('#rKhung').textContent : ''; });
  $('#fCancel').addEventListener('click', () => { draft = null; drawPins(); c.id ? showCase(caseById(c.id) || c) : showHome(); });
  $('#fCase').addEventListener('submit', async e => {
    e.preventDefault(); const h = H.find(x => x.id === $('#fHv').value) || {};
    const rec = { id: c.id || '', lat: c.lat, lng: c.lng, dc: $('#fDc').value.trim(), hv: h.id || '', hvT: h.t || '', cc: h.c || '', khung: $('#fKh').value.trim(), dtg: $('#fDt').value.trim(), ngay: $('#fNg').value, tt: +$('#fTt').value, ghi: $('#fGh').value.trim(), anh: c.anh || [] };
    const has = c.b && Object.keys(c.b).length; rec.tpl = has ? (c.tpl || tplFor(c.hv)) : tplFor(rec.hv); rec.b = has ? c.b : { kt: { x: 1, d: rec.ngay }, bb: { x: 1, d: rec.ngay } }; if (!has) rec.tt = autoTt(rec);
    $('#fMsg').textContent = 'Đang lưu…';
    try { draft = null; const it = await saveCase(rec); showCase(it); } catch (err) { $('#fMsg').textContent = 'Chưa lưu được: ' + err.message; }
  });
}
function setStep(id, k, patch) {
  const c = caseById(id); if (!c) return; const rec = JSON.parse(JSON.stringify(c)); rec.b = rec.b || {}; rec.tpl = rec.tpl || tplFor(rec.hv);
  const st = { ...(rec.b[k] || {}), ...patch }; if (patch.x === 1 && !st.d) st.d = today(); if (patch.x === 0) delete st.x; rec.b[k] = st; rec.tt = autoTt(rec);
  putCase(rec); showCase(rec);
  saveCase(rec, true).then(it => { if (curCase === id && !side.contains(document.activeElement)) showCase(it); }).catch(err => { const m = $('#sMsg'); if (m) m.textContent = 'Chưa lưu được: ' + err.message; });
}
// ảnh: thu nhỏ 1600px rồi gửi lên Drive qua máy chủ
async function shrink(file) { try { const bm = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bm.width, bm.height)); const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); return await new Promise(r => cv.toBlob(b => r(b || file), 'image/jpeg', .82)); } catch (e) { return file; } }
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
async function uploadPhotos(id, files) {
  const msg = $('#upMsg'); let ok = 0;
  for (const f of files) {
    if (msg) msg.textContent = `Đang tải ảnh ${ok + 1}/${files.length}…`;
    try {
      const blob = await shrink(f); const mime = /^image\/(jpeg|png|webp)$/.test(blob.type) ? blob.type : 'image/jpeg';
      const up = await call({ action: 'qt_upload', vvId: id, mime, filename: f.name || 'anh.jpg', data: await b64(blob) });
      const c = caseById(id); if (!c) break; const rec = JSON.parse(JSON.stringify(c)); rec.anh = (rec.anh || []).concat({ id: up.fileId, t: new Date().toISOString(), ten: f.name || '', nguoi: me ? me.ho_ten : '' });
      await saveCase(rec, true); ok++;
    } catch (err) { if (msg) msg.textContent = 'Chưa tải được ảnh: ' + err.message; return; }
  }
  const c = caseById(id); if (c && curCase === id) showCase(c); const m2 = $('#upMsg'); if (m2) m2.textContent = `Đã thêm ${ok} ảnh.`;
}
let lb = null;
function openLb(id, i) {
  const c = caseById(id); if (!c || !c.anh || !c.anh[i]) return; const a = c.anh[i]; lb = { id, i }; const big = String(a.thumb || '').replace(/sz=w\d+/, 'sz=w1800');
  $('#lb').innerHTML = `<div class="lbin" role="dialog" aria-modal="true" aria-label="Ảnh hiện trường"><img src="${esc(big)}" alt="Ảnh hiện trường ${i + 1}" referrerpolicy="no-referrer"><p>${esc(c.dc || '')} · ảnh ${i + 1}/${c.anh.length}${a.nguoi ? ' · ' + esc(a.nguoi) : ''}${a.t ? ' · ' + esc(new Date(a.t).toLocaleString('vi-VN')) : ''}</p>
  <div class="actions" style="justify-content:center">${i > 0 ? '<button class="btn ghost" type="button" data-lb="-1">← Trước</button>' : ''}${i < c.anh.length - 1 ? '<button class="btn ghost" type="button" data-lb="1">Sau →</button>' : ''}<a class="btn ghost" href="${esc(a.url)}" target="_blank" rel="noopener">Mở ảnh gốc</a>${isMgr() ? '<button class="btn ghost" type="button" data-lbdel>Xóa ảnh</button>' : ''}<button class="btn" type="button" data-lbx>Đóng</button></div></div>`;
  $('#lb').hidden = false; $('#lb').querySelector('[data-lbx]').focus();
}
const closeLb = () => { $('#lb').hidden = true; lb = null; };
$('#lb').addEventListener('click', async e => {
  const t = e.target; if (t === $('#lb') || t.closest('[data-lbx]')) return closeLb(); if (!lb) return;
  const mv = t.closest('[data-lb]'); if (mv) return openLb(lb.id, lb.i + +mv.dataset.lb);
  const dl = t.closest('[data-lbdel]'); if (dl) { if (!dl.dataset.sure) { dl.dataset.sure = '1'; dl.textContent = 'Bấm lần nữa để xóa hẳn ảnh'; return; }
    const c = caseById(lb.id); const a = c && c.anh[lb.i]; if (!a) return; try { const d = await call({ action: 'qt_photo_del', id: c.id, fileId: a.id }); putCase(d.item); closeLb(); showCase(d.item); } catch (err) { dl.textContent = 'Chưa xóa được: ' + err.message; } }
});
addEventListener('keydown', e => { if (e.key === 'Escape') { if (lb) closeLb(); $('#loginBox').hidden = true; } if (lb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const c = caseById(lb.id); const n = lb.i + (e.key === 'ArrowRight' ? 1 : -1); if (c && c.anh[n]) openLb(lb.id, n); } });

// ---------------- nhiệm vụ ----------------
function showTask(t) {
  curCase = null; hl(null); const c = t.vv ? caseById(t.vv) : null, dl = (t.tt | 0) < 2 ? dueTxt(t.han) : null;
  side.innerHTML = `<h4>${esc(t.ten)}</h4><p class="sub"><span class="st ts${t.tt | 0}">${TST[t.tt | 0]}</span>${t.uu ? ' · <b style="color:var(--red)">Ưu tiên</b>' : ''}${dl ? ` · <b class="${dl.late ? 'lt' : 'ok2'}">${esc(dl.t)}</b>` : ''}</p>
  <table class="kv"><tr><td>Hạn</td><td>${esc(fmtN(t.han) || '–')}</td></tr><tr><td>Người phụ trách</td><td>${esc(t.ng || '–')}</td></tr><tr><td>Nội dung</td><td>${esc(t.mt || '–')}</td></tr><tr><td>Vụ việc liên quan</td><td>${c ? `<button type="button" class="lnk" data-gocase="${esc(c.id)}">${esc(c.dc || c.hvT)}</button>` : '–'}</td></tr><tr><td>Người giao</td><td>${esc(t.tao || '–')}</td></tr></table>
  ${t.lat != null ? `<p>${gmap(t.lat, t.lng)}</p>` : ''}
  <div class="actions">${me ? `${(t.tt | 0) < 2 ? `<button class="btn" type="button" data-tdone="${esc(t.id)}">Đánh dấu xong</button>` : ''}<button class="btn ghost" type="button" data-tedit="${esc(t.id)}">Sửa</button>${isMgr() ? `<button class="btn ghost" type="button" data-tdel="${esc(t.id)}">Xóa</button>` : ''}` : ''}</div><p class="hint" id="sMsg" role="status"></p>`;
}
function showTaskForm(t) {
  curCase = null; const cs = cases.slice().sort((a, b) => (b.ngay || '').localeCompare(a.ngay || ''));
  side.innerHTML = `<h4>${t.id ? 'Sửa nhiệm vụ' : 'Nhiệm vụ mới'}</h4><form id="fTask"><label for="tTen">Việc cần làm</label><input id="tTen" required value="${esc(t.ten || '')}" placeholder="Ví dụ: Kiểm tra lại hiện trường sau 35 ngày">
  <label for="tMt">Nội dung, yêu cầu</label><textarea id="tMt">${esc(t.mt || '')}</textarea>
  <div class="row2"><div><label for="tHan">Hạn</label><input id="tHan" type="date" value="${esc(t.han || '')}"></div><div><label for="tNg">Người phụ trách</label><input id="tNg" value="${esc(t.ng || '')}" placeholder="Tên, bộ phận"></div></div>
  <div class="row2"><div><label for="tTt">Tình trạng</label><select id="tTt">${TST.map((s, i) => `<option value="${i}"${(t.tt | 0) === i ? ' selected' : ''}>${s}</option>`).join('')}</select></div><div><label for="tUu">Mức ưu tiên</label><select id="tUu"><option value="0">Bình thường</option><option value="1"${t.uu ? ' selected' : ''}>Ưu tiên</option></select></div></div>
  <label for="tVv">Gắn với vụ việc</label><select id="tVv"><option value="">Không gắn</option>${cs.map(c => `<option value="${esc(c.id)}"${t.vv === c.id ? ' selected' : ''}>${esc((c.dc || 'Chưa ghi địa chỉ') + ' – ' + (c.hvT || '').slice(0, 40))}</option>`).join('')}</select>
  <p class="hint">${t.lat != null ? `Vị trí: ${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}` : 'Chưa gắn vị trí (không bắt buộc).'} <button type="button" class="lnk" id="tPick">${t.lat != null ? 'Chọn lại vị trí' : 'Chọn vị trí trên bản đồ'}</button></p>
  <div class="actions"><button class="btn" type="submit">Lưu nhiệm vụ</button><button class="btn ghost" type="button" id="tCancel">Hủy</button></div><p class="hint" id="tMsg" role="status"></p></form>`;
  const read = () => ({ ...t, ten: $('#tTen').value.trim(), mt: $('#tMt').value.trim(), han: $('#tHan').value, ng: $('#tNg').value.trim(), tt: +$('#tTt').value, uu: +$('#tUu').value, vv: $('#tVv').value });
  $('#tVv').addEventListener('change', e => { const c = caseById(e.target.value); if (c && t.lat == null) { t.lat = c.lat; t.lng = c.lng; } });
  $('#tPick').addEventListener('click', () => startPick({ ...read(), kind: 'task' }));
  $('#tCancel').addEventListener('click', () => { t.id ? showTask(tasks.find(x => x.id === t.id) || t) : showHome(); });
  $('#fTask').addEventListener('submit', async e => { e.preventDefault(); const r = read(); if (!r.ten) return; delete r.kind; $('#tMsg').textContent = 'Đang lưu…';
    try { const it = await saveTask(r); showTask(it); } catch (err) { $('#tMsg').textContent = 'Chưa lưu được: ' + err.message; } });
}
function tListed() { const q = $('#kQ').value.trim().toLowerCase(), s = $('#kSt').value; return tasks.filter(t => (s === '' ? (t.tt | 0) < 2 : String(t.tt | 0) === s) && (!q || [t.ten, t.mt, t.ng].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.han || '9999').localeCompare(b.han || '9999') || (b.uu | 0) - (a.uu | 0)); }
function renderTasks() { const L2 = tListed(); $('#kTb').innerHTML = L2.length ? L2.map(t => { const dl = (t.tt | 0) < 2 ? dueTxt(t.han) : null, c = t.vv ? caseById(t.vv) : null;
  return `<tr data-task="${esc(t.id)}" tabindex="0"${dl && dl.late ? ' class="lateRow"' : ''}><td>${esc(fmtN(t.han) || '–')}${dl ? `<br><small class="${dl.late ? 'lt' : 'ok2'}">${esc(dl.t)}</small>` : ''}</td><td>${t.uu ? '⚑ ' : ''}${esc(t.ten)}</td><td>${esc(t.ng || '–')}</td><td>${esc(c ? (c.dc || c.hvT) : '–')}</td><td><span class="st ts${t.tt | 0}">${TST[t.tt | 0]}</span></td></tr>`; }).join('') : `<tr><td colspan="5">${loaded ? (tasks.length ? 'Không có nhiệm vụ khớp bộ lọc.' : 'Chưa có nhiệm vụ.') : ''}</td></tr>`; }
function dueItems() { const out = [];
  for (const c of cases) { if ((c.tt | 0) === 2) continue; const tp = TPL[c.tpl || tplFor(c.hv)] || TPL.chung, b = c.b || {}; for (const [k, name] of tp) { if (b[k] && b[k].x) continue; const d = dueOf(c, k); if (!d) continue; const dl = dueTxt(d); out.push({ d, late: dl.late, t: dl.t, ten: name, sub: c.dc || c.hvT, kind: 'c', id: c.id }); } }
  for (const t of tasks) { if ((t.tt | 0) === 2 || !t.han) continue; const dl = dueTxt(t.han); out.push({ d: t.han, late: dl.late, t: dl.t, ten: t.ten, sub: t.ng ? 'Phụ trách: ' + t.ng : 'Nhiệm vụ', kind: 't', id: t.id }); }
  return out.sort((a, b) => a.d.localeCompare(b.d)); }
function renderDue() { const lim = addDays(today(), 14), L2 = dueItems().filter(x => x.d <= lim); $('#dueN').textContent = L2.length ? `(${L2.length})` : '';
  $('#dueList').innerHTML = L2.length ? L2.map(x => `<li><button type="button" data-due="${x.kind}:${esc(x.id)}"><b class="${x.late ? 'lt' : 'ok2'}">${esc(x.t)}</b> · ${esc(fmtN(x.d))}<br>${esc(x.ten)}<small>${esc(x.sub || '')}</small></button></li>`).join('') : '<li class="hint" style="padding:8px 0">Không có việc nào đến hạn trong 14 ngày tới.</li>'; }

// ---------------- chọn vị trí ----------------
function startPick(d) { draft = d; $('#mPick').hidden = false; $('#qtMap').style.cursor = 'crosshair'; $('#ban-do').scrollIntoView({ behavior: 'smooth' }); }
function endPick() { $('#mPick').hidden = true; $('#qtMap').style.cursor = ''; }
function placed(lat, lng) { endPick(); const d = { ...(draft || {}), lat, lng }; if (d.kind === 'task') { draft = null; drawPins(); delete d.kind; showTaskForm(d); } else { draft = d; drawPins(); showForm(d); } }
map.on('click', e => { if (!$('#mPick').hidden) return placed(e.latlng.lat, e.latlng.lng); showHome(); });
$('#mPickX').addEventListener('click', () => { endPick(); draft = null; drawPins(); });
$('#mPickGps').addEventListener('click', () => locate(true, p => placed(p[0], p[1])));
const fromCalc = () => { if (!window.QTP) return {}; const h = QTP.H.find(x => x.id === QTP.S.hv) || {}; return { hv: h.id, khung: $('#rKhung') ? $('#rKhung').textContent : '' }; };
const needMe = () => { if (me) return true; openLogin(); return false; };

// ---------------- sự kiện ----------------
side.addEventListener('change', e => { const t = e.target; if (!curCase) return;
  if (t.dataset.sx) setStep(curCase, t.dataset.sx, { x: t.checked ? 1 : 0 });
  else if (t.dataset.sd !== undefined) setStep(curCase, t.dataset.sd, { d: t.value });
  else if (t.dataset.sh !== undefined) setStep(curCase, t.dataset.sh, { h: t.value });
  else if (t.dataset.up && t.files && t.files.length) uploadPhotos(t.dataset.up, [...t.files]); });
side.addEventListener('click', async e => { const t = e.target;
  const ph = t.closest('[data-ph]'); if (ph && curCase) return openLb(curCase, +ph.dataset.ph);
  const nc = t.closest('[data-newcase]'); if (nc) { if (!needMe()) return; if (nc.dataset.newcase === 'gps') { draft = fromCalc(); locate(true, p => placed(p[0], p[1])); } else startPick(fromCalc()); return; }
  const rd = t.closest('[data-road]'); if (rd) { findRoad(rd.dataset.road); return; }
  const nt = t.closest('[data-newtask]'); if (nt) { const c = caseById(nt.dataset.newtask); return showTaskForm({ vv: c.id, lat: c.lat, lng: c.lng, ten: '', tt: 0 }); }
  const tk = t.closest('[data-task]'); if (tk) { const x = tasks.find(y => y.id === tk.dataset.task); if (x) return showTask(x); }
  const gc = t.closest('[data-gocase]'); if (gc) { const c = caseById(gc.dataset.gocase); if (c) return goCase(c); }
  const td = t.closest('[data-tdone]'); if (td) { const x = tasks.find(y => y.id === td.dataset.tdone); if (x) { try { showTask(await saveTask({ ...x, tt: 2 })); } catch (err) { $('#sMsg').textContent = 'Chưa lưu được: ' + err.message; } } return; }
  const te = t.closest('[data-tedit]'); if (te) { const x = tasks.find(y => y.id === te.dataset.tedit); if (x) showTaskForm({ ...x }); return; }
  const tdl = t.closest('[data-tdel]'); if (tdl) { if (tdl.dataset.sure) { try { await call({ action: 'qt_nv_del', id: tdl.dataset.tdel }); tasks = tasks.filter(x => x.id !== tdl.dataset.tdel); refresh(); showHome(); } catch (err) { $('#sMsg').textContent = 'Chưa xóa được: ' + err.message; } } else { tdl.dataset.sure = '1'; tdl.textContent = 'Bấm lần nữa để xóa'; } return; }
  if (t.closest('[data-home]')) return showHome();
  const ah = t.closest('[data-addhere]'); if (ah) { if (!needMe()) return; const [la, lo] = ah.dataset.addhere.split(',').map(Number); draft = { ...fromCalc(), lat: la, lng: lo }; drawPins(); return showForm(draft); }
  const ed = t.closest('[data-edit]'); if (ed) { const c = caseById(ed.dataset.edit); if (c) showForm({ ...c }); return; }
  const ca = t.closest('[data-calc]'); if (ca) { const c = caseById(ca.dataset.calc); if (c && window.QTP && c.hv) QTP.pick(c.hv); return; }
  const de = t.closest('[data-del]'); if (de) { if (de.dataset.sure) { try { await call({ action: 'qt_vv_del', id: de.dataset.del }); cases = cases.filter(c => c.id !== de.dataset.del); refresh(); showHome(); } catch (err) { $('#sMsg').textContent = 'Chưa xóa được: ' + err.message; } } else { de.dataset.sure = '1'; de.textContent = 'Bấm lần nữa để xóa'; } }
});
side.addEventListener('change', e => { if (e.target.id === 'qtFind') findRoad(e.target.value); });
function findRoad(v) { v = String(v || '').trim().toLowerCase(); if (!v || !D) return;
  const f = D.kcht.find(x => x.g !== 'P' && x.n.toLowerCase() === v) || D.kcht.find(x => x.g !== 'P' && x.n.toLowerCase().includes(v));
  if (f) { const ln = L.polyline(f.c.map(r => r.map(ll))); map.fitBounds(ln.getBounds(), { padding: [30, 30] }); showFeature(f, ln.getBounds().getCenter(), ln); return; }
  const go = () => { const os = osm.filter(x => x.n && x.n.toLowerCase() === v); const o = os.length ? os : osm.filter(x => x.n && x.n.toLowerCase().includes(v)); if (!o.length) return; if (!map.hasLayer(L_KIET)) map.addLayer(L_KIET);
    const ln = L.polyline(o.flatMap(x => x.c.map(r => r.map(ll)))); map.fitBounds(ln.getBounds(), { padding: [40, 40] }); showOsm({ ...o[0], m: o.reduce((s, x) => s + x.m, 0) }, ln.getBounds().getCenter(), ln); };
  if (osm) go(); else { map.addLayer(L_KIET); const w = setInterval(() => { if (osm) { clearInterval(w); go(); } }, 200); setTimeout(() => clearInterval(w), 8000); } }
$('#cTb').addEventListener('click', e => { const r = e.target.closest('tr[data-c]'); if (r) { const c = caseById(r.dataset.c); if (c) goCase(c); } });
$('#kTb').addEventListener('click', e => { const r = e.target.closest('tr[data-task]'); if (!r) return; const x = tasks.find(y => y.id === r.dataset.task); if (!x) return; if (x.lat != null) map.setView([x.lat, x.lng], Math.max(map.getZoom(), 17)); showTask(x); $('#ban-do').scrollIntoView({ behavior: 'smooth' }); });
for (const id of ['#cTb', '#kTb']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { const r = e.target.closest('tr'); if (r) r.click(); } });
$('#cQ').addEventListener('input', renderList); $('#cSt').addEventListener('change', renderList);
$('#kQ').addEventListener('input', renderTasks); $('#kSt').addEventListener('change', renderTasks);
$('#cAdd').addEventListener('click', () => { if (needMe()) startPick(fromCalc()); });
$('#kAdd').addEventListener('click', () => { if (!needMe()) return; showTaskForm({ ten: '', tt: 0 }); $('#ban-do').scrollIntoView({ behavior: 'smooth' }); });
$('#dueList').addEventListener('click', e => { const b = e.target.closest('[data-due]'); if (!b) return; const [k, id] = b.dataset.due.split(':'); if (k === 'c') { const c = caseById(id); if (c) goCase(c); } else { const x = tasks.find(y => y.id === id); if (x) { showTask(x); $('#ban-do').scrollIntoView({ behavior: 'smooth' }); } } });
const tsv = (head, rows) => [head.join('\t')].concat(rows.map(r => r.map(v => String(v ?? '').replace(/[\t\n]/g, ' ')).join('\t'))).join('\n');
$('#cCopy').addEventListener('click', async () => { const L2 = listed(); try { await navigator.clipboard.writeText(tsv(['Mã', 'Ngày lập BB', 'Vị trí', 'Hành vi', 'Căn cứ', 'Khung phạt', 'Đối tượng', 'Tình trạng', 'Ghi chú', 'Vĩ độ', 'Kinh độ'], L2.map(c => [c.id, fmtN(c.ngay), c.dc, c.hvT, c.cc, c.khung, c.dtg, ST[c.tt | 0], c.ghi, c.lat, c.lng]))); $('#cMsg').textContent = `Đã sao chép ${L2.length} vụ – dán vào Excel.`; } catch (err) { $('#cMsg').textContent = 'Trình duyệt chặn sao chép.'; } });
$('#kCopy').addEventListener('click', async () => { const L2 = tListed(); try { await navigator.clipboard.writeText(tsv(['Hạn', 'Nhiệm vụ', 'Nội dung', 'Phụ trách', 'Vụ việc', 'Tình trạng'], L2.map(t => { const c = t.vv ? caseById(t.vv) : null; return [fmtN(t.han), t.ten, t.mt, t.ng, c ? (c.dc || c.hvT) : '', TST[t.tt | 0]]; }))); $('#kMsg').textContent = `Đã sao chép ${L2.length} nhiệm vụ.`; } catch (err) { $('#kMsg').textContent = 'Trình duyệt chặn sao chép.'; } });
const tm = $('#toMap'); if (tm) tm.addEventListener('click', () => { if (needMe()) startPick(fromCalc()); });

renderWho(); load();
// link mở sẵn một vụ việc: quy_tac.html?vv=VV-20261201-001
const qv = new URLSearchParams(location.search).get('vv'); if (qv) { const w = setInterval(() => { const c = caseById(qv); if (c) { clearInterval(w); goCase(c); } }, 400); setTimeout(() => clearInterval(w), 15000); }
})();
