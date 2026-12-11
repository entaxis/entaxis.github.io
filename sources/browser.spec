#[extends(Store), domain(proof)]
system StoreInBrowser {
    placement {
        units: {
            page: {
                kind: "browser",
                host: "synthesis/BrowserPage",
                parts: ["cart", "books", "audit"],
            },
        };
    }
}
