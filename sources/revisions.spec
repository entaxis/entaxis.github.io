    operation commit(world: String, value: Number) {
        let id = world + "@" + state.head;
        require world != let.head_world;
        require !contains(state.revisions, id);
        update {
            head: id,
            revisions: append(state.revisions, id),
            values: append(state.values, value),
            worlds: append(state.worlds, world),
        }
    }
