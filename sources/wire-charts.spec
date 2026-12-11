    scenario open-a-run {
        step open(page: "run");
        expect {
            state.found;
            measures.lostness == 0;
        }
    }
