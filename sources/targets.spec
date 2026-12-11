    #[requirements(["entaxis-plan/EntaxisPlan#R0"]), steps([])]
    scenario measured {
        expect {
            let.cells >= 25;
            let.systems >= 3;
            let.modes >= 6;
        }
    }
