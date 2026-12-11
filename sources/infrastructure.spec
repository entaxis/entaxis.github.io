#[extends(computer-science::Process), domain(proof), computation(actor)]
system Store {
    invariant parts.audit.seen <= parts.books.orders;

    part cart: Cart;

    part books: Books;

    part audit: Audit { threshold: 40 };

    link books.sales -> cart.shop {
        deliver cart.placed => books.record;
