#[extends(computer-science::StateMachine), domain(code::cir)]
system List {
    state {
        Items: List<String>;
        Done: Int;
    }

    /// Add, todo.go:12.
    #[kind(command), input({item: "string"}), receiver(l), results(["int"])]
    operation Add() {
        update {}
    }
