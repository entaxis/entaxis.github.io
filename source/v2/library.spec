systems 2

/// Lend and return copies of one title.
package library;

/// Copies that can still be lent.
fn available(copies: Int, on_loan: Int) -> Int {
    example available(3, 0) == 3;
    example available(3, 3) == 0;

    copies - on_loan
}

/// The shelf starts with three copies and no loans.
system LibraryBookShelf {
    state {
        copies: Int = 3;
        on_loan: Int = 0;
        total_loans: Int = 0;
    }

    invariant state.copies == 3;
    invariant state.on_loan >= 0 && state.on_loan <= state.copies;
    invariant state.total_loans >= state.on_loan;

    /// Lend one copy if one is available.
    operation lend() {
        require state.on_loan < state.copies else none-left;
        require state.total_loans < 9223372036854775807 else ledger-full;
        update {
            on_loan: state.on_loan + 1,
            total_loans: state.total_loans + 1,
        };
    }

    /// Return a copy without changing the historical loan count.
    operation returnCopy() {
        require state.on_loan > 0 else none-on-loan;
        update { on_loan: state.on_loan - 1 };
    }
}
