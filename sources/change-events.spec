    scenario round-one-change-set {
        step add(
            id: "c1",
            findings: ["UXF-1"],
            test: "regress/UXF-1",
            decision: false,
            severity: "S2",
        );
        step add(
            id: "c2",
            findings: ["UXF-2"],
            test: "",
