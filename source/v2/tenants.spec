systems 2

/// A caller may act for one tenant at a time. Zero denotes no current grant.
package tenants;

/// A read needs an active grant for exactly the requested tenant.
fn allowed(delegated: Int, requested: Int) -> Bool {
    example !allowed(0, 0);
    example allowed(1, 1);
    example !allowed(1, 2);
    example allowed(2, 2);

    delegated > 0 && delegated == requested
}

/// A new grant clears the previous result. A refusal keeps both fields unchanged.
system TenantGate {
    state {
        delegated: Int = 0;
        served: Int = 0;
    }

    invariant state.delegated >= 0 && state.delegated <= 2;
    invariant state.served == 0 || state.served == state.delegated;

    /// Delegate access for the first tenant.
    operation grantFirst() {
        update { delegated: 1, served: 0 };
    }

    /// Replace the grant with one for the second tenant.
    operation grantSecond() {
        update { delegated: 2, served: 0 };
    }

    /// Read the first tenant's data under the current grant.
    operation readFirst() {
        require allowed(state.delegated, 1) else first-denied;
        update { served: 1 };
    }

    /// Read the second tenant's data under the current grant.
    operation readSecond() {
        require allowed(state.delegated, 2) else second-denied;
        update { served: 2 };
    }

    /// Invalidate the current grant and clear the result.
    operation revoke() {
        require state.delegated != 0 else no-grant;
        update { delegated: 0, served: 0 };
    }
}
