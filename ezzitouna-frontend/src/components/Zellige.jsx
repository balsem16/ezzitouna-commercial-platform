/**
 * Motif géométrique inspiré du zellige tunisien (étoile à 8 branches).
 * Purement décoratif.
 */
function Zellige({ id = "zellige", opacity = 0.14, color = "currentColor", size = 64 }) {
    return (
        <svg className="zellige" aria-hidden="true" width="100%" height="100%">
            <defs>
                <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
                    <g fill="none" stroke={color} strokeWidth="1" opacity={opacity}>
                        <rect x={size * 0.22} y={size * 0.22} width={size * 0.56} height={size * 0.56} />
                        <rect
                            x={size * 0.22}
                            y={size * 0.22}
                            width={size * 0.56}
                            height={size * 0.56}
                            transform={`rotate(45 ${size / 2} ${size / 2})`}
                        />
                        <circle cx={size / 2} cy={size / 2} r={size * 0.1} />
                        <path d={`M0 0 L${size * 0.12} ${size * 0.12} M${size} 0 L${size * 0.88} ${size * 0.12} M0 ${size} L${size * 0.12} ${size * 0.88} M${size} ${size} L${size * 0.88} ${size * 0.88}`} />
                    </g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
    );
}

export default Zellige;
