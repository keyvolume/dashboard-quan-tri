# Hướng dẫn dựng Vector Deck từ ảnh biểu đồ (`tools/vector-candle`)

Tài liệu này mô tả quy trình chuẩn mỗi khi người dùng gửi ảnh phân tích nến trong chat để dựng lại thành **vector 100% sắc nét** trên bảng vô cực **KeyVolume** kèm hiệu ứng **Zoom in/out + Replay tiến triển theo nhóm**.

---

## 1. Nguyên tắc tái dựng vector 100% & lọc nhiễu ngoài rìa

### Giữ lại 100% (trung thành tuyệt đối với ảnh gốc)
- Toàn bộ thân nến, râu nến (open / high / low / close), hướng tăng/giảm.
- Cột Volume (tỷ lệ chiều cao, nến climax nổi bật, màu xanh/đỏ hoặc đen/trắng).
- Trục giá (Y-axis ticks, nhãn giá chính xác số thập phân) và trục thời gian (X-axis ticks).
- Đường chỉ báo (EMA, SMA, VWAP, Bollinger...), đường trendline, neckline, đường hỗ trợ/kháng cự ngang.
- Vùng giá (Supply/Demand, Order Block, FVG, vùng tích lũy).
- Hình khoanh tròn/elip, mũi tên chỉ hướng, đường cấu trúc zig-zag, nhãn callout (`Vai`, `Đầu`, `Retest + SFP`, `BOS`, `CHoCH`...).
- Hộp R:R Long/Short (vùng TP, Entry, SL, nhãn giá trên trục Y).

### Lọc bỏ (thông tin ngoài rìa không liên quan)
- Thanh trình duyệt, tab, thanh địa chỉ, đồng hồ hệ điều hành, taskbar/dock.
- Thanh công cụ vẽ bên trái/trên/dưới của TradingView, nút Share/Replay/Camera, quảng cáo, watermark, popup thông báo.
- Bảng watchlist bên phải, thông tin coin không liên quan tới phân tích trong ảnh.

---

## 2. Quy tắc gom nhóm & tạo hiệu ứng Replay tiến triển

| Trường hợp người dùng gửi ảnh | Cách dựng trên bảng vô cực |
|---|---|
| **Ảnh độc lập** (`Hình 1`, hoặc khác cặp/khung thời gian/setup) | Tạo **1 Chart Node riêng** trên bảng vô cực, nối với node kế tiếp bằng `connectors` nếu có trình tự logic. |
| **Chuỗi ảnh tiến triển / tương đồng** (`Hình 2.1`, `2.2`, `2.3` hoặc tự nhận diện cùng cặp + cùng TF, ví dụ: *VĐV chưa phá* → *VĐV phá Neckline* → *Retest lại*) | Gom vào **1 Chart Node duy nhất** có mảng nến liên tục `candles` từ đầu đến cuối chuỗi. Chia các **Stops** theo từng giai đoạn (`2.1`, `2.2`, `2.3`) với `focus` zoom riêng và `replay: { chartIdx, fromBar, toBar }` để nến và nhãn hiện ra **từ từ theo đúng trình tự**. |

---

## 3. Cấu trúc file Vector Deck (`tools/vector-candle/decks/<deck-id>.js`)

Dùng script thuần (classic script, không build, chạy tốt trên static HTTP, Cloudflare Workers và `file://`):

