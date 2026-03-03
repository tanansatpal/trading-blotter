import type { Notional, PnL, Price, Quantity } from "../types";

const toPrice = (n: number): Price => n as Price;
const toQty = (n: number): Quantity => n as Quantity;
const toPnL = (n: number): PnL => n as PnL;
const toNotional = (n: number): Notional => n as Notional;

export { toPrice, toQty, toPnL, toNotional };