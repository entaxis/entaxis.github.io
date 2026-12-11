#[extends(computer-science::Process), domain(todo), computation(actor)]
system TodoApp {
    invariant parts.stats.finished == parts.api.done;

    part api: Todos;

    part stats: Stats;

    link stats.todos -> api.api {
        deliver api.finished => stats.count;
    };
