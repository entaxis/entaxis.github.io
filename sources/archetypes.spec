#[extends(delivery-pipeline::PipelineRun), domain(delivery-pipeline::delivery-pipeline)]
system ServiceRun {
    params {
        source: String = "ci-optimize/Service";
        #[source(tuned)]
        pool: delivery-pipeline::RunnerPool = {
            runners: 2,
            class: {name: "standard", cpu: 2, memory_mb: 8192, speed: 1, cost_per_minute: 0.008},
            start_minutes: 0.5,
            transfer_mb_per_s: 50,
        };
        #[source(tuned)]
