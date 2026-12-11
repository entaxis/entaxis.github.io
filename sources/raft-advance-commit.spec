    operation advance-commit() {
        require state.role == "leader";
        require let.quorum_commit > state.commit_index;
        emit committed {commit_index: let.quorum_commit};
        update {
            commit_index: let.quorum_commit,
        }
    }
