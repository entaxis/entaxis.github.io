systems 2

/// Six mappers share what they observe over unreliable links for six rounds.
package routing;

/// Fanout controls the copies of one payload. Selection chooses oldest, newest or rotating order.
struct Policy {
    fanout: Int,
    stride: Int,
    patience: Int,
    packet_size: Int,
    selection: Int,
}

/// The first search trial starts with a single link.
fn baseline() -> Policy {
    example baseline().patience == 2;

    Policy {fanout: 1, stride: 1, patience: 2, packet_size: 2, selection: 1}
}

/// Domains in ascending order, with the payload ordering varying fastest.
fn candidate(i: Int) -> Policy {
    example candidate(0) == Policy {fanout: 1, stride: 1, patience: 1, packet_size: 1, selection: 1};
    example candidate(1799) == Policy {fanout: 5, stride: 5, patience: 4, packet_size: 6, selection: 3};

    Policy {
        fanout: 1 + idiv(i, 360), stride: 1 + mod(idiv(i, 72), 5),
        patience: 1 + mod(idiv(i, 18), 4), packet_size: 1 + mod(idiv(i, 3), 6),
        selection: 1 + mod(i, 3)
    }
}

/// A mapper keeps its observations in acquisition order and tracks stale acknowledgements.
struct Mapper {
    tiles: List<Int>,
    offset: Int,
    misses: Int,
}

/// Each participant starts with its own observation and the same peer offset.
fn initial(stride: Int) -> List<Mapper> {
    example len(initial(1)) == 6;

    let agents: List<Mapper> = [];
    for i in 0..6 {
        agents = push(agents, Mapper {tiles: [i], offset: stride, misses: 0});
    }
    agents
}

/// Membership is bounded by the six distinct tiles in the world.
fn hasTile(tiles: List<Int>, tile: Int) -> Bool {
    example hasTile([3, 5, 2], 5);
    example !hasTile([], 0);

    for i in 0..6 while i < len(tiles) {
        if (tiles[i] ?? -1) == tile { return true; }
    }
    false
}

/// One attempted transmission and the number of new observations it carried to its peer.
struct Packet {
    from: Int,
    to: Int,
    delivered: Bool,
    tiles: List<Int>,
    fresh: Int,
}

/// A link has a fixed failure schedule independent of the chosen policy.
fn send(sender: Int, peer: Int, tick: Int, tiles: List<Int>, known: List<Int>) -> Packet {
    example send(0, 1, 1, [0], [1]).fresh == 1;
    example !send(2, 3, 1, [2], [3]).delivered;

    let ok = mod(2 * sender + 3 * peer + tick, 7) > 1;
    let fresh = 0;
    for i in 0..6 while ok && i < len(tiles) {
        if !hasTile(known, tiles[i] ?? -1) { fresh = fresh + 1; }
    }
    Packet {from: sender, to: peer, delivered: ok, tiles: tiles, fresh: fresh}
}

/// Choose up to the configured packet size without duplicating an observation.
fn payload(known: List<Int>, p: Policy, tick: Int) -> List<Int> {
    example payload([3, 4, 1], baseline(), 3) == [3, 4];
    example payload([3, 4, 1], candidate(4), 3) == [1, 4];
    example payload([3, 4, 1], candidate(5), 3) == [1, 3];

    let result: List<Int> = [];
    for j in 0..6 while j < len(known) && j < p.packet_size {
        let i = if p.selection == 1 { j } else if p.selection == 2 {
            len(known) - 1 - j
        } else {
            mod(tick - 1 + j, len(known))
        };
        result = push(result, known[i] ?? -1);
    }
    result
}

/// All senders use maps from the beginning of the round.
fn transmit(agents: List<Mapper>, p: Policy, tick: Int) -> List<Packet> {
    example len(transmit(initial(1), baseline(), 1)) == 6;

    let packets: List<Packet> = [];
    let empty = Mapper {tiles: [], offset: 1, misses: 0};
    for i in 0..6 {
        let agent = agents[i] ?? empty;
        let tiles = payload(agent.tiles, p, tick);
        for j in 0..5 while j < p.fanout {
            let peer = mod(i + 1 + mod(agent.offset - 1 + j, 5), 6);
            let receiver = agents[peer] ?? empty;
            packets = push(packets, send(i, peer, tick, tiles, receiver.tiles));
        }
    }
    packets
}

