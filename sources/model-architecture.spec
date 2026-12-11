    part v4: compute-ops::MatMul {
        ssa: "%4",
        tensors: {
            in0: {shape: ["batch", "pixels"], dtype: "f32"},
            in1: {shape: ["pixels", "hidden"], dtype: "f32"},
            out: {shape: ["batch", "hidden"], dtype: "f32"},
        },
    };
