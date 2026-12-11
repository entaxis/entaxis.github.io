#[extends(Desk), domain(desks)]
system DeskPerPart {
    placement {
        binding: "synthesis/NotifyOverHttp";
        units: {
            front: {kind: "deployment", host: "synthesis/ClusterPod", parts: ["front", "log"]},
            back: {kind: "deployment", host: "synthesis/ClusterPod", parts: ["back"]},
        };
    }
}
