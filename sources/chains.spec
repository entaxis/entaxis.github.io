#[extends(computer-science::Process), domain(proof), computation(actor)]
system Pipeline {
    part source: Source;

    part double: Doubler;

    part limit: Limit { limit: 12 };

    part sink: Sink;

    link source.next -> double.in {
        deliver source.item => double.apply;
