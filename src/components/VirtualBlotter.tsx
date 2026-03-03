import type { ColDef, Sort, Trade } from "../types";
import { type CSSProperties, type JSX, useEffect, useRef, useState } from "react";
import blotterStore from "../store";
import Cell from "./Cell.tsx";
import { fmt } from "../utils";
import Badge from "./Badge.tsx";

const ROW_H = 34;
const OVERSCAN = 5;

const COLUMNS: readonly ColDef[] = [
    {key: "id", label: "ORDER ID", w: 100, align: "left"},
    {key: "timestamp", label: "TIME", w: 80, align: "left"},
    {key: "ticker", label: "TICKER", w: 72, align: "left"},
    {key: "desk", label: "DESK", w: 90, align: "left"},
    {key: "side", label: "SIDE", w: 55, align: "center"},
    {key: "qty", label: "QTY", w: 80, align: "right"},
    {key: "filledQty", label: "FILLED", w: 80, align: "right"},
    {key: "price", label: "BOOK PRICE", w: 96, align: "right"},
    {key: "current", label: "MKT PRICE", w: 96, align: "right"},
    {key: "pnl", label: "UNREAL P&L", w: 96, align: "right"},
    {key: "status", label: "STATUS", w: 90, align: "center"},
] as const;

interface VirtualBlotterProps {
    trades: Trade[];
    selectedId: string | null;
}

function VirtualBlotter({trades, selectedId}: VirtualBlotterProps): JSX.Element {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = useState<number>(0);
    const [containerH, setContainerH] = useState<number>(500);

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
    const visible = trades.slice(startIdx, endIdx + 1);

    const handleSortClick = (colKey: string): void => {
        blotterStore.setState((s) => ({
            ...s,
            sort: {
                col: colKey as Sort["col"],
                dir: s.sort.col === colKey && s.sort.dir === "asc" ? "desc" : "asc",
            },
        }));
    };

    return (
        <div style={{display: "flex", flexDirection: "column", flex: 1, minHeight: 0}}>
            <div style={{
                display: "flex",
                background: "#060e06",
                borderBottom: "1px solid #1a2a1a",
                userSelect: "none",
                flexShrink: 0
            }}>
                {COLUMNS.map((c) => {
                    const justifyContent: CSSProperties["justifyContent"] =
                        c.align === "right" ? "flex-end" : c.align === "center" ? "center" : "flex-start";
                    return (
                        <div
                            key={c.key}
                            onClick={() => handleSortClick(c.key)}
                            style={{
                                width: c.w, minWidth: c.w, padding: "0 8px", height: 28,
                                display: "flex", alignItems: "center", justifyContent,
                                fontFamily: "monospace", fontSize: 9, color: "#3a6a3a",
                                letterSpacing: "0.1em", borderRight: "1px solid #0d1a0d", cursor: "pointer",
                            }}
                        >
                            {c.label}
                        </div>
                    );
                })}
            </div>

            <div
                ref={containerRef}
                onScroll={(e) => setScrollTop((e.currentTarget as HTMLDivElement).scrollTop)}
                style={{flex: 1, overflowY: "auto", overflowX: "hidden", position: "relative"}}
            >
                <div style={{height: totalH, position: "relative"}}>
                    {visible.map((trade, i) => {
                        const absIdx = startIdx + i;
                        const isSelected = trade.id === selectedId;
                        const pnlPos = trade.pnl != null && trade.pnl >= 0;
                        const priceUp = trade.currentPrice > trade.prevPrice;

                        return (
                            <div
                                key={trade.id}
                                onClick={() =>
                                    blotterStore.setState((s) => ({
                                        ...s,
                                        selectedId: s.selectedId === trade.id ? null : trade.id,
                                    }))
                                }
                                style={{
                                    position: "absolute",
                                    top: absIdx * ROW_H,
                                    left: 0, right: 0,
                                    height: ROW_H,
                                    display: "flex", alignItems: "center",
                                    background: isSelected ? "#0d1f0d" : absIdx % 2 === 0 ? "#070e07" : "#080f08",
                                    borderBottom: "1px solid #0d160d",
                                    cursor: "pointer", transition: "background 0.15s",
                                }}
                            >
                                <Cell w={100} color="#3a7a3a">{trade.id}</Cell>
                                <Cell w={80} color="#2a5a2a" size={10}>{fmt.time(trade.timestamp)}</Cell>
                                <Cell w={72} color="#5aaa5a" bold>{trade.ticker}</Cell>
                                <Cell w={90} color="#2a5a2a" size={10}>{trade.desk}</Cell>
                                <Cell w={55} align="center">
                  <span style={{
                      fontFamily: "monospace", fontSize: 10, fontWeight: 700,
                      color: trade.side === "BUY" ? "#00ee88" : "#ff4466"
                  }}>
                    {trade.side}
                  </span>
                                </Cell>
                                <Cell w={80} align="right" color="#7aaa7a">{fmt.qty(trade.qty)}</Cell>
                                <Cell w={80} align="right" color="#4a8a4a">{fmt.qty(trade.filledQty)}</Cell>
                                <Cell w={96} align="right" color="#5a8a5a">{fmt.price(trade.price)}</Cell>
                                <Cell w={96} align="right"
                                      color={trade.ticking ? (priceUp ? "#00ff88" : "#ff4466") : "#8aaa8a"}
                                      bold={trade.ticking}
                                      style={{transition: "color 0.4s"}}
                                >
                                    {fmt.price(trade.currentPrice)}
                                    {trade.ticking && <span
                                        style={{fontSize: 8, marginLeft: 3, opacity: 0.7}}>{priceUp ? "▲" : "▼"}</span>}
                                </Cell>
                                <Cell w={96} align="right"
                                      color={trade.pnl == null ? "#2a4a2a" : pnlPos ? "#00cc66" : "#cc3344"}>
                                    {fmt.pnl(trade.pnl)}
                                </Cell>
                                <Cell w={90} align="center"><Badge status={trade.status}/></Cell>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export default VirtualBlotter;