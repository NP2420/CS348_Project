import "./Icon.css";

// Small inline SVG icons (no icon library needed). Stroke-based, 24×24 grid,
// drawn in the current text color.
const PATHS = {
    plus: "M12 5v14M5 12h14",
    pencil: "M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17v3zM13.5 6.5l3 3",
    check: "M5 12.5l4.5 4.5L19 7.5",
    undo: "M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
    x: "M6 6l12 12M18 6L6 18",
    search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4",
    chevronDown: "M6 9l6 6 6-6",
    chevronUp: "M6 15l6-6 6 6",
    chevronLeft: "M15 6l-6 6 6 6",
    chevronRight: "M9 6l6 6-6 6",
    sort: "M8 9l4-4 4 4M8 15l4 4 4-4",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
    filter: "M4 5h16l-6 8v6l-4-2v-4z",
    columns: "M4 5h16v14H4zM9.5 5v14M14.5 5v14",
    mail: "M4 6h16v12H4zM4 7l8 6 8-6",
    alert: "M12 3.5l9 16H3zM12 10v4M12 17h.01",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
} as const;

export type IconName = keyof typeof PATHS;

type IconProps = {
    name: IconName;
    size?: number;
};

function Icon({ name, size = 16 }: IconProps) {
    return (
        <svg
            className="icon"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            <path d={PATHS[name]} />
        </svg>
    );
}

export default Icon;
