import blotterStore from "../store";
import { type JSX, useRef } from "react";
import INSTRUMENTS from "../utils/instruments.ts";
import { fmt } from "../utils";

function TickerTape(): JSX.Element {
    const prices = blotterStore((s) => s.prices);
    const tapRef = useRef<HTMLDivElement>(null);

    return (
        <div style={{
            background: "#0a0a0a",
            borderBottom: "1px solid #1a2a1a",
            overflow: "hidden",
            height: 32,
            position: "relative"
        }}>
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
                        <span key={i} style={{
                            fontFamily: "'Courier New', monospace",
                            fontSize: 11,
                            display: "inline-flex",
                            gap: 8,
                            alignItems: "center"
                        }}>
              <span style={{color: "#4a9e4a", fontWeight: 700}}>{inst.ticker}</span>
              <span style={{color: p?.flash === "up" ? "#00ff88" : p?.flash === "down" ? "#ff4466" : "#c8d8c8"}}>
                {p ? fmt.price(p.price).replace("$", "") : "—"}
              </span>
              <span style={{
                  color: up ? "#3a8a3a" : "#cc3344",
                  fontSize: 10
              }}>{up ? "▲" : "▼"}{Math.abs(parseFloat(chg))}%</span>
            </span>
                    );
                })}
            </div>
        </div>
    );
}

export default TickerTape;