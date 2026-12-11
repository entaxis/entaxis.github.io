    property election-safety {
        formula: "AG {all(let.servers, a => all(let.servers, b => a.params.id == b.params.id || \
            !(a.role == 'leader' && b.role == 'leader' && a.term == b.term)))}";
    }
