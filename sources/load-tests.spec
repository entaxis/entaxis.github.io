    scenario take-two {
        step front.take(ticket: "a1");
        step front.take(ticket: "a2");
        expect {
            parts.back.served == 2;
            parts.back.last == "a2";
        }
    }
