    #[restart(true)]
    operation restart() {
        emit restarted;
        update {}
    }
