fn mass_action(k: Number, conc: List<Number>, orders: List<Number>) -> Number {
    k
        * fixpoint(
            {i: 0, acc: 1},
            len(conc) + 1,
            |s| if s.i >= len(conc) {
                s
            } else {
                {i: s.i + 1, acc: s.acc * pow(max(conc[s.i], 0), orders[s.i])}
            },
        ).acc
}
