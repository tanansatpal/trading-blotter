import { type CSSProperties, type JSX } from "react";

interface CellProps {
    w: number;
    children: React.ReactNode;
    color?: string;
    align?: "left" | "center" | "right";
    bold?: boolean;
    size?: number;
    style?: CSSProperties;
}

function Cell({
                  w,
                  children,
                  color = "#7a9a7a",
                  align = "left",
                  bold = false,
                  size = 11,
                  style
              }: CellProps): JSX.Element {
    return (
        <div style={{
            width: w, minWidth: w, padding: "0 8px",
            display: "flex", alignItems: "center",
            justifyContent: align === "right" ? "flex-end" : align === "center" ? "center" : "flex-start",
            fontFamily: "monospace", fontSize: size,
            fontWeight: bold ? 700 : 400, color,
            ...style,
        }}>
            {children}
        </div>
    );
}

export default Cell;