// =====================================================================
// CHỈNH SỬA BẢN ĐỒ CHO QUẢN TRỊ VIÊN (bổ sung 18/11/2026)
// (28/11/2026) Vẽ / hiệu chỉnh tim tuyến THEO LÝ TRÌNH: chọn tuyến (VD ĐT.602), nhập Từ Km → Đến Km,
//   máy cắt đúng đoạn trên tim tuyến có sẵn (đoạn danh mục + cọc Km), xem trước rồi dùng.
//   Có ở: nút "📏 Theo lý trình" khi vẽ đường; "🛠 Quản trị bản đồ" → "📏 Đoạn QL/ĐT theo lý trình".
//   Bấm 📍 để lấy lý trình tại điểm chọn trên bản đồ; tích "Lấy điểm đầu làm gốc Km0+000" để đặt lại lý trình.
// (28/11/2026) Tuyến đang chọn (ô "Chọn tên đường", "Chọn nhiều tuyến", link ?duong=) luôn hiện TÊN ĐƯỜNG
//   dọc tuyến, kể cả khi đã đóng bảng thông tin (áp dụng cho mọi người xem, không riêng quản trị viên).
// (28/11/2026) Nhóm QL/ĐT: quản trị viên đưa tuyến bổ sung (ĐT.601, ĐT.602, tuyến tự vẽ…) vào nhóm
//   "Đường tỉnh / Quốc lộ – đoạn theo danh mục": hiện chung khi bật lớp, có tên tuyến, có trong ô chọn đường.
// (28/11/2026) Nối liền QL/ĐT: bật lớp Quốc lộ / Đường tỉnh thì vẽ thêm tim tuyến đầy đủ của ô chọn tuyến
//   (DT.geojson) bên dưới: đoạn trong danh mục nét liền đậm như cũ, đoạn ngoài danh mục nét đứt nhạt.
// - Đăng nhập tài khoản QUẢN TRỊ (admin) ở bảng "Sự cố hiện trường" sẽ thấy:
//   + Trong bảng thông tin của mọi đối tượng (đường đô thị, đoạn QL/ĐT, cầu, hầm, kè, phao, cọc Km…):
//     ✏️ Sửa thông tin · 📍 Sửa vị trí / vẽ lại · 🗑 Xóa · ↩ Về bản gốc · 🕘 Lịch sử
//   + Nút "🛠 Quản trị bản đồ" (góc dưới bên trái): thêm đối tượng mới (kể cả điểm ngập nước,
//     sạt lở PCTT), xem danh sách đã chỉnh sửa / đã xóa, tải GeoJSON đã gộp chỉnh sửa.
// - Chỉnh sửa lưu vào Google Sheet (trang BanDo_ChinhSua, lịch sử BanDo_LichSu) qua máy chủ
//   Apps Script của chức năng sự cố (Code.gs phiên bản 1.3). File GeoJSON trên GitHub giữ nguyên làm
//   dữ liệu gốc; mọi người mở bản đồ đều thấy bản đã sửa.
// Được nạp tự động bởi kcht_layer.js (không cần sửa index.html).
// =====================================================================
(function () {
    'use strict';
    // ===== CÔNG TẮC TÍNH NĂNG (28/11/2026): đổi true -> false để TẮT, false -> true để BẬT lại =====
    const BAT_TAT = {
        VE_THEO_LY_TRINH: true,   // Vẽ tuyến theo lý trình (📏), chọn điểm 📍 trên bản đồ, đặt gốc Km0+000 (chỉ quản trị viên)
        GIU_TEN_TUYEN: true,      // Giữ tên đường hiện trên tuyến đang chọn khi đóng bảng thông tin (mọi người xem)
        NHOM_QL_DT: true,         // Tuyến bổ sung (VD ĐT.601, ĐT.602) được đưa vào nhóm hiện chung với lớp Đường tỉnh / Quốc lộ
        NOI_LIEN_QL_DT: true      // Lớp Quốc lộ / Đường tỉnh hiện LIỀN MẠCH: lót tim tuyến đầy đủ (như ô chọn tuyến) dưới các đoạn danh mục
    };
    // ==================================================================================================
    const API = String(window.SUCO_API_URL || '').trim();
    if (!API || typeof map === 'undefined') return;

    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function session() {
        try {
            const s = JSON.parse(localStorage.getItem('sc_session') || 'null');
            return s && s.token && Date.parse(s.expires) > Date.now() ? s : null;
        } catch (e) { return null; }
    }
    const isAdmin = () => { const s = session(); return !!(s && s.user && s.user.vai_tro === 'admin'); };
    function toast(msg, type) {
        const el = document.createElement('div');
        el.className = 'sc-toast ' + (type || 'ok'); el.textContent = msg; el.style.zIndex = 10050;
        document.body.appendChild(el); setTimeout(() => el.remove(), 5000);
    }
    function fmt(iso) {
        const d = new Date(iso); if (isNaN(d)) return iso || '';
        const p = n => String(n).padStart(2, '0');
        return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
    }
    const clone = o => JSON.parse(JSON.stringify(o));

    // ---------- Loại đối tượng và mẫu thông tin cho đối tượng mới ----------
    const LOP = {
        do_thi: { ten: 'Đường đô thị (toàn tuyến)', kieu: 'line', mau: ['Loại=Đường đô thị', 'Tên tuyến (danh mục)', 'Điểm đầu', 'Điểm cuối', 'Số đoạn trong danh mục', 'Tổng chiều dài danh mục (km)', 'Phường (danh mục)', 'Cấp đường', 'Kết cấu mặt đường', 'Bề rộng mặt đường (m)', 'Năm đưa vào SD', 'Ghi chú'] },
        do_thi_doan: { ten: 'Đoạn đường đô thị', kieu: 'line', mau: ['Tuyến', 'Điểm đầu', 'Điểm cuối', 'Phường', 'Chiều dài DM (km)', 'Kết cấu mặt đường', 'Bề rộng mặt đường (m)', 'Ghi chú'] },
        ql_doan: { ten: 'Đoạn quốc lộ', kieu: 'line', mau: ['Tên tuyến', 'Từ Km', 'Đến Km', 'Chiều dài đang quản lý, bảo trì (km)', 'Cấp đường', 'Số làn xe', 'Bề rộng mặt đường (m)', 'Kết cấu mặt đường', 'Đơn vị bảo trì', 'Phường/xã (theo ranh giới)', 'Ghi chú'] },
        dt_doan: { ten: 'Đoạn đường tỉnh', kieu: 'line', mau: ['Tên tuyến', 'Từ Km / Điểm đầu', 'Đến Km / Điểm cuối', 'Chiều dài (km)', 'Cấp đường', 'Bề rộng mặt đường (m)', 'Kết cấu mặt đường', 'Đơn vị bảo trì', 'Phường/xã (theo ranh giới)', 'Ghi chú'] },
        tuyen_moi: { ten: 'Tuyến bổ sung (như ĐT.601, ĐT.602)', kieu: 'line', mau: ['Loại', 'Lý trình đầu/cuối', 'Chiều dài (km)', 'Ghi chú'] },
        khac_duong: { ten: 'Tuyến / đường khác', kieu: 'line', mau: ['Loại', 'Mô tả', 'Chiều dài (km)', 'Ghi chú'] },
        cau: { ten: 'Cầu', kieu: 'point', mau: ['Tên cầu', 'Tuyến', 'Lý trình tim cầu', 'Vượt', 'Chiều dài toàn cầu (m)', 'Chiều rộng toàn cầu (m)', 'Kết cấu nhịp chính', 'Tải trọng thiết kế', 'Năm xây dựng', 'Tình trạng cầu', 'Phường/xã (theo ranh giới)', 'Ghi chú'] },
        ham: { ten: 'Hầm đường bộ', kieu: 'point', mau: ['Tên hầm', 'Vị trí', 'Chiều dài (m)', 'Bề rộng (m)', 'Năm đưa vào SD', 'Ghi chú'] },
        ke_hao: { ten: 'Kè, hào kỹ thuật, sàn', kieu: 'point', mau: ['Loại', 'Tên', 'Vị trí', 'Quy mô', 'Năm hoàn thành', 'Ghi chú'] },
        bao_hieu: { ten: 'Phao, biển báo hiệu đường thủy nội địa', kieu: 'point', mau: ['Loại', 'Tên', 'Vị trí', 'Ghi chú'] },
        coc_km: { ten: 'Cọc Km', kieu: 'point', mau: [] },
        cau_osm: { ten: 'Cầu chưa có trong danh mục', kieu: 'point', mau: ['Tên cầu (OSM)', 'Tuyến', 'Ghi chú'] },
        khac_diem: { ten: 'Điểm khác', kieu: 'point', mau: ['Loại', 'Mô tả', 'Ghi chú'] }
    };
    // Thuộc tính phụ quyết định màu / nhóm
    const PROPS = {
        do_thi: [['st', 'Màu tuyến', [['ok', 'Xanh – khớp chiều dài danh mục'], ['dai', 'Cam – dài hơn phạm vi quản lý'], ['ngan', 'Đỏ – ngắn hơn danh mục']]]],
        ql_doan: [['hc', 'Lý trình', [[1, 'Đã hiệu chỉnh theo cọc (đỏ)'], [0, 'Ước tính (cam)']]]],
        dt_doan: [['hc', 'Lý trình', [[1, 'Đã hiệu chỉnh theo cọc (xanh)'], [0, 'Ước tính (tím)']]]],
        cau: [['nhom', 'Nhóm cầu', [['ql', 'Cầu trên quốc lộ (đỏ)'], ['dt', 'Cầu trên đường tỉnh (xanh)'], ['nt', 'Cầu nội thị, cầu khác (tím)']]]]
    };
    const ROUTE_PROP = { ql_doan: 1, dt_doan: 1, coc_km: 1, cau_osm: 1 };   // có thuộc tính "tuyen"

    // =================================================================
    // (28/11/2026) VẼ / HIỆU CHỈNH TUYẾN THEO LÝ TRÌNH (Từ Km → Đến Km)
    // Tim tuyến: các đoạn QL/ĐT theo danh mục (lý trình đầu/cuối mỗi đoạn) + cọc Km tính toán;
    // tuyến chưa có đoạn trong danh mục (VD ĐT.601, ĐT.602): dùng tuyến bổ sung hoặc nền QL/ĐT cũ.
    // Lý trình được nội suy tuyến tính giữa các mốc (đầu/cuối đoạn, cọc Km) dọc theo tim tuyến.
    // =================================================================
    const LT = {};
    if (BAT_TAT.VE_THEO_LY_TRINH) window.LYTRINH = LT;
    (function () {
        const RE = 6371008.8, D2R = Math.PI / 180, KX = RE * D2R * Math.cos(16.05 * D2R), KY = RE * D2R;
        const XY = c => [c[0] * KX, c[1] * KY];               // [lng, lat] -> mét (phẳng cục bộ)
        const LL = p => [p[1] / KY, p[0] / KX];                // mét -> [lat, lng]
        const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        LT.parseKm = function (s) {
            s = String(s == null ? '' : s).trim().replace(/\s/g, '').replace(/^km/i, '');
            if (!s) return null;
            let m = s.match(/^(\d+)\+(\d+(?:[.,]\d+)?)$/);
            if (m) return (+m[1]) * 1000 + parseFloat(m[2].replace(',', '.'));
            m = s.match(/^(\d+(?:[.,]\d+)?)$/);
            return m ? parseFloat(m[1].replace(',', '.')) * 1000 : null;
        };
        LT.fmtKm = function (m) {
            m = Math.max(0, Math.round(m * 100) / 100);
            let k = Math.floor(m / 1000), r = Math.round((m - k * 1000) * 100) / 100;
            if (r >= 1000) { k += 1; r -= 1000; }
            const [i, d] = r.toFixed(2).split('.');
            return 'Km' + k + '+' + i.padStart(3, '0') + (d !== '00' ? ',' + d.replace(/0$/, '') : '');
        };
        function normRoute(n) {
            n = String(n || '').trim();
            let m = n.match(/^Qu[ốo]c\s*l[ộo]\s*\.?\s*(\d+[A-Z]?)$/i) || n.match(/^QL\.?\s*(\d+[A-Z]?)$/i);
            if (m) return 'Quốc lộ ' + m[1].toUpperCase();
            m = n.match(/^[DĐ]T\.?\s*(\d+[A-Z]?)$/i);
            if (m) return 'ĐT.' + m[1].toUpperCase();
            return n;
        }
        const ttGet = (p, ks) => { for (const k of ks) { const r = (p.tt || []).find(x => x[0] === k); if (r && r[1] !== '' && r[1] != null) return r[1]; } return ''; };
        const partsOf = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
        function chain(parts, hint) {
            parts = parts.filter(p => p.length >= 2).map(p => p.slice());
            if (!parts.length) return [];
            const pick = ref => { let b = null; parts.forEach((p, i) => [0, 1].forEach(e => { const d = dist(e ? p[p.length - 1] : p[0], ref); if (!b || d < b.d) b = { d, i, e }; })); const p = parts.splice(b.i, 1)[0]; if (b.e) p.reverse(); return { p, d: b.d }; };
            const out = hint ? pick(hint).p : parts.shift();
            while (parts.length) { const n = pick(out[out.length - 1]); if (n.d < 1) n.p.shift(); out.push(...n.p); }
            return out;
        }
        function cumOf(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i])); return c; }
        function project(pts, cum, q) {
            let b = null;
            for (let i = 0; i < pts.length - 1; i++) {
                const a = pts[i], c = pts[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy;
                const t = L2 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)) : 0;
                const p = [a[0] + t * dx, a[1] + t * dy], d = dist(p, q);
                if (!b || d < b.d) b = { d, s: cum[i] + t * (cum[i + 1] - cum[i]) };
            }
            return b;
        }
        function sub(pts, cum, s1, s2) {
            const at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const L = cum[i] - cum[i - 1], t = L ? (s - cum[i - 1]) / L : 0; return [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])]; };
            const rev = s1 > s2; if (rev) [s1, s2] = [s2, s1];
            const out = [at(s1)];
            for (let i = 0; i < pts.length; i++) if (cum[i] > s1 && cum[i] < s2) out.push(pts[i]);
            out.push(at(s2));
            return rev ? out.reverse() : out;
        }
        // Mốc hiệu chỉnh [s (m dọc tim), km (m lý trình)] -> hàm đổi qua lại, ngoài mốc ngoại suy hệ số 1
        function calib(ctrl, L) {
            ctrl.sort((a, b) => a[0] - b[0]);
            const c = [];
            ctrl.forEach(x => { if (!c.length || (x[1] > c[c.length - 1][1] && x[0] > c[c.length - 1][0] + 0.5)) c.push(x); });
            if (!c.length) c.push([0, 0]);
            const kmAt = s => { if (s <= c[0][0]) return c[0][1] - (c[0][0] - s); for (let i = 1; i < c.length; i++) if (s <= c[i][0]) return c[i - 1][1] + (s - c[i - 1][0]) / (c[i][0] - c[i - 1][0]) * (c[i][1] - c[i - 1][1]); const z = c[c.length - 1]; return z[1] + (s - z[0]); };
            const sAt = km => { if (km <= c[0][1]) return c[0][0] - (c[0][1] - km); for (let i = 1; i < c.length; i++) if (km <= c[i][1]) return c[i - 1][0] + (km - c[i - 1][1]) / (c[i][1] - c[i - 1][1]) * (c[i][0] - c[i - 1][0]); const z = c[c.length - 1]; return z[0] + (km - z[1]); };
            return { kmAt, sAt, k0: kmAt(0), k1: kmAt(L), n: c.length };
        }
        LT.routes = function () {
            const s = new Set();
            Object.values(KCHT.ITEMS).forEach(({ f }) => {
                const p = f.properties;
                if (p.lop === 'ql_doan' || p.lop === 'dt_doan' || p.lop === 'coc_km') s.add(normRoute(p.tuyen));
                else if (p.lop === 'tuyen_moi') s.add(normRoute(p.ten));
            });
            s.delete('');
            return [...s].sort((a, b) => (/^Qu/.test(b) - /^Qu/.test(a)) || a.localeCompare(b, 'vi', { numeric: true }));
        };
        // Dựng các khúc tim tuyến đã hiệu chỉnh lý trình cho một tuyến
        LT.pieces = function (route) {
            route = normRoute(route);
            const segs = [], lines = [], posts = [];
            Object.values(KCHT.ITEMS).forEach(({ f }) => {
                const p = f.properties, g = f.geometry; if (!g) return;
                if ((p.lop === 'ql_doan' || p.lop === 'dt_doan') && normRoute(p.tuyen) === route) segs.push(f);
                else if (p.lop === 'tuyen_moi' && normRoute(p.ten) === route) lines.push(f);
                else if (p.lop === 'coc_km' && normRoute(p.tuyen) === route && g.type === 'Point') { const k = LT.parseKm(p.ten); if (k != null) posts.push({ km: k, q: XY(g.coordinates) }); }
            });
            const R0 = {};
            let src = 'đoạn theo danh mục';
            if (!segs.length && !lines.length && typeof dtLayer !== 'undefined' && dtLayer) {
                dtLayer.eachLayer(l => { const f = l.feature; if (f && f.geometry && normRoute(f.properties.name) === route) lines.push(f); });
                src = 'nền QL/ĐT cũ';
            } else if (!segs.length) src = 'tuyến bổ sung';
            posts.sort((a, b) => a.km - b.km);
            const out = [];
            const addPiece = (pts, fixed, lan, base) => {
                if (pts.length < 2) return;
                const cum = cumOf(pts), L = cum[cum.length - 1];
                const pc = [];
                posts.forEach(o => { const pr = project(pts, cum, o.q); if (pr.d < 80) pc.push([pr.s, o.km]); });
                // chiều vẽ tim tuyến ngược chiều lý trình (theo cọc Km) thì đảo lại; mốc đầu/cuối đoạn giữ nguyên
                if (!lan && pc.length >= 2) {
                    pc.sort((a, b) => a[0] - b[0]);
                    let up = 0; for (let i = 1; i < pc.length; i++) up += Math.sign(pc[i][1] - pc[i - 1][1]);
                    if (up < 0) { pts.reverse(); return addPiece(pts, fixed, 1); }
                }
                const ctrl = fixed.concat(pc.filter(x => !fixed.some(f => Math.abs(f[1] - x[1]) < 1)));
                if (ctrl.length < 2 && base != null && !ctrl.length) ctrl.push([0, base]);
                const k = calib(ctrl, L);
                out.push({ pts, cum, L, k, k0: k.k0, k1: k.k1 });
            };
            if (segs.length) {
                const S = segs.map(f => {
                    const p = f.properties;
                    let a = LT.parseKm(ttGet(p, ['Từ Km', 'Từ Km / Điểm đầu', 'Lý trình đầu', 'Lý trình/điểm đầu']));
                    let b = LT.parseKm(ttGet(p, ['Đến Km', 'Đến Km / Điểm cuối', 'Lý trình cuối', 'Lý trình/điểm cuối']));
                    const m = String(p.ten || '').match(/(Km\s*\d+\s*\+\s*[\d.,]+)\s*→\s*(Km\s*\d+\s*\+\s*[\d.,]+)/i);
                    if (m) { if (a == null) a = LT.parseKm(m[1]); if (b == null) b = LT.parseKm(m[2]); }
                    return { f, a, b };
                }).sort((x, y) => (x.a == null ? 1e12 : x.a) - (y.a == null ? 1e12 : y.a));
                let prevEnd = null;
                S.forEach(s => {
                    const parts = partsOf(s.f.geometry).map(p => p.map(XY));
                    let hint = prevEnd;
                    if (!hint && s.a != null && posts.length) { let b = posts[0]; posts.forEach(o => { if (Math.abs(o.km - s.a) < Math.abs(b.km - s.a)) b = o; }); hint = b.q; }
                    const pts = chain(parts, hint);
                    if (pts.length < 2) return;
                    const L = cumOf(pts).slice(-1)[0], fixed = [];
                    if (s.a != null) fixed.push([0, s.a]);
                    if (s.b != null && s.b > (s.a == null ? -1 : s.a)) fixed.push([L, s.b]);
                    addPiece(pts, fixed);
                    prevEnd = out.length ? out[out.length - 1].pts.slice(-1)[0] : prevEnd;
                });
            } else if (lines.length) {
                // Tuyến bổ sung / nền cũ: giữ nguyên thứ tự và chiều vẽ; lý trình cộng dồn theo từng nhánh (không tính khoảng nhảy)
                let off = null, uoc = false;
                lines.forEach(f => {
                    const v = ttGet(f.properties, ['Lý trình đầu/cuối đường vẽ', 'Lý trình đầu/cuối']);
                    const m = String(v).match(/(Km\s*\d+\s*\+\s*[\d.,]+)/i);
                    if (m && off == null) off = LT.parseKm(m[1]);
                    if (/ƯỚC TÍNH|CHƯA HIỆU CHỈNH/i.test(ttGet(f.properties, ['Phương pháp lý trình', 'Tình trạng trên bản đồ']))) uoc = true;
                });
                if (off == null) off = 0;
                if (uoc) R0.uoc = true;
                lines.forEach(f => partsOf(f.geometry).forEach(p => {
                    const pts = p.map(XY); if (pts.length < 2) return;
                    const Lp = cumOf(pts).slice(-1)[0];
                    addPiece(pts, posts.length ? [] : [[0, off], [Lp, off + Lp]], 1, off);
                    off += Lp;
                }));
            }
            out.sort((a, b) => a.k0 - b.k0);
            return { route, src, uoc: !!R0.uoc, posts: posts.length, pieces: out, k0: out.length ? Math.min(...out.map(p => p.k0)) : null, k1: out.length ? Math.max(...out.map(p => p.k1)) : null };
        };
        // Bắt điểm bấm trên bản đồ lên tim tuyến: { km (lý trình theo tuyến), d (m, khoảng cách tới tim), ll [lat,lng] }
        LT.locate = function (route, lat, lng) {
            const R = LT.pieces(route), q = XY([lng, lat]);
            let b = null;
            R.pieces.forEach(p => { const pr = project(p.pts, p.cum, q); if (!b || pr.d < b.d) b = { d: pr.d, s: pr.s, p }; });
            if (!b) return null;
            const at = sub(b.p.pts, b.p.cum, b.s, b.s + 0.01)[0];
            return { km: b.p.k.kmAt(b.s), d: b.d, ll: LL(at) };
        };
        // Cắt theo lý trình TƯƠNG ĐỐI so với một gốc Km0+000 chọn trên bản đồ.
        // goc = lý trình (theo tuyến) của điểm gốc; chieu = +1 (cùng chiều lý trình tuyến) / -1 (ngược lại)
        LT.cutRel = function (route, relA, relB, goc, chieu) {
            const x = LT.cut(route, goc + chieu * relA, goc + chieu * relB);
            if (x.error) return x;
            x.from = relA; x.to = relB; x.fromTxt = LT.fmtKm(relA); x.toTxt = LT.fmtKm(relB);
            x.goc = `Gốc Km0+000 chọn trên bản đồ, tại ${LT.fmtKm(goc)} theo lý trình cũ của tuyến; lý trình tăng ${chieu > 0 ? 'cùng' : 'ngược'} chiều lý trình cũ`;
            return x;
        };
        // Cắt đoạn Từ Km → Đến Km. Trả về { parts:[[[lat,lng],…]], lenM, warn[], fromTxt, toTxt, … }
        LT.cut = function (route, kmA, kmB) {
            const R = LT.pieces(route);
            if (!R.pieces.length) return { error: 'Tuyến "' + route + '" chưa có tim tuyến trên bản đồ để tính lý trình.' };
            const a = Math.min(kmA, kmB), b = Math.max(kmA, kmB), warn = [];
            if (b - a < 1) return { error: 'Lý trình đầu và cuối phải khác nhau.' };
            if (a < R.k0 - 1 || b > R.k1 + 1) warn.push(`Tim tuyến có sẵn chỉ từ ${LT.fmtKm(R.k0)} đến ${LT.fmtKm(R.k1)}; phần ngoài phạm vi này không vẽ được.`);
            const parts = []; let lenM = 0, last = null;
            const trung = [];
            R.pieces.forEach(p => {
                let x = Math.max(a, p.k0); const y = Math.min(b, p.k1);
                if (last != null && x < last - 30 && Math.min(y, last) - x > 30) trung.push(`${LT.fmtKm(x)} → ${LT.fmtKm(Math.min(y, last))}`);
                if (last != null) x = Math.max(x, last);      // đoạn đã có tim tuyến thì không lấy lại (2 tim tuyến chồng nhau)
                if (y - x < 0.5) return;
                if (last != null && x - last > 30) warn.push(`Chưa có tim tuyến từ ${LT.fmtKm(last)} đến ${LT.fmtKm(x)} (khoảng trống giữa các đoạn danh mục).`);
                const s1 = Math.max(0, Math.min(p.L, p.k.sAt(x))), s2 = Math.max(0, Math.min(p.L, p.k.sAt(y)));
                const seg = sub(p.pts, p.cum, s1, s2);
                lenM += Math.abs(s2 - s1);
                const prev = parts[parts.length - 1];
                if (prev && dist(prev[prev.length - 1], seg[0]) < 5) prev.push(...seg.slice(1)); else parts.push(seg);
                last = y;
            });
            if (trung.length) warn.push(`Đoạn ${trung.slice(0, 3).join('; ')}${trung.length > 3 ? '…' : ''} có 2 tim tuyến (VD đường cũ và tuyến tránh): đang lấy tim tuyến thứ nhất – xem lại trên bản đồ.`);
            if (R.uoc) warn.push('Lý trình tuyến này mới là ƯỚC TÍNH (chưa hiệu chỉnh theo cọc Km thực tế) – chỉ dùng tham khảo.');
            if (!parts.length) return { error: `Không có tim tuyến trong khoảng ${LT.fmtKm(a)} → ${LT.fmtKm(b)}. Tim tuyến có sẵn: ${LT.fmtKm(R.k0)} → ${LT.fmtKm(R.k1)}.` };
            let out = parts.map(p => p.map(LL));
            if (kmA > kmB) out = out.reverse().map(p => p.reverse());
            const kmLen = b - a, lech = kmLen ? (lenM - kmLen) / kmLen * 100 : 0;
            if (Math.abs(lech) > 5) warn.push(`Chiều dài đo trên tim tuyến (${(lenM / 1000).toFixed(3)} km) lệch ${lech.toFixed(1)}% so với lý trình (${(kmLen / 1000).toFixed(3)} km) – nên kiểm tra lại tim tuyến hoặc cọc Km.`);
            return { route: R.route, src: R.src, posts: R.posts, from: kmA, to: kmB, fromTxt: LT.fmtKm(kmA), toTxt: LT.fmtKm(kmB), parts: out, lenM, kmLen, lech, warn, k0: R.k0, k1: R.k1 };
        };
        // Hộp chọn tuyến + lý trình, xem trước trên bản đồ. def: { route, from, to }; onOk(res)
        const prev = L.layerGroup();
        LT.dialog = function (def, onOk) {
            def = def || {};
            const old = document.getElementById('lt-box'); if (old) old.remove();
            prev.clearLayers(); prev.addTo(map);
            const box = document.createElement('div'); box.id = 'lt-box';
            box.innerHTML = `<div class="lt-h"><b>📏 Vẽ theo lý trình</b><a href="#" id="lt-x" title="Đóng">✕</a></div>
                <label>Tuyến<input id="lt-r" list="lt-rl" value="${esc(normRoute(def.route || ''))}" placeholder="VD: ĐT.602, Quốc lộ 14B"></label>
                <datalist id="lt-rl">${LT.routes().map(r => `<option value="${esc(r)}">`).join('')}</datalist>
                <div class="lt-info" id="lt-info"></div>
                <div class="lt-row"><label>Từ Km (điểm đầu)<span class="lt-in"><input id="lt-a" value="${esc(def.from || '')}" placeholder="Km0+000"><button type="button" id="lt-pa" title="Chọn điểm đầu trên bản đồ">📍</button></span></label>
                <label>Đến Km (điểm cuối)<span class="lt-in"><input id="lt-b" value="${esc(def.to || '')}" placeholder="Km5+250"><button type="button" id="lt-pb" title="Chọn điểm cuối trên bản đồ">📍</button></span></label></div>
                <div class="lt-tip">Gõ dạng Km5+250, 5+250 hoặc 5.25 (km), hoặc bấm 📍 rồi bấm lên bản đồ để lấy lý trình tại điểm đó.</div>
                <label class="lt-chk"><input type="checkbox" id="lt-goc"><span>Lấy <b>điểm đầu</b> làm gốc <b>Km0+000</b> (đặt lại lý trình từ điểm đã chọn)</span></label>
                <div id="lt-gocbox" class="lt-goc" style="display:none"></div>
                <div class="lt-msg" id="lt-msg"></div>
                <div class="lt-f"><button id="lt-prev">👁 Xem trước</button><button id="lt-ok" class="ok" disabled>✔ Dùng đoạn này</button></div>`;
            document.body.appendChild(box);
            L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
            const $ = id => document.getElementById(id);
            let res = null, pick = null;
            const G = { km: null, ll: null, chieu: 1, kmB: null };     // gốc Km0+000 chọn trên bản đồ
            const pins = L.layerGroup().addTo(map);
            const stopPick = () => { if (pick) { map.off('click', pick); pick = null; } LT.picking = false; map.getContainer().classList.remove('lt-picking'); };
            const close = () => { stopPick(); box.remove(); prev.clearLayers(); map.removeLayer(prev); map.removeLayer(pins); };
            const pin = (ll, t, c) => L.marker(ll, { pane: 'bdaEdit', interactive: false, icon: L.divIcon({ className: 'lt-lab', html: `<span style="background:${c}">${esc(t)}</span>`, iconSize: [0, 0] }) }).addTo(pins);
            const gocOn = () => $('lt-goc').checked && G.km != null;
            const renderGoc = () => {
                const on = $('lt-goc').checked;
                $('lt-gocbox').style.display = on ? '' : 'none';
                if (!on) return;
                $('lt-gocbox').innerHTML = G.km == null ? '<span class="err">Bấm 📍 ở ô Từ Km rồi bấm lên bản đồ để chọn điểm gốc.</span>'
                    : `Gốc Km0+000 tại <b>${LT.fmtKm(G.km)}</b> theo lý trình cũ.<br>Lý trình mới tăng về phía:
                       <select id="lt-dir"><option value="1"${G.chieu > 0 ? ' selected' : ''}>cùng chiều lý trình cũ của tuyến</option><option value="-1"${G.chieu < 0 ? ' selected' : ''}>ngược chiều lý trình cũ</option></select>`;
                const d = $('lt-dir'); if (d) d.onchange = () => { G.chieu = +d.value; res = null; $('lt-ok').disabled = true; };
            };
            const startPick = which => {
                const r = $('lt-r').value.trim();
                if (!r || !LT.pieces(r).pieces.length) { $('lt-msg').innerHTML = '<span class="err">Chọn tuyến có tim tuyến trước khi chọn điểm trên bản đồ.</span>'; return; }
                stopPick(); LT.picking = true; map.getContainer().classList.add('lt-picking');
                $('lt-msg').innerHTML = `Bấm lên bản đồ tại <b>điểm ${which === 'a' ? 'đầu' : 'cuối'}</b> (VD chỗ giao với đường khác), gần tim tuyến ${esc(r)}. Phím Esc để hủy.`;
                pick = e => {
                    stopPick();
                    const x = LT.locate(r, e.latlng.lat, e.latlng.lng);
                    if (!x) return;
                    if (x.d > 200) { $('lt-msg').innerHTML = `<span class="err">Điểm bấm cách tim tuyến ${Math.round(x.d)} m – hãy bấm gần tuyến hơn.</span>`; return; }
                    if (which === 'a') {
                        G.km = x.km; G.ll = x.ll;
                        pins.eachLayer(l => { if (l._w === 'a') pins.removeLayer(l); });
                        pin(x.ll, '📍 Điểm đầu', '#2e7d32')._w = 'a';
                        $('lt-a').value = gocOn() ? 'Km0+000' : LT.fmtKm(x.km);
                        if (gocOn() && G.kmB != null) { G.chieu = G.kmB >= G.km ? 1 : -1; $('lt-b').value = LT.fmtKm(Math.abs(G.kmB - G.km)); }
                    } else {
                        G.kmB = x.km;
                        pins.eachLayer(l => { if (l._w === 'b') pins.removeLayer(l); });
                        pin(x.ll, '📍 Điểm cuối', '#c62828')._w = 'b';
                        if (gocOn()) { G.chieu = x.km >= G.km ? 1 : -1; $('lt-b').value = LT.fmtKm(Math.abs(x.km - G.km)); }
                        else $('lt-b').value = LT.fmtKm(x.km);
                    }
                    renderGoc();
                    $('lt-msg').innerHTML = `Đã chọn điểm ${which === 'a' ? 'đầu' : 'cuối'} (cách tim tuyến ${Math.round(x.d)} m).` + (x.d > 30 ? ' <span class="err">Hơi xa tim tuyến – kiểm tra lại.</span>' : '');
                    res = null; $('lt-ok').disabled = true;
                };
                map.on('click', pick);
            };
            $('lt-pa').onclick = () => startPick('a');
            $('lt-pb').onclick = () => startPick('b');
            $('lt-goc').onchange = () => {
                if ($('lt-goc').checked && G.km != null) { $('lt-a').value = 'Km0+000'; if (G.kmB != null) { G.chieu = G.kmB >= G.km ? 1 : -1; $('lt-b').value = LT.fmtKm(Math.abs(G.kmB - G.km)); } }
                else if (!$('lt-goc').checked && G.km != null) { $('lt-a').value = LT.fmtKm(G.km); if (G.kmB != null) $('lt-b').value = LT.fmtKm(G.kmB); }
                renderGoc(); res = null; $('lt-ok').disabled = true;
            };
            document.addEventListener('keydown', function esc1(e) { if (e.key === 'Escape') { stopPick(); } if (!document.body.contains(box)) document.removeEventListener('keydown', esc1); });
            const info = () => {
                const r = $('lt-r').value.trim(); if (!r) { $('lt-info').textContent = ''; return; }
                const R = LT.pieces(r);
                $('lt-info').innerHTML = R.pieces.length ? `Tim tuyến có sẵn: <b>${LT.fmtKm(R.k0)} → ${LT.fmtKm(R.k1)}</b> (${esc(R.src)}${R.posts ? ', ' + R.posts + ' cọc Km' : ''})`
                    : '<span class="err">Tuyến này chưa có tim tuyến trên bản đồ – không tính được lý trình.</span>';
            };
            const show = () => {
                res = null; $('lt-ok').disabled = true; prev.clearLayers();
                const a = LT.parseKm($('lt-a').value), b = LT.parseKm($('lt-b').value), r = $('lt-r').value.trim();
                if (!r || a == null || b == null) { $('lt-msg').innerHTML = '<span class="err">Nhập đủ tuyến, Từ Km và Đến Km.</span>'; return; }
                if ($('lt-goc').checked && G.km == null) { $('lt-msg').innerHTML = '<span class="err">Chưa chọn điểm gốc: bấm 📍 ở ô Từ Km rồi bấm lên bản đồ.</span>'; return; }
                const x = gocOn() ? LT.cutRel(r, a, b, G.km, G.chieu) : LT.cut(r, a, b);
                if (x.error) { $('lt-msg').innerHTML = `<span class="err">${esc(x.error)}</span>`; return; }
                res = x;
                const g = L.polyline(x.parts, { pane: 'bdaEdit', color: '#ffd600', weight: 9, opacity: 0.9, interactive: false }).addTo(prev);
                L.polyline(x.parts, { pane: 'bdaEdit', color: '#d50000', weight: 3, interactive: false }).addTo(prev);
                const p0 = x.parts[0][0], pl = x.parts[x.parts.length - 1], p1 = pl[pl.length - 1];
                const lab = (ll, t, c) => L.marker(ll, { pane: 'bdaEdit', interactive: false, icon: L.divIcon({ className: 'lt-lab', html: `<span style="background:${c}">${esc(t)}</span>`, iconSize: [0, 0] }) }).addTo(prev);
                lab(p0, 'Đầu ' + x.fromTxt, '#2e7d32'); lab(p1, 'Cuối ' + x.toTxt, '#c62828');
                map.fitBounds(g.getBounds(), { padding: [70, 70] });
                $('lt-msg').innerHTML = `${esc(x.route)}: <b>${esc(x.fromTxt)} → ${esc(x.toTxt)}</b><br>Chiều dài theo lý trình: <b>${(x.kmLen / 1000).toFixed(3)} km</b> · đo trên tim: ${(x.lenM / 1000).toFixed(3)} km`
                    + (x.goc ? `<br><i>${esc(x.goc)}</i>` : '')
                    + (x.parts.length > 1 ? `<br>Gồm ${x.parts.length} nhánh (có khoảng trống).` : '')
                    + x.warn.map(w => `<div class="warn">⚠ ${esc(w)}</div>`).join('');
                $('lt-ok').disabled = false;
            };
            $('lt-r').addEventListener('input', () => { info(); res = null; $('lt-ok').disabled = true; });
            ['lt-a', 'lt-b'].forEach(id => $(id).addEventListener('input', () => { res = null; $('lt-ok').disabled = true; }));
            box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); show(); } });
            $('lt-prev').onclick = show;
            $('lt-ok').onclick = () => { if (!res) return; const r = res; close(); onOk(r); };
            $('lt-x').onclick = e => { e.preventDefault(); close(); };
            info();
            if (def.route && def.from && def.to) show();
            setTimeout(() => $(def.route ? 'lt-a' : 'lt-r').focus(), 50);
        };
    })();
    // Điền sẵn bảng thông tin theo lý trình vừa cắt
    function ltFill(lop, tt, props, lt) {
        const set = (k, v) => { const r = tt.find(x => x[0] === k); if (r) r[1] = v; else tt.push([k, v]); };
        const km = ((Math.abs(lt.to - lt.from)) / 1000).toFixed(3);
        if (lop === 'ql_doan') { set('Tên tuyến', lt.route); set('Từ Km', lt.fromTxt); set('Đến Km', lt.toTxt); set('Chiều dài đang quản lý, bảo trì (km)', km); }
        else if (lop === 'dt_doan') { set('Tên tuyến', lt.route); set('Từ Km / Điểm đầu', lt.fromTxt); set('Đến Km / Điểm cuối', lt.toTxt); set('Chiều dài (km)', km); }
        else { set('Lý trình đầu/cuối', lt.fromTxt + ' → ' + lt.toTxt); set('Chiều dài (km)', km); }
        const d = new Date(), p = n => String(n).padStart(2, '0');
        set('Cách vẽ tim tuyến', `Cắt theo lý trình ${lt.fromTxt} → ${lt.toTxt} trên tim ${lt.route} (${lt.src}${lt.posts ? ', ' + lt.posts + ' cọc Km' : ''})${lt.goc ? '. ' + lt.goc : ''}, ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`);
        if (ROUTE_PROP[lop]) props.tuyen = lt.route;
        if (lop === 'ql_doan' || lop === 'dt_doan') props.hc = 1;
        return `${lt.route}: ${lt.fromTxt} → ${lt.toTxt}`;
    }
    const ltLop = (lop, lt) => (lop === 'ql_doan' || lop === 'dt_doan') ? (/^Quốc lộ/.test(lt.route) ? 'ql_doan' : 'dt_doan') : lop;


    // ---------- Trạng thái ----------
    const EDITS = {};   // mã -> bản ghi chỉnh sửa trên máy chủ
    const ORIG = {};    // mã -> đối tượng gốc (trước khi sửa) để khôi phục
    let serverOk = null;

    function apply(row) {
        const id = row.ma, cur = KCHT.ITEMS[id];
        if (!(id in ORIG)) ORIG[id] = cur && !(cur.f.properties._moi) ? clone(cur.f) : null;
        EDITS[id] = row;
        if (row.kieu === 'goc') {
            if (ORIG[id]) KCHT.add(clone(ORIG[id]), id); else KCHT.remove(id);
            return;
        }
        if (row.kieu === 'xoa') { KCHT.remove(id); return; }
        const base = cur ? cur.f : ORIG[id];
        const props = Object.assign({}, base ? base.properties : {}, row.props || {}, { lop: row.lop, ten: row.ten, tt: row.tt || [], id: id });
        if (row.kieu === 'them') props._moi = 1;
        const geom = row.hinh || (base && base.geometry);
        if (!geom) return;
        KCHT.add({ type: 'Feature', properties: props, geometry: geom }, id);
    }

    async function load() {
        try {
            const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'action=bando_list&_=' + Date.now());
            const d = await r.json();
            if (!d.ok) { serverOk = false; return; }
            serverOk = true;
            d.items.forEach(row => { try { apply(row); } catch (e) { console.error('Không áp được chỉnh sửa', row.ma, e); } });
            applyHienCung();
        } catch (e) { console.error('Không tải được chỉnh sửa bản đồ', e); }
    }

    async function post(body) {
        const s = session();
        if (!s) throw new Error('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
        const r = await fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ token: s.token }, body)) });
        const d = await r.json();
        if (!d.ok) throw new Error(d.code === 'UNKNOWN_ACTION' ? 'Máy chủ Apps Script chưa cập nhật Code.gs phiên bản 1.3' : (d.message || d.code));
        return d;
    }
    async function save(id, data) {
        const d = await post({ action: 'bando_save', ma: id, data: data });
        apply(d.item); applyHienCung();
        return d.item;
    }
    function guard() {
        if (!isAdmin()) { toast('Cần đăng nhập tài khoản quản trị viên', 'err'); return false; }
        if (serverOk === false) { toast('Máy chủ Apps Script chưa cập nhật Code.gs phiên bản 1.3 nên chưa lưu được chỉnh sửa', 'err'); return false; }
        return true;
    }
    // Dữ liệu hiện tại của đối tượng để gửi lên máy chủ
    function dataOf(id) {
        const it = KCHT.ITEMS[id]; if (!it) return null;
        const p = it.f.properties, props = {};
        ['st', 'hc', 'nhom', 'tuyen', 'hien_cung'].forEach(k => { if (p[k] !== undefined) props[k] = p[k]; });
        return { lop: p.lop, kieu: p._moi ? 'them' : 'sua', ten: p.ten, tt: clone(p.tt || []), props: props, hinh: clone(it.f.geometry) };
    }
    function newId(lop) {
        const d = new Date(), p = n => String(n).padStart(2, '0');
        return `moi-${lop}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${Math.random().toString(36).slice(2, 5)}`;
    }

    // ---------- Nút trong bảng thông tin ----------
    window.KCHT_ADMIN_BTNS = function (id) {
        if (!isAdmin()) return '';
        const e = EDITS[id];
        const note = e && e.kieu !== 'goc' ? `<div class="bda-edited">Đã chỉnh sửa ${esc(fmt(e.ngay_cap_nhat))} – ${esc(e.ho_ten_nguoi_cap_nhat || e.nguoi_cap_nhat)}</div>` : '';
        return `${note}<div class="bda-btns">
            <button type="button" onclick="BDA.edit('${id}')">✏️ Sửa thông tin</button>
            <button type="button" onclick="BDA.geom('${id}')">📍 Sửa vị trí</button>
            <button type="button" class="red" onclick="BDA.del('${id}')">🗑 Xóa</button>
            ${BAT_TAT.NHOM_QL_DT && KCHT.ITEMS[id] && HC_LOP.includes(KCHT.ITEMS[id].f.properties.lop) ? `<button type="button" class="nhom" onclick="BDA.nhom('${id}')">🔗 ${HC_TEN[KCHT.ITEMS[id].f.properties.hien_cung] ? 'Đang ở nhóm ' + HC_TEN[KCHT.ITEMS[id].f.properties.hien_cung] : 'Đưa vào nhóm QL/ĐT'}</button>` : ''}
            ${e && e.kieu === 'sua' && ORIG[id] ? `<button type="button" onclick="BDA.revert('${id}')">↩ Về bản gốc</button>` : ''}
            ${e ? `<button type="button" onclick="BDA.history('${id}')">🕘 Lịch sử</button>` : ''}
        </div>`;
    };

    // ---------- Hộp thoại ----------
    function modal(title, body, foot) {
        closeModal();
        const bg = document.createElement('div');
        bg.className = 'sc-modal-bg'; bg.id = 'bda-modal';
        bg.innerHTML = `<div class="sc-modal bda-modal" role="dialog"><header><span>${title}</span><button id="bda-x" aria-label="Đóng">×</button></header>
            <div class="content">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
        document.body.appendChild(bg);
        L.DomEvent.disableClickPropagation(bg); L.DomEvent.disableScrollPropagation(bg);
        document.getElementById('bda-x').onclick = closeModal;
        return bg;
    }
    function closeModal() { const m = document.getElementById('bda-modal'); if (m) m.remove(); }
    function msg(t, type) { const el = document.getElementById('bda-msg'); if (el) { el.textContent = t; el.className = 'bda-msg ' + type; } }

    // ---------- Biểu mẫu sửa thông tin ----------
    function rowHtml(k, v) {
        return `<div class="bda-row"><input class="bda-k" value="${esc(k)}" placeholder="Tên trường"><textarea class="bda-v" rows="${Math.min(5, Math.max(1, Math.ceil(String(v || '').length / 55)))}" placeholder="Giá trị">${esc(v)}</textarea><button type="button" class="bda-delrow" title="Xóa dòng">✕</button></div>`;
    }
    function propsHtml(lop, p) {
        let h = '';
        (PROPS[lop] || []).forEach(([k, label, opts]) => {
            h += `<label class="bda-f"><span>${esc(label)}</span><select data-prop="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(p[k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
        });
        if (ROUTE_PROP[lop]) h += `<label class="bda-f"><span>Thuộc tuyến (VD: Quốc lộ 14B, ĐT.603)</span><input data-prop="tuyen" value="${esc(p.tuyen || '')}"></label>`;
        return h;
    }
    function openForm(opt) {
        // opt: { id, lop, ten, tt, props, hinh, kieu, title, after }
        const lopSel = opt.chonLop ? `<label class="bda-f"><span>Loại đối tượng</span><select id="bda-lop">${Object.keys(LOP).filter(k => LOP[k].kieu === LOP[opt.lop].kieu).map(k => `<option value="${k}"${k === opt.lop ? ' selected' : ''}>${esc(LOP[k].ten)}</option>`).join('')}</select></label>`
            : `<div class="bda-note">Loại: <b>${esc((LOP[opt.lop] || {}).ten || opt.lop)}</b> · Mã: ${esc(opt.id)}</div>`;
        const body = `${lopSel}
            <label class="bda-f"><span>Tên hiển thị trên bản đồ</span><input id="bda-ten" value="${esc(opt.ten)}"></label>
            <div id="bda-props">${propsHtml(opt.lop, opt.props || {})}</div>
            <div class="bda-sec">Bảng thông tin <small>(sửa trực tiếp; thêm hoặc xóa dòng tùy ý; dòng để trống giá trị sẽ không hiện)</small></div>
            <div id="bda-rows">${(opt.tt || []).map(r => rowHtml(r[0], r[1])).join('')}</div>
            <button type="button" class="bda-addrow" id="bda-addrow">＋ Thêm dòng</button>
            <div class="bda-msg" id="bda-msg"></div>`;
        modal(opt.title || '✏️ Sửa thông tin đối tượng', body, `<button class="sc-btn" id="bda-cancel">Hủy</button><button class="sc-btn blue" id="bda-save">💾 Lưu</button>`);
        const rows = document.getElementById('bda-rows');
        rows.addEventListener('click', e => { if (e.target.classList.contains('bda-delrow')) e.target.parentElement.remove(); });
        document.getElementById('bda-addrow').onclick = () => { rows.insertAdjacentHTML('beforeend', rowHtml('', '')); rows.lastElementChild.querySelector('.bda-k').focus(); };
        const ls = document.getElementById('bda-lop');
        if (ls) ls.onchange = () => { document.getElementById('bda-props').innerHTML = propsHtml(ls.value, opt.props || {}); };
        document.getElementById('bda-cancel').onclick = () => { closeModal(); if (opt.onCancel) opt.onCancel(); };
        document.getElementById('bda-x').onclick = document.getElementById('bda-cancel').onclick;
        document.getElementById('bda-save').onclick = async function () {
            const lop = ls ? ls.value : opt.lop;
            const ten = document.getElementById('bda-ten').value.trim();
            if (!ten) { msg('Hãy nhập tên hiển thị', 'err'); return; }
            const tt = [...rows.querySelectorAll('.bda-row')].map(r => [r.querySelector('.bda-k').value.trim(), r.querySelector('.bda-v').value.trim()]).filter(r => r[0]);
            const props = Object.assign({}, opt.props || {});
            ['st', 'hc', 'nhom', 'tuyen'].forEach(k => { if (!(PROPS[lop] || []).some(x => x[0] === k) && !(k === 'tuyen' && ROUTE_PROP[lop])) delete props[k]; });
            document.querySelectorAll('#bda-props [data-prop]').forEach(el => { props[el.dataset.prop] = el.dataset.prop === 'hc' ? +el.value : el.value.trim(); });
            const btn = this; btn.disabled = true; msg('Đang lưu…', 'info');
            try {
                await save(opt.id, { lop: lop, kieu: opt.kieu, ten: ten, tt: tt, props: props, hinh: opt.hinh });
                closeModal(); toast('Đã lưu: ' + ten);
                KCHT.show(opt.id);
            } catch (e) { msg('CHƯA LƯU: ' + e.message, 'err'); btn.disabled = false; }
        };
    }

    // ---------- Vẽ / sửa vị trí ----------
    map.createPane('bdaEdit'); map.getPane('bdaEdit').style.zIndex = 660;
    const GE = { on: false };
    function geStop() {
        if (GE.layers) GE.layers.forEach(l => map.removeLayer(l));
        if (GE.bar) GE.bar.remove();
        map.off('click', GE.onMapClick);
        map.getContainer().classList.remove('bda-editing');
        map.doubleClickZoom.enable();
        Object.assign(GE, { on: false, layers: null, bar: null });
    }
    // kieu: 'point' | 'line'; geom: hình học ban đầu (có thể null); done(geom) khi bấm Xong
    function geStart(kieu, geom, title, done, cancel, ltDef) {
        if (GE.on) geStop();
        GE.lt = null; GE.ltDef = ltDef || null;
        map.closePopup(); closeModal();
        GE.on = true; GE.layers = [];
        map.getContainer().classList.add('bda-editing');
        map.doubleClickZoom.disable();
        const bar = document.createElement('div');
        bar.className = 'bda-bar';
        L.DomEvent.disableClickPropagation(bar);
        document.body.appendChild(bar); GE.bar = bar;
        const finish = ok => {
            let g = null;
            if (ok) {
                if (kieu === 'point') {
                    if (!GE.marker) { toast('Hãy bấm lên bản đồ để chọn vị trí', 'err'); return; }
                    const ll = GE.marker.getLatLng(); g = { type: 'Point', coordinates: [+ll.lng.toFixed(6), +ll.lat.toFixed(6)] };
                } else {
                    const parts = GE.parts.filter(p => p.length >= 2).map(p => p.map(ll => [+ll.lng.toFixed(6), +ll.lat.toFixed(6)]));
                    if (!parts.length) { toast('Đường cần ít nhất 2 điểm', 'err'); return; }
                    g = parts.length === 1 ? { type: 'LineString', coordinates: parts[0] } : { type: 'MultiLineString', coordinates: parts };
                }
            }
            geStop();
            if (ok) done(g); else if (cancel) cancel();
        };
        if (kieu === 'point') {
            const icon = L.divIcon({ className: 'bda-pt', html: '<div></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
            const put = ll => {
                if (GE.marker) GE.marker.setLatLng(ll);
                else { GE.marker = L.marker(ll, { pane: 'bdaEdit', draggable: true, icon: icon }).addTo(map); GE.layers.push(GE.marker); }
            };
            GE.marker = null;
            if (geom && geom.type === 'Point') { put(L.latLng(geom.coordinates[1], geom.coordinates[0])); map.setView(GE.marker.getLatLng(), Math.max(map.getZoom(), 17)); }
            GE.onMapClick = e => put(e.latlng);
            map.on('click', GE.onMapClick);
            bar.innerHTML = `<b>${esc(title)}</b><span>Bấm lên bản đồ để đặt điểm, hoặc kéo điểm đỏ đến vị trí mới.</span>
                <button class="ok" id="bda-g-ok">✔ Xong</button><button id="bda-g-no">✕ Hủy</button>`;
        } else {
            GE.parts = [];
            if (geom && geom.type === 'LineString') GE.parts = [geom.coordinates.map(c => L.latLng(c[1], c[0]))];
            if (geom && geom.type === 'MultiLineString') GE.parts = geom.coordinates.map(p => p.map(c => L.latLng(c[1], c[0])));
            if (!GE.parts.length) GE.parts = [[]];
            const nv = GE.parts.reduce((a, p) => a + p.length, 0);
            GE.canDrag = nv <= 600;
            if (geom) {
                const old = L.geoJSON(geom, { pane: 'bdaEdit', interactive: false, style: { color: '#555', weight: 3, dashArray: '4 6', opacity: 0.7 } }).addTo(map);
                GE.layers.push(old); map.fitBounds(old.getBounds(), { padding: [60, 60] });
            }
            const line = L.polyline([], { pane: 'bdaEdit', interactive: false, color: '#ff1744', weight: 5 }).addTo(map);
            GE.layers.push(line);
            const vg = L.layerGroup().addTo(map); GE.layers.push(vg);
            const vIcon = L.divIcon({ className: 'bda-v', html: '<div></div>', iconSize: [14, 14], iconAnchor: [7, 7] });
            const redraw = () => {
                line.setLatLngs(GE.parts);
                vg.clearLayers();
                if (!GE.canDrag) {
                    const last = GE.parts[GE.parts.length - 1]; if (last.length) L.marker(last[last.length - 1], { pane: 'bdaEdit', icon: vIcon, interactive: false }).addTo(vg);
                    return;
                }
                GE.parts.forEach((part, pi) => part.forEach((ll, i) => {
                    const m = L.marker(ll, { pane: 'bdaEdit', draggable: true, icon: vIcon }).addTo(vg);
                    m.on('drag', e => { part[i] = e.target.getLatLng(); line.setLatLngs(GE.parts); });
                    m.on('click', () => { part.splice(i, 1); redraw(); });
                }));
            };
            redraw();
            GE.onMapClick = e => { if (LT.picking) return; GE.parts[GE.parts.length - 1].push(e.latlng); redraw(); };
            map.on('click', GE.onMapClick);
            bar.innerHTML = `<b>${esc(title)}</b><span>Bấm lên bản đồ để thêm điểm vào cuối đường.${GE.canDrag ? ' Kéo đỉnh để dời, bấm vào đỉnh để xóa đỉnh.' : ' (Đường có nhiều điểm: chỉ thêm/bỏ điểm cuối hoặc vẽ lại.)'} Nét đứt xám là vị trí cũ.</span>
                ${window.LYTRINH ? '<button id="bda-g-km" class="km">📏 Theo lý trình</button>' : ''}<button id="bda-g-undo">↶ Bỏ điểm cuối</button><button id="bda-g-new">✎ Vẽ lại từ đầu</button><button id="bda-g-part">＋ Nhánh mới</button>
                <button class="ok" id="bda-g-ok">✔ Xong</button><button id="bda-g-no">✕ Hủy</button>`;
            document.getElementById('bda-g-undo').onclick = () => { for (let i = GE.parts.length - 1; i >= 0; i--) { if (GE.parts[i].length) { GE.parts[i].pop(); break; } } if (GE.parts.length > 1 && !GE.parts[GE.parts.length - 1].length) GE.parts.pop(); redraw(); };
            document.getElementById('bda-g-new').onclick = () => { GE.parts = [[]]; GE.canDrag = true; redraw(); };
            document.getElementById('bda-g-part').onclick = () => { if (GE.parts[GE.parts.length - 1].length) GE.parts.push([]); };
            const kmBtn = document.getElementById('bda-g-km');
            if (kmBtn) kmBtn.onclick = () => LT.dialog(GE.lt ? { route: GE.lt.route, from: GE.lt.fromTxt, to: GE.lt.toTxt } : (GE.ltDef || {}), res => {
                GE.parts = res.parts.map(p => p.map(c => L.latLng(c[0], c[1])));
                GE.canDrag = GE.parts.reduce((a, p) => a + p.length, 0) <= 600;
                GE.lt = res; redraw();
                map.fitBounds(L.latLngBounds([].concat(...GE.parts)), { padding: [60, 60] });
                toast(`Đã vẽ theo lý trình ${res.route}: ${res.fromTxt} → ${res.toTxt}. Kiểm tra rồi bấm ✔ Xong.`);
            });
        }
        document.getElementById('bda-g-ok').onclick = () => finish(true);
        document.getElementById('bda-g-no').onclick = () => finish(false);
    }

    // ---------- (28/11/2026) Nhóm QL/ĐT: tuyến bổ sung hiện chung với lớp Đường tỉnh / Quốc lộ ----------
    const HC_LOP = ['tuyen_moi', 'khac_duong', 'do_thi_doan', 'do_thi'];
    const HC_GROUP = { dt: 'dt_doan', ql: 'ql_doan' };
    const HC_TEN = { dt: 'Đường tỉnh', ql: 'Quốc lộ' };
    const HC_STYLE = { dt: { color: '#0050e6', weight: 5, opacity: 0.85 }, ql: { color: '#e60000', weight: 5, opacity: 0.85 } };
    const OWN_GROUP = { khac_duong: 'khac', do_thi_doan: 'do_thi_doan' };
    const hcLayers = new Map();          // layer -> { k, id, p }
    function syncRoadOptions(want) {
        const sel = document.getElementById('road-select'); if (!sel) return;
        sel.querySelectorAll('option.hc-opt').forEach(o => o.remove());
        const names = [...new Set([...want.values()].map(v => v.p.ten).filter(n => n && KCHT.roadIndex && KCHT.roadIndex[n]))];
        const top = [...sel.children].filter(c => c.tagName === 'OPTION' && c.value);
        const firstGroup = [...sel.children].find(c => c.tagName === 'OPTGROUP') || null;
        names.forEach(n => {
            if (top.some(o => o.value === n)) return;
            const o = document.createElement('option'); o.value = n; o.textContent = n; o.className = 'hc-opt';
            const key = v => String(v).replace(/^Đ/, 'D').replace(/^ĐT|^DT\.?/, 'DT.');
            const after = top.find(x => key(x.value).localeCompare(key(n), 'vi', { numeric: true }) > 0);
            sel.insertBefore(o, after || firstGroup);
        });
    }
    function applyHienCung() {
        if (!BAT_TAT.NHOM_QL_DT || !window.KCHT || !KCHT.groups) return;
        const want = new Map();
        Object.entries(KCHT.ITEMS).forEach(([id, it]) => {
            const p = it.f.properties, k = p.hien_cung;
            if (HC_GROUP[k] && HC_LOP.includes(p.lop) && it.layer && it.layer.setStyle) want.set(it.layer, { k, id, p });
        });
        hcLayers.forEach((v, layer) => {
            const w = want.get(layer);
            if (w && w.k === v.k) return;
            const g = KCHT.groups[HC_GROUP[v.k]]; if (g && g.hasLayer(layer)) g.removeLayer(layer);
            if (!w) {
                delete layer._multiStyle;
                const og = KCHT.groups[OWN_GROUP[v.p.lop]]; if (og && !og.hasLayer(layer) && KCHT.ITEMS[v.id] && KCHT.ITEMS[v.id].layer === layer) og.addLayer(layer);
                try { layer.setStyle(KCHT.lineStyle(v.p)); } catch (e) { }
            }
            hcLayers.delete(layer);
        });
        want.forEach((v, layer) => {
            const g = KCHT.groups[HC_GROUP[v.k]]; if (!g) return;
            const og = KCHT.groups[OWN_GROUP[v.p.lop]]; if (og && og.hasLayer(layer)) og.removeLayer(layer);
            if (!g.hasLayer(layer)) g.addLayer(layer);
            layer._multiStyle = HC_STYLE[v.k]; layer.setStyle(HC_STYLE[v.k]);
            hcLayers.set(layer, v);
        });
        syncRoadOptions(want);
        map.fire('moveend');            // cập nhật nhãn tên tuyến
    }
    // Tuyến vừa bỏ chọn (ô "Chọn tên đường") mà lớp nhóm đang bật thì hiện lại
    map.on('layerremove', e => {
        const v = hcLayers.get(e.layer); if (!v) return;
        const g = KCHT.groups[HC_GROUP[v.k]];
        setTimeout(() => { if (g && map.hasLayer(g) && g.hasLayer(e.layer) && !map.hasLayer(e.layer)) { map.addLayer(e.layer); e.layer.setStyle(HC_STYLE[v.k]); } }, 0);
    });
    map.on('overlayadd', () => setTimeout(applyHienCung, 0));

    // ---------- Thao tác ----------
    const BDA = window.BDA = {};
    BDA.edit = function (id) {
        if (!guard()) return;
        const d = dataOf(id); if (!d) return;
        map.closePopup();
        openForm(Object.assign({ id: id }, d));
    };
    BDA.geom = function (id) {
        if (!guard()) return;
        const d = dataOf(id); if (!d) return;
        const kieu = d.hinh.type === 'Point' ? 'point' : 'line';
        const p0 = KCHT.ITEMS[id].f.properties, tg = ks => { for (const k of ks) { const r = d.tt.find(x => x[0] === k); if (r && r[1]) return r[1]; } return ''; };
        const ltDef = kieu === 'line' ? { route: p0.tuyen || (d.lop === 'tuyen_moi' ? d.ten : ''),
            from: tg(['Từ Km', 'Từ Km / Điểm đầu', 'Lý trình đầu']), to: tg(['Đến Km', 'Đến Km / Điểm cuối', 'Lý trình cuối']) } : null;
        geStart(kieu, d.hinh, (kieu === 'point' ? 'Sửa vị trí: ' : 'Vẽ lại tuyến: ') + d.ten, async g => {
            try {
                d.hinh = g;
                const lt = GE.lt;
                if (lt && ['ql_doan', 'dt_doan', 'tuyen_moi', 'do_thi_doan', 'khac_duong'].includes(d.lop)
                    && confirm(`Cập nhật luôn bảng thông tin theo lý trình vừa vẽ?\n${lt.route}: ${lt.fromTxt} → ${lt.toTxt} (${(Math.abs(lt.to - lt.from) / 1000).toFixed(3)} km)`)) {
                    const props = d.props || {}; ltFill(d.lop, d.tt, props, lt); d.props = props;
                }
                await save(id, d); toast('Đã lưu vị trí mới: ' + d.ten); KCHT.show(id);
            }
            catch (e) { toast('CHƯA LƯU: ' + e.message, 'err'); }
        }, null, ltDef);
    };
    BDA.del = async function (id) {
        if (!guard()) return;
        const d = dataOf(id); if (!d) return;
        if (!confirm(`Xóa "${d.ten}" khỏi bản đồ?\n\nCó thể khôi phục lại trong "🛠 Quản trị bản đồ" → "Đã xóa".`)) return;
        try { d.kieu = 'xoa'; map.closePopup(); await save(id, d); toast('Đã xóa: ' + d.ten); }
        catch (e) { toast('CHƯA XÓA: ' + e.message, 'err'); }
    };
    BDA.revert = async function (id) {
        if (!guard() || !ORIG[id]) return;
        if (!confirm('Bỏ mọi chỉnh sửa, đưa đối tượng về bản gốc trên GitHub?')) return;
        const o = ORIG[id].properties;
        try { map.closePopup(); await save(id, { lop: o.lop, kieu: 'goc', ten: o.ten, tt: [], props: {}, hinh: null }); toast('Đã khôi phục bản gốc: ' + o.ten); KCHT.show(id); }
        catch (e) { toast('CHƯA KHÔI PHỤC: ' + e.message, 'err'); }
    };
    BDA.restore = async function (id) {
        if (!guard()) return;
        const e = EDITS[id]; if (!e) return;
        try {
            // Khôi phục đúng nội dung lúc bị xóa (kể cả phần đã chỉnh sửa trước đó)
            await save(id, { lop: e.lop, kieu: ORIG[id] ? 'sua' : 'them', ten: e.ten, tt: e.tt, props: e.props, hinh: e.hinh });
            toast('Đã khôi phục: ' + e.ten); closeModal(); KCHT.show(id);
        } catch (x) { toast('CHƯA KHÔI PHỤC: ' + x.message, 'err'); }
    };
    BDA.history = async function (id) {
        if (!guard()) return;
        map.closePopup();
        modal('🕘 Lịch sử chỉnh sửa', '<div class="bda-msg info" id="bda-msg">Đang tải…</div>');
        try {
            const d = await post({ action: 'bando_history', ma: id });
            const K = { sua: 'Sửa', them: 'Thêm mới', xoa: 'Xóa', goc: 'Về bản gốc' };
            document.querySelector('#bda-modal .content').innerHTML = d.items.length ? `<table class="bda-tbl"><tr><th>Thời gian</th><th>Người</th><th>Thao tác</th><th>Tên sau khi sửa</th></tr>${d.items.map(r => {
                let ten = ''; try { ten = JSON.parse(r.sau).ten || ''; } catch (e) { }
                return `<tr><td>${esc(fmt(r.thoi_gian))}</td><td>${esc(r.ho_ten || r.nguoi)}</td><td>${esc(K[r.kieu] || r.kieu)}</td><td>${esc(ten)}</td></tr>`;
            }).join('')}</table><p class="bda-note">Bản đầy đủ (trước / sau) ở trang BanDo_LichSu trong Google Sheet.</p>` : '<p>Chưa có lịch sử.</p>';
        } catch (e) { msg('Lỗi: ' + e.message, 'err'); }
    };

    // (28/11/2026) Đưa tuyến vào / bỏ khỏi nhóm Đường tỉnh, Quốc lộ
    BDA.setNhom = async function (id, k) {
        if (!guard()) return;
        const d = dataOf(id); if (!d) return;
        d.props = d.props || {}; d.props.hien_cung = HC_GROUP[k] ? k : '';
        try {
            await save(id, d);
            const g = KCHT.groups[HC_GROUP[k]];
            if (g && !map.hasLayer(g)) map.addLayer(g);
            toast(HC_GROUP[k] ? `Đã đưa "${d.ten}" vào nhóm ${HC_TEN[k]}` : `Đã bỏ "${d.ten}" khỏi nhóm QL/ĐT`);
            return true;
        } catch (e) { toast('CHƯA LƯU: ' + e.message, 'err'); return false; }
    };
    BDA.nhom = function (id) {
        if (!guard()) return;
        const it = KCHT.ITEMS[id]; if (!it) return;
        const p = it.f.properties, cur = p.hien_cung || '';
        map.closePopup();
        modal('🔗 Hiện chung với nhóm QL/ĐT', `<p class="bda-note"><b>${esc(p.ten)}</b> – ${esc((LOP[p.lop] || {}).ten || p.lop)}</p>
            <label class="bda-f"><span>Hiện chung với lớp</span><select id="bda-nhom">
              <option value="">Không – chỉ hiện khi chọn tuyến</option>
              <option value="dt"${cur === 'dt' ? ' selected' : ''}>Đường tỉnh – đoạn theo danh mục (màu xanh)</option>
              <option value="ql"${cur === 'ql' ? ' selected' : ''}>Quốc lộ – đoạn theo danh mục (màu đỏ)</option></select></label>
            <p class="bda-note">Khi bật lớp đã chọn trong "Chọn loại bản đồ", tuyến này hiện chung, cùng màu và có nhãn tên; tên tuyến cũng có trong nhóm Quốc lộ, đường tỉnh của ô "Chọn tên đường".</p>`,
            `<button class="sc-btn" id="bda-cancel">Hủy</button><button class="sc-btn blue" id="bda-ok">💾 Lưu</button>`);
        document.getElementById('bda-cancel').onclick = closeModal;
        document.getElementById('bda-ok').onclick = async () => { const ok = await BDA.setNhom(id, document.getElementById('bda-nhom').value); if (ok) closeModal(); };
    };

    // Thêm đối tượng mới
    BDA.add = function (lop) {
        if (!guard()) return;
        if (lop === 'pctt_ngap' || lop === 'pctt_satlo') {
            if (typeof window.pcttAdminCreate !== 'function') { toast('Chưa nạp được chức năng điểm nguy hiểm PCTT (pctt_admin.js)', 'err'); return; }
            geStart('point', null, 'Thêm điểm ' + (lop === 'pctt_ngap' ? 'ngập nước' : 'sạt lở / nguy cơ khác'), g => {
                window.pcttAdminCreate(g.coordinates[1], g.coordinates[0], lop === 'pctt_ngap' ? 'Ngập nước' : 'Sạt lở');
            });
            return;
        }
        const def0 = LOP[lop];
        geStart(def0.kieu, null, 'Thêm ' + def0.ten.toLowerCase(), g => addForm(lop, g, GE.lt));
    };
    function addForm(lop, g, lt) {
        if (lt) lop = ltLop(lop, lt);
        const def = LOP[lop];
        const tt = def.mau.map(x => { const i = x.indexOf('='); return i > 0 ? [x.slice(0, i), x.slice(i + 1)] : [x, '']; });
        const props = {}; (PROPS[lop] || []).forEach(([k, , opts]) => { props[k] = opts[0][0]; });
        if (g.type === 'Point') tt.push(['Tọa độ (WGS-84)', g.coordinates[1].toFixed(6) + ', ' + g.coordinates[0].toFixed(6)]);
        const ten = lt && g.type !== 'Point' ? ltFill(lop, tt, props, lt) : '';
        openForm({ id: newId(lop), lop: lop, kieu: 'them', ten: ten, tt: tt, props: props, hinh: g, chonLop: true, title: '＋ Thêm ' + def.ten.toLowerCase() });
    }
    // (28/11/2026) Thêm đoạn QL/ĐT theo lý trình: chọn tuyến + Từ Km → Đến Km, xem trước, rồi hiệu chỉnh nếu cần
    BDA.addKm = function () {
        if (!BAT_TAT.VE_THEO_LY_TRINH || !guard()) return;
        closeModal();
        LT.dialog({}, res => {
            const lop = ltLop('dt_doan', res);
            const g = res.parts.length === 1 ? { type: 'LineString', coordinates: res.parts[0].map(c => [c[1], c[0]]) }
                : { type: 'MultiLineString', coordinates: res.parts.map(p => p.map(c => [c[1], c[0]])) };
            geStart('line', g, `Thêm ${LOP[lop].ten.toLowerCase()} ${res.route}: ${res.fromTxt} → ${res.toTxt}`, g2 => addForm(lop, g2, res));
            GE.lt = res;
        });
    };

    // ---------- Bảng quản trị ----------
    BDA.panel = function (tab) {
        if (!isAdmin()) return;
        tab = tab || 'them';
        const rows = Object.values(EDITS).filter(e => e.kieu !== 'goc').sort((a, b) => String(b.ngay_cap_nhat).localeCompare(String(a.ngay_cap_nhat)));
        const del = rows.filter(e => e.kieu === 'xoa'), act = rows.filter(e => e.kieu !== 'xoa');
        const K = { sua: 'Đã sửa', them: 'Thêm mới' };
        const tabs = `<div class="bda-tabs">
            <button data-tab="them" class="${tab === 'them' ? 'on' : ''}">＋ Thêm đối tượng</button>
            <button data-tab="sua" class="${tab === 'sua' ? 'on' : ''}">📝 Đã chỉnh sửa (${act.length})</button>
            <button data-tab="xoa" class="${tab === 'xoa' ? 'on' : ''}">🗑 Đã xóa (${del.length})</button>
            ${BAT_TAT.NHOM_QL_DT ? `<button data-tab="nhom" class="${tab === 'nhom' ? 'on' : ''}">🔗 Nhóm QL/ĐT</button>` : ''}
            <button data-tab="tai" class="${tab === 'tai' ? 'on' : ''}">⬇ Tải dữ liệu</button></div>`;
        let body = '';
        if (tab === 'them') {
            body = `<p class="bda-note">Chọn loại đối tượng, rồi bấm lên bản đồ để đặt điểm hoặc vẽ đường (bấm từng điểm dọc tuyến), xong bấm <b>✔ Xong</b> và điền thông tin. Đường QL/ĐT nên vẽ <b>theo lý trình</b> cho chính xác.</p>
            <div class="bda-sec">Phòng chống thiên tai</div>
            <div class="bda-grid"><button data-add="pctt_ngap">💧 Điểm ngập nước</button><button data-add="pctt_satlo">⛰️ Điểm sạt lở / nguy cơ khác</button></div>
            <div class="bda-sec">Đường</div>
            ${BAT_TAT.VE_THEO_LY_TRINH ? '<button class="bda-km-add" data-addkm="1">📏 Đoạn QL/ĐT theo lý trình <small>(chọn tuyến, nhập Từ Km → Đến Km – máy tự vẽ đúng tim tuyến)</small></button>' : ''}
            <div class="bda-grid">${['do_thi', 'do_thi_doan', 'ql_doan', 'dt_doan', 'tuyen_moi', 'khac_duong'].map(k => `<button data-add="${k}">${esc(LOP[k].ten)}</button>`).join('')}</div>
            <div class="bda-sec">Công trình, điểm</div>
            <div class="bda-grid">${['cau', 'ham', 'ke_hao', 'bao_hieu', 'coc_km', 'khac_diem'].map(k => `<button data-add="${k}">${esc(LOP[k].ten)}</button>`).join('')}</div>`;
        } else if (tab === 'nhom') {
            const all = Object.entries(KCHT.ITEMS).filter(([, it]) => HC_LOP.includes(it.f.properties.lop))
                .map(([id, it]) => ({ id, p: it.f.properties }))
                .sort((a, b) => (!!b.p.hien_cung - !!a.p.hien_cung) || (a.p.lop === 'tuyen_moi' ? -1 : 0) - (b.p.lop === 'tuyen_moi' ? -1 : 0) || String(a.p.ten).localeCompare(String(b.p.ten), 'vi', { numeric: true }));
            body = `<p class="bda-note">Chọn tuyến cần <b>hiện chung</b> khi bật lớp "Đường tỉnh / Quốc lộ – đoạn theo danh mục" (VD ĐT.601, ĐT.602, tuyến tự vẽ). Đổi ô "Nhóm" là lưu ngay.</p>
                <input id="bda-nq" placeholder="Gõ để lọc tên tuyến…" style="width:100%;box-sizing:border-box;padding:6px;border:1px solid #bbb;border-radius:4px;margin-bottom:6px">
                <table class="bda-tbl" id="bda-ntbl"><tr><th>Tuyến</th><th>Loại</th><th>Nhóm</th></tr>${all.map(x => `<tr data-n="${esc(String(x.p.ten).toLowerCase())}">
                <td><a href="#" data-show="${esc(x.id)}">${esc(x.p.ten)}</a></td><td>${esc((LOP[x.p.lop] || {}).ten || x.p.lop)}</td>
                <td><select data-nhom="${esc(x.id)}"><option value="">—</option><option value="dt"${x.p.hien_cung === 'dt' ? ' selected' : ''}>Đường tỉnh</option><option value="ql"${x.p.hien_cung === 'ql' ? ' selected' : ''}>Quốc lộ</option></select></td></tr>`).join('')}</table>`;
        } else if (tab === 'sua' || tab === 'xoa') {
            const list = tab === 'sua' ? act : del;
            body = list.length ? `<table class="bda-tbl"><tr><th>Đối tượng</th><th>Loại</th><th>Thao tác</th><th>Cập nhật</th><th></th></tr>${list.map(e => `<tr>
                <td>${esc(e.ten)}</td><td>${esc((LOP[e.lop] || {}).ten || e.lop)}</td><td>${esc(K[e.kieu] || 'Đã xóa')}</td>
                <td>${esc(fmt(e.ngay_cap_nhat))}<br><small>${esc(e.ho_ten_nguoi_cap_nhat || e.nguoi_cap_nhat)}</small></td>
                <td>${tab === 'sua' ? `<a href="#" data-show="${esc(e.ma)}">Xem</a>` : `<a href="#" data-restore="${esc(e.ma)}">Khôi phục</a>`}</td></tr>`).join('')}</table>`
                : '<p class="bda-note">Chưa có.</p>';
        } else {
            body = `<p class="bda-note">Tải toàn bộ lớp KCHT <b>đã gộp các chỉnh sửa</b> thành file <code>KCHT_TTQLHT.geojson</code>. Có thể tải file này lên GitHub (ghi đè) để lưu cố định; các chỉnh sửa trong Google Sheet vẫn giữ và không bị áp trùng.</p>
                <button class="sc-btn blue" id="bda-dl">⬇ Tải KCHT_TTQLHT.geojson (đã gộp)</button>
                <button class="sc-btn" id="bda-dl-csv">⬇ Tải danh sách chỉnh sửa (CSV)</button>`;
        }
        modal('🛠 Quản trị bản đồ', tabs + body);
        const box = document.querySelector('#bda-modal .content');
        box.onclick = e => {
            const t = e.target.closest('[data-tab],[data-add],[data-addkm],[data-show],[data-restore]'); if (!t) return;
            e.preventDefault();
            if (t.dataset.addkm) BDA.addKm();
            else if (t.dataset.tab) BDA.panel(t.dataset.tab);
            else if (t.dataset.add) BDA.add(t.dataset.add);
            else if (t.dataset.show) { closeModal(); KCHT.show(t.dataset.show); }
            else if (t.dataset.restore) BDA.restore(t.dataset.restore);
        };
        box.onchange = async e => {
            const sl = e.target.closest('select[data-nhom]'); if (!sl) return;
            sl.disabled = true; await BDA.setNhom(sl.dataset.nhom, sl.value); sl.disabled = false;
        };
        const nq = document.getElementById('bda-nq');
        if (nq) nq.oninput = () => { const q = nq.value.trim().toLowerCase(); document.querySelectorAll('#bda-ntbl tr[data-n]').forEach(tr => { tr.style.display = !q || tr.dataset.n.includes(q) ? '' : 'none'; }); };
        const dl = document.getElementById('bda-dl');
        if (dl) dl.onclick = () => {
            const feats = Object.entries(KCHT.ITEMS).map(([id, it]) => {
                const f = clone(it.f); f.properties.id = id; delete f.properties._moi; return f;
            });
            download('KCHT_TTQLHT.geojson', JSON.stringify({ type: 'FeatureCollection', name: 'KCHT_TTQLHT', features: feats }), 'application/geo+json');
        };
        const dc = document.getElementById('bda-dl-csv');
        if (dc) dc.onclick = () => {
            const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
            const lines = [['Mã', 'Loại', 'Thao tác', 'Tên', 'Cập nhật', 'Người cập nhật'].map(q).join(',')]
                .concat(rows.map(e => [e.ma, (LOP[e.lop] || {}).ten || e.lop, e.kieu, e.ten, fmt(e.ngay_cap_nhat), e.ho_ten_nguoi_cap_nhat || e.nguoi_cap_nhat].map(q).join(',')));
            download('chinh_sua_ban_do.csv', '﻿' + lines.join('\r\n'), 'text/csv');
        };
    };
    function download(name, text, type) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: type }));
        a.download = name; document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }

    // ---------- (28/11/2026) Giữ tên đường trên tuyến đang chọn (mọi người xem) ----------
    if (BAT_TAT.GIU_TEN_TUYEN) (function () {
        map.createPane('tenTuyen'); map.getPane('tenTuyen').style.zIndex = 655; map.getPane('tenTuyen').style.pointerEvents = 'none';
        const grp = L.layerGroup().addTo(map);
        let names = [], fromMulti = false;
        // Lấy các đoạn đường (mảng [lat,lng]) của một tên đường
        function linesOf(name) {
            const out = [];
            const take = lay => {
                const walk = l => {
                    if (l.getLatLngs && !l.getRadius) { let x = l.getLatLngs(); if (x.length && !Array.isArray(x[0])) x = [x]; x.forEach(pp => { if (pp.length > 1) out.push(pp); }); }
                    else if (l.eachLayer) l.eachLayer(walk);
                };
                walk(lay);
            };
            if (window.KCHT && KCHT.roadIndex && KCHT.roadIndex[name]) take(KCHT.roadIndex[name]);
            else if (typeof dtLayer !== 'undefined' && dtLayer) dtLayer.eachLayer(l => { if (l.feature && l.feature.properties && l.feature.properties.name === name) take(l); });
            return out;
        }
        function render() {
            grp.clearLayers();
            if (!names.length) return;
            const view = map.getBounds().pad(-0.03), placed = [];
            names.forEach(name => {
                const pts = [];
                linesOf(name).forEach(line => line.forEach(q => { if (view.contains(q)) pts.push(q); }));
                if (!pts.length) return;
                const P = pts.map(q => map.latLngToContainerPoint(q));
                let span = 0; P.forEach(a => { span = Math.max(span, a.distanceTo(P[0])); });
                const n = Math.max(1, Math.min(3, Math.round(span / 380)));
                for (let i = 0; i < n; i++) {
                    const j = Math.min(pts.length - 1, Math.floor((i + 0.5) * pts.length / n)), a = P[j];
                    if (placed.some(b => b.distanceTo(a) < 120)) continue;
                    placed.push(a);
                    L.marker(pts[j], { pane: 'tenTuyen', interactive: false, keyboard: false,
                        icon: L.divIcon({ className: 'ten-tuyen', html: `<span>${esc(name)}</span>`, iconSize: [0, 0] }) }).addTo(grp);
                }
            });
        }
        function set(list) { names = (list || []).filter(Boolean); render(); }
        map.on('moveend zoomend', render);
        // 1) Chọn ở ô "Chọn tên đường"
        const orig = window.zoomToRoad;
        window.zoomToRoad = function (name) {
            const r = typeof orig === 'function' ? orig.apply(this, arguments) : undefined;
            fromMulti = false; set(name ? [name] : []);
            setTimeout(render, 600);       // sau khi bản đồ phóng tới tuyến
            return r;
        };
        // 2) "Chọn nhiều tuyến": đọc danh sách tuyến đang hiện trong bảng chú thích
        const syncMulti = () => {
            const box = document.getElementById('multi-legend');
            const list = box ? [...box.querySelectorAll('[data-act="go"]')].map(a => a.dataset.name) : [];
            if (list.length) { fromMulti = true; set(list); }
            else if (fromMulti) { fromMulti = false; set([]); }
        };
        new MutationObserver(syncMulti).observe(document.body, { childList: true, subtree: false });
        document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#multi-legend, #multi-modal')) setTimeout(syncMulti, 300); }, true);
        // 3) Link chia sẻ ?duong=Tên đường
        const q = new URLSearchParams(location.search).get('duong');
        if (q) { const go = () => { set([q]); setTimeout(render, 800); }; if (window.KCHT && KCHT.ready) go(); else document.addEventListener('kcht-ready', go, { once: true }); }
        // Bỏ chọn ở ô "Chọn tên đường" (chọn dòng trống) thì ẩn tên
        const sel = document.getElementById('road-select');
        if (sel) sel.addEventListener('change', () => { if (!sel.value) set([]); });
        window.TEN_TUYEN = { set, render };
    })();

    // ---------- (28/11/2026) Lớp Quốc lộ / Đường tỉnh hiện liền mạch (mọi người xem) ----------
    if (BAT_TAT.NOI_LIEN_QL_DT) (function () {
        map.createPane('kchtNen'); map.getPane('kchtNen').style.zIndex = 405;
        const nen = { ql: L.layerGroup(), dt: L.layerGroup() };
        const MAU = { ql: '#e60000', dt: '#0050e6' };
        const loai = n => {
            n = String(n || '').trim();
            if (/^Qu[ốo]c\s*l[ộo]\s*\.?\s*\d+[A-Z]?$/i.test(n) || /^QL\.?\s*\d+[A-Z]?$/i.test(n)) return 'ql';
            if (/^[DĐ]T\.?\s*\d+[A-Z]?$/i.test(n)) return 'dt';
            return null;              // bỏ các tên "Đoạn Km…", "… hiện trạng", "… cũ" (tuyến cũ, đoạn thay thế)
        };
        function build() {
            dtLayer.eachLayer(l => {
                const f = l.feature, k = f && f.properties && loai(f.properties.name);
                if (!k || !f.geometry) return;
                const name = f.properties.name;
                const c = L.geoJSON(f, { pane: 'kchtNen', style: () => ({ color: MAU[k], weight: 4, opacity: 0.55, dashArray: '9 7' }) });
                c.bindTooltip(name + ' – phần chưa có đoạn trong danh mục TTQLHT', { sticky: true });
                // Bấm vào: hiện thông tin đoạn danh mục gần nhất (dùng đúng chức năng của đường QL/ĐT ở ô chọn tuyến)
                c.on('click', e => { L.DomEvent.stopPropagation(e); l.fire('click', { latlng: e.latlng, originalEvent: e.originalEvent }, true); });
                nen[k].addLayer(c);
            });
            const sync = () => ['ql', 'dt'].forEach(k => {
                const g = KCHT.groups[k + '_doan'];
                if (g && map.hasLayer(g)) { if (!map.hasLayer(nen[k])) map.addLayer(nen[k]); }
                else if (map.hasLayer(nen[k])) map.removeLayer(nen[k]);
            });
            map.on('overlayadd overlayremove', () => setTimeout(sync, 0));
            sync();
        }
        (function wait(n) {
            if (window.KCHT && KCHT.ready && KCHT.groups && typeof dtLayer !== 'undefined' && dtLayer && dtLayer.getLayers().length) build();
            else if (n < 240) setTimeout(() => wait(n + 1), 250);
        })(0);
    })();

    // Nút "🛠 Quản trị bản đồ" chỉ hiện với quản trị viên
    const fab = document.createElement('button');
    fab.id = 'bda-fab'; fab.type = 'button'; fab.textContent = '🛠 Quản trị bản đồ';
    fab.onclick = () => BDA.panel('them');
    document.body.appendChild(fab);
    L.DomEvent.disableClickPropagation(fab);
    function syncFab() { fab.style.display = isAdmin() ? '' : 'none'; }
    syncFab(); setInterval(syncFab, 2000);
    window.addEventListener('storage', e => { if (e.key === 'sc_session') syncFab(); });

    // ---------- CSS ----------
    const css = document.createElement('style');
    css.textContent = `
        #bda-fab { position: fixed; left: 10px; bottom: 28px; z-index: 1000; background: #263238; color: #fff; border: none; border-radius: 6px;
            padding: 9px 12px; font: bold 13px sans-serif; box-shadow: 0 2px 6px rgba(0,0,0,.35); cursor: pointer; }
        .bda-btns { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
        .bda-btns button { flex: 1 1 45%; background: #1565c0; color: #fff; border: none; border-radius: 4px; padding: 6px 4px; font-size: 12px; font-weight: bold; cursor: pointer; }
        .bda-btns button.red { background: #c62828; }
        .bda-edited { margin-top: 6px; font-size: 11px; color: #e65100; }
        .bda-modal { max-width: 640px !important; width: 94vw !important; }
        #bda-modal .content { max-height: 72vh; overflow: auto; }
        .bda-f { display: block; margin: 6px 0; font-size: 12px; }
        .bda-f span { display: block; font-weight: bold; color: #444; margin-bottom: 2px; }
        .bda-f input, .bda-f select { width: 100%; box-sizing: border-box; padding: 6px; border: 1px solid #bbb; border-radius: 4px; font: 13px sans-serif; }
        .bda-sec { margin: 10px 0 4px; padding: 3px 6px; background: #e3f2fd; color: #0d47a1; font-weight: bold; font-size: 12px; border-radius: 3px; }
        .bda-sec small { font-weight: normal; color: #555; }
        .bda-row { display: flex; gap: 4px; margin: 3px 0; align-items: flex-start; }
        .bda-row .bda-k { flex: 0 0 38%; padding: 5px; border: 1px solid #bbb; border-radius: 4px; font: bold 12px sans-serif; color: #444; box-sizing: border-box; }
        .bda-row .bda-v { flex: 1; padding: 5px; border: 1px solid #bbb; border-radius: 4px; font: 12px sans-serif; resize: vertical; min-height: 28px; box-sizing: border-box; }
        .bda-row .bda-delrow { border: none; background: #eee; border-radius: 4px; cursor: pointer; padding: 5px 8px; color: #c62828; }
        .bda-addrow { margin-top: 6px; background: #e8f5e9; border: 1px dashed #2e7d32; color: #2e7d32; border-radius: 4px; padding: 6px 10px; cursor: pointer; font-weight: bold; }
        .bda-note { font-size: 12px; color: #555; margin: 4px 0; }
        .bda-msg { font-size: 13px; margin-top: 6px; } .bda-msg.err { color: #c62828; } .bda-msg.info { color: #1565c0; }
        .bda-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
        .bda-tabs button { flex: 1; border: 1px solid #90a4ae; background: #fff; border-radius: 4px; padding: 6px; cursor: pointer; font-size: 12px; }
        .bda-tabs button.on { background: #263238; color: #fff; }
        .bda-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 6px; }
        .bda-grid button { padding: 9px 6px; border: 1px solid #1565c0; background: #fff; color: #0d47a1; border-radius: 5px; cursor: pointer; font-size: 12px; font-weight: bold; }
        .bda-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
        .bda-tbl th, .bda-tbl td { border-bottom: 1px solid #eee; padding: 4px; text-align: left; vertical-align: top; }
        .bda-bar { position: fixed; left: 50%; top: 10px; transform: translateX(-50%); z-index: 2000; background: #fffde7; border: 2px solid #f9a825;
            border-radius: 8px; padding: 8px 10px; box-shadow: 0 2px 8px rgba(0,0,0,.3); font: 13px sans-serif; max-width: 94vw;
            display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .bda-bar span { flex: 1 1 100%; color: #444; font-size: 12px; }
        .bda-bar button { border: 1px solid #888; background: #fff; border-radius: 4px; padding: 6px 9px; cursor: pointer; font-size: 12px; }
        .bda-bar button.ok { background: #2e7d32; color: #fff; border-color: #2e7d32; font-weight: bold; }
        .bda-pt div { width: 18px; height: 18px; border-radius: 50%; background: #ff1744; border: 3px solid #fff; box-shadow: 0 0 4px #000; }
        .bda-v div { width: 10px; height: 10px; background: #fff; border: 2px solid #ff1744; border-radius: 2px; }
        .bda-editing { cursor: crosshair !important; }
        .bda-editing .leaflet-map-pane > .leaflet-pane:not(.leaflet-bdaEdit-pane) *,
        .bda-editing .leaflet-map-pane > .leaflet-pane:not(.leaflet-bdaEdit-pane) { pointer-events: none !important; }
        .bda-editing .leaflet-bdaEdit-pane .leaflet-marker-icon { pointer-events: auto !important; cursor: move; }
        .bda-bar button.km { background: #fff8e1; border-color: #f9a825; font-weight: bold; }
        .bda-km-add { display: block; width: 100%; margin: 4px 0 8px; padding: 10px; border: 2px solid #f9a825; background: #fffde7; color: #5d4037;
            border-radius: 6px; font-weight: bold; font-size: 13px; cursor: pointer; text-align: left; }
        .bda-km-add small { font-weight: normal; color: #6d4c41; }
        #lt-box { position: fixed; right: 12px; top: 70px; z-index: 2100; width: 300px; max-width: 92vw; background: #fff; border: 2px solid #f9a825;
            border-radius: 8px; box-shadow: 0 3px 12px rgba(0,0,0,.35); padding: 10px; font: 13px sans-serif; }
        #lt-box .lt-h { display: flex; justify-content: space-between; margin-bottom: 6px; } #lt-box .lt-h a { color: #c62828; text-decoration: none; font-weight: bold; }
        #lt-box label { display: block; font-size: 12px; font-weight: bold; color: #444; margin: 5px 0; }
        #lt-box input { display: block; width: 100%; box-sizing: border-box; margin-top: 2px; padding: 6px; border: 1px solid #bbb; border-radius: 4px; font: 14px sans-serif; }
        #lt-box .lt-row { display: flex; gap: 6px; } #lt-box .lt-row label { flex: 1; }
        #lt-box .lt-info, #lt-box .lt-tip { font-size: 11.5px; color: #555; } #lt-box .err { color: #c62828; }
        #lt-box .lt-msg { font-size: 12px; margin: 6px 0; } #lt-box .lt-msg .warn { color: #e65100; margin-top: 3px; }
        #lt-box .lt-f { display: flex; gap: 6px; } #lt-box .lt-f button { flex: 1; padding: 7px; border: 1px solid #888; background: #fff; border-radius: 4px; cursor: pointer; font-weight: bold; }
        #lt-box .lt-f button.ok { background: #2e7d32; color: #fff; border-color: #2e7d32; } #lt-box .lt-f button:disabled { opacity: .45; cursor: default; }
        #lt-box .lt-in { display: flex; gap: 3px; margin-top: 2px; } #lt-box .lt-in input { margin-top: 0; }
        #lt-box .lt-in button { flex: 0 0 34px; border: 1px solid #f9a825; background: #fffde7; border-radius: 4px; cursor: pointer; font-size: 15px; }
        #lt-box .lt-chk { font-weight: normal; display: flex; gap: 6px; align-items: flex-start; } #lt-box .lt-chk input { width: auto; margin-top: 2px; }
        #lt-box .lt-goc { font-size: 12px; background: #f1f8e9; border-radius: 4px; padding: 5px; margin: 4px 0; }
        #lt-box .lt-goc select { width: 100%; margin-top: 3px; padding: 4px; }
        .bda-btns button.nhom { background: #0050e6; flex-basis: 100%; }
        #bda-ntbl select { padding: 3px; }
        .ten-tuyen span { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: bold 13px/1.25 Arial, sans-serif; color: #212121;
            background: #fff; border: 2px solid #FFD800; border-radius: 12px; padding: 1px 9px; box-shadow: 0 1px 4px rgba(0,0,0,.45); }
        .lt-picking, .lt-picking * { cursor: crosshair !important; }
        .lt-picking .leaflet-map-pane > .leaflet-pane:not(.leaflet-bdaEdit-pane), .lt-picking .leaflet-map-pane > .leaflet-pane:not(.leaflet-bdaEdit-pane) * { pointer-events: none !important; }
        .lt-lab span { position: absolute; transform: translate(-50%, -150%); white-space: nowrap; color: #fff; font: bold 12px sans-serif; padding: 2px 6px; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,.4); }`;
    document.head.appendChild(css);

    // ---------- Khởi động ----------
    if (window.KCHT && window.KCHT.ready) load();
    else document.addEventListener('kcht-ready', load, { once: true });
})();
