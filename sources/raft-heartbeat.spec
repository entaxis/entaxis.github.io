    #[auto(true)]
    operation heartbeat() {
        require state.role == "leader";
        require state.elapsed >= params.heartbeat_ticks;
        emit append-sent {
            to: let.peer_a,
            leader: params.id,
            term: state.term,
            prev_log_index: let.next_a - 1,
            prev_log_term: state.log[let.next_a - 1].term,
            entries: slice(state.log, let.next_a, len(state.log)),
            leader_commit: state.commit_index,