/// Merge new evidence in tile order. A stale primary ACK counts as a miss.
/// A mapper rotates its primary link after exhausting the patience budget.
fn receive(agent: Mapper, packets: List<Packet>, index: Int, patience: Int) -> Mapper {
    example receive(Mapper {tiles: [0], offset: 1, misses: 1}, [send(0, 1, 1, [0], [0, 1])], 0, 2).offset == 2;

    let incoming: List<Int> = [];
    let primary = true;
    let misses = agent.misses;
    for j in 0..30 while j < len(packets) {
        let packet = packets[j] ?? Packet {from: -1, to: -1, delivered: false, fresh: 0, tiles: []};
        if primary && packet.from == index {
            misses = if packet.fresh > 0 { 0 } else { misses + 1 };
            primary = false;
        }
        if packet.to == index && packet.delivered {
            for k in 0..6 while k < len(packet.tiles) {
                let tile = packet.tiles[k] ?? -1;
                if !hasTile(incoming, tile) { incoming = push(incoming, tile); }
            }
        }
    }
    let tiles = agent.tiles;
    for t in 0..6 {
        if hasTile(incoming, t) && !hasTile(tiles, t) { tiles = push(tiles, t); }
    }
    let rotate = misses >= patience;
    Mapper {
        tiles: tiles, offset: if rotate { 1 + mod(agent.offset, 5) } else { agent.offset },
        misses: if rotate { 0 } else { misses }
    }
}

/// The player draws each link and the number of observations each agent knows.
struct Frame {
    tick: Int,
    known: List<Int>,
    links: List<Packet>,
    coverage: Int,
    messages: Int,
    rewires: Int,
}

/// The search ranks each policy by coverage, latency and the cost of attempted transmissions.
struct Trial {
    frames: List<Frame>,
    coverage: Int,
    messages: Int,
    traffic: Int,
    delay: Int,
    rewires: Int,
    score: Int,
}

/// Stop sending after convergence and keep each final map on screen until the deadline.
fn simulate(p: Policy) -> Trial {
    example simulate(baseline()).score == 79;
    example simulate(Policy {fanout: 3, stride: 3, patience: 2, packet_size: 3, selection: 2}).score == 290;

    let agents = initial(p.stride);
    let coverage = 6;
    let messages = 0;
    let rewires = 0;
    let traffic = 0;
    let delay = 0;
    let frames: List<Frame> = [];
    for round in 0..6 {
        let tick = round + 1;
        let links: List<Packet> = [];
        if coverage < 36 {
            links = transmit(agents, p, tick);
        }
        messages = messages + len(links);
        for j in 0..30 while j < len(links) {
            let packet = links[j] ?? Packet {from: -1, to: -1, delivered: false, fresh: 0, tiles: []};
            traffic = traffic + len(packet.tiles);
        }
        let next: List<Mapper> = [];
        let known: List<Int> = [];
        coverage = 0;
        for i in 0..6 {
            let old = agents[i] ?? Mapper {tiles: [], offset: 1, misses: 0};
            let updated = if len(links) > 0 { receive(old, links, i, p.patience) } else { old };
            if old.offset != updated.offset { rewires = rewires + 1; }
            next = push(next, updated);
            known = push(known, len(updated.tiles));
            coverage = coverage + len(updated.tiles);
        }
        agents = next;
        delay = delay + 36 - coverage;
        frames = push(frames, Frame {
            tick: tick, known: known, links: links,
            coverage: coverage, messages: messages, rewires: rewires
        });
    }
    Trial {
        frames: frames, coverage: coverage, messages: messages,
        traffic: traffic, delay: delay, rewires: rewires,
        score: 10 * coverage - messages - delay - idiv(traffic, 4)
    }
}

/// A policy fits the mixed-radix search space in a single integer.
fn policyIndex(p: Policy) -> Int {
    example policyIndex(baseline()) == 21;
    example policyIndex(candidate(1799)) == 1799;

    (p.fanout - 1) * 360 + (p.stride - 1) * 72 + (p.patience - 1) * 18
        + (p.packet_size - 1) * 3 + p.selection - 1
}

/// Change one setting in declaration order. Decrease first when both directions are legal.
fn mutations(index: Int) -> List<Int> {
    example mutations(21) == [381, 93, 3, 39, 18, 24, 22];
    example mutations(0) == [360, 72, 18, 3, 1];

    let axes = [360, 72, 18, 3, 1];
    let sizes = [5, 5, 4, 6, 3];
    let steps: List<Int> = [];
    for i in 0..5 {
        let stride = axes[i] ?? 1;
        let size = sizes[i] ?? 1;
        let level = mod(idiv(index, stride), size);
        if level > 0 { steps = push(steps, index - stride); }
        if level + 1 < size { steps = push(steps, index + stride); }
    }
    steps
}

/// Ties keep the earlier trial. The local search stops when the leader has no untried mutations.
fn improves(score: Int, current: Int) -> Bool {
    example improves(290, 275);
    example !improves(275, 275);

    score > current
}
