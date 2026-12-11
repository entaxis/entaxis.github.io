    operation append-entries(to: Int, leader: Int, term: Int, prev_log_index: Int,
        prev_log_term: Int, entries: List<Entry>, leader_commit: Int) {
        require to == params.id;
        require !(state.role == "leader" && term == state.term);
        emit append-replied {
            to: leader,
            from: params.id,
            term: max(state.term, term),
            success: term >= state.term && prev_log_index >= 0 && prev_log_index <= let.last_index
                && state.log[prev_log_index].term == prev_log_term,
            match_index: if term >= state.term && prev_log_index >= 0
                && prev_log_index <= let.last_index
