import type {
    BlotterState, Desk,
    Side,
    Trade,
    TradeStatus,
} from "../types";
import { create } from "zustand";
import INSTRUMENTS from "../utils/instruments.ts";
import { toPnL, toPrice, toQty } from "../utils/convertTypes.ts";
import { pickWeighted } from "../utils";

function seedBlotter(): Trade[] {
    const SIDES: readonly Side[] = ["BUY", "SELL"];
    const STATUSES: readonly TradeStatus[] = ["FILLED", "PARTIAL", "PENDING", "CANCELLED"];
    const WEIGHTS: readonly number[] = [0.55, 0.25, 0.15, 0.05];
    const TRADERS = ["TRD-001", "TRD-042", "TRD-087", "TRD-119", "TRD-203"] as const;
    const DESKS: readonly Desk[] = ["EQUITIES", "PROP", "DELTA-ONE", "PRIME-BROK"];
    const now = Date.now();

    return Array.from({length: 120}, (_, i): Trade => {
        const inst = INSTRUMENTS[i % INSTRUMENTS.length];
        const side = SIDES[Math.random() > 0.45 ? 0 : 1];
        const qty = toQty(Math.round((Math.random() * 9900 + 100) / 100) * 100);
        const price = toPrice(+(inst.base * (1 + (Math.random() - 0.5) * 0.04)).toFixed(2));
        const status = pickWeighted(STATUSES, WEIGHTS);
        const filledQty = toQty(
            status === "FILLED" ? qty :
                status === "PARTIAL" ? Math.round(qty * Math.random() * 0.8) : 0
        );
        const pnl =
            status === "FILLED" || status === "PARTIAL"
                ? toPnL(+((Math.random() - 0.4) * filledQty * price * 0.02).toFixed(0))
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
            trader: TRADERS[Math.floor(Math.random() * TRADERS.length)],
            desk: DESKS[Math.floor(Math.random() * DESKS.length)],
            timestamp: now - Math.random() * 86_400_000 * 2,
            pnl,
            currentPrice: price,
            prevPrice: price,
            ticking: false,
        };
    }).sort((a, b) => b.timestamp - a.timestamp);
}

const initialState: BlotterState = {
    trades: seedBlotter(),
    prices: Object.fromEntries(
        INSTRUMENTS.map((i) => [i.ticker, {price: i.base, prev: i.base, flash: null}])
    ),
    filter: {side: "ALL", status: "ALL", desk: "ALL", search: ""},
    sort: {col: "timestamp", dir: "desc"},
    selectedId: null,
    wsStatus: "CONNECTING",
    tickCount: 0,
    orderForm: {
        ticker: "AAPL", side: "BUY", qty: 1000, price: "",
        isLimit: false, submitting: false, optimisticId: null,
    },
};

const blotterStore = create<BlotterState>(() => (initialState))

export default blotterStore;