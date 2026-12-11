    #[dt(60), until(86400)]
    scenario winter-day {
        expect {
            measures.final_temp > 19;
            measures.energy_kwh < 48;
        }
    }
