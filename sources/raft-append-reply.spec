    operation append-reply(to: Int, from: Int, term: Int, success: Bool, match_index: Int) {
        require to == params.id;
        require term > state.term
                    || state.role == "leader" && term == state.term && from != params.id
                        && contains(state.match, from)
                        && (success == false || match_index <= let.last_index);
        update {
            match: if term == state.term && success {
                put(state.match, from, max(state.match[from], match_index))
            } else {
                state.match
            },
