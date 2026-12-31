systems 2

/// A quorum election in a five-node cluster.
package consensus;

/// A majority must still be reachable.
fn hasQuorum(healthy: Int, nodes: Int) -> Bool {
    example hasQuorum(3, 5);
    example !hasQuorum(2, 5);
    example !hasQuorum(2, 4);

    healthy * 2 > nodes
}

/// A new leader is necessary after the cluster loses its majority.
system QuorumCluster {
    state {
        nodes: Int = 5;
        healthy: Int = 5;
        term: Int = 1;
        committed: Int = 0;
        has_leader: Bool = true;
    }

    invariant state.nodes == 5;
    invariant state.term > 0 && state.committed >= 0;
    invariant state.healthy >= 0 && state.healthy <= state.nodes;
    invariant !state.has_leader || state.healthy * 2 > state.nodes;

    /// A partition cannot elect a leader.
    operation partition(down: Int) {
        require input.down > 0 && input.down <= state.healthy else invalid-partition;
        update {
            healthy: state.healthy - input.down,
            has_leader: state.has_leader && hasQuorum(state.healthy - input.down, state.nodes),
        };
    }

    /// Bring nodes online without changing the term.
    operation heal(up: Int) {
        require input.up > 0 && input.up <= state.nodes - state.healthy else invalid-heal;
        update { healthy: state.healthy + input.up };
    }

    /// Require a majority before advancing the term.
    operation electLeader() {
        require hasQuorum(state.healthy, state.nodes) else no-quorum;
        require state.term < 9223372036854775807 else term-limit;
        update { term: state.term + 1, has_leader: true };
    }

    /// The leader commits entries while it has a quorum.
    operation commitEntry() {
        require state.has_leader && hasQuorum(state.healthy, state.nodes) else no-leader-quorum;
        require state.committed < 9223372036854775807 else log-full;
        update { committed: state.committed + 1 };
    }
}
