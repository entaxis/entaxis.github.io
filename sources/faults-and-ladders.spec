    #[faults([{at: "voice.rtp", fault: "drop", nth: 7}])]
    scenario call {
        step uac.invite();
        step uas.trying();
        step uas.ring();
        step uas.answer();
        step voice.send() * 12;
        step uac.bye(leg: 0);
        expect {
            parts.uac.confirmed_legs == [] && parts.uac.acks_sent == 1 && parts.uac.byes_sent == 1;
            parts.uas.phase == "ended" && parts.uas.acks == 1 && parts.uas.trying_sent;
            parts.ear.got == 11 && parts.ear.lost == 1;
