import { type CSSProperties, type JSX, useCallback } from "react";
import blotterStore from "../store";
import INSTRUMENTS from "../utils/instruments.ts";
import type { OrderForm, Side, Trade, TradeStatus } from "../types";
import { toPrice, toQty } from "../utils/convertTypes.ts";
import { fmt } from "../utils";

function OrderPanel(): JSX.Element {
    const form = blotterStore((s) => s.orderForm);
    const prices = blotterStore((s) => s.prices);
    const mktPrice = prices[form.ticker]?.price;
    const selInst = INSTRUMENTS.find((i) => i.ticker === form.ticker);

    const set = useCallback((patch: Partial<OrderForm>): void => {
        blotterStore.setState((s) => ({...s, orderForm: {...s.orderForm, ...patch}}));
    }, []);

    const submitOrder = useCallback((): void => {
        if (!form.qty || form.qty <= 0) return;

        const state = blotterStore.getState();
        const execPrice = toPrice(form.isLimit && form.price ? parseFloat(form.price) : (mktPrice ?? selInst?.base ?? 0));
        const oid = `TRD-${String(100000 + state.trades.length).slice(1)}`;

        const newTrade: Trade = {
            id: oid,
            ticker: form.ticker,
            name: selInst?.name ?? form.ticker,
            sector: selInst?.sector ?? "—",
            side: form.side,
            qty: toQty(Number(form.qty)),
            filledQty: toQty(0),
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

        blotterStore.setState((s) => ({
            ...s,
            trades: [newTrade, ...s.trades],
            orderForm: {...s.orderForm, submitting: true, optimisticId: oid},
        }));

        // Simulate server round-trip (800 ms)
        setTimeout((): void => {
            blotterStore.setState((s) => ({
                ...s,
                trades: s.trades.map((t) =>
                    t.id === oid
                        ? {...t, status: "FILLED" as TradeStatus, filledQty: toQty(Number(form.qty)), optimistic: false}
                        : t
                ),
                orderForm: {...s.orderForm, submitting: false, optimisticId: null},
            }));
        }, 800);
    }, [form, mktPrice, selInst]);

    const inputStyle: CSSProperties = {
        background: "#050e05", border: "1px solid #1a3a1a", color: "#8adc8a",
        fontFamily: "monospace", fontSize: 12, padding: "6px 10px",
        borderRadius: 3, outline: "none", width: "100%", boxSizing: "border-box",
    };

    const labelStyle: CSSProperties = {
        fontFamily: "monospace", fontSize: 9, color: "#3a6a3a",
        letterSpacing: "0.1em", marginBottom: 4, display: "block",
    };

    const isBuy = form.side === "BUY";

    return (
        <div style={{borderTop: "1px solid #1a2a1a", padding: "14px 16px", background: "#050e05", flexShrink: 0}}>
            <div style={{
                fontFamily: "monospace",
                fontSize: 10,
                color: "#2a6a2a",
                letterSpacing: "0.1em",
                marginBottom: 12
            }}>
                ◈ ORDER ENTRY <span style={{color: "#1a4a1a"}}>— OPTIMISTIC MUTATIONS ACTIVE</span>
            </div>
            <div style={{display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end"}}>
                <div style={{flex: "0 0 120px"}}>
                    <label style={labelStyle}>INSTRUMENT</label>
                    <select value={form.ticker} onChange={(e) => set({ticker: e.target.value})}
                            style={{...inputStyle, cursor: "pointer"}}>
                        {INSTRUMENTS.map((i) => (
                            <option key={i.ticker} value={i.ticker}>{i.ticker} — {i.name.slice(0, 14)}</option>
                        ))}
                    </select>
                </div>

                <div style={{flex: "0 0 90px"}}>
                    <label style={labelStyle}>SIDE</label>
                    <div style={{display: "flex", gap: 4}}>
                        {(["BUY", "SELL"] as Side[]).map((s) => (
                            <button key={s} onClick={() => set({side: s})} style={{
                                flex: 1, padding: "6px 0",
                                fontFamily: "monospace", fontSize: 11, fontWeight: 700,
                                background: form.side === s ? (s === "BUY" ? "#0d3a1a" : "#3a0d15") : "#0a120a",
                                border: `1px solid ${form.side === s ? (s === "BUY" ? "#1a6a2a" : "#6a1a2a") : "#1a2a1a"}`,
                                color: form.side === s ? (s === "BUY" ? "#00ee88" : "#ff4466") : "#2a5a2a",
                                borderRadius: 3, cursor: "pointer",
                            }}>{s}</button>
                        ))}
                    </div>
                </div>

                <div style={{flex: "0 0 100px"}}>
                    <label style={labelStyle}>QUANTITY</label>
                    <input
                        type="number"
                        value={form.qty}
                        onChange={(e) => set({qty: Number(e.target.value)})}
                        style={inputStyle}
                        min={1} step={100}
                    />
                </div>

                <div style={{flex: "0 0 80px"}}>
                    <label style={labelStyle}>ORDER TYPE</label>
                    <button onClick={() => set({isLimit: !form.isLimit})} style={{
                        ...inputStyle, cursor: "pointer", textAlign: "center",
                        background: form.isLimit ? "#0d2a1a" : "#050e05",
                        color: form.isLimit ? "#4adc8a" : "#4a8a4a",
                        border: `1px solid ${form.isLimit ? "#1a5a2a" : "#1a3a1a"}`,
                    }}>
                        {form.isLimit ? "LIMIT" : "MARKET"}
                    </button>
                </div>

                {form.isLimit && (
                    <div style={{flex: "0 0 100px"}}>
                        <label style={labelStyle}>LIMIT PX</label>
                        <input
                            type="number"
                            value={form.price}
                            onChange={(e) => set({price: e.target.value})}
                            placeholder={mktPrice?.toFixed(2)}
                            style={inputStyle}
                            step={0.01}
                        />
                    </div>
                )}

                <div style={{flex: "0 0 100px"}}>
                    <label style={labelStyle}>MKT PRICE</label>
                    <div
                        style={{...inputStyle, color: "#00cc66", cursor: "default"}}>{fmt.price(mktPrice ?? null)}</div>
                </div>

                <div style={{flex: "0 0 120px"}}>
                    <label style={labelStyle}>&nbsp;</label>
                    <button
                        onClick={submitOrder}
                        disabled={form.submitting}
                        style={{
                            width: "100%", padding: "7px 0",
                            fontFamily: "monospace", fontSize: 12, fontWeight: 700, letterSpacing: "0.05em",
                            background: form.submitting ? "#0a150a" : (isBuy ? "#0d3a1a" : "#3a0d15"),
                            border: `1px solid ${isBuy ? "#1a6a2a" : "#6a1a2a"}`,
                            color: form.submitting ? "#2a5a2a" : (isBuy ? "#00ee88" : "#ff4466"),
                            borderRadius: 3, cursor: form.submitting ? "default" : "pointer",
                            transition: "all 0.15s",
                        }}
                    >
                        {form.submitting ? "● ROUTING..." : `◉ SEND ${form.side}`}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default OrderPanel;