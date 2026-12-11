fn theme_contrast(a: List<Number>, b: List<Number>) -> Number {
    (max(theme_luminance(a), theme_luminance(b)) + 0.05)
        / (min(theme_luminance(a), theme_luminance(b)) + 0.05)
}
