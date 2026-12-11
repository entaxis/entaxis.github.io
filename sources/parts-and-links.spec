#[extends(computer-science::Service), domain(consensus)]
system Cluster3 {
    let servers = [parts.s1, parts.s2, parts.s3];

    invariant all(
        let.servers,
        |a| all(
            let.servers,
            |b| a.params.id == b.params.id
                || !(a.role == "leader" && b.role == "leader" && a.term == b.term),
        ),
    );
