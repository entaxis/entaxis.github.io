#[domain(observability), params({retention: "number"}), operations(["write", "expire"])]
contract metric-sink {
    guarantee state.received == len(state.points) + state.dropped + state.expired;
    guarantee all(state.points, |p| p.t > state.now - params.retention);
    guarantee all(state.points, |p| p.kind != "counter" || p.value >= 0);
}
