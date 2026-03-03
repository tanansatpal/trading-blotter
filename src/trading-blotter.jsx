import { useState, useEffect, useRef, useCallback, useMemo } from "react";

/* ─────────────────────────────────────────────
   ZUSTAND-STYLE STORE  (inlined – no npm needed)
   In production: npm install zustand immer
   ───────────────────────────────────────────── */
function createStore(initialState) {
  let state = initialState;
  const listeners = new Set();
  const getState = () => state;
  const setState = (updater) => {
    state = typeof updater === "function" ? updater(state) : { ...state, ...updater };
    listeners.forEach((l) => l(state));
  };
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { getState, setState, subscribe };
}

/* ─── Instrument universe ─── */
const INSTRUMENTS = [
  { ticker: "AAPL",  name: "Apple Inc",          sector: "Tech",    base: 189.50 },
  { ticker: "MSFT",  name: "Microsoft Corp",      sector: "Tech",    base: 415.20 },
  { ticker: "JPM",   name: "JPMorgan Chase",      sector: "Finance", base: 198.40 },
  { ticker: "GS",    name: "Goldman Sachs",       sector: "Finance", base: 452.80 },
  { ticker: "TSLA",  name: "Tesla Inc",           sector: "Auto",    base: 248.60 },
  { ticker: "NVDA",  name: "NVIDIA Corp",         sector: "Tech",    base: 875.30 },
  { ticker: "BAC",   name: "Bank of America",     sector: "Finance", base: 38.75  },
  { ticker: "XOM",   name: "ExxonMobil",          sector: "Energy",  base: 112.40 },
  { ticker: "AMZN",  name: "Amazon.com",          sector: "Tech",    base: 178.90 },
  { ticker: "BRK.B", name: "Berkshire Hathaway",  sector: "Finance", base: 368.00 },
];

/* ─── Seeded trade blotter rows ─── */
function seedBlotter() {
  const sides = ["BUY", "SELL"];
  const statuses = ["FILLED", "PARTIAL", "PENDING", "CANCELLED"];
  const stWeights = [0.55, 0.25, 0.15, 0.05];
  const traders = ["TRD-001", "TRD-042", "TRD-087", "TRD-119", "TRD-203"];
  const desks = ["EQUITIES", "PROP", "DELTA-ONE", "PRIME-BROK"];
  const now = Date.now();

  function pickWeighted(arr, weights) {
    const r = Math.random();
    let cum = 0;
    for (let i = 0; i < arr.length; i++) { cum += weights[i]; if (r < cum) return arr[i]; }
    return arr[arr.length - 1];
  }

  return Array.from({ length: 120 }, (_, i) => {
    const inst = INSTRUMENTS[i % INSTRUMENTS.length];
    const side = sides[Math.random() > 0.45 ? 0 : 1];
    const qty = Math.round((Math.random() * 9900 + 100) / 100) * 100;
    const price = +(inst.base * (1 + (Math.random() - 0.5) * 0.04)).toFixed(2);
    const status = pickWeighted(statuses, stWeights);
    const filledQty = status === "FILLED" ? qty : status === "PARTIAL" ? Math.round(qty * Math.random() * 0.8) : status === "CANCELLED" ? 0 : 0;
    const pnl = status === "FILLED" || status === "PARTIAL"
      ? +((Math.random() - 0.4) * filledQty * price * 0.02).toFixed(0)
      : null;
    return {
      id: `TRD-${String(100000 + i).slice(1)}`,
      ticker: inst.ticker,
      name: inst.name,
      sector: inst.sector,
      side,
      qty,
      filledQty,
      price,
      status,
      trader: traders[Math.floor(Math.random() * traders.length)],
      desk: desks[Math.floor(Math.random() * desks.length)],
      timestamp: now - Math.random() * 86400000 * 2,
      pnl,
      currentPrice: price,
      prevPrice: price,
      ticking: false,
    };
  }).sort((a, b) => b.timestamp - a.timestamp);
}

const blotterStore = createStore({
  trades: seedBlotter(),
  prices: Object.fromEntries(INSTRUMENTS.map((i) => [i.ticker, { price: i.base, prev: i.base, flash: null }])),
  filter: { side: "ALL", status: "ALL", desk: "ALL", search: "" },
  sort: { col: "timestamp", dir: "desc" },
  selectedId: null,
  wsStatus: "CONNECTING",
  tickCount: 0,
  orderForm: { ticker: "AAPL", side: "BUY", qty: 1000, price: "", isLimit: false, submitting: false, optimisticId: null },
});

