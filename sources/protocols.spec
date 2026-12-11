#[extends(computer-science::request-response)]
#[domain(consensus)]
#[operations(["election-timeout", "request-vote", "vote-reply", "win-election"])]
contract vote-rpc {
    guarantee state.voted_for >= 0;
}
