    scenario commits-make-a-series {
        given { revisions: ["z@"], worlds: ["z"], values: [68], head: "z@" }
        step commit(world: "a", value: 70) at 1;
        step commit(world: "b", value: 72) at 2;
        step commit(world: "c", value: 74) at 3 expect {
            state.head == "c@b@a@z@";
            len(state.revisions) == 4;
        };
        step commit(world: "c", value: 75) refused;
        step diff(from: "z@", to: "c@b@a@z@") expect { result == 6; };
        expect {
            measures.value == 74;