/* ─── Simulated WebSocket price feed ─── */
function startFeed() {
  blotterStore.setState((s) => ({ ...s, wsStatus: "LIVE" }));
  return setInterval(() => {
    const state = blotterStore.getState();
    const inst = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
    const prevPrice = state.prices[inst.ticker].price;
    const delta = prevPrice * (Math.random() - 0.497) * 0.008;
    const newPrice = +(prevPrice + delta).toFixed(2);
    const flash = delta > 0 ? "up" : "down";

    const newPrices = {
      ...state.prices,
      [inst.ticker]: { price: newPrice, prev: prevPrice, flash },
    };

    const updatedTrades = state.trades.map((t) =>
      t.ticker === inst.ticker
        ? { ...t, prevPrice: t.currentPrice, currentPrice: newPrice, ticking: true }
        : t
    );

    blotterStore.setState((s) => ({ ...s, prices: newPrices, trades: updatedTrades, tickCount: s.tickCount + 1 }));

    setTimeout(() => {
      blotterStore.setState((s) => ({
        ...s,
        prices: { ...s.prices, [inst.ticker]: { ...s.prices[inst.ticker], flash: null } },
        trades: s.trades.map((t) => t.ticker === inst.ticker ? { ...t, ticking: false } : t),
      }));
    }, 600);
  }, 180);
}

/* ─── Hook into store ─── */
function useStore(selector) {
  const [val, setVal] = useState(() => selector(blotterStore.getState()));
  useEffect(() => {
    setVal(selector(blotterStore.getState()));
    return blotterStore.subscribe((s) => setVal(selector(s)));
  }, []);
  return val;
}

/* ─── Helpers ─── */
const fmt = {
  price: (v) => v == null ? "—" : "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  qty: (v) => v == null ? "—" : v.toLocaleString("en-US"),
  pnl: (v) => v == null ? "—" : (v >= 0 ? "+" : "") + "$" + Math.abs(v).toLocaleString("en-US"),
  time: (ts) => new Date(ts).toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }),
};

/* ═══════════════════════════════════════════════
   COMPONENTS
   ═══════════════════════════════════════════════ */

