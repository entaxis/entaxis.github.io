    #[auto(true)]
    operation record-commit() {
        require state.commit_index > len(state.history);
        update {
            history: state.history + map(
                range(state.commit_index - len(state.history)),
                |k| {
                    index: len(state.history) + 1 + k,
                    entry: state.log[len(state.history) + 1 + k],
                    term: state.term,
                },
            ),
