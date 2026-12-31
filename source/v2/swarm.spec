systems 2

/// A six-agent mapping exercise on an eight-by-eight grid.
package swarm;

/// Whole percent of mapped tiles.
fn coveragePercent(mapped: Int, tiles: Int) -> Int {
    example coveragePercent(0, 64) == 0;
    example coveragePercent(1, 64) == 1;
    example coveragePercent(64, 64) == 100;

    (mapped * 100) / tiles
}

/// At least five links are necessary to connect six agents.
system SwarmMapping {
    state {
        agents: Int = 6;
        tiles_total: Int = 64;
        tiles_mapped: Int = 0;
        active_links: Int = 10;
    }

    invariant state.agents == 6 && state.tiles_total == 64;
    invariant state.tiles_mapped >= 0 && state.tiles_mapped <= state.tiles_total;
    invariant state.active_links >= 0 && state.active_links <= 15;

    /// Only advance while the swarm has enough links.
    operation observe(new_tiles: Int) {
        require input.new_tiles > 0 && input.new_tiles <= state.tiles_total - state.tiles_mapped else invalid-tiles;
        require state.active_links >= state.agents - 1 else disconnected-swarm;
        update { tiles_mapped: state.tiles_mapped + input.new_tiles };
    }

    /// Disconnect existing links.
    operation dropLinks(lost: Int) {
        require input.lost > 0 && input.lost <= state.active_links else invalid-drop;
        update { active_links: state.active_links - input.lost };
    }

    /// Add repaired links back to the network.
    operation repairLinks(added: Int) {
        require input.added > 0 && input.added <= 15 - state.active_links else invalid-repair;
        update { active_links: state.active_links + input.added };
    }
}
