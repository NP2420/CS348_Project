import "./Logo.css";

// Decorative: it always sits next to the "Planner" name, which is what screen readers read.
function Logo({ size = 22 }: { size?: number }) {
    return (
        <svg
            className="logo"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
        >
            <rect width="24" height="24" rx="6" />
            <path d="M7 12.5l3.2 3.2L17 9" />
        </svg>
    );
}

export default Logo;
