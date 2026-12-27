import { useEffect } from "react";
import useCustomization from "../hooks/useCustomization";
import { applyBrandColor, DEFAULT_COLOR, isValidHex } from "../utils/theme";

/** Applique la couleur de "Personnalisation" dès qu'elle change. */
function ThemeSync() {

    const { primaryColor } = useCustomization();

    useEffect(() => {
        applyBrandColor(isValidHex(primaryColor) ? primaryColor : DEFAULT_COLOR);
    }, [primaryColor]);

    return null;
}

export default ThemeSync;
