import type { TradeStatus } from "../types";
import { type JSX } from "react";

interface BadgeProps {
    status: TradeStatus;
}

interface BadgeStyleEntry {
    bg: string;
    border: string;
    color: string;
}

const STATUS_STYLE: Record<TradeStatus, BadgeStyleEntry> = {
    FILLED: {bg: "#0d2a0d", border: "#1a4a1a", color: "#4adc4a"},
    PARTIAL: {bg: "#2a2400", border: "#4a4000", color: "#d4b800"},
    PENDING: {bg: "#0d1a2a", border: "#1a3050", color: "#4a8adc"},
    CANCELLED: {bg: "#1e1010", border: "#3a2020", color: "#884444"},
};

function Badge({status}: BadgeProps): JSX.Element {
    const s = STATUS_STYLE[status] ?? STATUS_STYLE.PENDING;
    return (
        <span style={{
            background: s.bg, border: `1px solid ${s.border}`, color: s.color,
            borderRadius: 3, padding: "1px 7px", fontSize: 10,
            fontFamily: "monospace", letterSpacing: "0.05em",
        }}>
      {status}
    </span>
    );
}

export default Badge;