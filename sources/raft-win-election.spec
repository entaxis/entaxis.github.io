    operation win-election(to: Int, from: Int, term: Int, granted: Bool) {
        require to == params.id;
        require state.role == "candidate";
        require term == state.term;
        require granted == true;
        require !contains(state.voters, from);
        require len(state.voters) + 1 >= params.quorum;
        emit leader-elected {term: state.term, next_index: let.last_index + 1};
        emit append-sent {
            to: let.peer_a,
            leader: params.id,
            term: state.term,
