import { toPrice } from "./convertTypes.ts";
import type { Instrument } from "../types";

const INSTRUMENTS: readonly Instrument[] = [
    {ticker: "AAPL", name: "Apple Inc", sector: "Tech", base: toPrice(189.50)},
    {ticker: "MSFT", name: "Microsoft Corp", sector: "Tech", base: toPrice(415.20)},
    {ticker: "JPM", name: "JPMorgan Chase", sector: "Finance", base: toPrice(198.40)},
    {ticker: "GS", name: "Goldman Sachs", sector: "Finance", base: toPrice(452.80)},
    {ticker: "TSLA", name: "Tesla Inc", sector: "Auto", base: toPrice(248.60)},
    {ticker: "NVDA", name: "NVIDIA Corp", sector: "Tech", base: toPrice(875.30)},
    {ticker: "BAC", name: "Bank of America", sector: "Finance", base: toPrice(38.75)},
    {ticker: "XOM", name: "ExxonMobil", sector: "Energy", base: toPrice(112.40)},
    {ticker: "AMZN", name: "Amazon.com", sector: "Tech", base: toPrice(178.90)},
    {ticker: "BRK.B", name: "Berkshire Hathaway", sector: "Finance", base: toPrice(368.00)},
] as const;


export default INSTRUMENTS;