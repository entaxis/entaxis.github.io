#[extends(physics::energy-flow)]
contract heat {
    guarantee state.power >= 0;
}
