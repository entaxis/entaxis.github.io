    operation apply() {
        require state.last_applied < state.commit_index;
        emit applied {
            index: state.last_applied + 1,
            command: state.log[state.last_applied + 1].command,
        };
        if state.role == "leader" {
            emit client-answered {
                index: state.last_applied + 1,
                command: state.log[state.last_applied + 1].command,
            };
            update {
