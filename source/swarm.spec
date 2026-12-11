/// Simulated mapping agents exchange local tile observations and adapt their communication graph.
package swarm-mapping;
layer world;

/// Six local maps assembled by sending observations between peers.
domain collective-mapping;

/// Routing topology, stale-ACK threshold, tile limit and payload ordering for every mapper.
struct Routing {
    fanout: Int,
    stride: Int,
    patience: Int,
    packet_size: Int,
    selection: Int,
}

/// An agent remembers tile identifiers and the health of its preferred outgoing link.
struct Mapper {
    tiles: List<Int>,
    offset: Int,
    misses: Int,
}

/// Packets carry a subset of the sender's previous map; fresh counts tiles the recipient lacked.
struct Packet {
    from: Int,
    to: Int,
    delivered: Bool,
    fresh: Int,
    tiles: List<Int>,
}

/// Cumulative measurements and the actual messages sent during one round.
struct Snapshot {
    tick: Int,
    known: List<Int>,
    links: List<Packet>,
    coverage: Int,
    messages: Int,
    rewires: Int,
}

/// A synchronized exchange returns the six updated maps, all observed transmissions and local
/// reroutes.
struct Exchange {
    agents: List<Mapper>,
    links: List<Packet>,
    changed: Int,
}

/// An already measured trial's policy and score, in original measurement order.
struct Reading {
    policy: Routing,
    score: Int,
}

/// A mapper starts with only its own observation and the policy's initial primary peer.
fn new_maps(stride: Int) -> List<Mapper> {
    map(range(6), |i| {tiles: [i], offset: stride, misses: 0})
}

/// A shared, deterministic intermittent-link schedule gives every policy the same conditions.
fn can_deliver(sender: Int, recipient: Int, tick: Int) -> Bool {
    mod(2 * sender + 3 * recipient + tick, 7) > 1
}

/// Fresh acknowledgments compare the receiver's old map with this packet's content.
fn send_packet(agents: List<Mapper>, sender: Int, recipient: Int, tick: Int,
    tiles: List<Int>) -> Packet {
    let ok = can_deliver(sender, recipient, tick);
    {
        from: sender,
        to: recipient,
        delivered: ok,
        tiles: tiles,
        fresh: if ok { count(tiles, |t| !contains(agents[recipient].tiles, t)) } else { 0 },
    }
}

/// Send the oldest evidence first, the newest first, or a rotating window over the acquired tiles.
fn payload(known: List<Int>, policy: Routing, tick: Int) -> List<Int> {
    map(
        range(min(len(known), policy.packet_size)),
        |j| known[if policy.selection == 1 {
            j
        } else if policy.selection == 2 {
            len(known) - 1 - j
        } else {
            mod(tick - 1 + j, len(known))
        }],
    )
}

/// Every sender tries its primary peer, then distinct neighboring offsets for any extra copies.
fn outgoing(agents: List<Mapper>, sender: Int, policy: Routing, tick: Int) -> List<Packet> {
    let tiles = payload(agents[sender].tiles, policy, tick);
    map(
        range(policy.fanout),
        |j| send_packet(
            agents,
            sender,
            mod(sender + 1 + mod(agents[sender].offset - 1 + j, 5), 6),
            tick,
            tiles,
        ),
    )
}

/// Merge all successfully received maps once; rotate the preferred link after repeated stale ACKs.
fn receive(agents: List<Mapper>, messages: List<Packet>, i: Int, patience: Int) -> Mapper {
    let incoming = filter(messages, |m| m.to == i && m.delivered);
    let primary = filter(messages, |m| m.from == i)[0];
    let misses = if primary.fresh > 0 { 0 } else { agents[i].misses + 1 };
    let rotate = misses >= patience;
    {
        tiles: agents[i].tiles + filter(
            range(6),
            |t| !contains(agents[i].tiles, t) && count(incoming, |m| contains(m.tiles, t)) > 0,
        ),
        offset: if rotate { 1 + mod(agents[i].offset, 5) } else { agents[i].offset },
        misses: if rotate { 0 } else { misses },
    }
}

