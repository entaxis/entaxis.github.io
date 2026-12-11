    scenario concurrent-increments {
        step inc(i: 0);
        step inc(i: 1);
        step sync(from: 0);
        step sync(from: 1);
        step sync(from: 0);
        expect {
            state.values == [2, 2];
            state.p == [[1, 1], [1, 1]];
        }
    }
