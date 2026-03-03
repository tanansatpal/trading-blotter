import { type JSX, useMemo } from "react";
import type { Notional, Trade } from "../types";
import { toNotional } from "../utils/convertTypes.ts";
import { fmt } from "../utils";

interface Stats {
    totalPnl: number;
    totalGmv: Notional;
    buys: number;
    sells: number;
    filled: number;
}

interface StatsBarProps {
    trades: Trade[];
}

function StatsBar({trades}: StatsBarProps): JSX.Element {
    const stats = useMemo((): Stats => {
        const filled = trades.filter((t) => t.status === "FILLED");
        const totalPnl = filled.reduce((acc, t) => acc + (t.pnl ?? 0), 0);
        const totalGmv = toNotional(filled.reduce((acc, t) => acc + t.filledQty * t.price, 0));
        return {
            totalPnl,
            totalGmv,
            buys: trades.filter((t) => t.side === "BUY").length,
            sells: trades.filter((t) => t.side === "SELL").length,
            filled: filled.length,
        };
    }, [trades]);

    const StatItem = (label: string, value: string | number, color: string): JSX.Element => (
        <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            padding: "0 16px",
            borderRight: "1px solid #0d1a0d"
        }}>
            <span
                style={{fontFamily: "monospace", fontSize: 8, color: "#2a5a2a", letterSpacing: "0.1em"}}>{label}</span>
            <span style={{fontFamily: "monospace", fontSize: 12, fontWeight: 700, color}}>{value}</span>
        </div>
    );

    return (
        <div style={{
            display: "flex",
            background: "#040c04",
            borderBottom: "1px solid #0d1a0d",
            padding: "6px 0",
            flexShrink: 0
        }}>
            {StatItem("TOTAL ORDERS", trades.length, "#4aaa4a")}
            {StatItem("FILLED", stats.filled, "#00cc66")}
            {StatItem("BUYS", stats.buys, "#00ee88")}
            {StatItem("SELLS", stats.sells, "#ff4466")}
            {StatItem("TOTAL GMV", "$" + (stats.totalGmv / 1e6).toFixed(1) + "M", "#6aaa6a")}
            {StatItem("UNREAL P&L", fmt.pnl(stats.totalPnl), stats.totalPnl >= 0 ? "#00cc66" : "#cc3344")}
        </div>
    );
}

export default StatsBar;