/// All messages read the maps at the start of the round; the trial ends traffic after convergence.
fn exchange(agents: List<Mapper>, policy: Routing, tick: Int) -> Exchange {
    let links = if all(agents, |a| len(a.tiles) == 6) {
        []
    } else {
        flatten(map(range(6), |i| outgoing(agents, i, policy, tick)))
    };
    let next = if len(links) == 0 {
        agents
    } else {
        map(range(6), |i| receive(agents, links, i, policy.patience))
    };
    {agents: next, links: links, changed: count(range(6), |i| next[i].offset != agents[i].offset)}
}

/// Reward each confirmed tile at each mapper; unresolved tiles accrue a penalty every round.
fn map_score(coverage: Int, messages: Int, delay: Int, traffic: Int) -> Int {
    10 * coverage - messages - delay - floor(traffic / 4)
}

/// Mutations change one setting by one legal level in the compiled best-policy objective.
fn neighbors(p: Routing, domains: Map<List<Int>>) -> List<Routing> {
    flatten(
        map(keys(domains), |a| map(filter(domains[a], |v| abs(v - p[a]) == 1), |v| put(p, a, v))),
    )
}

/// The same six rounds are replayed for every candidate routing policy.
#[domain(collective-mapping)]
system Swarm {
    params {
        #[source(tuned)]
        fanout: Int = 1;
        #[source(tuned)]
        stride: Int = 1;
        #[source(tuned)]
        patience: Int = 2;
        #[source(tuned)]
        packet_size: Int = 2;
        #[source(tuned)]
        selection: Int = 1;
    }

    state {
        agents: List<Mapper> = [];
        tick: Int = 0;
        coverage: Int = 6;
        messages: Int = 0;
        traffic: Int = 0;
        delay: Int = 0;
        rewires: Int = 0;
        frames: List<Snapshot> = [];
    }

    invariant state.coverage >= 6 && state.coverage <= 36 && state.tick <= 6;
    invariant params.fanout >= 1 && params.fanout <= 5 && params.stride >= 1 && params.stride <= 5;
    invariant params.patience >= 1 && params.patience <= 4 && params.packet_size >= 1
        && params.packet_size <= 6;
    invariant params.selection >= 1 && params.selection <= 3;

    /// Correct agent/tile pairs at the deadline, out of 36.
    #[aggregate(last), better(higher)]
    measure coverage = state.coverage;

    /// Every attempted packet costs one, including an unsuccessful transmission.
    #[aggregate(last), better(lower)]
    measure messages = state.messages;

    /// Attempted tile transmissions, counting every copy on every link whether or not it arrived.
    #[aggregate(last), better(lower)]
    measure traffic = state.traffic;

    /// Missing agent/tile pairs summed at the end of each round.
    #[aggregate(last), better(lower)]
    measure delay = state.delay;

    /// Number of times a mapper chose another primary peer after failed or stale acknowledgments.
    #[aggregate(last), better(lower)]
    measure rewires = state.rewires;

    /// Net value of a shared map at the deadline, less communication and delay costs.
    #[aggregate(last), better(higher)]
    measure score = map_score(state.coverage, state.messages, state.delay, state.traffic);

    /// Exchange observations on the current network, then let each mapper update its own routes.
    operation gossip() {
        let agents = if state.tick == 0 { new_maps(params.stride) } else { state.agents };
        let tick = state.tick + 1;
        let step = exchange(
            agents,
            {
                fanout: params.fanout,
                stride: params.stride,
                patience: params.patience,
                packet_size: params.packet_size,
                selection: params.selection,
            },
            tick,
        );
        let known = map(step.agents, |a| len(a.tiles));
        let coverage = sum(known);
        let messages = state.messages + len(step.links);
        let rewires = state.rewires + step.changed;
        require state.tick < 6 else deadline;
        update {
            tick: tick,
            agents: step.agents,
            coverage: coverage,
            messages: messages,
            traffic: state.traffic + sum([0] + map(step.links, |m| len(m.tiles))),
            delay: state.delay + 36 - coverage,
            rewires: rewires,
            frames: append(
                state.frames,
                {
                    tick: tick,
                    known: known,
                    links: step.links,
                    coverage: coverage,
                    messages: messages,
                    rewires: rewires,
                },
            ),
        }
    }

    /// Every candidate starts with six independent observations under the same intermittent links.
    scenario map-the-tiles {
        step gossip() * 6;
        expect {
            len(state.frames) == 6 && state.tick == 6
                && state.coverage == sum(state.frames[5].known);
        }
    }

    /// A blocked link is still charged. No observer learns tiles originating two hops away in round
    /// one.
    scenario one-hop {
        step gossip();
        expect {
            state.messages == 6 && state.traffic == 6 && state.delay == 25
                && max(state.frames[0].known) <= 2;
        }
    }

    /// A mapper with a single-stale-ACK budget changes its primary peer after a failed delivery.
    scenario adapt {
        given { params: {patience: 1} }
        step gossip();
        expect {
            state.rewires == 1 && state.agents[2].offset == 2 && state.agents[3].tiles == [3];
        }
    }

    /// A one-tile ceiling limits every transmitted copy, even when a mapper has learned several
    /// tiles.
    scenario narrow-packet {
        given { params: {packet_size: 1, selection: 2} }
        step gossip() * 3;
        expect {
            measures.traffic == measures.messages && max(state.frames[2].known) > 1;
        }
    }

    /// All six rounds are accounted for; the deadline prevents further transmissions.
    scenario deadline {
        step gossip() * 6;
        step gossip() refused(deadline);
        expect {
            measures.score == map_score(
                measures.coverage,
                measures.messages,
                measures.delay,
                measures.traffic,
            );
        }
    }

    objective best-policy {
        scenario: "map-the-tiles";
        explore: true;
        maximize: measures.score;
        vary: {
            fanout: [1, 2, 3, 4, 5],
            stride: [1, 2, 3, 4, 5],
            patience: [1, 2, 3, 4],
            packet_size: [1, 2, 3, 4, 5, 6],
            selection: [1, 2, 3],
        };
    }
}

