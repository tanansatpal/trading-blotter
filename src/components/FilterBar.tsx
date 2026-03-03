import type { CSSProperties, JSX } from "react";
import blotterStore from "../store";
import type { Desk, Filter, TradeStatus } from "../types";

interface FilterBarProps {
    tradeCount: number;
    filteredCount: number;
    tickCount: number;
}

function FilterBar({tradeCount, filteredCount, tickCount}: FilterBarProps): JSX.Element {
    const filter = blotterStore((s) => s.filter);
    const wsStatus = blotterStore((s) => s.wsStatus);

    const setFilter = (patch: Partial<Filter>): void =>
        blotterStore.setState((s) => ({...s, filter: {...s.filter, ...patch}}));

    const selStyle: CSSProperties = {
        background: "#050e05", border: "1px solid #1a2a1a", color: "#6aaa6a",
        fontFamily: "monospace", fontSize: 10, padding: "4px 8px", borderRadius: 3,
        outline: "none", cursor: "pointer",
    };

    return (
        <div style={{
            display: "flex", alignItems: "center", gap: 12, padding: "8px 12px",
            background: "#060e06", borderBottom: "1px solid #0d1a0d", flexShrink: 0, flexWrap: "wrap",
        }}>
            <div style={{display: "flex", alignItems: "center", gap: 6, marginRight: 8}}>
        <span style={{
            width: 7, height: 7, borderRadius: "50%", display: "inline-block",
            background: wsStatus === "LIVE" ? "#00ee88" : "#ff4466",
            boxShadow: wsStatus === "LIVE" ? "0 0 6px #00ee8880" : "none",
            animation: wsStatus === "LIVE" ? "pulse 2s infinite" : "none",
        }}/>
                <span style={{
                    fontFamily: "monospace",
                    fontSize: 9,
                    color: "#3a6a3a",
                    letterSpacing: "0.1em"
                }}>{wsStatus}</span>
                <span style={{fontFamily: "monospace", fontSize: 9, color: "#1a4a1a"}}>TICKS: {tickCount}</span>
            </div>

            <select value={filter.side} onChange={(e) => setFilter({side: e.target.value as Filter["side"]})}
                    style={selStyle}>
                <option value="ALL">ALL SIDES</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
            </select>

            <select value={filter.status} onChange={(e) => setFilter({status: e.target.value as Filter["status"]})}
                    style={selStyle}>
                <option value="ALL">ALL STATUS</option>
                {(["FILLED", "PARTIAL", "PENDING", "CANCELLED"] as TradeStatus[]).map((s) => (
                    <option key={s} value={s}>{s}</option>
                ))}
            </select>

            <select value={filter.desk} onChange={(e) => setFilter({desk: e.target.value as Filter["desk"]})}
                    style={selStyle}>
                <option value="ALL">ALL DESKS</option>
                {(["EQUITIES", "PROP", "DELTA-ONE", "PRIME-BROK"] as Desk[]).map((d) => (
                    <option key={d} value={d}>{d}</option>
                ))}
            </select>

            <input
                value={filter.search}
                onChange={(e) => setFilter({search: e.target.value})}
                placeholder="SEARCH TICKER / ID..."
                style={{
                    background: "#050e05", border: "1px solid #1a2a1a", color: "#6aaa6a",
                    fontFamily: "monospace", fontSize: 10, padding: "4px 10px",
                    borderRadius: 3, outline: "none", width: 160,
                }}
            />

            <div style={{marginLeft: "auto", fontFamily: "monospace", fontSize: 9, color: "#2a5a2a"}}>
                {filteredCount} / {tradeCount} ORDERS
            </div>
        </div>
    );
}

export default FilterBar;