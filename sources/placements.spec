#[extends(Store), domain(proof)]
system StorePerPart {
    placement {
        binding: "synthesis/NotifyOverHttp";
        units: {
            cart: {kind: "deployment", host: "synthesis/ClusterPod", parts: ["cart"], replicas: 2},
            books: {kind: "deployment", host: "synthesis/ClusterPod", parts: ["books"]},
            audit: {kind: "deployment", host: "synthesis/ClusterPod", parts: ["audit"]},
        };
    }
}
