    objective cheap-and-warm {
        scenario: "winter-day";
        minimize: measures.energy_kwh;
        subject_to: measures.cold_degree_hours < 25;
        vary: {gain: {min: 100, max: 2000, step: 100}, max_power: [1000, 1500, 2000, 3000]};
    }
