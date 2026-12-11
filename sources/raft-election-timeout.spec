    #[auto(true)]
    operation election-timeout() {
        require state.role != "leader";
        require state.elapsed >= params.election_timeout;
        emit vote-requested {
            to: let.peer_a,
            candidate: params.id,
            term: state.term + 1,
            last_log_index: let.last_index,
            last_log_term: let.last_term,
        };
        emit vote-requested {
