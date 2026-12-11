    scenario within-budget {
        expect {
            fl_breaches(
                fl_kpis(params.record),
                {requests_start: 12, transfer_start: 150000, lcp: 2500, cls: 0.1, long_tasks: 2},
            )
                == [];
            fl_kpis(params.warm).cache_hits > 0;
            fl_kpis(params.warm).transfer_bytes < fl_kpis(params.record).transfer_bytes;
            fl_kpis(params.record).requests_start == len(params.resources);
        }
    }
