    operation add(price: Int) {
        require state.status == "open";
        require price > 0;
        update {
            amount: state.amount + price,
            lines: state.lines + 1,
        }
    }
