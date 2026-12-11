    operation vote-reply(to: Int, from: Int, term: Int, granted: Bool) {
        require to == params.id;
        require term > state.term
                    || state.role == "candidate" && term == state.term && granted == true
                        && !contains(state.voters, from)
                        && len(state.voters) + 1 < params.quorum;
        update {
            role: if term > state.term { "follower" } else { state.role },
            term: max(state.term, term),
            voted_for: if term > state.term { 0 } else { state.voted_for },
            voters: if term > state.term { [] } else { state.voters + [from] },
        }
