fn main_sequence_distance(abstract_decls: Number, decls: Number, incoming: Number,
    outgoing: Number) -> Number {
    abs(ratio(abstract_decls, decls) + ratio(outgoing, incoming + outgoing) - 1)
}
