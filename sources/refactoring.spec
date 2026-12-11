    scenario renaming-keeps-the-traces {
        given {
            left: [["s0", "inc", "s1"], ["s1", "inc", "s2"], ["s2", "reset", "s0"]],
            right: [["s0", "inc", "s1"], ["s1", "inc", "s2"], ["s2", "reset", "s0"]],
            left_start: "s0",
            right_start: "s0",
            relation: [["s0", "s0"], ["s1", "s1"], ["s2", "s2"]],
            results_before: {"count-to-two": 2, reset: 0},
            results_after: {"count-to-two": 2, reset: 0},
        }
        step apply(
            step: "rename-variable",
