systems 2

/// A shop can have two orders in flight between its cart, books and audit log.
package orders;

/// Record an order only after checkout. Audit only entries that reached the books.
fn inOrder(placed: Int, booked: Int, audited: Int) -> Bool {
    example inOrder(2, 1, 0);
    example !inOrder(0, 1, 0);
    example !inOrder(2, 1, 2);

    audited <= booked && booked <= placed
}

/// Each operation delivers one message. The two delivery steps can lag behind checkout.
system Store {
    state {
        in_cart: Bool = false;
        placed: Int = 0;
        booked: Int = 0;
        audited: Int = 0;
    }

    invariant state.placed >= 0 && state.placed <= 2;
    invariant state.booked >= 0 && state.audited >= 0;
    invariant inOrder(state.placed, state.booked, state.audited);
    invariant !state.in_cart || state.placed < 2;

    /// Put one item in the cart while there is space in the batch.
    operation add() {
        require !state.in_cart else already-in-cart;
        require state.placed < 2 else batch-full;
        update { in_cart: true };
    }

    /// Check out the cart and queue the first delivery.
    operation place() {
        require state.in_cart else empty-cart;
        update { in_cart: false, placed: state.placed + 1 };
    }

    /// Deliver the oldest checkout to the books.
    operation record() {
        require state.booked < state.placed else nothing-to-book;
        update { booked: state.booked + 1 };
    }

    /// Write one pending audit record.
    operation audit() {
        require state.audited < state.booked else nothing-to-audit;
        update { audited: state.audited + 1 };
    }
}
