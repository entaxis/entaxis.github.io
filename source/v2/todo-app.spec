systems 2

/// A bounded list that fits in WebAssembly scalar state.
package todo;

/// Both completed and open items occupy slots.
fn total(open_items: Int, done_items: Int) -> Int {
    example total(0, 0) == 0;
    example total(39, 11) == 50;

    open_items + done_items
}

/// Clear completed items to free their slots.
system TodoList {
    state {
        open_items: Int = 0;
        done_items: Int = 0;
        max_items: Int = 50;
    }

    invariant state.max_items == 50;
    invariant state.open_items >= 0 && state.open_items <= state.max_items;
    invariant state.done_items >= 0 && state.done_items <= state.max_items;
    invariant state.open_items + state.done_items <= state.max_items;

    /// Create an open item.
    operation add() {
        require state.open_items < state.max_items - state.done_items else list-full;
        update { open_items: state.open_items + 1 };
    }

    /// Move one open item to the completed group.
    operation complete() {
        require state.open_items > 0 else none-open;
        update { open_items: state.open_items - 1, done_items: state.done_items + 1 };
    }

    /// Delete only completed items.
    operation clearDone() {
        require state.done_items > 0 else none-done;
        update { done_items: 0 };
    }
}
