    objective lr-and-width {
        scenario: "observed";
        observe: true;
        minimize: measures.log_loss;
        subject_to: measures.gpu_us_per_step <= 2000;
        vary: {lr: [0.05, 0.2], width: [32, 64, 128]};
    }
