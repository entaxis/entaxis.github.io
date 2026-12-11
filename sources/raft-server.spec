#[extends(computer-science::StateMachine), domain(consensus)]
system Server {
    params {
        /// This server's number in the cluster of three.
        #[min(1), max(3)]
        id: Int = 1;
        /// Votes or copies that make a majority; 2 of 3.
        #[min(2), max(3), source(ongaro2014)]
        quorum: Int = 2;
        /// Ticks without word from a leader or a vote granted until this server starts an election;
        /// the paper draws it at random per server, here a server's value is fixed and differs
        /// between servers.
