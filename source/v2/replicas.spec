systems 2

/// Compare the three merge policies in the archived replicated-counter example.
package replicas;

/// Each replica counts its own increments. One message may arrive repeatedly.
struct Exchange {
    strategy: Int,
    left: Int,
    right: Int,
    deliveries: Int,
}

/// The exact value beside the receiver's view after the first and last message.
struct Result {
    expected: Int,
    first: Int,
    observed: Int,
    error_count: Int,
}

/// Merge the sender's component by maximum, the entire count by maximum or by sum.
fn receive(mode: Int, local: Int, previous: Int, incoming: Int) -> Int {
    example receive(1, 1, 2, 1) == 2;
    example receive(2, 1, 1, 1) == 1;
    example receive(3, 1, 2, 1) == 3;

    let larger = if previous > incoming { previous } else { incoming };
    let combined = local + incoming;
    if mode == 1 {
        if previous > combined { previous } else { combined }
    } else if mode == 2 {
        larger
    } else {
        previous + incoming
    }
}

/// Only the component-wise merge retains both concurrent increments and ignores repeats.
fn simulate(c: Exchange) -> Result {
    example simulate(Exchange {strategy: 1, left: 1, right: 1, deliveries: 2}).observed == 2;
    example simulate(Exchange {strategy: 2, left: 1, right: 1, deliveries: 1}).error_count == -1;
    example simulate(Exchange {strategy: 3, left: 1, right: 0, deliveries: 2}).error_count == 1;

    let count = c.right;
    for turn in 0..4 while turn < c.deliveries {
        count = receive(c.strategy, c.right, count, c.left);
    }
    let expected = c.left + c.right;
    Result {
        expected: expected, first: receive(c.strategy, c.right, c.right, c.left),
        observed: count, error_count: count - expected
    }
}
