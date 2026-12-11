/// The lending shelf from the entaxis tutorial, with its contract and executable scenarios.
package library;
use economics;

/// Lending things that come back.
domain lending within economics::exchange;

/// What a desk can count on from a shelf it lends from: never more copies out than the shelf owns.
#[domain(lending), operations(["lend", "give-back"])]
contract lending {
    guarantee state.on_loan <= params.copies;
}

/// One title on a shelf: the library owns some copies, and some of them are out on loan.
#[domain(lending)]
system Shelf {
    params {
        /// How many copies the library owns.
        #[source(tuned)]
        copies: Int = 3;
    }

    state {
        on_loan: Int = 0;
    }

    invariant state.on_loan >= 0 && state.on_loan <= params.copies;

    #[aggregate(last)]
    measure available = params.copies - state.on_loan;

    port loans: offers lending;

    /// Lend one copy; refused when none is left.
    operation lend() {
        require state.on_loan < params.copies else none-left;
        update {
            on_loan: state.on_loan + 1,
        }
    }

    /// Take one copy back; refused when none is out.
    operation give-back() {
        require state.on_loan > 0 else none-out;
        update {
            on_loan: state.on_loan - 1,
        }
    }

    /// Three copies go out; a fourth loan is refused, and nothing is left on the shelf.
    scenario lend-them-all {
        step lend() * 3;
        step lend() refused(none-left);
        expect {
            state.on_loan == 3;
            measures.available == 0;
        }
    }

    /// Two copies go out and one comes back.
    scenario a-copy-comes-back {
        step lend() * 2;
        step give-back();
        expect {
            state.on_loan == 1;
        }
    }

    /// Nothing is out, so nothing comes back.
    scenario nothing-to-give-back {
        step give-back() refused(none-out);
        expect {
            state.on_loan == 0;
        }
    }
}
