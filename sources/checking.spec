    scenario measured {
        given { instance: "entaxis-systems" }
        expect {
            measures.build_time > 0 && measures.build_time < 120;
            measures.binary_size < 8000000;
            measures.wasm_size < 2000000;
            measures.warnings == 0;
            state.third_party > 0;
        }
    }
