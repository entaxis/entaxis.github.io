#[extends(probing::SipProbe), domain(probe-proof)]
system RegistrarWatch {
    probe [
        {
            name: "registrar",
            summary: "Every minute, five checks; an alert after one failed run, posted to the \
                webhook.",
            target: {
                system: "probe-proof/Registrar",
                endpoint: "sip",
                address: "127.0.0.1:5060",
                param: "target",
