    operation client-request(command: String) {
        require state.role == "leader";
        emit client-accepted {index: let.last_index + 1, term: state.term};
        update {
            log: append(state.log, {term: state.term, command: command}),
            match: put(state.match, params.id, let.last_index + 1),
        }
    }
