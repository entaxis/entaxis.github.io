fn theme_luminance(rgb: List<Number>) -> Number {
    0.2126 * theme_linear(rgb[0]) + 0.7152 * theme_linear(rgb[1]) + 0.0722 * theme_linear(rgb[2])
}