/// Compare measured scores, inherit the highest scoring policy and request its untested neighbors.
#[domain(collective-mapping)]
system Evolution {
    params {
        readings: List<Reading> = [
            {policy: {fanout: 1, stride: 1, patience: 2, packet_size: 2, selection: 1}, score: 0},
        ];
        domains: Map<List<Int>> = {
            fanout: [1, 2],
            stride: [1],
            patience: [2],
            packet_size: [2],
            selection: [1],
        };
    }

    state {
        parent: Int = 0;
        proposals: List<Routing> = [];
        domain_size: Int = 0;
    }

    /// Earlier observations retain ties; an empty proposal set marks a local optimum.
    operation mutate() {
        let best = max(map(params.readings, |r| r.score));
        let parent = filter(range(len(params.readings)), |i| params.readings[i].score == best)[0];
        let seen = map(params.readings, |r| r.policy);
        require len(params.readings) > 0 else no-readings;
        update {
            parent: parent,
            proposals: filter(neighbors(seen[parent], params.domains), |p| !contains(seen, p)),
            domain_size: fold(values(params.domains), 1, |total, levels| total * len(levels)),
        }
    }

    /// The observed leader alone proposes fresh mutations on all five legal axes.
    scenario propose {
        step mutate();
        expect {
            state.parent >= 0 && state.domain_size >= 1;
        }
    }

    /// The controller needs an observed seed before it can inherit a policy.
    scenario empty {
        given { params: {readings: []} }
        step mutate() refused(no-readings);
    }

    /// Higher measured utility selects a new parent and prevents measuring its predecessor again.
    scenario inherit {
        given {
            params: {
                domains: {
                    fanout: [1, 2, 3],
                    stride: [1, 2],
                    patience: [2, 3, 4],
                    packet_size: [1, 2],
                    selection: [1, 2],
                },
                readings: [
                    {
                        policy: {fanout: 1, stride: 1, patience: 3, packet_size: 1, selection: 1},
                        score: 18,
                    },
                    {
                        policy: {fanout: 2, stride: 1, patience: 3, packet_size: 1, selection: 1},
                        score: 41,
                    },
                ],
            },
        }
        step mutate();
        expect {
            state.parent == 1 && len(state.proposals) == 6
                && !contains(state.proposals, params.readings[0].policy);
        }
    }
}