```js
(function (global) {
  'use strict';
  const U = global.KV_DECK_UTILS;

  global.registerKeyVolumeDeck({
    id: 'ten-bai-viet-khong-dau',
    title: 'BTCUSDT 15m — Tiêu đề bài phân tích',
    kicker: 'BTCUSDT 15M',
    description: 'Mô tả ngắn gọn xuất hiện dưới tiêu đề',
    headerBox: { x: -1000, y: -432, w: 2000, h: 88 }, // hoặc null để ẩn header
    header: {
      badge: 'KEYVOLUME · CASE STUDY',
      title: 'Tiêu đề lớn trên bảng',
      pills: [
        { k: 'ENTRY', v: '48,271.8', bg: '#7C8490', fg: '#FAF5E8' },
        { k: 'SL', v: '48,058.6', bg: '#8D3E42', fg: '#FAF5E8' },
        { k: 'TP', v: '49,952.2', bg: '#3F5D7A', fg: '#FAF5E8' },
        { k: 'R:R', v: '1 : 7.88', bg: '#161618', fg: '#FAF5E8' },
      ],
    },
    charts: [
      {
        id: 'chart1',
        index: 0,
        eyebrow: '01 · TIÊU ĐỀ NHỎ',
        title: 'BTCUSDT 15m — Giai đoạn 1',
        palette: 'classic', // 'classic' | 'tv-green-red' | { bullBody, bearBody, bullWick, bearWick, volBull, volBear, ... }
        priceDecimals: 1,   // 0–5 chữ số thập phân (forex 4–5, vàng 2, crypto 1–2)
        x: -1000,
        y: -310,
        w: 920,
        h: 680,
        startBar: 0,
        endBar: 74,
        totalBars: 75,
        rightPadSlots: 17,
        pMin: 46250,
        pMax: 50120,
        yTicks: [49600, 49200, 48800, 48400],
        xTicks: [{ bar: 12, text: '12:00', bold: false }],
        showVolume: true,
        volHeightRatio: 0.225,
        volPillText: '2.02K',
        volPillColor: '#2B5F3B',
        volScaleMultiplier: 1850,
        countdown: '00:14',
        plotPad: { left: 16, right: 86, top: 56, bottom: 38 },
        // Có thể truyền trực tiếp mảng nến chính xác (normalizeCandles tự chuẩn hóa)
        // hoặc dựng bằng U.buildCandlesFromAnchors({ seed, total, anchors, overrides })
        candles: U.normalizeCandles([
          { o: 49015, h: 49065, l: 48820, c: 48880, v: 0.34, label: '09:00' },
        ]),
        // (Tùy chọn) Đường chỉ báo EMA/SMA/VWAP chạy đồng bộ với Replay
        series: [
          {
            id: 'ema20',
            color: '#2B4E70',
            width: 1.8,
            dashed: false,
            points: [{ bar: 0, price: 48900 }, { bar: 10, price: 48600 }],
          },
        ],
        // Nhãn giá bên trục Y (có thể gắn triggerBar để chỉ hiện khi tới giai đoạn đó)
        axisPills: [
          { price: 49952.2, bg: '#3F5D7A', fg: '#FAF5E8', triggerBar: 62 },
        ],
        annotations: [ /* xem mục 4 */ ],
      },
    ],
    connectors: [
      { fromChartId: 'chart1', toChartId: 'chart2', label: '+9h · Tiếp diễn' },
    ],
    notes: [
      { x: -1000, y: 404, w: 640, h: 90, num: '01', title: 'Tiêu đề ghi chú', body: 'Nội dung tóm tắt...' },
    ],
    stops: [
      { id: 'overview', badge: 'TOÀN CẢNH', title: 'Toàn cảnh', subtitle: '...', targetChart: -1, fitAll: true, pad: 1.12 },
      {
        id: 'g1-1',
        badge: '1.1',
        title: 'Nhóm 1 · Hình 1.1 — Chưa phá',
        subtitle: 'Mô tả điểm nhấn',
        targetChart: 0,
        focus: { chartIdx: 0, barA: 2, barB: 45, pLow: 46950, pHigh: 49120, pad: 1.16 },
        replay: { chartIdx: 0, fromBar: 0, toBar: 43, replayDelayMs: 260, speedMultiplier: 1.0 },
      },
      {
        id: 'outro',
        badge: 'KẾT THÚC',
        title: 'Toàn cảnh kết thúc',
        subtitle: '...',
        targetChart: -1,
        fitAll: true,
        pad: 1.12,
        showAllOnArrive: true,
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
```

---

## 4. Các loại annotation vector được hỗ trợ

Mọi annotation đều nhận `triggerBar` (chỉ số nến kích hoạt hiện dần khi Replay) và tùy chọn `alpha`.

| `type` | Lớp vẽ | Các trường chính |
|---|---|---|
| `position` | Dưới nến | `entryBar`, `entry`, `sl`, `tp`, `side` (`'long'` \| `'short'`), `endBar` (tùy chọn), `label` (tùy chọn), `tpColor`, `slColor` |
| `zone` | Dưới nến | `b1`, `b2`, `pLow`, `pHigh`, `fill`, `stroke`, `dashed`, `label`, `labelColor` |
| `volHighlight` | Dưới nến | `bar`, `color`, `alpha` |
| `structure` | Trên nến | `points: [{ bar, price }, ...]`, `color`, `width`, `dashed`, `arrowHead` |
| `trendline` | Trên nến | `b1`, `p1`, `b2`, `p2`, `color`, `width`, `dashed`, `label`, `labelBar` |
| `hline` | Trên nến | `b1`, `b2`, `price`, `color`, `width`, `dashed`, `label` |
| `arrow` | Trên nến | `b1`, `p1`, `b2`, `p2`, `curved` (tùy chọn: độ cong px thế giới), `color`, `width`, `dashed`, `label` |
| `circle` | Trên nến | `b1`, `b2`, `pLow`, `pHigh` (hoặc `bar`, `price`, `rxBars`, `ryPrice`), `fill`, `color`, `width`, `dashed`, `label` |
| `callout` | Trên nến | `bar`, `price`, `dx`, `dy`, `text`, `bg`, `border`, `textColor` |
| `text` | Trên nến | `bar`, `price`, `text`, `color`, `fontSize`, `bold`, `align`, `bg` |

---

## 5. Cách gắn deck mới vào bảng

1. Tạo file mới tại `tools/vector-candle/decks/<deck-id>.js`.
2. Thêm thẻ `<script src="./decks/<deck-id>.js"></script>` ngay sau `./decks/registry.js` trong `tools/vector-candle/index.html`.
3. Mở trực tiếp qua menu **Bài mới → Bộ bài Vector (Storyboard)** hoặc URL:
   `tools/vector-candle/index.html?deck=<deck-id>`
4. Phím tắt điều khiển trình chiếu:
   - `←` / `→`: Lùi / tiến bước (tự động zoom + replay tiến triển khi tiến).
   - `1`–`9`: Nhảy thẳng tới bước tương ứng.
   - `Space`: Chạy / tạm dừng replay nến hoặc hiện nhãn kế tiếp.
   - `P`: Bật / tắt **Tự chạy (Auto-Tour)** toàn bộ các nhóm từ đầu đến cuối.
   - `0` / `Esc`: Lùi về khung biểu đồ → toàn cảnh.
