    #[warmup(60), dt(0.01), sample(0.25), until(80)]
    scenario stress-test {
        step oligomycin() at 20;
        step fccp() at 40;
        step rotenone-antimycin() at 60;
        expect {
            measures.resting_dp >= 180 && measures.resting_dp <= 220;
            measures.coupling_efficiency >= 0.7 && measures.coupling_efficiency <= 0.9;
            measures.spare_capacity >= 0.1;
            measures.residual_share <= 0.05;
            measures.resting_po >= 2.0 && measures.resting_po <= 2.7;
        }
    }
