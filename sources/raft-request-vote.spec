    operation request-vote(to: Int, candidate: Int, term: Int, last_log_index: Int,
        last_log_term: Int) {
        require to == params.id;
        emit vote-replied {
            to: candidate,
            from: params.id,
            term: max(state.term, term),
            granted: term >= state.term
                && (term > state.term || state.voted_for == 0 || state.voted_for == candidate)
                && (last_log_term > let.last_term
                    || last_log_term == let.last_term && last_log_index >= let.last_index),
        };
