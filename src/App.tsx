import { useEffect, useMemo, type JSX } from "react";
import type {
    FlashDir,
    Price,
    Trade,
    WsStatus
} from "./types";
import blotterStore from "./store";
import { toPrice } from "./utils/convertTypes.ts";
import INSTRUMENTS from "./utils/instruments.ts";
import FilterBar from "./components/FilterBar.tsx";
import TickerTape from "./components/TickerTape.tsx";
import StatsBar from "./components/StatsBar.tsx";
import VirtualBlotter from "./components/VirtualBlotter.tsx";
import OrderPanel from "./components/OrderPanel.tsx";

function startFeed(): ReturnType<typeof setInterval> {
    blotterStore.setState((s) => ({...s, wsStatus: "LIVE" as WsStatus}));

    return setInterval(() => {
        const state = blotterStore.getState();
        const inst = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
        const prevPrice: Price = state.prices[inst.ticker].price;
        const delta = prevPrice * (Math.random() - 0.497) * 0.008;
        const newPrice = toPrice(+(prevPrice + delta).toFixed(2));
        const flash: FlashDir = delta > 0 ? "up" : "down";

        blotterStore.setState((s) => ({
            ...s,
            tickCount: s.tickCount + 1,
            prices: {
                ...s.prices,
                [inst.ticker]: {price: newPrice, prev: prevPrice, flash},
            },
            trades: s.trades.map((t) =>
                t.ticker === inst.ticker
                    ? {...t, prevPrice: t.currentPrice, currentPrice: newPrice, ticking: true}
                    : t
            ),
        }));

        setTimeout(() => {
            blotterStore.setState((s) => ({
                ...s,
                prices: {
                    ...s.prices,
                    [inst.ticker]: {...s.prices[inst.ticker], flash: null},
                },
                trades: s.trades.map((t) =>
                    t.ticker === inst.ticker ? {...t, ticking: false} : t
                ),
            }));
        }, 600);
    }, 180);
}

export default function TradingBlotter(): JSX.Element {
    const trades = blotterStore((s) => s.trades);
    const filter = blotterStore((s) => s.filter);
    const sort = blotterStore((s) => s.sort);
    const selectedId = blotterStore((s) => s.selectedId);
    const tickCount = blotterStore((s) => s.tickCount);

    useEffect(() => {
        const intervalId = startFeed();
        return () => clearInterval(intervalId);
    }, []);

    const filteredTrades = useMemo((): Trade[] => {
        let t = [...trades];

        if (filter.side !== "ALL") t = t.filter((x) => x.side === filter.side);
        if (filter.status !== "ALL") t = t.filter((x) => x.status === filter.status);
        if (filter.desk !== "ALL") t = t.filter((x) => x.desk === filter.desk);

        if (filter.search) {
            const q = filter.search.toUpperCase();
            t = t.filter((x) => x.ticker.includes(q) || x.id.includes(q));
        }

        const {col, dir} = sort;
        t.sort((a, b) => {
            const av: number = col === "current" ? a.currentPrice : (a[col as keyof Trade] as number) ?? 0;
            const bv: number = col === "current" ? b.currentPrice : (b[col as keyof Trade] as number) ?? 0;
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
          to   { transform: translateX(-50%); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
        select option { background: #050e05; }
      `}</style>

            <div style={{
                display: "flex", flexDirection: "column", height: "100vh",
                background: "#030a03",
                fontFamily: "'Share Tech Mono', 'Courier New', monospace",
                color: "#4aaa4a",
            }}>
                <div style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "10px 16px", background: "#040c04", borderBottom: "1px solid #0d200d",
                }}>
                    <div>
                        <div style={{fontSize: 14, fontWeight: 700, color: "#6adc6a", letterSpacing: "0.08em"}}>◈
                            BLOTTER v2.4
                        </div>
                        <div style={{fontSize: 9, color: "#2a5a2a", letterSpacing: "0.15em"}}>REAL-TIME TRADING SYSTEM
                        </div>
                    </div>
                    <div style={{fontSize: 9, color: "#2a4a2a", letterSpacing: "0.1em"}}>
                        {new Date().toLocaleDateString("en-GB", {
                            weekday: "short",
                            year: "numeric",
                            month: "short",
                            day: "2-digit"
                        }).toUpperCase()}
                    </div>
                </div>

                <TickerTape/>
                <StatsBar trades={filteredTrades}/>
                <FilterBar tradeCount={trades.length} filteredCount={filteredTrades.length} tickCount={tickCount}/>

                <div style={{flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column"}}>
                    <VirtualBlotter trades={filteredTrades} selectedId={selectedId}/>
                </div>

                <OrderPanel/>
            </div>
        </>
    );
}