import type { PnL, Price, Quantity } from "../types";

function pickWeighted<T>(arr: readonly T[], weights: readonly number[]): T {
    const r = Math.random();
    let cum = 0;
    for (let i = 0; i < arr.length; i++) {
        cum += weights[i];
        if (r < cum) return arr[i];
    }
    return arr[arr.length - 1];
}

const fmt = {
    price: (v: Price | number | null): string =>
        v == null ? "—" : "$" + v.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2}),

    qty: (v: Quantity | number | null): string =>
        v == null ? "—" : v.toLocaleString("en-US"),

    pnl: (v: PnL | number | null): string =>
        v == null ? "—" : (v >= 0 ? "+" : "") + "$" + Math.abs(v).toLocaleString("en-US"),

    time: (ts: number): string =>
        new Date(ts).toLocaleTimeString("en-US", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        }),
};


export {pickWeighted, fmt};