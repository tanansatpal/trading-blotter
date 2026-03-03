declare const __brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [__brand]: B };

type Price = Brand<number, "Price">;
type Quantity = Brand<number, "Quantity">;
type Notional = Brand<number, "Notional">;
type PnL = Brand<number, "PnL">;


type Side = "BUY" | "SELL";
type TradeStatus = "FILLED" | "PARTIAL" | "PENDING" | "CANCELLED";
type WsStatus = "CONNECTING" | "LIVE" | "DISCONNECTED";
type FlashDir = "up" | "down" | null;
type SortDir = "asc" | "desc";
type Desk = "EQUITIES" | "PROP" | "DELTA-ONE" | "PRIME-BROK";



interface Trade {
    readonly id: string;
    readonly ticker: string;
    readonly name: string;
    readonly sector: string;
    readonly side: Side;
    readonly qty: Quantity;
    readonly price: Price;
    readonly trader: string;
    readonly desk: Desk;
    readonly timestamp: number;
    filledQty: Quantity;
    currentPrice: Price;
    prevPrice: Price;
    pnl: PnL | null;
    status: TradeStatus;
    ticking: boolean;
    optimistic?: boolean;
}

interface PriceTick {
    price: Price;
    prev: Price;
    flash: FlashDir;
}

interface Filter {
    side: Side | "ALL";
    status: TradeStatus | "ALL";
    desk: Desk | "ALL";
    search: string;
}

interface Instrument {
    readonly ticker: string;
    readonly name: string;
    readonly sector: string;
    readonly base: Price;
}


interface Sort {
    col: keyof Trade | "current";
    dir: SortDir;
}

interface OrderForm {
    ticker: string;
    side: Side;
    qty: number;
    price: string;
    isLimit: boolean;
    submitting: boolean;
    optimisticId: string | null;
}

interface BlotterState {
    trades: Trade[];
    prices: Record<string, PriceTick>;
    filter: Filter;
    sort: Sort;
    selectedId: string | null;
    wsStatus: WsStatus;
    tickCount: number;
    orderForm: OrderForm;
}

interface ColDef {
    key: string;
    label: string;
    w: number;
    align: "left" | "center" | "right";
}

export type {Trade, PriceTick, Filter, Instrument, Sort, OrderForm, BlotterState, Side, TradeStatus, WsStatus, FlashDir, SortDir, Desk, Price, Quantity, Notional, PnL, ColDef};