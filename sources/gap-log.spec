    scenario open-a-gap {
        step open(page: "queue");
        step open(page: "gap");
        expect {
            state.found;
            measures.lostness == 0;
        }
    }
