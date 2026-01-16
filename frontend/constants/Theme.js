export const COLORS = {
    primary: "#000000", // Black for high contrast outlines
    secondary: "#1a1a1a",
    background: "#f0f0f0", // Retro paper-like white/grey
    surface: "#ffffff",
    text: "#000000",
    textLight: "#666666",
    accent: "#2c3e50", // Formal Navy Blue
    success: "#27ae60",
    error: "#c0392b",
    border: "#000000", // Strong borders
};

export const FONTS = {
    // Using system serif for that formal/retro look if possible, otherwise sans
    regular: "System",
    bold: "System",
    heading: "System",
};

export const STYLES = {
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        padding: 20,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderWidth: 2,
        borderColor: COLORS.primary,
        padding: 15,
        marginBottom: 15,
        shadowColor: "#000",
        shadowOffset: { width: 4, height: 4 }, // Retro block shadow
        shadowOpacity: 0.2,
        shadowRadius: 0,
        elevation: 4,
    },
    input: {
        borderWidth: 2,
        borderColor: COLORS.primary,
        padding: 12,
        marginBottom: 15,
        backgroundColor: COLORS.surface,
        fontSize: 16,
        color: COLORS.text,
    },
    button: {
        backgroundColor: COLORS.primary,
        padding: 15,
        alignItems: "center",
        marginBottom: 10,
        borderWidth: 2,
        borderColor: COLORS.primary,
        shadowColor: "#000",
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 0,
    },
    buttonText: {
        color: COLORS.surface,
        fontSize: 16,
        fontWeight: "bold",
        textTransform: "uppercase",
    },
    heading: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 20,
        color: COLORS.text,
        textDecorationLine: "underline",
    }
};