/* ── Ticker tape ── */
function TickerTape() {
  const prices = useStore((s) => s.prices);
  const tapRef = useRef(null);

  return (
    <div style={{ background: "#0a0a0a", borderBottom: "1px solid #1a2a1a", overflow: "hidden", height: 32, position: "relative" }}>
      <div ref={tapRef} style={{
        display: "flex", gap: 40, alignItems: "center", height: "100%",
        paddingLeft: "100%",
        animation: "scroll-tape 30s linear infinite",
        whiteSpace: "nowrap",
      }}>
        {[...INSTRUMENTS, ...INSTRUMENTS].map((inst, i) => {
          const p = prices[inst.ticker];
          const chg = p ? ((p.price - inst.base) / inst.base * 100).toFixed(2) : "0.00";
          const up = parseFloat(chg) >= 0;
          return (
            <span key={i} style={{ fontFamily: "'Courier New', monospace", fontSize: 11, display: "inline-flex", gap: 8, alignItems: "center" }}>
              <span style={{ color: "#4a9e4a", fontWeight: 700 }}>{inst.ticker}</span>
              <span style={{ color: p?.flash === "up" ? "#00ff88" : p?.flash === "down" ? "#ff4466" : "#c8d8c8" }}>
                {p ? fmt.price(p.price).replace("$", "") : "—"}
              </span>
              <span style={{ color: up ? "#3a8a3a" : "#cc3344", fontSize: 10 }}>{up ? "▲" : "▼"}{Math.abs(chg)}%</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ── Status badge ── */
const STATUS_STYLE = {
  FILLED:    { bg: "#0d2a0d", border: "#1a4a1a", color: "#4adc4a" },
  PARTIAL:   { bg: "#2a2400", border: "#4a4000", color: "#d4b800" },
  PENDING:   { bg: "#0d1a2a", border: "#1a3050", color: "#4a8adc" },
  CANCELLED: { bg: "#1e1010", border: "#3a2020", color: "#884444" },
};

function Badge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.PENDING;
  return (
    <span style={{
      background: s.bg, border: `1px solid ${s.border}`, color: s.color,
      borderRadius: 3, padding: "1px 7px", fontSize: 10, fontFamily: "monospace", letterSpacing: "0.05em",
    }}>{status}</span>
  );
}

/* ── Virtual list (TanStack Virtual pattern) ── */
const ROW_H = 34;
const OVERSCAN = 5;

function VirtualBlotter({ trades, selectedId }) {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerH, setContainerH] = useState(500);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setContainerH(entries[0].contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalH = trades.length * ROW_H;
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const endIdx = Math.min(trades.length - 1, Math.ceil((scrollTop + containerH) / ROW_H) + OVERSCAN);
  const visibleTrades = trades.slice(startIdx, endIdx + 1);

  const cols = [
    { key: "id",       label: "ORDER ID",   w: 100, align: "left"  },
    { key: "timestamp",label: "TIME",        w: 80,  align: "left"  },
    { key: "ticker",   label: "TICKER",      w: 72,  align: "left"  },
    { key: "desk",     label: "DESK",        w: 90,  align: "left"  },
    { key: "side",     label: "SIDE",        w: 55,  align: "center"},
    { key: "qty",      label: "QTY",         w: 80,  align: "right" },
    { key: "filledQty",label: "FILLED",      w: 80,  align: "right" },
    { key: "price",    label: "BOOK PRICE",  w: 96,  align: "right" },
    { key: "current",  label: "MKT PRICE",   w: 96,  align: "right" },
    { key: "pnl",      label: "UNREAL P&L",  w: 96,  align: "right" },
    { key: "status",   label: "STATUS",      w: 90,  align: "center"},
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      {/* Header */}
      <div style={{
        display: "flex", background: "#060e06",
        borderBottom: "1px solid #1a2a1a", userSelect: "none", flexShrink: 0,
      }}>
        {cols.map((c) => (
          <div key={c.key} style={{
            width: c.w, minWidth: c.w, padding: "0 8px", height: 28,
            display: "flex", alignItems: "center",
            justifyContent: c.align === "right" ? "flex-end" : c.align === "center" ? "center" : "flex-start",
            fontFamily: "monospace", fontSize: 9, color: "#3a6a3a", letterSpacing: "0.1em",
            borderRight: "1px solid #0d1a0d", cursor: "pointer",
          }}
            onClick={() => blotterStore.setState((s) => ({
              ...s,
              sort: { col: c.key, dir: s.sort.col === c.key && s.sort.dir === "asc" ? "desc" : "asc" }
            }))}
          >
            {c.label}
          </div>
        ))}
      </div>

      {/* Scrollable body */}
      <div
        ref={containerRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        style={{ flex: 1, overflowY: "auto", overflowX: "hidden", position: "relative" }}
      >
        <div style={{ height: totalH, position: "relative" }}>
          {visibleTrades.map((trade, i) => {
            const absIdx = startIdx + i;
            const isSelected = trade.id === selectedId;
            const pnlVal = trade.pnl;
            const pnlPos = pnlVal != null && pnlVal >= 0;
            const priceDiff = trade.currentPrice - trade.prevPrice;
            const priceUp = priceDiff > 0;

            return (
              <div
                key={trade.id}
                onClick={() => blotterStore.setState((s) => ({ ...s, selectedId: s.selectedId === trade.id ? null : trade.id }))}
                style={{
                  position: "absolute",
                  top: absIdx * ROW_H,
                  left: 0,
                  right: 0,
                  height: ROW_H,
                  display: "flex",
                  alignItems: "center",
                  background: isSelected ? "#0d1f0d" : absIdx % 2 === 0 ? "#070e07" : "#080f08",
                  borderBottom: "1px solid #0d160d",
                  cursor: "pointer",
                  transition: "background 0.15s",
                }}
              >
                {/* ID */}
                <div style={{ width: 100, minWidth: 100, padding: "0 8px", fontFamily: "monospace", fontSize: 11, color: "#3a7a3a" }}>{trade.id}</div>
                {/* Time */}
                <div style={{ width: 80, minWidth: 80, padding: "0 8px", fontFamily: "monospace", fontSize: 10, color: "#2a5a2a" }}>{fmt.time(trade.timestamp)}</div>
                {/* Ticker */}
                <div style={{ width: 72, minWidth: 72, padding: "0 8px", fontFamily: "monospace", fontSize: 12, fontWeight: 700, color: "#5aaa5a" }}>{trade.ticker}</div>
                {/* Desk */}
                <div style={{ width: 90, minWidth: 90, padding: "0 8px", fontFamily: "monospace", fontSize: 10, color: "#2a5a2a" }}>{trade.desk}</div>
                {/* Side */}
                <div style={{ width: 55, minWidth: 55, padding: "0 8px", textAlign: "center" }}>
                  <span style={{
                    fontFamily: "monospace", fontSize: 10, fontWeight: 700,
                    color: trade.side === "BUY" ? "#00ee88" : "#ff4466",
                  }}>{trade.side}</span>
                </div>
                {/* Qty */}
                <div style={{ width: 80, minWidth: 80, padding: "0 8px", textAlign: "right", fontFamily: "monospace", fontSize: 11, color: "#7aaa7a" }}>{fmt.qty(trade.qty)}</div>
                {/* Filled */}
                <div style={{ width: 80, minWidth: 80, padding: "0 8px", textAlign: "right", fontFamily: "monospace", fontSize: 11, color: "#4a8a4a" }}>{fmt.qty(trade.filledQty)}</div>
                {/* Book price */}
                <div style={{ width: 96, minWidth: 96, padding: "0 8px", textAlign: "right", fontFamily: "monospace", fontSize: 11, color: "#5a8a5a" }}>{fmt.price(trade.price)}</div>
                {/* Mkt price */}
                <div style={{
                  width: 96, minWidth: 96, padding: "0 8px", textAlign: "right",
                  fontFamily: "monospace", fontSize: 11, fontWeight: 600,
                  color: trade.ticking ? (priceUp ? "#00ff88" : "#ff4466") : "#8aaa8a",
                  transition: "color 0.4s",
                }}>
                  {fmt.price(trade.currentPrice)}
                  {trade.ticking && <span style={{ fontSize: 8, marginLeft: 3, opacity: 0.7 }}>{priceUp ? "▲" : "▼"}</span>}
                </div>
                {/* P&L */}
                <div style={{
                  width: 96, minWidth: 96, padding: "0 8px", textAlign: "right",
                  fontFamily: "monospace", fontSize: 11,
                  color: pnlVal == null ? "#2a4a2a" : pnlPos ? "#00cc66" : "#cc3344",
                }}>
                  {pnlVal != null ? fmt.pnl(pnlVal) : "—"}
                </div>
                {/* Status */}
                <div style={{ width: 90, minWidth: 90, padding: "0 8px", display: "flex", justifyContent: "center" }}>
                  <Badge status={trade.status} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Order entry panel ── */
function OrderPanel() {
  const form = useStore((s) => s.orderForm);
  const prices = useStore((s) => s.prices);
  const selectedInst = INSTRUMENTS.find((i) => i.ticker === form.ticker);
  const mktPrice = prices[form.ticker]?.price;

  const set = useCallback((patch) => {
    blotterStore.setState((s) => ({ ...s, orderForm: { ...s.orderForm, ...patch } }));
  }, []);

  const submitOrder = useCallback(() => {
    const state = blotterStore.getState();
    const f = state.orderForm;
    if (!f.qty || f.qty <= 0) return;
    const execPrice = f.isLimit && f.price ? parseFloat(f.price) : mktPrice;
    const optimisticId = `TRD-${String(100000 + state.trades.length).slice(1)}`;
    const newTrade = {
      id: optimisticId,
      ticker: f.ticker,
      name: selectedInst?.name || f.ticker,
      sector: selectedInst?.sector || "—",
      side: f.side,
      qty: parseInt(f.qty),
      filledQty: 0,
      price: execPrice,
      status: "PENDING",
      trader: "TRD-001",
      desk: "EQUITIES",
      timestamp: Date.now(),
      pnl: null,
      currentPrice: execPrice,
      prevPrice: execPrice,
      ticking: false,
      optimistic: true,
    };

    // Optimistic insert
    blotterStore.setState((s) => ({ ...s, trades: [newTrade, ...s.trades], orderForm: { ...s.orderForm, submitting: true, optimisticId } }));

    // Simulate server round-trip (800ms)
    setTimeout(() => {
      blotterStore.setState((s) => ({
        ...s,
        trades: s.trades.map((t) =>
          t.id === optimisticId
            ? { ...t, status: "FILLED", filledQty: parseInt(f.qty), optimistic: false }
            : t
        ),
        orderForm: { ...s.orderForm, submitting: false, optimisticId: null },
      }));
    }, 800);
  }, [form, mktPrice, selectedInst]);

  const inputStyle = {
    background: "#050e05", border: "1px solid #1a3a1a", color: "#8adc8a",
    fontFamily: "monospace", fontSize: 12, padding: "6px 10px",
    borderRadius: 3, outline: "none", width: "100%", boxSizing: "border-box",
  };
  const labelStyle = { fontFamily: "monospace", fontSize: 9, color: "#3a6a3a", letterSpacing: "0.1em", marginBottom: 4, display: "block" };

  return (
    <div style={{ borderTop: "1px solid #1a2a1a", padding: "14px 16px", background: "#050e05", flexShrink: 0 }}>
      <div style={{ fontFamily: "monospace", fontSize: 10, color: "#2a6a2a", letterSpacing: "0.1em", marginBottom: 12 }}>
        ◈ ORDER ENTRY  <span style={{ color: "#1a4a1a" }}>— OPTIMISTIC MUTATIONS ACTIVE</span>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
        {/* Ticker */}
        <div style={{ flex: "0 0 120px" }}>
          <label style={labelStyle}>INSTRUMENT</label>
          <select value={form.ticker} onChange={(e) => set({ ticker: e.target.value })} style={{ ...inputStyle, cursor: "pointer" }}>
            {INSTRUMENTS.map((i) => <option key={i.ticker} value={i.ticker}>{i.ticker} — {i.name.slice(0, 14)}</option>)}
          </select>
        </div>
        {/* Side */}
        <div style={{ flex: "0 0 90px" }}>
          <label style={labelStyle}>SIDE</label>
          <div style={{ display: "flex", gap: 4 }}>
            {["BUY", "SELL"].map((s) => (
              <button key={s} onClick={() => set({ side: s })} style={{
                flex: 1, padding: "6px 0", fontFamily: "monospace", fontSize: 11, fontWeight: 700,
                background: form.side === s ? (s === "BUY" ? "#0d3a1a" : "#3a0d15") : "#0a120a",
                border: `1px solid ${form.side === s ? (s === "BUY" ? "#1a6a2a" : "#6a1a2a") : "#1a2a1a"}`,
                color: form.side === s ? (s === "BUY" ? "#00ee88" : "#ff4466") : "#2a5a2a",
                borderRadius: 3, cursor: "pointer",
              }}>{s}</button>
            ))}
          </div>
        </div>
        {/* Qty */}
        <div style={{ flex: "0 0 100px" }}>
          <label style={labelStyle}>QUANTITY</label>
          <input type="number" value={form.qty} onChange={(e) => set({ qty: e.target.value })} style={inputStyle} min={1} step={100} />
        </div>
        {/* Limit toggle */}
        <div style={{ flex: "0 0 80px" }}>
          <label style={labelStyle}>ORDER TYPE</label>
          <button onClick={() => set({ isLimit: !form.isLimit })} style={{
            ...inputStyle, cursor: "pointer", textAlign: "center",
            background: form.isLimit ? "#0d2a1a" : "#050e05",
            color: form.isLimit ? "#4adc8a" : "#4a8a4a",
            border: `1px solid ${form.isLimit ? "#1a5a2a" : "#1a3a1a"}`,
          }}>
            {form.isLimit ? "LIMIT" : "MARKET"}
          </button>
        </div>
        {/* Limit price */}
        {form.isLimit && (
          <div style={{ flex: "0 0 100px" }}>
            <label style={labelStyle}>LIMIT PX</label>
            <input type="number" value={form.price} onChange={(e) => set({ price: e.target.value })}
              placeholder={mktPrice?.toFixed(2)} style={inputStyle} step={0.01} />
          </div>
        )}
        {/* Mkt price display */}
        <div style={{ flex: "0 0 100px" }}>
          <label style={labelStyle}>MKT PRICE</label>
          <div style={{ ...inputStyle, color: "#00cc66", cursor: "default" }}>{fmt.price(mktPrice)}</div>
        </div>
        {/* Submit */}
        <div style={{ flex: "0 0 120px" }}>
          <label style={labelStyle}>&nbsp;</label>
          <button onClick={submitOrder} disabled={form.submitting} style={{
            width: "100%", padding: "7px 0",
            fontFamily: "monospace", fontSize: 12, fontWeight: 700, letterSpacing: "0.05em",
            background: form.submitting ? "#0a150a" : (form.side === "BUY" ? "#0d3a1a" : "#3a0d15"),
            border: `1px solid ${form.side === "BUY" ? "#1a6a2a" : "#6a1a2a"}`,
            color: form.submitting ? "#2a5a2a" : (form.side === "BUY" ? "#00ee88" : "#ff4466"),
            borderRadius: 3, cursor: form.submitting ? "default" : "pointer",
            transition: "all 0.15s",
          }}>
            {form.submitting ? "● ROUTING..." : `◉ SEND ${form.side}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Filter bar ── */
function FilterBar({ tradeCount, filteredCount, tickCount }) {
  const filter = useStore((s) => s.filter);
  const wsStatus = useStore((s) => s.wsStatus);

  const set = (patch) => blotterStore.setState((s) => ({ ...s, filter: { ...s.filter, ...patch } }));

  const selStyle = {
    background: "#050e05", border: "1px solid #1a2a1a", color: "#6aaa6a",
    fontFamily: "monospace", fontSize: 10, padding: "4px 8px", borderRadius: 3, outline: "none", cursor: "pointer",
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "8px 12px",
      background: "#060e06", borderBottom: "1px solid #0d1a0d", flexShrink: 0, flexWrap: "wrap",
    }}>
      {/* WS indicator */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginRight: 8 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: wsStatus === "LIVE" ? "#00ee88" : "#ff4466", display: "inline-block",
          boxShadow: wsStatus === "LIVE" ? "0 0 6px #00ee8880" : "none",
          animation: wsStatus === "LIVE" ? "pulse 2s infinite" : "none" }} />
        <span style={{ fontFamily: "monospace", fontSize: 9, color: "#3a6a3a", letterSpacing: "0.1em" }}>
          {wsStatus}
        </span>
        <span style={{ fontFamily: "monospace", fontSize: 9, color: "#1a4a1a" }}>
          TICKS: {tickCount}
        </span>
      </div>

      {/* Filters */}
      <select value={filter.side} onChange={(e) => set({ side: e.target.value })} style={selStyle}>
        <option value="ALL">ALL SIDES</option>
        <option value="BUY">BUY</option>
        <option value="SELL">SELL</option>
      </select>
      <select value={filter.status} onChange={(e) => set({ status: e.target.value })} style={selStyle}>
        <option value="ALL">ALL STATUS</option>
        <option value="FILLED">FILLED</option>
        <option value="PARTIAL">PARTIAL</option>
        <option value="PENDING">PENDING</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      <select value={filter.desk} onChange={(e) => set({ desk: e.target.value })} style={selStyle}>
        <option value="ALL">ALL DESKS</option>
        <option value="EQUITIES">EQUITIES</option>
        <option value="PROP">PROP</option>
        <option value="DELTA-ONE">DELTA-ONE</option>
        <option value="PRIME-BROK">PRIME-BROK</option>
      </select>
      <input
        value={filter.search}
        onChange={(e) => set({ search: e.target.value })}
        placeholder="SEARCH TICKER / ID..."
        style={{
          background: "#050e05", border: "1px solid #1a2a1a", color: "#6aaa6a",
          fontFamily: "monospace", fontSize: 10, padding: "4px 10px", borderRadius: 3, outline: "none", width: 160,
        }}
      />
      <div style={{ marginLeft: "auto", fontFamily: "monospace", fontSize: 9, color: "#2a5a2a" }}>
        {filteredCount} / {tradeCount} ORDERS
      </div>
    </div>
  );
}

/* ── Summary stats bar ── */
function StatsBar({ trades }) {
  const stats = useMemo(() => {
    const filled = trades.filter((t) => t.status === "FILLED");
    const totalPnl = filled.reduce((acc, t) => acc + (t.pnl || 0), 0);
    const totalGmv = filled.reduce((acc, t) => acc + t.filledQty * t.price, 0);
    const buys = trades.filter((t) => t.side === "BUY").length;
    const sells = trades.filter((t) => t.side === "SELL").length;
    return { totalPnl, totalGmv, buys, sells, filled: filled.length };
  }, [trades]);

  const item = (label, value, color) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "0 16px", borderRight: "1px solid #0d1a0d" }}>
      <span style={{ fontFamily: "monospace", fontSize: 8, color: "#2a5a2a", letterSpacing: "0.1em" }}>{label}</span>
      <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, color }}>{value}</span>
    </div>
  );

  return (
    <div style={{ display: "flex", background: "#040c04", borderBottom: "1px solid #0d1a0d", padding: "6px 0", flexShrink: 0 }}>
      {item("TOTAL ORDERS", trades.length, "#4aaa4a")}
      {item("FILLED", stats.filled, "#00cc66")}
      {item("BUYS", stats.buys, "#00ee88")}
      {item("SELLS", stats.sells, "#ff4466")}
      {item("TOTAL GMV", "$" + (stats.totalGmv / 1e6).toFixed(1) + "M", "#6aaa6a")}
      {item("UNREAL P&L", fmt.pnl(stats.totalPnl), stats.totalPnl >= 0 ? "#00cc66" : "#cc3344")}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   ROOT APP
   ═══════════════════════════════════════════════ */
export default function TradingBlotter() {
  const trades = useStore((s) => s.trades);
  const filter = useStore((s) => s.filter);
  const sort = useStore((s) => s.sort);
  const selectedId = useStore((s) => s.selectedId);
  const tickCount = useStore((s) => s.tickCount);

  useEffect(() => {
    const id = startFeed();
    return () => clearInterval(id);
  }, []);

  const filteredTrades = useMemo(() => {
    let t = [...trades];
    if (filter.side !== "ALL") t = t.filter((x) => x.side === filter.side);
    if (filter.status !== "ALL") t = t.filter((x) => x.status === filter.status);
    if (filter.desk !== "ALL") t = t.filter((x) => x.desk === filter.desk);
    if (filter.search) {
      const q = filter.search.toUpperCase();
      t = t.filter((x) => x.ticker.includes(q) || x.id.includes(q));
    }
    const { col, dir } = sort;
    t.sort((a, b) => {
      const av = col === "current" ? a.currentPrice : a[col] ?? 0;
      const bv = col === "current" ? b.currentPrice : b[col] ?? 0;
      return dir === "asc" ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });
    return t;
  }, [trades, filter, sort]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #030a03; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #040c04; }
        ::-webkit-scrollbar-thumb { background: #1a3a1a; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #2a5a2a; }
        @keyframes scroll-tape {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        select option { background: #050e05; }
      `}</style>
      <div style={{
        display: "flex", flexDirection: "column", height: "100vh",
        background: "#030a03", fontFamily: "'Share Tech Mono', 'Courier New', monospace",
        color: "#4aaa4a",
      }}>
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "10px 16px", background: "#040c04",
          borderBottom: "1px solid #0d200d",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#6adc6a", letterSpacing: "0.08em" }}>◈ BLOTTER v2.4</div>
              <div style={{ fontSize: 9, color: "#2a5a2a", letterSpacing: "0.15em" }}>REAL-TIME TRADING SYSTEM</div>
            </div>
          </div>
          <div style={{ fontSize: 9, color: "#2a4a2a", letterSpacing: "0.1em" }}>
            {new Date().toLocaleDateString("en-GB", { weekday: "short", year: "numeric", month: "short", day: "2-digit" }).toUpperCase()}
          </div>
        </div>

        {/* Ticker tape */}
        <TickerTape />

        {/* Stats */}
        <StatsBar trades={filteredTrades} />

        {/* Filter bar */}
        <FilterBar tradeCount={trades.length} filteredCount={filteredTrades.length} tickCount={tickCount} />

        {/* Blotter */}
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <VirtualBlotter trades={filteredTrades} selectedId={selectedId} />
        </div>

        {/* Order entry */}
        <OrderPanel />
      </div>
    </>
  );
}
