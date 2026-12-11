    scenario one-open-offer-and-logged-out {
        given { params: {capacity: {a1: 2}} }
        #[input({item: "c1"})]
        step arrive();
        #[input({item: "c2"})]
        step arrive();
        #[input({item: "c1", worker: "a1"})]
        step offer();
        #[input({item: "c2", worker: "a1"})]
        step offer() reason(offer-open);
        #[input({item: "c1", worker: "a1"})]
        step accept();
