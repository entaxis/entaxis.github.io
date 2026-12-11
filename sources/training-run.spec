#[extends(compute::TrainingRun)]
system Fit {
    params {
        model_name: String = "MnistMlp";
        train_name: String = "Fit";
        /// Learning rate of the train block.
        #[source(train_block)]
        lr: Number = 0.1;
        steps: Int = 1800;
        seed: Int = 42;
        optimizer: String = "sgd";
