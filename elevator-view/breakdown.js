"use strict";
(() => {
const T = {"lede":"One elevator, refined level by level, and one press at floor 5 followed through every level it crosses","mats":[{"base":[0.5,0.5,0.5],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"default","p":[0.001,0,0,0],"rough":0.5,"sss":[0,0,0],"type":0},{"base":[0.913,0.922,0.924],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"aluminium-brushed","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":1},{"base":[0.913,0.922,0.924],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"aluminium","p":[0.001,0,0,0],"rough":0.22,"sss":[0,0,0],"type":0},{"base":[0.562,0.565,0.578],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"steel","p":[0.001,0,0,0],"rough":0.32,"sss":[0,0,0],"type":1},{"base":[0.08,0.085,0.09],"coat":0.3,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"steel-dark","p":[0.001,0,0,0],"rough":0.55,"sss":[0,0,0],"type":0},{"base":[0.955,0.638,0.538],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"copper","p":[0.001,0,0,0],"rough":0.25,"sss":[0,0,0],"type":0},{"base":[1,0.766,0.336],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"gold","p":[0.001,0,0,0],"rough":0.16,"sss":[0,0,0],"type":0},{"base":[0.66,0.609,0.526],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"nickel","p":[0.0005,0,0,0],"rough":0.28,"sss":[0,0,0],"type":1},{"base":[0.972,0.96,0.915],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"silver","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":0},{"base":[0.542,0.497,0.449],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"titanium","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":0},{"base":[0.012,0.13,0.045],"coat":0.8,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"solder-mask","p":[0.00127,0,0,0],"rough":0.35,"sss":[0,0,0],"type":2},{"base":[0.035,0.05,0.025],"coat":0.5,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"substrate","p":[0.0004,0,0,0],"rough":0.4,"sss":[0,0,0],"type":2},{"base":[0.01,0.012,0.012],"coat":0.6,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"mask-black","p":[0.00127,0,0,0],"rough":0.4,"sss":[0,0,0],"type":2},{"base":[0.022,0.022,0.025],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"epoxy","p":[0.001,0,0,0],"rough":0.55,"sss":[0,0,0],"type":10},{"base":[0.1,0.11,0.13],"coat":0,"emit":0,"f0":0.3741,"metal":0,"n":4.15,"name":"die","p":[0.0008,5.5e-7,8e-7,0],"rough":0.2,"sss":[0,0,0],"type":3},{"base":[0.06,0.065,0.075],"coat":0,"emit":0,"f0":0.3741,"metal":0,"n":4.15,"name":"silicon","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":0},{"base":[0.02,0.2,0.24],"coat":0,"emit":0,"f0":0.3741,"metal":0,"n":4.15,"name":"n-silicon","p":[0.001,0,0,0],"rough":0.35,"sss":[0,0,0],"type":0},{"base":[0.22,0.07,0.08],"coat":0,"emit":0,"f0":0.3741,"metal":0,"n":4.15,"name":"p-silicon","p":[0.001,0,0,0],"rough":0.35,"sss":[0,0,0],"type":0},{"base":[0.3,0.17,0.08],"coat":0,"emit":0,"f0":0.3741,"metal":0,"n":4.15,"name":"poly","p":[0.001,0,0,0],"rough":0.35,"sss":[0,0,0],"type":0},{"base":[0.75,0.85,0.95],"coat":0,"emit":0,"f0":0.03497,"metal":0,"n":1.46,"name":"oxide","p":[0.001,0,0,0],"rough":0.08,"sss":[0,0,0],"type":4},{"base":[0.85,0.9,0.92],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"glass","p":[0.001,0,0,0],"rough":0.05,"sss":[0,0,0],"type":4},{"base":[0.55,0.75,0.85],"coat":0,"emit":0,"f0":0.02037,"metal":0,"n":1.333,"name":"water","p":[0.001,0,0,0],"rough":0.1,"sss":[0,0,0],"type":4},{"base":[0.018,0.018,0.02],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"plastic-black","p":[0.001,0,0,0],"rough":0.5,"sss":[0,0,0],"type":0},{"base":[0.7,0.7,0.68],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"plastic-white","p":[0.001,0,0,0],"rough":0.45,"sss":[0,0,0],"type":0},{"base":[0.012,0.012,0.012],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"rubber","p":[0.001,0,0,0],"rough":0.85,"sss":[0,0,0],"type":0},{"base":[0.42,0.3,0.14],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"ceramic","p":[0.001,0,0,0],"rough":0.5,"sss":[0,0,0],"type":0},{"base":[0.03,0.03,0.033],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"ferrite","p":[0.001,0,0,0],"rough":0.6,"sss":[0,0,0],"type":0},{"base":[0.75,0.33,0.1],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"winding","p":[0.0005,0,0,0],"rough":0.3,"sss":[0,0,0],"type":11},{"base":[0.15,0.95,0.8],"coat":0,"emit":6,"f0":0.04,"metal":0,"n":1.5,"name":"light","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":7},{"base":[0.3,0.29,0.27],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"concrete","p":[0.001,0,0,0],"rough":0.9,"sss":[0,0,0],"type":0},{"base":[0.562,0.565,0.578],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"rope","p":[0.08,0,0,0],"rough":0.38,"sss":[0,0,0],"type":6},{"base":[0.55,0.3,0.22],"coat":0,"emit":0,"f0":0.02778,"metal":0,"n":1.4,"name":"skin","p":[0.004,0,0,0],"rough":0.5,"sss":[0.8,0.2,0.1],"type":5},{"base":[0.62,0.4,0.38],"coat":0,"emit":0,"f0":0.02778,"metal":0,"n":1.4,"name":"brain","p":[0.008,0,0,0],"rough":0.35,"sss":[0.7,0.15,0.12],"type":5},{"base":[0.72,0.66,0.52],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"bone","p":[0.001,0,0,0],"rough":0.6,"sss":[0,0,0],"type":0},{"base":[0.8,0.55,0.35],"coat":0,"emit":0,"f0":0.03374,"metal":0,"n":1.45,"name":"membrane","p":[8e-10,4e-9,0,0],"rough":0.3,"sss":[0,0,0],"type":9},{"base":[0.5,0.28,0.6],"coat":0,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"protein","p":[0.001,0,0,0],"rough":0.5,"sss":[0,0,0],"type":0},{"base":[1,0.85,0.4],"coat":0,"emit":1.2,"f0":0.04,"metal":0,"n":1.5,"name":"plasma","p":[5e-16,0,0,0],"rough":0.5,"sss":[0,0,0],"type":12},{"base":[0.6,0.6,0.58],"coat":0.4,"emit":0,"f0":0.04,"metal":0,"n":1.5,"name":"paint","p":[0.001,0,0,0],"rough":0.4,"sss":[0,0,0],"type":0},{"base":[0.62,0.48,0.2],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"titanium-nitride","p":[0.001,0,0,0],"rough":0.25,"sss":[0,0,0],"type":0},{"base":[0.5,0.49,0.47],"coat":0,"emit":0,"f0":0.04,"metal":1,"name":"tungsten","p":[0.001,0,0,0],"rough":0.3,"sss":[0,0,0],"type":0},{"base":[0.55,0.52,0.45],"coat":0,"emit":0,"f0":0.11407,"metal":0,"n":2.02,"name":"silicon-nitride","p":[0.001,0,0,0],"rough":0.2,"sss":[0,0,0],"type":0},{"base":[0.8,0.82,0.86],"coat":0,"emit":0,"f0":0.09631,"metal":0,"n":1.9,"name":"hafnia","p":[0.001,0,0,0],"rough":0.1,"sss":[0,0,0],"type":4}],"nodes":{"board":{"az":-18,"blurb":"The input stage under the button, the microcontroller, the CAN transceiver, the regulator, the lamp driver and the bus connector on 60 x 80 mm. Below it, the frame as the voltage across the pair, bit by bit.","children":{"input":"input"},"depth":3,"derived":[],"el":8,"facts":[{"k":"frame bits on the line","src":"iso-11898","unit":"bit","v":63},{"k":"stuffed bits","src":"iso-11898","unit":"bit","v":3},{"k":"CRC","src":"iso-11898","unit":"","v":27021},{"k":"firmware latency","src":"mcu","unit":"s","v":0.000125},{"k":"bit_rate","src":"canopen","unit":"bit/s","v":125000},{"k":"frame_max","src":"iso-11898","unit":"bit","v":75},{"k":"call_id","src":"canopen","unit":"","v":389},{"k":"clock","src":"mcu","unit":"Hz","v":16000000},{"k":"cycles","src":"mcu","unit":"","v":2000}],"fade":0.00001,"gaps":{"connector":"The bus connector; no lower level.","frame":"The frame as the voltage across the pair, one bar per bit: data-transmission.yaml has the line, no level here.","led_driver":"The lamp driver; no lower level.","mcu":"The microcontroller: its core and CAN controller; the computer tree shows a core down to its transistors.","pcb":"The board itself: its layers and traces.","regulator":"The regulator; no lower level.","transceiver":"The transceiver: its output stage; no lower level."},"id":"board","kept":[],"loop":6,"missing":[{"part":"mcu","why":"The microcontroller: its core and CAN controller; the computer tree shows a core down to its transistors."},{"part":"regulator","why":"The regulator; no lower level."},{"part":"led_driver","why":"The lamp driver; no lower level."},{"part":"connector","why":"The bus connector; no lower level."},{"part":"pcb","why":"The board itself: its layers and traces."},{"part":"transceiver","why":"The transceiver: its output stage; no lower level."},{"part":"frame","why":"The frame as the voltage across the pair, one bar per bit: data-transmission.yaml has the line, no level here."}],"parent":"fixture","part":"board","q":"elevator-board/Board","r":{"above":{"cited":3,"cited_share":1,"detail":4,"flows":0,"operations":0,"params":3,"parts":0,"scenarios":0,"state":0,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-fixture/Fixture","elevator-board/Board"],"fidelity":{"cited":44,"cited_share":1,"detail":49,"flows":0,"operations":0,"params":44,"parts":6,"scenarios":1,"state":0,"systems":5},"increase":{"cited":41,"detail":45,"flows":0,"operations":0,"params":41,"parts":6,"scenarios":1,"state":0,"systems":4},"kept":[],"level":3,"part":"board","refined":"elevator-fixture/Board","refines":"elevator-fixture/Fixture","roll_up":[{"budget":0.6,"how":"sum","parts":[{"part":"input","value":0.005},{"part":"mcu","value":0.033},{"part":"transceiver","value":0.1},{"part":"regulator","value":0.15},{"part":"led_driver","value":0.005},{"part":"connector","value":0}],"quantity":"power","value":0.29300000000000004,"within":true},{"budget":0.0048,"how":"sum","parts":[{"part":"input","value":0.000144},{"part":"mcu","value":0.000049000000000000005},{"part":"transceiver","value":0.00002},{"part":"regulator","value":0.00002275},{"part":"led_driver","value":9e-6},{"part":"connector","value":0.00008999999999999999}],"quantity":"area","value":0.00033475,"within":true},{"budget":0.04,"how":"sum","parts":[{"part":"input","value":0.02},{"part":"mcu","value":0.000125},{"part":"transceiver","value":0.0006},{"part":"regulator","value":0},{"part":"led_driver","value":0},{"part":"connector","value":0}],"quantity":"answer","value":0.020725,"within":true}],"system":"elevator-board/Board"},"scale_text":"60 mm","scene":[{"at":[0,0,0],"id":"pcb","kind":"box","label":"the board itself","mat":"solder-mask","size":[0.06,0.0016,0.08]},{"at":[0.027,-0.0035,0.053000000000000005],"id":"input","kind":"box","label":"input stage","mat":"plastic-black","radius":0.0003,"size":[0.006,0.0035,0.006]},{"at":[0.0285,-0.0055,0.0545],"axis":"y","id":"plunger","kind":"cylinder","mat":"plastic-white","part":"input","size":[0.003,0.002,0.003]},{"at":[0.0335,-0.00045,0.052000000000000005],"count":[1,1,3],"id":"passives","kind":"array","mat":"ceramic","of":{"size":[0.0016,0.00045,0.0008]},"part":"input","pitch":[0,0,0.004],"size":[0.0016,0.00045,0.0088]},{"at":[0.026,-0.0012,0.03],"id":"mcu","kind":"box","label":"microcontroller","mat":"epoxy","size":[0.007,0.0012,0.007]},{"at":[0.025099999999999997,-0.0003,0.0305],"count":[2,1,8],"id":"mcu-leads","kind":"array","mat":"nickel","of":{"size":[0.0009,0.0003,0.00035]},"part":"mcu","pitch":[0.0079,0,0.0008],"size":[0.0088,0.0003,0.006]},{"at":[0.0265,-0.0003,0.029099999999999997],"count":[8,1,2],"id":"mcu-leads-2","kind":"array","mat":"nickel","of":{"size":[0.00035,0.0003,0.0009]},"part":"mcu","pitch":[0.0008,0,0.0079],"size":[0.006,0.0003,0.0088]},{"at":[0.04,-0.0015,0.012],"id":"transceiver","kind":"box","label":"CAN transceiver","mat":"epoxy","size":[0.005,0.0015,0.004]},{"at":[0.0404,-0.0003,0.0112],"count":[4,1,2],"id":"xcvr-leads","kind":"array","mat":"nickel","of":{"size":[0.0004,0.0003,0.0008]},"part":"transceiver","pitch":[0.00127,0,0.0048],"size":[0.0042,0.0003,0.0056]},{"at":[0.012,-0.0016,0.012],"id":"regulator","kind":"box","label":"regulator","mat":"epoxy","size":[0.0065,0.0016,0.0035]},{"at":[0.012,-0.001,0.05],"id":"led_driver","kind":"box","label":"lamp driver","mat":"epoxy","size":[0.003,0.001,0.003]},{"at":[0.022,-0.008,0.002],"id":"connector","kind":"box","label":"bus connector","mat":"plastic-white","size":[0.015,0.008,0.006]},{"at":[0.0245,-0.0085,0.004],"count":[4,1,1],"id":"connector-pins","kind":"array","mat":"gold","of":{"size":[0.0015,0.0005,0.002]},"part":"connector","pitch":[0.003,0,0],"size":[0.0105,0.0005,0.002]},{"at":[0.029,-0.00004,0.0335],"id":"trace-1","kind":"box","mat":"copper","part":"pcb","size":[0.00025,0.00004,0.019500000000000003]},{"at":[0.042,-0.00004,0.016],"id":"trace-2","kind":"box","mat":"copper","part":"pcb","size":[0.00025,0.00004,0.013999999999999999]},{"at":[0.03,-0.00004,0.008],"id":"trace-3","kind":"box","mat":"copper","part":"pcb","size":[0.010000000000000002,0.00004,0.00025]},{"arrive":0.000125,"at":[-0.012,-0.002,-0.014],"id":"bit-0","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000133,"at":[-0.0108,-0.002,-0.014],"id":"bit-1","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000141,"at":[-0.009600000000000001,-0.002,-0.014],"id":"bit-2","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000149,"at":[-0.008400000000000001,-0.002,-0.014],"id":"bit-3","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000157,"at":[-0.007200000000000001,-0.002,-0.014],"id":"bit-4","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000165,"at":[-0.006000000000000001,-0.002,-0.014],"id":"bit-5","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000173,"at":[-0.0048000000000000004,-0.002,-0.014],"id":"bit-6","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000181,"at":[-0.0036000000000000008,-0.002,-0.014],"id":"bit-7","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00018899999999999999,"at":[-0.002400000000000001,-0.002,-0.014],"id":"bit-8","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00019700000000000002,"at":[-0.0012000000000000014,-0.002,-0.014],"id":"bit-9","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000205,"at":[-1.734723475976807e-18,-0.002,-0.014],"id":"bit-10","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000213,"at":[0.001199999999999998,-0.002,-0.014],"id":"bit-11","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000221,"at":[0.0023999999999999994,-0.002,-0.014],"id":"bit-12","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00022899999999999998,"at":[0.003599999999999999,-0.002,-0.014],"id":"bit-13","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00023700000000000001,"at":[0.004799999999999999,-0.002,-0.014],"id":"bit-14","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000245,"at":[0.005999999999999998,-0.002,-0.014],"id":"bit-15","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00025299999999999997,"at":[0.007199999999999998,-0.002,-0.014],"id":"bit-16","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000261,"at":[0.008399999999999998,-0.002,-0.014],"id":"bit-17","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.00026900000000000003,"at":[0.009599999999999997,-0.002,-0.014],"id":"bit-18","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000277,"at":[0.010799999999999997,-0.002,-0.014],"id":"bit-19","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000285,"at":[0.011999999999999997,-0.002,-0.014],"id":"bit-20","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00029299999999999997,"at":[0.013199999999999996,-0.002,-0.014],"id":"bit-21","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000301,"at":[0.014399999999999996,-0.002,-0.014],"id":"bit-22","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00030900000000000003,"at":[0.015599999999999996,-0.002,-0.014],"id":"bit-23","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000317,"at":[0.0168,-0.002,-0.014],"id":"bit-24","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000325,"at":[0.018,-0.002,-0.014],"id":"bit-25","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00033299999999999996,"at":[0.0192,-0.002,-0.014],"id":"bit-26","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000341,"at":[0.020399999999999998,-0.002,-0.014],"id":"bit-27","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000349,"at":[0.021599999999999998,-0.002,-0.014],"id":"bit-28","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000357,"at":[0.022799999999999997,-0.002,-0.014],"id":"bit-29","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000365,"at":[0.023999999999999997,-0.002,-0.014],"id":"bit-30","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000373,"at":[0.025199999999999997,-0.002,-0.014],"id":"bit-31","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000381,"at":[0.026399999999999996,-0.002,-0.014],"id":"bit-32","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00038899999999999997,"at":[0.027599999999999996,-0.002,-0.014],"id":"bit-33","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000397,"at":[0.028799999999999996,-0.002,-0.014],"id":"bit-34","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000405,"at":[0.029999999999999995,-0.002,-0.014],"id":"bit-35","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000413,"at":[0.031199999999999995,-0.002,-0.014],"id":"bit-36","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000421,"at":[0.0324,-0.002,-0.014],"id":"bit-37","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00042899999999999997,"at":[0.03359999999999999,-0.002,-0.014],"id":"bit-38","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000437,"at":[0.0348,-0.002,-0.014],"id":"bit-39","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000445,"at":[0.03599999999999999,-0.002,-0.014],"id":"bit-40","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000453,"at":[0.0372,-0.002,-0.014],"id":"bit-41","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000461,"at":[0.03839999999999999,-0.002,-0.014],"id":"bit-42","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.00046899999999999996,"at":[0.039599999999999996,-0.002,-0.014],"id":"bit-43","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000477,"at":[0.04079999999999999,-0.002,-0.014],"id":"bit-44","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.00048499999999999997,"at":[0.041999999999999996,-0.002,-0.014],"id":"bit-45","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000493,"at":[0.04319999999999999,-0.002,-0.014],"id":"bit-46","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.0005009999999999999,"at":[0.044399999999999995,-0.002,-0.014],"id":"bit-47","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000509,"at":[0.0456,-0.002,-0.014],"id":"bit-48","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000517,"at":[0.046799999999999994,-0.002,-0.014],"id":"bit-49","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000525,"at":[0.048,-0.002,-0.014],"id":"bit-50","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000533,"at":[0.049199999999999994,-0.002,-0.014],"id":"bit-51","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000541,"at":[0.0504,-0.002,-0.014],"id":"bit-52","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000549,"at":[0.05159999999999999,-0.002,-0.014],"id":"bit-53","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000557,"at":[0.0528,-0.002,-0.014],"id":"bit-54","kind":"box","label":"the call frame on the pair","mat":"copper","part":"frame","size":[0.001,0.0008,0.007]},{"arrive":0.000565,"at":[0.05399999999999999,-0.002,-0.014],"id":"bit-55","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.0005729999999999999,"at":[0.0552,-0.002,-0.014],"id":"bit-56","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.0005809999999999999,"at":[0.05639999999999999,-0.002,-0.014],"id":"bit-57","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000589,"at":[0.0576,-0.002,-0.014],"id":"bit-58","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000597,"at":[0.05879999999999999,-0.002,-0.014],"id":"bit-59","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000605,"at":[0.06,-0.002,-0.014],"id":"bit-60","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000613,"at":[0.06119999999999999,-0.002,-0.014],"id":"bit-61","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]},{"arrive":0.000621,"at":[0.0624,-0.002,-0.014],"id":"bit-62","kind":"box","label":"the call frame on the pair","mat":"steel-dark","part":"frame","size":[0.001,0.0008,0.0006]}],"short":"board","sim":{"series":[{"name":"CAN_H - CAN_L","step":true,"t":[0.000125,0.000133,0.000141,0.000149,0.000157,0.000165,0.000173,0.000181,0.00018899999999999999,0.00019700000000000002,0.000205,0.000213,0.000221,0.00022899999999999998,0.00023700000000000001,0.000245,0.00025299999999999997,0.000261,0.00026900000000000003,0.000277,0.000285,0.00029299999999999997,0.000301,0.00030900000000000003,0.000317,0.000325,0.00033299999999999996,0.000341,0.000349,0.000357,0.000365,0.000373,0.000381,0.00038899999999999997,0.000397,0.000405,0.000413,0.000421,0.00042899999999999997,0.000437,0.000445,0.000453,0.000461,0.00046899999999999996,0.000477,0.00048499999999999997,0.000493,0.0005009999999999999,0.000509,0.000517,0.000525,0.000533,0.000541,0.000549,0.000557,0.000565,0.0005729999999999999,0.0005809999999999999,0.000589,0.000597,0.000605,0.000613,0.000621,0.000629],"unit":"V","v":[2,2,2,0,0,2,2,2,2,0,2,0,2,2,2,2,2,0,0,2,2,2,2,2,0,2,0,2,0,2,2,2,2,2,0,2,0,2,0,0,2,0,2,2,0,0,2,2,2,0,0,2,0,0,2,0,0,0,0,0,0,0,0,0]}],"text":"t from the debounced press. The frame 0x185 [5, 2] leaves after 125 us: 63 bits of 8 us, dominant 0s at 2 V across the pair."},"time_scale":0.000115339656403507,"title":"The fixture board","units":{"answer":"s","area":"m2","power":"W"}},"building":{"az":-38,"blurb":"Ten floors of 3.5 m and a group of two cars. A press registers a call and lights its lamp; a car answers with its doors closed, under its governor, and stops level. Its safety properties are model-checked here and on every level that refines it.","children":{"shaft-a":"hoistway"},"depth":0,"derived":[],"el":16,"facts":[{"k":"floors","src":"tuned","unit":"","v":10},{"k":"floor_height","src":"building","unit":"m","v":3.5},{"k":"cars","src":"building","unit":"","v":2},{"k":"rated_load","src":"lift-planning","unit":"kg","v":1000},{"k":"rated_speed","src":"wp-elevator","unit":"m/s","v":1.6},{"k":"power","src":"supply","unit":"W","v":22200},{"k":"answer","src":"waiting-time","unit":"s","v":25},{"k":"ack","src":"response-limit","unit":"s","v":0.1},{"k":"level_tolerance","src":"lift-code","unit":"m","v":0.01}],"fade":0.4,"gaps":{"floors":"The floors, drawn as their edge beams: no structural level.","shaft-b":"Car B: the same installation as car A, not traced."},"id":"building","kept":["hall-call-at-five"],"loop":8,"missing":[{"part":"shaft-b","why":"Car B: the same installation as car A, not traced."},{"part":"floors","why":"The floors, drawn as their edge beams: no structural level."}],"q":"elevator-building/Elevator","scale_text":"40 m","scene":[{"at":[4,3,-1.5],"ghost":true,"id":"shaft-a","kind":"box","label":"hoistway of car A","mat":"glass","size":[1.8,2.6,37]},{"at":[4.35,3.1,0.02],"id":"car-a","kind":"box","mat":"steel","part":"shaft-a","radius":0.02,"size":[1.1,2.1,2.4000000000000004],"track":{"move":[[0,0,0],[0,0,0.047303088016198286],[0,0,0.3505129130784849],[0,0,0.9826514392088691],[0,0,1.8608695652173917],[0,0,2.7794202898550724],[0,0,3.6979710144927536],[0,0,4.616521739130435],[0,0,5.535072463768117],[0,0,6.453623188405796],[0,0,7.372173913043478],[0,0,8.290724637681159],[0,0,9.20927536231884],[0,0,10.12782608695652],[0,0,11.046376811594204],[0,0,11.964927536231887],[0,0,12.883478260869566],[0,0,13.802028985507246],[0,0,14.720579710144928],[0,0,15.639130434782608],[0,0,16.51734856079113],[0,0,17.149487086921514],[0,0,17.452696911983804],[0,0,17.5]],"t":[0.21924177329492628,0.7933359761934771,1.3674301790920278,1.9415243819905783,2.515618584889129,3.0897127877876795,3.66380699068623,4.237901193584781,4.811995396483332,5.386089599381882,5.960183802280433,6.534278005178984,7.108372208077534,7.682466410976084,8.256560613874637,8.830654816773189,9.404749019671739,9.978843222570289,10.552937425468839,11.12703162836739,11.70112583126594,12.27522003416449,12.849314237063043,13.423408439961593]}},{"alpha":0.35,"arrive_list":[1.5392417732949264,1.9592417732949263,2.299241773294926,2.619241773294926,2.9192417732949263,3.239241773294926,3.559241773294926,3.8592417732949262,4.179241773294926,4.479241773294926,4.799241773294926,5.1192417732949265,5.419241773294926,5.739241773294927,6.059241773294926,6.359241773294927,6.679241773294926,6.979241773294926,7.299241773294926,7.6192417732949265,7.919241773294926,8.239241773294927,8.559241773294927,8.859241773294928,9.179241773294928,9.479241773294927,9.799241773294927,10.119241773294927,10.419241773294928,10.739241773294927,11.059241773294927,11.359241773294928,11.699241773294927,12.119241773294927,13.419241773294928],"at":[4.35,3.1,0],"count":[1,1,35],"id":"trail-a","kind":"array","mat":"glass","of":{"size":[1.1,2.1,0.05]},"part":"shaft-a","pitch":[0,0,0.5],"size":[1.1,2.1,17.5]},{"at":[4.5,5.3,30],"id":"cw-a","kind":"box","mat":"steel-dark","part":"shaft-a","size":[0.8,0.2,2.5]},{"at":[4.34,4.05,35.7],"axis":"x","id":"machine-a","kind":"cylinder","mat":"steel","part":"shaft-a","size":[0.95,0.7,0.7]},{"arrive":0.017137125398564584,"at":[5.48,2.88,18.5],"emit":0.3,"id":"hall-5","kind":"box","leave":15.448408439961593,"mat":"light","part":"shaft-a","size":[0.12,0.04,0.3]},{"at":[6.1,3,-1.5],"ghost":true,"id":"shaft-b","kind":"box","label":"hoistway of car B","mat":"glass","size":[1.8,2.6,37]},{"at":[6.449999999999999,3.1,31.52],"id":"car-b","kind":"box","mat":"steel","part":"shaft-b","radius":0.02,"size":[1.1,2.1,2.4000000000000004]},{"at":[6.6,5.3,1],"id":"cw-b","kind":"box","mat":"steel-dark","part":"shaft-b","size":[0.8,0.2,2.5]},{"at":[0,0,-0.25],"count":[1,2,10],"id":"floors","kind":"array","label":"floors","mat":"concrete","of":{"size":[14,0.3,0.25]},"pitch":[0,9.7,3.5],"size":[14,10,31.75]},{"at":[0,0,-0.25],"count":[2,1,10],"id":"floors-side","kind":"array","mat":"concrete","of":{"size":[0.3,10,0.25]},"part":"floors","pitch":[13.7,0,3.5],"size":[14,10,31.75]},{"at":[0,0,-0.25],"count":[3,3,1],"id":"building","kind":"array","mat":"concrete","of":{"size":[0.4,0.4,38.75]},"pitch":[6.8,4.8,0],"size":[14,10,38.75]},{"at":[3.6,2.6,38.5],"id":"roof","kind":"box","mat":"concrete","part":"building","size":[4.7,3.4000000000000004,0.3]},{"at":[3.6,2.6,35.5],"ghost":true,"id":"machine-room","kind":"box","mat":"glass","part":"building","size":[4.7,3.4000000000000004,3]},{"at":[-3,-3,-1.8],"id":"ground","kind":"box","mat":"concrete","part":"building","size":[20,16,0.3]}],"short":"building","sim":{"series":[{"name":"car A height","t":[0,0.1,0.2,0.30000000000000004,0.4,0.5,0.6000000000000001,0.7000000000000001,0.8,0.9,1,1.1,1.2000000000000002,1.3,1.4000000000000001,1.5,1.6,1.7000000000000002,1.8,1.9000000000000001,2,2.1,2.2,2.3000000000000003,2.4000000000000004,2.5,2.6,2.7,2.8000000000000003,2.9000000000000004,3,3.1,3.2,3.3000000000000003,3.4000000000000004,3.5,3.6,3.7,3.8000000000000003,3.9000000000000004,4,4.1000000000000005,4.2,4.3,4.4,4.5,4.6000000000000005,4.7,4.800000000000001,4.9,5,5.1000000000000005,5.2,5.300000000000001,5.4,5.5,5.6000000000000005,5.7,5.800000000000001,5.9,6,6.1000000000000005,6.2,6.300000000000001,6.4,6.5,6.6000000000000005,6.7,6.800000000000001,6.9,7,7.1000000000000005,7.2,7.300000000000001,7.4,7.5,7.6000000000000005,7.7,7.800000000000001,7.9,8,8.1,8.200000000000001,8.3,8.4,8.5,8.6,8.700000000000001,8.8,8.9,9,9.1,9.200000000000001,9.3,9.4,9.5,9.600000000000001,9.700000000000001,9.8,9.9,10,10.100000000000001,10.200000000000001,10.3,10.4,10.5,10.600000000000001,10.700000000000001,10.8,10.9,11,11.100000000000001,11.200000000000001,11.3,11.4,11.5,11.600000000000001,11.700000000000001,11.8,11.9,12,12.100000000000001,12.200000000000001,12.3,12.4,12.5,12.600000000000001,12.700000000000001,12.8,12.9,13,13.100000000000001,13.200000000000001,13.3,13.4,13.5,13.600000000000001,13.700000000000001,13.8,13.9,14,14.100000000000001,14.200000000000001,14.3,14.4,14.5,14.600000000000001,14.700000000000001,14.8,14.9,15,15.100000000000001,15.200000000000001,15.3,15.4,15.5,15.600000000000001,15.700000000000001,15.8,15.9,16],"unit":"m","v":[0,0,0,0.00013167409162613094,0.0014765026304552904,0.005532704569860555,0.013800279909841935,0.027779228650399414,0.04896955079153298,0.07887054678570114,0.11861303612287513,0.16835552546004923,0.2280980147972233,0.2978405041343973,0.3775829934715714,0.4673254828087453,0.5670679721459194,0.6768104614830937,0.7965529508202674,0.9261637660658156,1.0645614268641603,1.2102477142619292,1.361722628259122,1.517486168855739,1.6760383360517797,1.8358798293947851,1.9958798293947853,2.1558798293947854,2.3158798293947855,2.4758798293947857,2.635879829394785,2.795879829394785,2.955879829394785,3.1158798293947854,3.2758798293947855,3.435879829394785,3.5958798293947853,3.7558798293947855,3.9158798293947856,4.075879829394786,4.2358798293947855,4.3958798293947865,4.555879829394786,4.715879829394785,4.875879829394786,5.035879829394785,5.195879829394786,5.355879829394786,5.515879829394787,5.675879829394786,5.835879829394785,5.995879829394786,6.155879829394785,6.315879829394786,6.475879829394786,6.635879829394786,6.795879829394786,6.955879829394786,7.115879829394786,7.275879829394786,7.435879829394786,7.595879829394787,7.755879829394786,7.915879829394787,8.075879829394786,8.235879829394786,8.395879829394786,8.555879829394787,8.715879829394787,8.875879829394787,9.035879829394785,9.195879829394787,9.355879829394786,9.515879829394787,9.675879829394786,9.835879829394784,9.995879829394788,10.155879829394785,10.315879829394788,10.475879829394785,10.635879829394785,10.795879829394785,10.955879829394789,11.115879829394785,11.275879829394786,11.435879829394786,11.595879829394782,11.755879829394786,11.915879829394786,12.075879829394786,12.235879829394783,12.395879829394783,12.555879829394787,12.715879829394787,12.875879829394783,13.035879829394784,13.195879829394787,13.355879829394787,13.515879829394784,13.675879829394784,13.835879829394784,13.995879829394788,14.155879829394785,14.315879829394785,14.475879829394785,14.635879829394781,14.795879829394785,14.955879829394789,15.115879829394785,15.275879829394786,15.435879829394782,15.595879829394786,15.755859592394135,15.91514481013052,16.07228115446633,16.225768625401567,16.374107222936225,16.515796947070307,16.649337797803813,16.773342101773352,16.887349612436175,16.991357123099004,17.085364633761827,17.169372144424653,17.24337965508748,17.307387165750306,17.36139467641313,17.405402187075957,17.439429934739437,17.464152227665874,17.48102339399289,17.49154343372048,17.49721234684865,17.49953013337739,17.49999679330671,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5]}],"text":"t from the press at floor 5. Car A starts 219 ms after it and stands at floor 5 at 13.42 s; the doors are open at 15.45 s."},"time_scale":2,"title":"The building and its elevator","units":{}},"controller":{"az":-28,"blurb":"The group dispatcher, the car controller, the bus master, the contactors, the brake module, the supply and the drive. Every 10 ms the dispatcher gives each hall call to the car that will be there first.","children":{"drive":"drive"},"depth":2,"derived":[],"el":12,"facts":[{"k":"car A, estimated arrival","src":"group-control","unit":"s","v":13.204166666666666},{"k":"car B, estimated arrival","src":"group-control","unit":"s","v":42.576169500660924},{"k":"cycle","src":"group-control","unit":"s","v":0.01},{"k":"compute","src":"group-control","unit":"s","v":0.0005},{"k":"stop_time","src":"group-control","unit":"s","v":10},{"k":"close","src":"contactors","unit":"s","v":0.04}],"fade":0.002,"gaps":{"brake_module":"The brake module: its switches; no lower level.","bus_master":"The bus master: the same transceiver as the fixture board.","car_board":"The car controller board; no lower level.","contactors":"The contactors: their coils and contacts; no lower level.","dispatcher":"The dispatcher: its processor and program; the computer tree shows such a processor.","supply":"The 24 V supply; no lower level."},"id":"controller","kept":["collective-up-then-down","governor-trips","scan-disk-example","hall-call-at-five"],"loop":6,"missing":[{"part":"dispatcher","why":"The dispatcher: its processor and program; the computer tree shows such a processor."},{"part":"car_board","why":"The car controller board; no lower level."},{"part":"bus_master","why":"The bus master: the same transceiver as the fixture board."},{"part":"contactors","why":"The contactors: their coils and contacts; no lower level."},{"part":"brake_module","why":"The brake module: its switches; no lower level."},{"part":"supply","why":"The 24 V supply; no lower level."}],"parent":"hoistway","part":"controller","q":"elevator-control/Controller","r":{"above":{"cited":18,"cited_share":0.9473684210526315,"detail":39,"flows":0,"operations":8,"params":19,"parts":0,"scenarios":4,"state":11,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-control/Controller"],"fidelity":{"cited":37,"cited_share":0.9736842105263158,"detail":62,"flows":0,"operations":8,"params":38,"parts":7,"scenarios":5,"state":11,"systems":5},"increase":{"cited":19,"detail":23,"flows":0,"operations":0,"params":19,"parts":7,"scenarios":1,"state":0,"systems":4},"kept":["collective-up-then-down","governor-trips","scan-disk-example","hall-call-at-five"],"level":2,"part":"controller","refined":"elevator-hoistway/ControlCabinet","refines":"elevator-hoistway/Elevator","roll_up":[{"budget":800,"how":"sum","parts":[{"part":"dispatcher","value":12},{"part":"car_board","value":10},{"part":"bus_master","value":3},{"part":"contactors","value":24},{"part":"brake_module","value":8},{"part":"supply","value":20},{"part":"drive","value":400}],"quantity":"power","value":477,"within":true},{"budget":0.1,"how":"sum","parts":[{"part":"dispatcher","value":0.0105},{"part":"car_board","value":0},{"part":"bus_master","value":0},{"part":"contactors","value":0.04},{"part":"brake_module","value":0},{"part":"supply","value":0},{"part":"drive","value":0.005}],"quantity":"answer","value":0.0555,"within":true}],"system":"elevator-control/Controller"},"scale_text":"1.2 m","scene":[{"at":[0,0,0],"color":"#c9ced3","ghost":true,"id":"controller","kind":"box","mat":"paint","size":[0.8,0.3,1.2]},{"at":[0.02,0.275,0.02],"id":"backplate","kind":"box","mat":"steel","part":"controller","size":[0.76,0.01,1.16]},{"at":[0.03,0.215,0.475],"count":[1,1,2],"id":"ducts","kind":"array","mat":"plastic-white","of":{"size":[0.74,0.06,0.04]},"part":"controller","pitch":[0,0,0.31],"size":[0.74,0.06,0.35]},{"at":[0.1,0.12,0.06],"id":"drive","kind":"box","label":"drive","mat":"aluminium","size":[0.5,0.15,0.38]},{"arrive":0.04557087460143542,"at":[0.12,0.1,0.08],"current":0.6,"id":"drive-cover","kind":"box","mat":"plastic-black","part":"drive","size":[0.46,0.02,0.34]},{"arrive":0.04557087460143542,"at":[0.05,0.17,0.53],"count":[3,1,1],"id":"contactors","kind":"array","label":"contactors","mat":"plastic-white","of":{"size":[0.05,0.1,0.11]},"pitch":[0.06,0,0],"radius":0.003,"size":[0.17,0.1,0.11]},{"at":[0.25,0.19,0.53],"id":"brake_module","kind":"box","label":"brake module","mat":"plastic-black","size":[0.08,0.08,0.05]},{"at":[0.36,0.18,0.53],"id":"supply","kind":"box","label":"24 V supply","mat":"steel","size":[0.13,0.09,0.22]},{"at":[0.55,0.255,0.53],"id":"bus_master","kind":"box","label":"bus master","mat":"solder-mask","size":[0.18,0.016,0.14]},{"at":[0.57,0.249,0.56],"count":[3,1,2],"id":"bus_master-chips","kind":"array","mat":"epoxy","of":{"size":[0.025,0.006,0.018]},"part":"bus_master","pitch":[0.045,0,0.04],"size":[0.12,0.006,0.06]},{"at":[0.04,0.255,0.85],"id":"dispatcher","kind":"box","label":"group dispatcher","mat":"solder-mask","size":[0.34,0.016,0.3]},{"arrive":0.005570874601435417,"at":[0.07,0.249,0.88],"count":[3,1,3],"id":"dispatcher-chips","kind":"array","mat":"epoxy","of":{"size":[0.05,0.006,0.05]},"part":"dispatcher","pitch":[0.1,0,0.09],"size":[0.28,0.006,0.24]},{"at":[0.42,0.255,0.85],"id":"car_board","kind":"box","label":"car controller","mat":"solder-mask","size":[0.34,0.016,0.3]},{"at":[0.45,0.249,0.88],"count":[3,1,2],"id":"car_board-chips","kind":"array","mat":"epoxy","of":{"size":[0.05,0.006,0.05]},"part":"car_board","pitch":[0.1,0,0.12],"size":[0.28,0.006,0.24]}],"short":"controller","sim":{"series":[{"labels":["none","car A"],"name":"call allocated","step":true,"t":[0,0.005570874601435417,0.06],"unit":"","v":[0,1,1]},{"labels":["open","closed"],"name":"contactors","step":true,"t":[0,0.04557087460143542,0.06],"unit":"","v":[0,1,1]}],"text":"t from the frame received. The dispatcher cycle comes at 5.57 ms and gives the call to car A; the contactors close 40 ms later."},"time_scale":0.01,"title":"The controller cabinet","units":{"answer":"s","power":"W"}},"drive":{"az":-24,"blurb":"A six-pulse rectifier to a 540 V link, its capacitors, three half-bridges of IGBTs switching at 8 kHz, the gate driver, the current controller and its sensors. It drives the winding current that holds the car before the brake lifts.","children":{},"depth":3,"derived":[],"el":14,"facts":[{"k":"link voltage","src":"rectifier","unit":"V","v":540.2},{"k":"pre-torque","src":"pre-torque","unit":"N m","v":-919.3734374999999},{"k":"pre-torque current","src":"pre-torque","unit":"A","v":11.49216796875},{"k":"PWM ripple","src":"pwm-ripple","unit":"A","v":1.4067708333333335},{"k":"rise to 95 %","src":"current-loop","unit":"s","v":0.0009535711990320794},{"k":"bridge losses","src":"igbt","unit":"W","v":211.87014399999998},{"k":"vce","src":"igbt","unit":"V","v":1.7},{"k":"e_sw","src":"igbt","unit":"J","v":0.005},{"k":"f_sw","src":"igbt","unit":"Hz","v":8000}],"fade":0.0001,"gaps":{"control":"The current controller processor; no lower level.","dc_link":"The link capacitors: their foil and electrolyte; no lower level.","gate_driver":"The gate driver board; no lower level.","heatsink":"The heat sink; no thermal level.","inverter":"An IGBT die as a device: no level yet (the computer tree has a MOS transistor).","rectifier":"The rectifier diodes; no lower level.","sensors":"The current sensors: Hall cores; sensors.yaml has the Hall effect, no level here."},"id":"drive","kept":[],"loop":6,"missing":[{"part":"inverter","why":"An IGBT die as a device: no level yet (the computer tree has a MOS transistor)."},{"part":"dc_link","why":"The link capacitors: their foil and electrolyte; no lower level."},{"part":"rectifier","why":"The rectifier diodes; no lower level."},{"part":"gate_driver","why":"The gate driver board; no lower level."},{"part":"control","why":"The current controller processor; no lower level."},{"part":"sensors","why":"The current sensors: Hall cores; sensors.yaml has the Hall effect, no level here."},{"part":"heatsink","why":"The heat sink; no thermal level."}],"parent":"controller","part":"drive","q":"elevator-drive/Drive","r":{"above":{"cited":2,"cited_share":1,"detail":3,"flows":0,"operations":0,"params":2,"parts":0,"scenarios":0,"state":0,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-control/Controller","elevator-drive/Drive"],"fidelity":{"cited":40,"cited_share":1,"detail":50,"flows":2,"operations":0,"params":40,"parts":6,"scenarios":2,"state":2,"systems":6},"increase":{"cited":38,"detail":47,"flows":2,"operations":0,"params":38,"parts":6,"scenarios":2,"state":2,"systems":5},"kept":[],"level":3,"part":"drive","refined":"elevator-control/Drive","refines":"elevator-control/Controller","roll_up":[{"budget":400,"how":"sum","parts":[{"part":"rectifier","value":76.06067494029185},{"part":"dc_link","value":5},{"part":"inverter","value":211.87014399999998},{"part":"gate_driver","value":5},{"part":"control","value":8},{"part":"sensors","value":2}],"quantity":"power","value":307.93081894029183,"within":true},{"budget":0.005,"how":"max","parts":[{"part":"rectifier","value":0},{"part":"dc_link","value":0},{"part":"inverter","value":0},{"part":"gate_driver","value":0},{"part":"control","value":0.0009535711990320794},{"part":"sensors","value":0}],"quantity":"answer","value":0.0009535711990320794,"within":true}],"system":"elevator-drive/Drive"},"scale_text":"0.5 m","scene":[{"at":[0,0.1,0],"id":"heatsink","kind":"box","label":"heat sink","mat":"aluminium","size":[0.5,0.012,0.38]},{"at":[0.01,0.112,0],"count":[12,1,1],"id":"fins","kind":"array","mat":"aluminium","of":{"size":[0.004,0.038,0.38]},"part":"heatsink","pitch":[0.04,0,0],"size":[0.48,0.038,0.38]},{"at":[0.05,0.094,0.19],"id":"inverter","kind":"box","label":"IGBT bridge","mat":"copper","size":[0.13,0.006,0.08]},{"at":[0.055,0.091,0.195],"color":"#e6e1d3","id":"dbc","kind":"box","mat":"ceramic","part":"inverter","size":[0.12,0.003,0.07]},{"at":[0.065,0.0895,0.205],"count":[3,1,2],"emit":1.5,"id":"dies","kind":"array","mat":"die","of":{"size":[0.014,0.0015,0.014]},"part":"inverter","pitch":[0.038,0,0.035],"pulse":8000,"size":[0.1,0.0015,0.05]},{"at":[0.07,0.07,0.27],"count":[3,1,1],"current":1,"flow_speed":0.002,"id":"phases","kind":"array","mat":"copper","of":{"size":[0.012,0.006,0.11]},"part":"inverter","pitch":[0.038,0,0],"size":[0.09,0.006,0.11]},{"at":[0.062,0.058,0.31],"count":[3,1,1],"id":"sensors","kind":"array","label":"current sensors","mat":"ferrite","of":{"axis":"z","kind":"cylinder","size":[0.028,0.03,0.028]},"pitch":[0.038,0,0],"size":[0.104,0.03,0.028]},{"at":[0.05,0.045,0.3],"field":{"axis":"z","color":"#2dd4bf","freq":0.8,"kind":"loop","lines":4},"id":"sensor-field","kind":"field","part":"sensors","size":[0.13,0.06,0.05]},{"at":[0.22,0.075,0.22],"id":"rectifier","kind":"box","label":"rectifier","mat":"epoxy","size":[0.07,0.025,0.05]},{"at":[0.32,0.03,0.2],"count":[4,1,1],"id":"dc_link","kind":"array","label":"DC link","mat":"aluminium","of":{"axis":"y","kind":"cylinder","size":[0.035,0.065,0.035]},"pitch":[0.043,0,0],"size":[0.165,0.065,0.035]},{"at":[0.18,0.08,0.275],"current":0.5,"id":"busbar","kind":"box","mat":"copper","part":"link-bus","size":[0.31,0.004,0.015]},{"at":[0.04,0.06,0.04],"id":"gate_driver","kind":"box","label":"gate driver","mat":"solder-mask","size":[0.2,0.0016,0.12]},{"at":[0.06,0.0574,0.06],"count":[3,1,2],"id":"gate-chips","kind":"array","mat":"epoxy","of":{"size":[0.02,0.0026,0.03]},"part":"gate_driver","pitch":[0.055,0,0.045],"size":[0.16,0.0026,0.08]},{"at":[0.27,0.06,0.04],"id":"control","kind":"box","label":"current controller","mat":"solder-mask","size":[0.2,0.0016,0.12]},{"at":[0.33,0.0574,0.07],"emit":0.3,"id":"control-chip","kind":"box","mat":"epoxy","part":"control","pulse":50,"size":[0.035,0.0026,0.035]}],"short":"drive","sim":{"series":[{"name":"winding current","t":[0,5e-6,0.00001,0.000015000000000000002,0.00002,0.000025,0.000030000000000000004,0.000035000000000000004,0.00004,0.000045,0.00005,0.000055,0.00006000000000000001,0.00006500000000000001,0.00007000000000000001,0.00007500000000000001,0.00008,0.000085,0.00009,0.000095,0.0001,0.000105,0.00011,0.000115,0.00012000000000000002,0.000125,0.00013000000000000002,0.000135,0.00014000000000000001,0.000145,0.00015000000000000001,0.000155,0.00016,0.00016500000000000003,0.00017,0.00017500000000000003,0.00018,0.00018500000000000002,0.00019,0.00019500000000000002,0.0002,0.00020500000000000002,0.00021,0.00021500000000000002,0.00022,0.00022500000000000002,0.00023,0.00023500000000000002,0.00024000000000000003,0.00024500000000000005,0.00025,0.000255,0.00026000000000000003,0.00026500000000000004,0.00027,0.000275,0.00028000000000000003,0.00028500000000000004,0.00029,0.000295,0.00030000000000000003,0.00030500000000000004,0.00031,0.000315,0.00032,0.00032500000000000004,0.00033000000000000005,0.000335,0.00034,0.00034500000000000004,0.00035000000000000005,0.000355,0.00036,0.00036500000000000004,0.00037000000000000005,0.000375,0.00038,0.00038500000000000003,0.00039000000000000005,0.000395,0.0004,0.00040500000000000003,0.00041000000000000005,0.00041500000000000006,0.00042,0.00042500000000000003,0.00043000000000000004,0.00043500000000000006,0.00044,0.00044500000000000003,0.00045000000000000004,0.00045500000000000006,0.00046,0.000465,0.00047000000000000004,0.00047500000000000005,0.00048000000000000007,0.000485,0.0004900000000000001,0.000495,0.0005,0.000505,0.00051,0.000515,0.0005200000000000001,0.0005250000000000001,0.0005300000000000001,0.000535,0.00054,0.000545,0.00055,0.000555,0.0005600000000000001,0.0005650000000000001,0.0005700000000000001,0.0005750000000000001,0.00058,0.000585,0.00059,0.000595,0.0006000000000000001,0.0006050000000000001,0.0006100000000000001,0.0006150000000000001,0.00062,0.000625,0.00063,0.000635,0.00064,0.0006450000000000001,0.0006500000000000001,0.0006550000000000001,0.0006600000000000001,0.000665,0.00067,0.000675,0.00068,0.0006850000000000001,0.0006900000000000001,0.0006950000000000001,0.0007000000000000001,0.000705,0.00071,0.000715,0.00072,0.0007250000000000001,0.0007300000000000001,0.0007350000000000001,0.0007400000000000001,0.0007450000000000001,0.00075,0.000755,0.00076,0.0007650000000000001,0.0007700000000000001,0.0007750000000000001,0.0007800000000000001,0.0007850000000000001,0.00079,0.000795,0.0008,0.000805,0.0008100000000000001,0.0008150000000000001,0.0008200000000000001,0.0008250000000000001,0.0008300000000000001,0.000835,0.00084,0.000845,0.0008500000000000001,0.0008550000000000001,0.0008600000000000001,0.0008650000000000001,0.0008700000000000001,0.000875,0.00088,0.000885,0.0008900000000000001,0.0008950000000000001,0.0009000000000000001,0.0009050000000000001,0.0009100000000000001,0.0009150000000000001,0.00092,0.000925,0.00093,0.0009350000000000001,0.0009400000000000001,0.0009450000000000001,0.0009500000000000001,0.0009550000000000001,0.0009600000000000001,0.000965,0.00097,0.0009750000000000001,0.0009800000000000002,0.000985,0.00099,0.000995,0.001,0.001005,0.00101,0.001015,0.00102,0.001025,0.00103,0.0010350000000000001,0.0010400000000000001,0.0010450000000000001,0.0010500000000000002,0.0010550000000000002,0.0010600000000000002,0.0010650000000000002,0.00107,0.001075,0.00108,0.001085,0.00109,0.001095,0.0011,0.001105,0.00111,0.001115,0.0011200000000000001,0.0011250000000000001,0.0011300000000000001,0.0011350000000000002,0.0011400000000000002,0.0011450000000000002,0.0011500000000000002,0.001155,0.00116,0.001165,0.00117,0.001175,0.00118,0.001185,0.00119,0.001195,0.0012000000000000001,0.0012050000000000001,0.0012100000000000001,0.0012150000000000002,0.0012200000000000002,0.0012250000000000002,0.0012300000000000002,0.0012350000000000002,0.00124,0.001245,0.00125,0.001255,0.00126,0.001265,0.00127,0.001275,0.00128,0.0012850000000000001,0.0012900000000000001,0.0012950000000000001,0.0013000000000000002,0.0013050000000000002,0.0013100000000000002,0.0013150000000000002,0.0013200000000000002,0.001325,0.00133,0.001335,0.00134,0.001345,0.00135,0.001355,0.00136,0.0013650000000000001,0.0013700000000000001,0.0013750000000000001,0.0013800000000000002,0.0013850000000000002,0.0013900000000000002,0.0013950000000000002,0.0014000000000000002,0.0014050000000000002,0.00141,0.001415,0.00142,0.001425,0.00143,0.001435,0.00144,0.001445,0.0014500000000000001,0.0014550000000000001,0.0014600000000000001,0.0014650000000000002,0.0014700000000000002,0.0014750000000000002,0.0014800000000000002,0.0014850000000000002,0.0014900000000000002,0.001495,0.0015,0.001505,0.00151,0.001515,0.00152,0.001525,0.0015300000000000001,0.0015350000000000001,0.0015400000000000001,0.0015450000000000001,0.0015500000000000002,0.0015550000000000002,0.0015600000000000002,0.0015650000000000002,0.0015700000000000002,0.0015750000000000002,0.00158,0.001585,0.00159,0.001595,0.0016,0.001605,0.00161,0.0016150000000000001,0.0016200000000000001,0.0016250000000000001,0.0016300000000000002,0.0016350000000000002,0.0016400000000000002,0.0016450000000000002,0.0016500000000000002,0.0016550000000000002,0.0016600000000000002,0.001665,0.00167,0.001675,0.00168,0.001685,0.00169,0.0016950000000000001,0.0017000000000000001,0.0017050000000000001,0.0017100000000000001,0.0017150000000000002,0.0017200000000000002,0.0017250000000000002,0.0017300000000000002,0.0017350000000000002,0.0017400000000000002,0.0017450000000000002,0.00175,0.001755,0.00176,0.001765,0.00177,0.001775,0.0017800000000000001,0.0017850000000000001,0.0017900000000000001,0.0017950000000000002,0.0018000000000000002,0.0018050000000000002,0.0018100000000000002,0.0018150000000000002,0.0018200000000000002,0.0018250000000000002,0.0018300000000000002,0.001835,0.00184,0.001845,0.00185,0.001855,0.00186,0.0018650000000000001,0.0018700000000000001,0.0018750000000000001,0.0018800000000000002,0.0018850000000000002,0.0018900000000000002,0.0018950000000000002,0.0019000000000000002,0.0019050000000000002,0.0019100000000000002,0.0019150000000000003,0.0019200000000000003,0.001925,0.00193,0.001935,0.00194,0.0019450000000000001,0.0019500000000000001,0.001955,0.0019600000000000004,0.001965,0.00197,0.001975,0.00198,0.0019850000000000002,0.00199,0.0019950000000000002,0.002],"unit":"A","v":[0.7033854166666668,0.7699519073948241,0.833726955104344,0.8947540650952628,0.9530760646272196,1.0087351134868774,1.0617727143906448,1.1122297232252794,1.1601463591288672,1.205562214414716,1.2485162643405587,1.2890468767255117,1.327191821417152,1.475529946277712,1.7340978530250248,1.9903899062638195,2.2444415757096063,2.49628777827398,2.7459628866802093,2.9935007379445326,3.2389346417252853,3.482297388541895,3.7236212578657844,3.9629380260851734,4.200278974345753,4.435674896269153,4.4440727722177975,4.450585776774644,4.4552432861063895,4.4580742185452165,4.4591070417242555,4.45836977960184,4.455890019376285,4.45169491829288,4.445811210344831,4.438265212869731,4.4290828330432355,4.418289574271537,4.518452209150874,4.729595452328972,4.939201966603241,5.147295702257317,5.35390023630399,5.559038778302731,5.762734176086528,5.965008921399492,6.165885155446572,6.365384674356807,6.563528934561398,6.760339058087994,6.95583583777244,6.924956409055985,6.89280425503585,6.859399211437076,6.824760804840245,6.78890825749955,6.751860492085814,6.713636136355547,6.674253527747274,6.63373071790619,6.592085477138345,6.549335298795347,6.505497403590791,6.573130410516033,6.752251007689778,6.9303339564757795,7.10739542886972,7.283451344822898,7.458517376170406,7.632608950498083,7.80574125494918,7.977929239971736,8.14918762300752,8.319530892123478,8.488973309586616,8.657528915383123,8.600128197349354,8.541868094582133,8.4827620007959,8.422823100960889,8.362064374556452,8.300498598773682,8.238138351668132,8.174996015263375,8.111083778606217,8.04641364077429,7.980997413836762,7.9148467257688955,7.9605146899878925,8.118012574843956,8.274809806400727,8.43091730450568,8.586345818817886,8.741105931460439,8.895208059631537,9.048662458174872,9.201479222109988,9.353668289123137,9.5052394420194,9.656202311136509,9.80656637672112,9.731257637934654,9.655368615156068,9.578908352248702,9.501885752125142,9.424309578943983,9.346188460272323,9.267530889214605,9.188345226508206,9.108639702586443,9.028422419609385,8.947701353463016,8.866484355727247,8.897320822279928,9.040218361870654,9.182642797998193,9.324601504091975,9.466101738664797,9.607150647103808,9.747755263433605,9.887922512051853,10.02765920943784,10.16697206583441,10.30586768690368,10.444352575356964,10.58243313255929,10.495032326775549,10.407239694725407,10.31906134311395,10.230503283471817,10.141571433638527,10.052271619222667,9.962609575039338,9.87259094652518,9.782221291131378,9.691506079694918,9.600450697788503,9.509060447049409,9.529882213154304,9.662921133773683,9.795640599839569,9.928045590126775,10.060141005814735,10.191931671696839,10.323422337370928,10.454617678411235,10.58552229752207,10.716140725673503,10.84647742321936,10.976536780997801,11.10632312141473,11.010757366177009,10.914927037342347,10.818836258352865,10.72248908838586,10.625889523355385,10.529041496898245,10.431948881344566,10.334615488673299,10.237045071452801,10.139241323766765,10.04120788212571,9.942948326364288,9.957007847191237,10.083389913725602,10.209556274352723,10.33551029090021,10.461255272800791,10.58679447790891,10.712131113304578,10.837268336084694,10.962209254142067,11.086956926932253,11.211514366228474,11.335884536864752,11.460070357467464,11.358991367842183,11.25773372968259,11.15630022726837,11.054693601485544,10.952916550502783,10.850971730437164,10.748861756009545,10.646589201189732,10.544156599831624,10.441566446298385,10.338821196077955,10.235923266388907,10.245416703443555,10.367303849701765,10.489045344448952,10.610643457698378,10.73210042408462,10.853418443414938,10.974599681212089,11.09564626924863,11.21656030607295,11.33734385752705,11.457998957256311,11.578527607211262,11.698931778141562,11.594130076748927,11.489207746165853,11.384166666426808,11.279008688265499,11.173735633571493,11.068349295839793,10.96285144061334,10.857243805918689,10.751528102694824,10.645706015215355,10.539779201504071,10.433749293744086,10.440159565347221,10.559011598017097,10.677765282139474,10.796422150499748,10.914983711994466,11.033451452003698,11.151826832757488,11.270111293696694,11.388306251828139,11.506413102074264,11.624433217617314,11.742367950238156,11.860218630649834,11.752903235492608,11.645506387657113,11.538029356602625,11.430473392003579,11.322839724057955,11.215129563790796,11.107344103353032,10.99948451631564,10.891551957959225,10.783547565559049,10.675472458665691,10.56732773938127,10.571656159298033,10.688458786432744,10.805195005490212,10.921865851456033,11.038472343185319,11.155015483654063,11.271496260206666,11.387915644799508,11.504274594240819,11.620574050426733,11.73681494057371,11.852998177447338,11.969124659587516,11.860111938196864,11.75104421735897,11.641922354253229,11.532747192699704,11.423519563367307,11.314240283978801,11.20491015951252,11.095529982401045,10.986100532726688,10.876622578414004,10.767096875419266,10.657524167916973,10.660446855150182,10.775865658277876,10.891239620552941,11.006569440830704,11.12185580707462,11.237099396526101,11.352300875871572,11.467460901407007,11.58258011919984,11.6976591652484,11.812698665638827,11.927699236699558,12.042661485153404,11.93250267493395,11.822306727332863,11.71207422114503,11.601805726144672,11.491501803225958,11.381163004541367,11.270789873637982,11.160382945591536,11.049942747138518,10.939469796806073,10.828964605040005,10.718427674330686,10.720401166003724,10.834885567008673,10.949339690039219,11.063764006984751,11.178158982380166,11.292525073520455,11.406862730573582,11.521172396691512,11.635454508119604,11.74970949430422,11.863937777998684,11.978139775367639,12.092315896089683,11.98138321012515,11.870425447815617,11.759442999981843,11.64843625135358,11.537405580664444,11.42635136074543,11.31527395861685,11.20417373557893,11.093051047300936,10.981906243908956,10.870739670072279,10.75955166508843,10.760884229633591,10.874737692511628,10.988570710735267,11.102383602939298,11.216176682792494,11.329950259075039,11.443704635754687,11.5574401120618,11.67115698256315,11.784855537234632,11.898536061532782,12.012198836465233,12.125844138660048,12.014388907100658,11.902916743193016,11.79142791083178,11.67992266979874,11.568401275826936,11.456863980663732,11.345311032132969,11.23374267419608,11.1221591470123,11.01056068699794,10.898947526884692,10.787319895777086,10.788219685875655,10.901647119199263,11.015060747639913,11.128460786349962,11.241847447128588,11.355220938474007,11.468581465634964,11.581929230661329,11.695264432454001,11.808587266813948,11.921897926490526,12.035196601229071,12.14848347781766,12.036675406799935,11.92485590252042,11.813025143169199,11.701183304159239,11.589330558169626,11.477467075188239,11.365593022553618,11.253708564996325,11.141813864679529,11.029909081239065,10.917994371822811,10.806069891129436,10.806677458113288,10.919817222688579,11.032947665766418,11.146068932624562,11.259181166276552,11.372284507507059,11.485379094906566,11.598465064905609,11.711542551808408,11.824611687826021,11.93767260310898,12.05072542577937,12.163770281962472,12.05172396248456,11.93966992290348,11.827608283538883,11.715539162835178,11.603462677390818,11.491378941987021,11.379288069616129,11.26719017150945,11.155085357164747,11.042973734373238,10.930855409246155,10.818730486240998,10.819140734853924,10.932086256311793,11.045025483597174,11.157958514806227,11.27088544650628,11.3838063737596,11.49672139014693,11.609630587790518,11.72253405737685,11.835431888179068,11.948324168078932,12.061210983588598,12.174092419871856]}],"text":"t from the contactors closed. The current loop drives the winding to 11.5 A in 0.95 ms; the 8 kHz switching rides 1.41 A of ripple on it."},"time_scale":0.0003333333333333333,"title":"The drive","units":{"answer":"s","power":"W"}},"electrons":{"az":-30,"blurb":"Where dome and pad touch: one a-spot of 20 um. The current crowds through it, carried by conduction electrons that drift at 0.24 mm/s while each moves at 1.39e6 m/s in random directions. The signal is the field, not the electrons.","children":{},"depth":5,"derived":[],"el":18,"facts":[{"k":"contact resistance","src":"holm","unit":"ohm","v":0.0007949999999999999},{"k":"current","src":"rc","unit":"A","v":0.000702127659574468},{"k":"current density","src":"holm","unit":"A/m2","v":2234941.754056402},{"k":"drift velocity","src":"ashcroft-mermin","unit":"m/s","v":0.0002380445262599708},{"k":"electrons per second","src":"si-2019","unit":"1/s","v":4382336158663940},{"k":"signal to the pin","src":"board-trace","unit":"s","v":3.0303030303030305e-10},{"k":"rho","src":"ashcroft-mermin","unit":"ohm m","v":1.59e-8},{"k":"n_e","src":"ashcroft-mermin","unit":"1/m3","v":5.86e+28},{"k":"v_fermi","src":"ashcroft-mermin","unit":"m/s","v":1390000},{"k":"a_spot","src":"holm","unit":"m","v":0.00001}],"fade":0.00005,"gaps":{"dome":"The dome: its silver as a lattice; no lower level.","spot":"The a-spot at the scale of atoms: no lower level."},"id":"electrons","kept":[],"loop":6,"missing":[{"part":"dome","why":"The dome: its silver as a lattice; no lower level."},{"part":"spot","why":"The a-spot at the scale of atoms: no lower level."}],"parent":"input","part":"contact","q":"elevator-contact/ContactSpot","r":{"above":{"cited":8,"cited_share":1,"detail":9,"flows":0,"operations":0,"params":8,"parts":0,"scenarios":0,"state":0,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-fixture/Fixture","elevator-board/Board","elevator-input/InputStage","elevator-contact/ContactSpot"],"fidelity":{"cited":20,"cited_share":1,"detail":23,"flows":1,"operations":0,"params":20,"parts":0,"scenarios":1,"state":1,"systems":1},"increase":{"cited":12,"detail":14,"flows":1,"operations":0,"params":12,"parts":0,"scenarios":1,"state":1,"systems":0},"kept":[],"level":5,"part":"contact","refined":"elevator-input/Contact","refines":"elevator-input/InputStage","roll_up":[{"budget":0.1,"how":"own","parts":[],"quantity":"r_contact","value":0.0007949999999999999,"within":true},{"budget":4.9298325033952016e-8,"how":"own","parts":[],"quantity":"power","value":3.919216840199185e-10,"within":true}],"system":"elevator-contact/ContactSpot"},"scale_text":"60 um","scene":[{"at":[0,0.000035000000000000004,0],"id":"pad","kind":"box","mat":"silver","size":[0.00006000000000000001,0.000025,0.00002]},{"at":[0,0,0],"ghost":true,"id":"pad-front","kind":"box","mat":"silver","part":"pad","size":[0.00006000000000000001,0.000035000000000000004,0.00002]},{"at":[0,0.000035000000000000004,0.000024],"id":"dome","kind":"box","label":"dome (silver), cut open","mat":"silver","size":[0.00006000000000000001,0.000025,0.000016000000000000003]},{"at":[0,0,0.000024],"ghost":true,"id":"dome-front","kind":"box","mat":"silver","part":"dome-cut","size":[0.00006000000000000001,0.000035000000000000004,0.000016000000000000003]},{"at":[0,0.000035000000000000004,0.00002],"id":"film","kind":"box","mat":"steel-dark","part":"pad","size":[0.00006000000000000001,0.000025,3.0000000000000004e-7]},{"at":[0.00002,0.00002,0.0000203],"axis":"z","current":1.5,"flow_speed":0.3,"id":"spot","kind":"cylinder","label":"a-spot","mat":"silver","size":[0.00002,0.00002,3.7e-6]},{"at":[0.000021000000000000002,0.000021000000000000002,2.0000000000000003e-6],"flow":{"axis":"z","color":"#8fe3ff","count":2400,"glow":3,"jitter":6.000000000000001e-7,"sign":1,"size":5.000000000000001e-7,"speed":0.0002380445262599708,"thermal":1390000},"id":"electrons","kind":"particles","part":"spot","size":[0.000018,0.000018,0.000036]},{"at":[2.0000000000000003e-6,2.0000000000000003e-6,1.0000000000000002e-6],"flow":{"axis":"z","color":"#5fb8e8","count":1500,"glow":2,"jitter":8.000000000000001e-7,"sign":1,"size":4.0000000000000003e-7,"speed":0.00002644939180666342,"thermal":1390000},"id":"sea-pad","kind":"particles","part":"pad","size":[0.000056,0.000032000000000000005,0.000018]},{"at":[2.0000000000000003e-6,2.0000000000000003e-6,0.000025],"flow":{"axis":"z","color":"#5fb8e8","count":1200,"glow":2,"jitter":8.000000000000001e-7,"sign":1,"size":4.0000000000000003e-7,"speed":0.00002644939180666342,"thermal":1390000},"id":"sea-dome","kind":"particles","part":"dome-cut","size":[0.000056,0.000032000000000000005,0.000014]},{"at":[0.00002,0.00002,0.000015000000000000002],"field":{"axis":"z","color":"#ffd166","freq":0.7,"kind":"line","lines":4},"id":"field","kind":"field","part":"spot","size":[0.00002,0.00002,0.000014]}],"short":"electrons","sim":{"series":[{"name":"contact current","step":true,"t":[0,0,0.000192,0.00048,0.000672,0.00096,0.00112,0.00136,0.00144,0.0016,0.0024],"unit":"A","v":[0.000702127659574468,0,0.000702127659574468,0,0.000702127659574468,0,0.000702127659574468,0,0.000702127659574468,0,0.000702127659574468]}],"text":"t from the first touch. The current flows while the contact is closed; in the 1.6 ms of bounce an electron drifts 380.9 nm."},"time_scale":0.00039999999999999996,"title":"Electrons in the contact","units":{"power":"W","r_contact":"ohm"}},"fixture":{"az":-28,"blurb":"The stainless faceplate, the up and down buttons with their lamp rings, the board behind (drawn beside it) and the twisted pair of the hall bus running up the shaft.","children":{"board":"board"},"depth":2,"derived":[],"el":10,"facts":[{"k":"pair delay to the machine room","src":"cat5e-limits","unit":"s","v":1.2539856458508605e-7},{"k":"lamp lit after the press","src":"response-limit","unit":"s","v":0.017137125398564584},{"k":"current","src":"fixture","unit":"A","v":0.01},{"k":"supply","src":"fixture","unit":"V","v":24},{"k":"bit_rate","src":"fixture","unit":"bit/s","v":125000}],"fade":0.0004,"gaps":{"bus":"The hall bus pair: data-transmission.yaml has the twisted pair, no level here.","button":"The button: its cap and plunger; no lower level.","faceplate":"The faceplate: its steel; no lower level.","lamp":"The lamp ring: its LEDs; no level for light emission."},"id":"fixture","kept":["press-to-lamp"],"loop":6,"missing":[{"part":"faceplate","why":"The faceplate: its steel; no lower level."},{"part":"button","why":"The button: its cap and plunger; no lower level."},{"part":"lamp","why":"The lamp ring: its LEDs; no level for light emission."},{"part":"bus","why":"The hall bus pair: data-transmission.yaml has the twisted pair, no level here."}],"parent":"hoistway","part":"hall5","q":"elevator-fixture/Fixture","r":{"above":{"cited":3,"cited_share":1,"detail":11,"flows":0,"operations":4,"params":3,"parts":0,"scenarios":1,"state":3,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-fixture/Fixture"],"fidelity":{"cited":24,"cited_share":0.8888888888888888,"detail":42,"flows":0,"operations":6,"params":27,"parts":5,"scenarios":5,"state":3,"systems":6},"increase":{"cited":21,"detail":31,"flows":0,"operations":2,"params":24,"parts":5,"scenarios":4,"state":0,"systems":5},"kept":["press-to-lamp"],"level":2,"part":"hall5","refined":"elevator-hoistway/HallFixture","refines":"elevator-hoistway/Elevator","roll_up":[{"budget":1.5,"how":"sum","parts":[{"part":"faceplate","value":0},{"part":"button","value":0},{"part":"lamp","value":0.24},{"part":"board","value":0.6}],"quantity":"power","value":0.84,"within":true},{"budget":0.05,"how":"sum","parts":[{"part":"faceplate","value":0},{"part":"button","value":0},{"part":"lamp","value":0},{"part":"board","value":0.04}],"quantity":"answer","value":0.04,"within":true}],"system":"elevator-fixture/Fixture"},"scale_text":"0.3 m","scene":[{"at":[0,0,0],"id":"hall5","kind":"box","mat":"steel-dark","size":[0.1,0.02,0.3]},{"at":[-0.14,0.02,-0.12],"color":"#d8d2c4","id":"wall","kind":"box","mat":"paint","part":"hall5","size":[0.5,0.06,0.6]},{"at":[0,-0.003,0],"id":"faceplate","kind":"box","label":"faceplate","mat":"steel","radius":0.002,"size":[0.1,0.003,0.3]},{"at":[0.035,-0.009,0.095],"axis":"y","id":"button","kind":"cylinder","label":"button","mat":"steel","size":[0.03,0.006,0.03]},{"at":[0.035,-0.009,0.175],"axis":"y","id":"button-up","kind":"cylinder","mat":"steel","part":"button","size":[0.03,0.006,0.03]},{"arrive":0.006837125398564584,"at":[0.031,-0.005,0.091],"axis":"y","emit":0.1,"id":"lamp","kind":"cylinder","label":"lamp ring","mat":"light","size":[0.038,0.002,0.038]},{"at":[0.031,-0.005,0.171],"axis":"y","id":"lamp-up","kind":"cylinder","mat":"plastic-white","part":"button","size":[0.038,0.002,0.038]},{"at":[0.16,-0.002,0.11],"id":"board","kind":"box","label":"board","mat":"solder-mask","size":[0.06,0.0016,0.08]},{"at":[0.17,-0.0035,0.125],"count":[2,1,2],"id":"board-chips","kind":"array","mat":"epoxy","of":{"size":[0.008,0.0015,0.008]},"part":"board","pitch":[0.022,0,0.03],"size":[0.04,0.0015,0.05]},{"at":[0.1,-0.003,0.14],"id":"ribbon","kind":"tube","mat":"plastic-white","part":"ribbon","path":[[0.1,-0.001,0.145],[0.13,-0.001,0.145],[0.16,-0.001,0.145]],"radius":0.002,"size":[0.06,0.006,0.01]},{"at":[0.04,0.003,0.3],"current":0.5,"id":"bus","kind":"tube","label":"hall bus pair","mat":"copper","path":[[0.05,0.009,0.3],[0.04905936874913795,0.011576870748950764,0.306],[0.04667986857160096,0.01294179891995384,0.312],[0.043980615581600574,0.012452837466595496,0.318],[0.04223111063732537,0.01033995260062362,0.324],[0.042254173250836816,0.00759686708924152,0.32999999999999996],[0.0440389567146372,0.005513696910345648,0.33599999999999997],[0.0467460494776903,0.005070189549502669,0.34199999999999997],[0.049102263514041,0.006474933448510713,0.348],[0.04999943454553366,0.009067255601937399,0.354],[0.049015609017373216,0.011627946394875155,0.36],[0.04661349544815146,0.012952672935508,0.366],[0.04392284538353326,0.012418395632353125,0.372],[0.04220911359147555,0.010276393449397408,0.378],[0.042278294911580985,0.0075340834829922924,0.384],[0.04409785228801603,0.005481216960113319,0.39],[0.046812019455275,0.00508328908339473,0.396],[0.049144281184564154,0.0065274515510518605,0.402],[0.049997738342004015,0.009134492188884546,0.408],[0.04897099669081468,0.011678279048786403,0.414],[0.04654694887283133,0.01296242942277948,0.42],[0.043865662453643525,0.012382987324571736,0.426],[0.04218818833245128,0.010212473426982815,0.432],[0.04230346879970748,0.007471714331263975,0.438],[0.04415728565035454,0.0054497318656739875,0.444],[0.046877759852845834,0.0050974959781273695,0.44999999999999996],[0.049185409881167694,0.006580668710374863,0.45599999999999996],[0.04999491186897401,0.009201690751227244,0.46199999999999997],[0.048925544382581995,0.011727854480272531,0.46799999999999997],[0.04648024766016972,0.012971065623343627,0.474],[0.04380908295910293,0.012346622554144223,0.48],[0.042168340776393136,0.010148210605310914,0.486],[0.04232968779787255,0.007409777267514268,0.492],[0.044217239998222656,0.005419250528721278,0.498],[0.046943252083802074,0.005112806217024543,0.504],[0.049225637975649016,0.006634569880539502,0.51],[0.04999095592556452,0.009268832290101899,0.516],[0.0488792649432805,0.011776658673008967,0.522],[0.046413410668415894,0.01297857909551135,0.528],[0.04375312289647541,0.012309311602381523,0.534],[0.042149576534745735,0.010083623153231476,0.54]],"radius":0.0018,"size":[0.012,0.012,0.25]},{"at":[0.04,0.003,0.3],"color":"#e8e8e8","id":"bus-2","kind":"tube","mat":"paint","part":"bus","path":[[0.041999999999999996,0.009,0.3],[0.042940631250862046,0.006423129251049235,0.306],[0.04532013142839904,0.005058201080046159,0.312],[0.048019384418399425,0.005547162533404503,0.318],[0.04976888936267463,0.007660047399376379,0.324],[0.04974582674916318,0.010403132910758478,0.32999999999999996],[0.0479610432853628,0.01248630308965435,0.33599999999999997],[0.0452539505223097,0.01292981045049733,0.34199999999999997],[0.042897736485959,0.011525066551489285,0.348],[0.042000565454466336,0.0089327443980626,0.354],[0.04298439098262678,0.006372053605124843,0.36],[0.04538650455184854,0.0050473270644919984,0.366],[0.048077154616466736,0.0055816043676468734,0.372],[0.04979088640852445,0.0077236065506025905,0.378],[0.04972170508841901,0.010465916517007706,0.384],[0.04790214771198397,0.01251878303988668,0.39],[0.045187980544725,0.012916710916605269,0.396],[0.042855718815435845,0.011472548448948138,0.402],[0.04200226165799598,0.008865507811115452,0.408],[0.04302900330918532,0.006321720951213595,0.414],[0.045453051127168666,0.005037570577220518,0.42],[0.04813433754635647,0.005617012675428262,0.426],[0.049811811667548715,0.0077875265730171835,0.432],[0.04969653120029252,0.010528285668736023,0.438],[0.04784271434964546,0.012550268134326012,0.444],[0.045122240147154165,0.012902504021872629,0.44999999999999996],[0.042814590118832305,0.011419331289625136,0.45599999999999996],[0.04200508813102599,0.008798309248772755,0.46199999999999997],[0.043074455617418,0.0062721455197274675,0.46799999999999997],[0.04551975233983028,0.005028934376656372,0.474],[0.04819091704089707,0.005653377445855775,0.48],[0.04983165922360686,0.007851789394689085,0.486],[0.04967031220212745,0.010590222732485732,0.492],[0.04778276000177734,0.01258074947127872,0.498],[0.045056747916197924,0.012887193782975455,0.504],[0.04277436202435098,0.011365430119460496,0.51],[0.04200904407443548,0.0087311677098981,0.516],[0.0431207350567195,0.006223341326991032,0.522],[0.045586589331584104,0.0050214209044886484,0.528],[0.048246877103524585,0.0056906883976184765,0.534],[0.049850423465254264,0.007916376846768523,0.54]],"radius":0.0018,"size":[0.012,0.012,0.25]}],"short":"fixture","sim":{"series":[{"name":"lamp current","step":true,"t":[0,0.006837125398564584,0.012],"unit":"A","v":[0,0.01,0.01]}],"text":"t from the debounced press. The call frame is on the pair from 125 us; the acknowledgement lights the ring at 6.84 ms."},"time_scale":0.002,"title":"The hall fixture at floor 5","units":{"answer":"s","power":"W"}},"hoistway":{"az":-34,"blurb":"The car and its counterweight on six ropes over the traction sheave; the machine, its brake and the controller in the machine room; the door operator; a hall fixture at each landing. Power and the shares of the answer time roll up into the building.","children":{"controller":"controller","hall5":"fixture","machine":"machine"},"depth":1,"derived":[],"el":14,"facts":[{"k":"ride to floor 5","src":"wp-jerk","unit":"s","v":13.204166666666666},{"k":"door opening","src":"door-practice","unit":"s","v":2.025},{"k":"motor peak power","src":"gearless-machine","unit":"W","v":17617.204301075268},{"k":"stop error","src":"gearless-machine","unit":"m","v":0.0003834951969714103},{"k":"mass","src":"lift-planning","unit":"kg","v":1200},{"k":"speed","src":"wp-elevator","unit":"m/s","v":1.6},{"k":"accel","src":"wp-jerk","unit":"m/s2","v":1},{"k":"jerk","src":"wp-jerk","unit":"m/s3","v":1.5},{"k":"count","src":"wp-elevator","unit":"","v":6},{"k":"diameter","src":"gearless-machine","unit":"m","v":0.01},{"k":"breaking","src":"gearless-machine","unit":"N","v":50000}],"fade":0.3,"gaps":{"buffers":"The buffers in the pit; no lower level.","car":"The car: its frame, sling, cabin and load weighing; no lower level.","counterweight":"The counterweight: its filler weights; no lower level.","door":"The door operator: its motor, belt and the door linkage; no lower level.","fixtures":"The hall fixtures at the other floors: the same as the one at floor 5.","governor":"The overspeed governor and its rope: modelled at level 0 only.","landing":"The landing doors and their locks; no lower level.","rails":"The guide rails and their brackets; no lower level.","ropes":"The ropes: their strands and wires; no lower level.","trail":"The path of the car: frames that light as its floor passes them, the renderer moving no solid yet."},"id":"hoistway","kept":["hall-call-at-five"],"loop":8,"missing":[{"part":"car","why":"The car: its frame, sling, cabin and load weighing; no lower level."},{"part":"counterweight","why":"The counterweight: its filler weights; no lower level."},{"part":"ropes","why":"The ropes: their strands and wires; no lower level."},{"part":"rails","why":"The guide rails and their brackets; no lower level."},{"part":"governor","why":"The overspeed governor and its rope: modelled at level 0 only."},{"part":"door","why":"The door operator: its motor, belt and the door linkage; no lower level."},{"part":"fixtures","why":"The hall fixtures at the other floors: the same as the one at floor 5."},{"part":"landing","why":"The landing doors and their locks; no lower level."},{"part":"trail","why":"The path of the car: frames that light as its floor passes them, the renderer moving no solid yet."},{"part":"buffers","why":"The buffers in the pit; no lower level."}],"parent":"building","part":"shaft-a","q":"elevator-hoistway/Elevator","r":{"above":{"cited":18,"cited_share":0.9473684210526315,"detail":39,"flows":0,"operations":8,"params":19,"parts":0,"scenarios":1,"state":11,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator"],"fidelity":{"cited":87,"cited_share":0.9775280898876404,"detail":150,"flows":0,"operations":25,"params":89,"parts":7,"scenarios":11,"state":28,"systems":8},"increase":{"cited":69,"detail":111,"flows":0,"operations":17,"params":70,"parts":7,"scenarios":10,"state":17,"systems":7},"kept":["hall-call-at-five"],"level":1,"refined":"elevator-building/Elevator","refines":"elevator-building/Elevator","roll_up":[{"budget":22200,"how":"sum","parts":[{"part":"car","value":250},{"part":"counterweight","value":0},{"part":"ropes","value":0},{"part":"machine","value":18676.315},{"part":"controller","value":800},{"part":"door","value":150},{"part":"hall5","value":1.5}],"quantity":"power","value":19877.815,"within":true},{"budget":25,"how":"sum","parts":[{"part":"car","value":13.204166666666666},{"part":"counterweight","value":0},{"part":"ropes","value":0},{"part":"machine","value":0.3},{"part":"controller","value":0.1},{"part":"door","value":2.025},{"part":"hall5","value":0.05}],"quantity":"answer","value":15.679166666666667,"within":true}],"system":"elevator-hoistway/Elevator"},"scale_text":"38 m","scene":[{"at":[0,0,-1.5],"ghost":true,"id":"shaft-a","kind":"box","mat":"concrete","size":[1.8,2.6,37]},{"at":[0,0,35.5],"ghost":true,"id":"room","kind":"box","mat":"glass","part":"shaft-a","size":[1.8,2.6,3]},{"alpha":0.45,"at":[0,0,35.3],"id":"room-floor","kind":"box","mat":"concrete","part":"shaft-a","size":[1.8,2.6,0.2]},{"at":[0,0,-1.7],"id":"pit-floor","kind":"box","mat":"concrete","part":"shaft-a","size":[1.8,2.6,0.2]},{"alpha":0.85,"at":[0.2,1.1,-1.5],"count":[2,1,1],"id":"rails","kind":"array","label":"guide rails","mat":"steel","of":{"size":[0.05,0.1,36.8]},"pitch":[1.35,0,0],"size":[1.4,0.1,36.8]},{"alpha":0.85,"at":[0.4,2.35,-1.5],"count":[2,1,1],"id":"cw-rails","kind":"array","mat":"steel","of":{"size":[0.05,0.1,36.8]},"part":"rails","pitch":[0.95,0,0],"size":[1,0.1,36.8]},{"at":[0.35,0.1,0],"id":"car","kind":"box","label":"car","mat":"steel","radius":0.02,"size":[1.1,2.1,2.4000000000000004],"track":{"move":[[0,0,0],[0,0,0.047303088016198286],[0,0,0.3505129130784849],[0,0,0.9826514392088691],[0,0,1.8608695652173917],[0,0,2.7794202898550724],[0,0,3.6979710144927536],[0,0,4.616521739130435],[0,0,5.535072463768117],[0,0,6.453623188405796],[0,0,7.372173913043478],[0,0,8.290724637681159],[0,0,9.20927536231884],[0,0,10.12782608695652],[0,0,11.046376811594204],[0,0,11.964927536231887],[0,0,12.883478260869566],[0,0,13.802028985507246],[0,0,14.720579710144928],[0,0,15.639130434782608],[0,0,16.51734856079113],[0,0,17.149487086921514],[0,0,17.452696911983804],[0,0,17.5]],"t":[0.21924177329492628,0.7933359761934771,1.3674301790920278,1.9415243819905783,2.515618584889129,3.0897127877876795,3.66380699068623,4.237901193584781,4.811995396483332,5.386089599381882,5.960183802280433,6.534278005178984,7.108372208077534,7.682466410976084,8.256560613874637,8.830654816773189,9.404749019671739,9.978843222570289,10.552937425468839,11.12703162836739,11.70112583126594,12.27522003416449,12.849314237063043,13.423408439961593]}},{"at":[0.45,0.04,0.05],"id":"car-door-l","kind":"box","mat":"steel-dark","part":"car","size":[0.44,0.04,2.1],"track":{"move":[[0,0,0],[0,0,0.047303088016198286],[0,0,0.3505129130784849],[0,0,0.9826514392088691],[0,0,1.8608695652173917],[0,0,2.7794202898550724],[0,0,3.6979710144927536],[0,0,4.616521739130435],[0,0,5.535072463768117],[0,0,6.453623188405796],[0,0,7.372173913043478],[0,0,8.290724637681159],[0,0,9.20927536231884],[0,0,10.12782608695652],[0,0,11.046376811594204],[0,0,11.964927536231887],[0,0,12.883478260869566],[0,0,13.802028985507246],[0,0,14.720579710144928],[0,0,15.639130434782608],[0,0,16.51734856079113],[0,0,17.149487086921514],[0,0,17.452696911983804],[0,0,17.5],[-0.00022749419536451047,0,17.5],[-0.0018199535629160838,0,17.5],[-0.006142343274841783,0,17.5],[-0.01455962850332867,0,17.5],[-0.028415091367359806,0,17.5],[-0.04842788896194625,0,17.5],[-0.07413265261568176,0,17.5],[-0.1042356373797978,0,17.5],[-0.13737187808210732,0,17.5],[-0.1721764095504233,0,17.5],[-0.20739130434782607,0,17.5],[-0.24260869565217388,0,17.5],[-0.2778235904495767,0,17.5],[-0.3126281219178927,0,17.5],[-0.3457643626202022,0,17.5],[-0.3758673473843182,0,17.5],[-0.4015721110380538,0,17.5],[-0.4215849086326402,0,17.5],[-0.43544037149667136,0,17.5],[-0.44385765672515826,0,17.5],[-0.4481800464370839,0,17.5],[-0.4497725058046355,0,17.5],[-0.45,0,17.5]],"t":[0.21924177329492628,0.7933359761934771,1.3674301790920278,1.9415243819905783,2.515618584889129,3.0897127877876795,3.66380699068623,4.237901193584781,4.811995396483332,5.386089599381882,5.960183802280433,6.534278005178984,7.108372208077534,7.682466410976084,8.256560613874637,8.830654816773189,9.404749019671739,9.978843222570289,10.552937425468839,11.12703162836739,11.70112583126594,12.27522003416449,12.849314237063043,13.423408439961593,13.511451918222463,13.599495396483332,13.6875388747442,13.77558235300507,13.86362583126594,13.95166930952681,14.03971278778768,14.12775626604855,14.215799744309418,14.303843222570288,14.391886700831158,14.479930179092028,14.567973657352898,14.656017135613766,14.744060613874636,14.832104092135506,14.920147570396376,15.008191048657245,15.096234526918115,15.184278005178983,15.272321483439853,15.360364961700723,15.448408439961593]}},{"at":[0.9,0.04,0.05],"id":"car-door-r","kind":"box","mat":"steel-dark","part":"car","size":[0.44,0.04,2.1],"track":{"move":[[0,0,0],[0,0,0.047303088016198286],[0,0,0.3505129130784849],[0,0,0.9826514392088691],[0,0,1.8608695652173917],[0,0,2.7794202898550724],[0,0,3.6979710144927536],[0,0,4.616521739130435],[0,0,5.535072463768117],[0,0,6.453623188405796],[0,0,7.372173913043478],[0,0,8.290724637681159],[0,0,9.20927536231884],[0,0,10.12782608695652],[0,0,11.046376811594204],[0,0,11.964927536231887],[0,0,12.883478260869566],[0,0,13.802028985507246],[0,0,14.720579710144928],[0,0,15.639130434782608],[0,0,16.51734856079113],[0,0,17.149487086921514],[0,0,17.452696911983804],[0,0,17.5],[0.00022749419536451047,0,17.5],[0.0018199535629160838,0,17.5],[0.006142343274841783,0,17.5],[0.01455962850332867,0,17.5],[0.028415091367359806,0,17.5],[0.04842788896194625,0,17.5],[0.07413265261568176,0,17.5],[0.1042356373797978,0,17.5],[0.13737187808210732,0,17.5],[0.1721764095504233,0,17.5],[0.20739130434782607,0,17.5],[0.24260869565217388,0,17.5],[0.2778235904495767,0,17.5],[0.3126281219178927,0,17.5],[0.3457643626202022,0,17.5],[0.3758673473843182,0,17.5],[0.4015721110380538,0,17.5],[0.4215849086326402,0,17.5],[0.43544037149667136,0,17.5],[0.44385765672515826,0,17.5],[0.4481800464370839,0,17.5],[0.4497725058046355,0,17.5],[0.45,0,17.5]],"t":[0.21924177329492628,0.7933359761934771,1.3674301790920278,1.9415243819905783,2.515618584889129,3.0897127877876795,3.66380699068623,4.237901193584781,4.811995396483332,5.386089599381882,5.960183802280433,6.534278005178984,7.108372208077534,7.682466410976084,8.256560613874637,8.830654816773189,9.404749019671739,9.978843222570289,10.552937425468839,11.12703162836739,11.70112583126594,12.27522003416449,12.849314237063043,13.423408439961593,13.511451918222463,13.599495396483332,13.6875388747442,13.77558235300507,13.86362583126594,13.95166930952681,14.03971278778768,14.12775626604855,14.215799744309418,14.303843222570288,14.391886700831158,14.479930179092028,14.567973657352898,14.656017135613766,14.744060613874636,14.832104092135506,14.920147570396376,15.008191048657245,15.096234526918115,15.184278005178983,15.272321483439853,15.360364961700723,15.448408439961593]}},{"at":[0.4,0.15,2.4000000000000004],"id":"car-top","kind":"box","mat":"steel-dark","part":"car","size":[1,0.35,0.18],"track":{"move":[[0,0,0],[0,0,0.047303088016198286],[0,0,0.3505129130784849],[0,0,0.9826514392088691],[0,0,1.8608695652173917],[0,0,2.7794202898550724],[0,0,3.6979710144927536],[0,0,4.616521739130435],[0,0,5.535072463768117],[0,0,6.453623188405796],[0,0,7.372173913043478],[0,0,8.290724637681159],[0,0,9.20927536231884],[0,0,10.12782608695652],[0,0,11.046376811594204],[0,0,11.964927536231887],[0,0,12.883478260869566],[0,0,13.802028985507246],[0,0,14.720579710144928],[0,0,15.639130434782608],[0,0,16.51734856079113],[0,0,17.149487086921514],[0,0,17.452696911983804],[0,0,17.5]],"t":[0.21924177329492628,0.7933359761934771,1.3674301790920278,1.9415243819905783,2.515618584889129,3.0897127877876795,3.66380699068623,4.237901193584781,4.811995396483332,5.386089599381882,5.960183802280433,6.534278005178984,7.108372208077534,7.682466410976084,8.256560613874637,8.830654816773189,9.404749019671739,9.978843222570289,10.552937425468839,11.12703162836739,11.70112583126594,12.27522003416449,12.849314237063043,13.423408439961593]}},{"alpha":0.3,"arrive_list":[1.5392417732949264,1.9592417732949263,2.299241773294926,2.619241773294926,2.9192417732949263,3.239241773294926,3.559241773294926,3.8592417732949262,4.179241773294926,4.479241773294926,4.799241773294926,5.1192417732949265,5.419241773294926,5.739241773294927,6.059241773294926,6.359241773294927,6.679241773294926,6.979241773294926,7.299241773294926,7.6192417732949265,7.919241773294926,8.239241773294927,8.559241773294927,8.859241773294928,9.179241773294928,9.479241773294927,9.799241773294927,10.119241773294927,10.419241773294928,10.739241773294927,11.059241773294927,11.359241773294928,11.699241773294927,12.119241773294927,13.419241773294928],"at":[0.35,0.1,0],"count":[1,1,35],"id":"trail","kind":"array","label":"path to floor 5","mat":"glass","of":{"size":[1.1,2.1,0.03]},"pitch":[0,0,0.5],"size":[1.1,2.1,17.5]},{"at":[1.2,1.15,-0.8],"id":"cable","kind":"tube","mat":"plastic-black","part":"travelling-cable","path":[[1.75,1.2,17.5],[1.75,1.2,0.5],[1.65,1.2,-0.6],[1.35,1.2,-0.7],[1.25,1.2,0]],"radius":0.02,"size":[0.6,0.1,18.3]},{"arrive":13.423408439961593,"at":[0.4,0.15,19.9],"id":"door","kind":"box","label":"door operator","mat":"steel-dark","size":[1,0.35,0.18]},{"at":[0.45,-0.06,17.5],"id":"door-5l","kind":"box","mat":"steel","part":"door","size":[0.44,0.04,2.1],"track":{"move":[[0,0,0],[-0.0008201249999999997,0,0],[-0.006560999999999997,0,0],[-0.02214333333333333,0,0],[-0.05155199999999999,0,0],[-0.09379687500000003,0,0],[-0.14424299999999998,0,0],[-0.19799999999999998,0,0],[-0.25199999999999995,0,0],[-0.30575699999999995,0,0],[-0.35620312500000006,0,0],[-0.39844799999999997,0,0],[-0.42785666666666666,0,0],[-0.443439,0,0],[-0.449179875,0,0],[-0.45,0,0]],"t":[13.423408439961593,13.558408439961593,13.693408439961592,13.828408439961592,13.963408439961592,14.098408439961593,14.233408439961593,14.368408439961593,14.503408439961593,14.638408439961593,14.773408439961592,14.908408439961592,15.043408439961592,15.178408439961594,15.313408439961593,15.448408439961593]}},{"at":[0.9,-0.06,17.5],"id":"door-5r","kind":"box","mat":"steel","part":"door","size":[0.44,0.04,2.1],"track":{"move":[[0,0,0],[0.0008201249999999997,0,0],[0.006560999999999997,0,0],[0.02214333333333333,0,0],[0.05155199999999999,0,0],[0.09379687500000003,0,0],[0.14424299999999998,0,0],[0.19799999999999998,0,0],[0.25199999999999995,0,0],[0.30575699999999995,0,0],[0.35620312500000006,0,0],[0.39844799999999997,0,0],[0.42785666666666666,0,0],[0.443439,0,0],[0.449179875,0,0],[0.45,0,0]],"t":[13.423408439961593,13.558408439961593,13.693408439961592,13.828408439961592,13.963408439961592,14.098408439961593,14.233408439961593,14.368408439961593,14.503408439961593,14.638408439961593,14.773408439961592,14.908408439961592,15.043408439961592,15.178408439961594,15.313408439961593,15.448408439961593]}},{"alpha":0.85,"at":[0.45,-0.06,0],"count":[2,1,5],"id":"landing","kind":"array","label":"landing doors","mat":"steel","of":{"size":[0.44,0.04,2.1]},"pitch":[0.45,0,3.5],"size":[0.9,0.04,16.1]},{"alpha":0.85,"at":[0.45,-0.06,21],"count":[2,1,4],"id":"landing-up","kind":"array","mat":"steel","of":{"size":[0.44,0.04,2.1]},"part":"landing","pitch":[0.45,0,3.5],"size":[0.9,0.04,12.6]},{"alpha":0.85,"at":[1.48,-0.12,1],"count":[1,1,5],"id":"fixtures","kind":"array","label":"hall fixtures","mat":"steel","of":{"size":[0.1,0.02,0.3]},"pitch":[0,0,3.5],"size":[0.1,0.02,14.3]},{"alpha":0.85,"at":[1.48,-0.12,22],"count":[1,1,4],"id":"fixtures-up","kind":"array","mat":"steel","of":{"size":[0.1,0.02,0.3]},"part":"fixtures","pitch":[0,0,3.5],"size":[0.1,0.02,10.8]},{"at":[1.48,-0.12,18.5],"id":"hall5","kind":"box","label":"hall fixture, floor 5","mat":"steel","size":[0.1,0.02,0.3]},{"arrive":0.017137125398564584,"at":[1.512,-0.126,18.58],"axis":"y","emit":0.2,"id":"hall5-lamp","kind":"cylinder","leave":15.448408439961593,"mat":"light","part":"hall5","size":[0.036,0.006,0.036]},{"at":[1.5,-0.1,18.8],"current":0.4,"id":"bus","kind":"tube","mat":"plastic-black","path":[[1.53,-0.1,18.8],[1.72,-0.04,18.9],[1.74,0.02,19.1],[1.74,0.02,35.45],[1.6,0.2,35.8]],"radius":0.01,"size":[0.25,0.4,17.1]},{"at":[0.5,2.3,30],"id":"counterweight","kind":"box","label":"counterweight","mat":"steel-dark","size":[0.8,0.2,2.5]},{"at":[0.87,1.12,2.58],"id":"ropes","kind":"tube","label":"ropes","mat":"rope","path":[[0.9,1.15,2.58],[0.9,1.15,36.1]],"radius":0.03,"size":[0.06,0.06,33.53999999999999]},{"at":[0.87,2.37,32.5],"id":"ropes-cw","kind":"tube","mat":"rope","part":"ropes","path":[[0.9,2.4,32.5],[0.9,2.4,35.8]],"radius":0.03,"size":[0.06,0.06,3.3]},{"at":[0.84,1.9,35.55],"axis":"x","id":"deflector","kind":"cylinder","mat":"steel","part":"ropes","size":[0.12,0.5,0.5]},{"at":[1.4,2.1,35.6],"axis":"x","color":"#b23a2a","id":"governor","kind":"cylinder","label":"governor","mat":"paint","size":[0.06,0.3,0.3]},{"at":[0.6,0.9,-1.5],"color":"#d9a31a","count":[2,1,1],"id":"buffers","kind":"array","label":"buffers","mat":"paint","of":{"kind":"cylinder","size":[0.15,0.15,0.45]},"pitch":[0.6,0,0],"size":[0.75,0.15,0.45]},{"at":[0.95,0.05,35.5],"color":"#c9ced3","id":"controller","kind":"box","label":"controller","mat":"paint","radius":0.01,"size":[0.8,0.3,1.2]},{"at":[0.34,1.05,35.5],"id":"bedplate","kind":"box","mat":"steel-dark","part":"machine","size":[0.95,0.7,0.08]},{"at":[0.36000000000000004,1.05,35.6],"axis":"x","color":"#2f4f6a","id":"motor","kind":"cylinder","label":"traction machine","mat":"paint","part":"machine","radius":0.01,"size":[0.45,0.7,0.7]},{"at":[0.8400000000000001,1.1500000000000001,35.7],"axis":"x","id":"sheave","kind":"cylinder","mat":"steel","part":"machine","size":[0.12,0.5,0.5]},{"at":[1,1.125,35.675],"axis":"x","id":"drum","kind":"cylinder","mat":"steel-dark","part":"machine","size":[0.15,0.55,0.55]},{"at":[1.17,1.36,35.91],"axis":"x","id":"encoder","kind":"cylinder","mat":"aluminium","part":"machine","size":[0.05,0.08,0.08]}],"short":"hoistway","sim":{"series":[{"name":"car height","t":[0,0.1,0.2,0.30000000000000004,0.4,0.5,0.6000000000000001,0.7000000000000001,0.8,0.9,1,1.1,1.2000000000000002,1.3,1.4000000000000001,1.5,1.6,1.7000000000000002,1.8,1.9000000000000001,2,2.1,2.2,2.3000000000000003,2.4000000000000004,2.5,2.6,2.7,2.8000000000000003,2.9000000000000004,3,3.1,3.2,3.3000000000000003,3.4000000000000004,3.5,3.6,3.7,3.8000000000000003,3.9000000000000004,4,4.1000000000000005,4.2,4.3,4.4,4.5,4.6000000000000005,4.7,4.800000000000001,4.9,5,5.1000000000000005,5.2,5.300000000000001,5.4,5.5,5.6000000000000005,5.7,5.800000000000001,5.9,6,6.1000000000000005,6.2,6.300000000000001,6.4,6.5,6.6000000000000005,6.7,6.800000000000001,6.9,7,7.1000000000000005,7.2,7.300000000000001,7.4,7.5,7.6000000000000005,7.7,7.800000000000001,7.9,8,8.1,8.200000000000001,8.3,8.4,8.5,8.6,8.700000000000001,8.8,8.9,9,9.1,9.200000000000001,9.3,9.4,9.5,9.600000000000001,9.700000000000001,9.8,9.9,10,10.100000000000001,10.200000000000001,10.3,10.4,10.5,10.600000000000001,10.700000000000001,10.8,10.9,11,11.100000000000001,11.200000000000001,11.3,11.4,11.5,11.600000000000001,11.700000000000001,11.8,11.9,12,12.100000000000001,12.200000000000001,12.3,12.4,12.5,12.600000000000001,12.700000000000001,12.8,12.9,13,13.100000000000001,13.200000000000001,13.3,13.4,13.5,13.600000000000001,13.700000000000001,13.8,13.9,14,14.100000000000001,14.200000000000001,14.3,14.4,14.5,14.600000000000001,14.700000000000001,14.8,14.9,15,15.100000000000001,15.200000000000001,15.3,15.4,15.5,15.600000000000001,15.700000000000001,15.8,15.9,16],"unit":"m","v":[0,0,0,0.00013167409162613094,0.0014765026304552904,0.005532704569860555,0.013800279909841935,0.027779228650399414,0.04896955079153298,0.07887054678570114,0.11861303612287513,0.16835552546004923,0.2280980147972233,0.2978405041343973,0.3775829934715714,0.4673254828087453,0.5670679721459194,0.6768104614830937,0.7965529508202674,0.9261637660658156,1.0645614268641603,1.2102477142619292,1.361722628259122,1.517486168855739,1.6760383360517797,1.8358798293947851,1.9958798293947853,2.1558798293947854,2.3158798293947855,2.4758798293947857,2.635879829394785,2.795879829394785,2.955879829394785,3.1158798293947854,3.2758798293947855,3.435879829394785,3.5958798293947853,3.7558798293947855,3.9158798293947856,4.075879829394786,4.2358798293947855,4.3958798293947865,4.555879829394786,4.715879829394785,4.875879829394786,5.035879829394785,5.195879829394786,5.355879829394786,5.515879829394787,5.675879829394786,5.835879829394785,5.995879829394786,6.155879829394785,6.315879829394786,6.475879829394786,6.635879829394786,6.795879829394786,6.955879829394786,7.115879829394786,7.275879829394786,7.435879829394786,7.595879829394787,7.755879829394786,7.915879829394787,8.075879829394786,8.235879829394786,8.395879829394786,8.555879829394787,8.715879829394787,8.875879829394787,9.035879829394785,9.195879829394787,9.355879829394786,9.515879829394787,9.675879829394786,9.835879829394784,9.995879829394788,10.155879829394785,10.315879829394788,10.475879829394785,10.635879829394785,10.795879829394785,10.955879829394789,11.115879829394785,11.275879829394786,11.435879829394786,11.595879829394782,11.755879829394786,11.915879829394786,12.075879829394786,12.235879829394783,12.395879829394783,12.555879829394787,12.715879829394787,12.875879829394783,13.035879829394784,13.195879829394787,13.355879829394787,13.515879829394784,13.675879829394784,13.835879829394784,13.995879829394788,14.155879829394785,14.315879829394785,14.475879829394785,14.635879829394781,14.795879829394785,14.955879829394789,15.115879829394785,15.275879829394786,15.435879829394782,15.595879829394786,15.755859592394135,15.91514481013052,16.07228115446633,16.225768625401567,16.374107222936225,16.515796947070307,16.649337797803813,16.773342101773352,16.887349612436175,16.991357123099004,17.085364633761827,17.169372144424653,17.24337965508748,17.307387165750306,17.36139467641313,17.405402187075957,17.439429934739437,17.464152227665874,17.48102339399289,17.49154343372048,17.49721234684865,17.49953013337739,17.49999679330671,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5,17.5]},{"name":"car speed","t":[0,0.1,0.2,0.30000000000000004,0.4,0.5,0.6000000000000001,0.7000000000000001,0.8,0.9,1,1.1,1.2000000000000002,1.3,1.4000000000000001,1.5,1.6,1.7000000000000002,1.8,1.9000000000000001,2,2.1,2.2,2.3000000000000003,2.4000000000000004,2.5,2.6,2.7,2.8000000000000003,2.9000000000000004,3,3.1,3.2,3.3000000000000003,3.4000000000000004,3.5,3.6,3.7,3.8000000000000003,3.9000000000000004,4,4.1000000000000005,4.2,4.3,4.4,4.5,4.6000000000000005,4.7,4.800000000000001,4.9,5,5.1000000000000005,5.2,5.300000000000001,5.4,5.5,5.6000000000000005,5.7,5.800000000000001,5.9,6,6.1000000000000005,6.2,6.300000000000001,6.4,6.5,6.6000000000000005,6.7,6.800000000000001,6.9,7,7.1000000000000005,7.2,7.300000000000001,7.4,7.5,7.6000000000000005,7.7,7.800000000000001,7.9,8,8.1,8.200000000000001,8.3,8.4,8.5,8.6,8.700000000000001,8.8,8.9,9,9.1,9.200000000000001,9.3,9.4,9.5,9.600000000000001,9.700000000000001,9.8,9.9,10,10.100000000000001,10.200000000000001,10.3,10.4,10.5,10.600000000000001,10.700000000000001,10.8,10.9,11,11.100000000000001,11.200000000000001,11.3,11.4,11.5,11.600000000000001,11.700000000000001,11.8,11.9,12,12.100000000000001,12.200000000000001,12.3,12.4,12.5,12.600000000000001,12.700000000000001,12.8,12.9,13,13.100000000000001,13.200000000000001,13.3,13.4,13.5,13.600000000000001,13.700000000000001,13.8,13.9,14,14.100000000000001,14.200000000000001,14.3,14.4,14.5,14.600000000000001,14.700000000000001,14.8,14.9,15,15.100000000000001,15.200000000000001,15.3,15.4,15.5,15.600000000000001,15.700000000000001,15.8,15.9,16],"unit":"m/s","v":[0,0,0,0.0048914183854110675,0.024505152391172125,0.05911888639693318,0.1087326204026943,0.17334635440845533,0.25296008841421636,0.3474248933717405,0.44742489337174035,0.5474248933717405,0.6474248933717406,0.7474248933717405,0.8474248933717405,0.9474248933717404,1.0474248933717405,1.1474248933717406,1.2474248933717405,1.3425334749863296,1.4229197409805683,1.4883060069748073,1.5386922729690464,1.5740785389632854,1.5944648049575243,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.6,1.5985965443667494,1.5846078103609882,1.5556190763552271,1.5116303423494661,1.4526416083437041,1.3786528743379431,1.2896641403321822,1.190075106628259,1.0900751066282595,0.990075106628258,0.8900751066282584,0.7900751066282587,0.6900751066282591,0.5900751066282595,0.490075106628258,0.39007510662825834,0.2914785622615094,0.20546729626727087,0.13445603027303224,0.07844476427879266,0.03743349828455408,0.011422232290315394,0.00041096629607660575,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}],"text":"t from the press. The car runs the seven-phase profile from 0.219 s to 13.42 s; each frame lights when its floor passes."},"time_scale":2,"title":"Hoistway and machine room","units":{"answer":"s","power":"W"}},"input":{"az":-22,"blurb":"The switch cut open: the dome over the centre pad; the 4.7 kOhm pull-up, the 10 kOhm and 100 nF filter and the pin of the microcontroller. The filter swallows the bounce; the firmware samples the pin every millisecond.","children":{"contact":"electrons"},"depth":4,"derived":[],"el":26,"facts":[{"k":"pin below threshold","src":"rc","unit":"s","v":0.0024221694553117805},{"k":"press taken","src":"firmware","unit":"s","v":0.0103},{"k":"worst debounce","src":"ganssle","unit":"s","v":0.015403972804325936},{"k":"vdd","src":"mcu-input","unit":"V","v":3.3},{"k":"r_pull","src":"firmware","unit":"ohm","v":4700},{"k":"r_filter","src":"firmware","unit":"ohm","v":10000},{"k":"c_filter","src":"firmware","unit":"F","v":1e-7},{"k":"v_low","src":"mcu-input","unit":"V","v":0.99},{"k":"tick","src":"firmware","unit":"s","v":0.001},{"k":"samples","src":"firmware","unit":"","v":8},{"k":"bounce","src":"ganssle","unit":"s","v":0.0016}],"fade":0.0003,"gaps":{"filter":"The filter resistor and capacitor; no lower level.","pin":"The pin input: its Schmitt trigger as transistors; no level here.","pullup":"The pull-up resistor: its film; no lower level."},"id":"input","kept":[],"loop":6,"missing":[{"part":"pullup","why":"The pull-up resistor: its film; no lower level."},{"part":"filter","why":"The filter resistor and capacitor; no lower level."},{"part":"pin","why":"The pin input: its Schmitt trigger as transistors; no level here."}],"parent":"board","part":"input","q":"elevator-input/InputStage","r":{"above":{"cited":8,"cited_share":1,"detail":9,"flows":0,"operations":0,"params":8,"parts":0,"scenarios":0,"state":0,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-fixture/Fixture","elevator-board/Board","elevator-input/InputStage"],"fidelity":{"cited":40,"cited_share":1,"detail":49,"flows":2,"operations":0,"params":40,"parts":4,"scenarios":1,"state":2,"systems":5},"increase":{"cited":32,"detail":40,"flows":2,"operations":0,"params":32,"parts":4,"scenarios":1,"state":2,"systems":4},"kept":[],"level":4,"part":"input","refined":"elevator-board/InputStage","refines":"elevator-board/Board","roll_up":[{"budget":0.005,"how":"sum","parts":[{"part":"contact","value":4.9298325033952016e-8},{"part":"pullup","value":0.0023170212765957444},{"part":"filter","value":0},{"part":"pin","value":3.2999999999999997e-6}],"quantity":"power","value":0.002320370574920778,"within":true},{"budget":0.02,"how":"own","parts":[],"quantity":"answer","value":0.015403972804325936,"within":true}],"system":"elevator-input/InputStage"},"scale_text":"16 mm","scene":[{"at":[0,0,0],"id":"pcb","kind":"box","mat":"solder-mask","part":"patch","size":[0.016,0.0016,0.016]},{"alpha":0.3,"at":[0.002,-0.0035,0.005],"id":"housing","kind":"box","mat":"plastic-black","size":[0.006,0.0028,0.006]},{"at":[0.0035,-0.0055,0.0065],"axis":"y","id":"plunger","kind":"cylinder","mat":"plastic-white","part":"housing","size":[0.003,0.002,0.003]},{"at":[0.003,-0.0007,0.006],"axis":"y","id":"dome","kind":"cylinder","mat":"silver","part":"contact","size":[0.004,0.0003,0.004]},{"at":[0.0043,-0.0004,0.0073],"axis":"y","id":"pad","kind":"cylinder","mat":"silver","part":"contact","size":[0.0014,0.0004,0.0014]},{"at":[0.0024,-0.0002,0.0054],"count":[2,1,2],"id":"ring","kind":"array","mat":"silver","of":{"size":[0.0007,0.0002,0.0007]},"part":"housing","pitch":[0.0045,0,0.0045],"size":[0.0052,0.0002,0.0052]},{"at":[0.00497,-0.00046,0.00797],"current":1,"emit":0.5,"id":"contact","kind":"box","label":"contact spot","mat":"light","size":[0.00006,0.00006,0.00006]},{"at":[0.0095,-0.00045,0.0125],"color":"#202020","id":"pullup","kind":"box","label":"pull-up 4.7 kOhm","mat":"ceramic","size":[0.0016,0.00045,0.0008]},{"at":[0.0095,-0.00045,0.0085],"color":"#202020","id":"filter","kind":"box","label":"filter 10 kOhm, 100 nF","mat":"ceramic","size":[0.0016,0.00045,0.0008]},{"arrive":0.0024221694553117805,"at":[0.0095,-0.0008,0.0045],"id":"cap","kind":"box","mat":"ceramic","part":"filter","size":[0.0016,0.0008,0.0008]},{"at":[0.0095,-0.00047,0.0045],"count":[2,1,3],"id":"ends","kind":"array","mat":"nickel","of":{"size":[0.0003,0.00047,0.0008]},"part":"passive-ends","pitch":[0.0013,0,0.004],"size":[0.0016,0.00047,0.0088]},{"at":[0.0055,-0.00004,0.0079],"id":"trace-a","kind":"box","mat":"copper","part":"traces","size":[0.004,0.00004,0.0002]},{"at":[0.0111,-0.00004,0.0049],"current":0.6,"id":"trace-b","kind":"box","mat":"copper","part":"traces","size":[0.0024,0.00004,0.0002]},{"at":[0.0102,-0.00004,0.0093],"id":"trace-c","kind":"box","mat":"copper","part":"traces","size":[0.0002,0.00004,0.0032]},{"at":[0.0135,-0.0012,0.0005],"id":"mcu","kind":"box","mat":"epoxy","part":"pin","size":[0.0025,0.0012,0.008]},{"at":[0.0127,-0.0003,0.0011],"count":[1,1,9],"id":"leads","kind":"array","mat":"nickel","of":{"size":[0.0009,0.0003,0.00035]},"part":"pin","pitch":[0,0,0.0008],"size":[0.0009,0.0003,0.0068]},{"arrive":0.0024221694553117805,"at":[0.0127,-0.00032,0.0043],"id":"pin","kind":"box","label":"input pin","mat":"copper","size":[0.0009,0.00032,0.00037]}],"short":"input","sim":{"series":[{"name":"pin voltage","t":[0,0.00004,0.00008,0.00012000000000000002,0.00016,0.0002,0.00024,0.00028000000000000003,0.00032,0.00036,0.0004,0.00044,0.00048,0.0005200000000000001,0.0005600000000000001,0.0006000000000000001,0.00064,0.00068,0.00072,0.00076,0.0008,0.00084,0.00088,0.00092,0.00096,0.001,0.0010400000000000001,0.0010800000000000002,0.0011200000000000003,0.0011600000000000004,0.0012000000000000005,0.0012400000000000007,0.0012800000000000008,0.0013200000000000009,0.001360000000000001,0.001400000000000001,0.0014400000000000012,0.0014800000000000013,0.0015200000000000014,0.0015600000000000015,0.0016000000000000016,0.0016400000000000017,0.0016800000000000018,0.001720000000000002,0.001760000000000002,0.0018000000000000021,0.0018400000000000022,0.0018800000000000023,0.0019200000000000024,0.0019600000000000025,0.0020000000000000026,0.0020400000000000027,0.002080000000000003,0.002120000000000003,0.002160000000000003,0.002200000000000003,0.0022400000000000033,0.0022800000000000034,0.0023200000000000035,0.0023600000000000036,0.0024000000000000037,0.002440000000000004,0.002480000000000004,0.002520000000000004,0.002560000000000004,0.0026000000000000042,0.0026400000000000043,0.0026800000000000044,0.0027200000000000045,0.0027600000000000046,0.0028000000000000047,0.002840000000000005,0.002880000000000005,0.002920000000000005,0.002960000000000005,0.0030000000000000053,0.0030400000000000054,0.0030800000000000055,0.0031200000000000056,0.0031600000000000057,0.003200000000000006,0.003240000000000006,0.003280000000000006,0.003320000000000006,0.003360000000000006,0.0034000000000000063,0.0034400000000000064,0.0034800000000000065,0.0035200000000000066,0.0035600000000000067,0.003600000000000007,0.003640000000000007,0.003680000000000007,0.003720000000000007,0.0037600000000000073,0.0038000000000000074,0.0038400000000000075,0.0038800000000000076,0.003920000000000008,0.003960000000000008,0.004000000000000008,0.004040000000000008,0.004080000000000008,0.004120000000000008,0.004160000000000008,0.004200000000000008,0.0042400000000000085,0.004280000000000009,0.004320000000000009,0.004360000000000009,0.004400000000000009,0.004440000000000009,0.004480000000000009,0.004520000000000009,0.004560000000000009,0.0046000000000000095,0.00464000000000001,0.00468000000000001,0.00472000000000001,0.00476000000000001,0.00480000000000001,0.00484000000000001,0.00488000000000001,0.00492000000000001,0.00496000000000001,0.0050000000000000105,0.005040000000000011,0.005080000000000011,0.005120000000000011,0.005160000000000011,0.005200000000000011,0.005240000000000011,0.005280000000000011,0.005320000000000011,0.0053600000000000115,0.0054000000000000116,0.005440000000000012,0.005480000000000012,0.005520000000000012,0.005560000000000012,0.005600000000000012,0.005640000000000012,0.005680000000000012,0.005720000000000012,0.0057600000000000125,0.005800000000000013,0.005840000000000013,0.005880000000000013,0.005920000000000013,0.005960000000000013,0.006000000000000013,0.006040000000000013,0.006080000000000013,0.0061200000000000135,0.0061600000000000136,0.006200000000000014,0.006240000000000014,0.006280000000000014,0.006320000000000014,0.006360000000000014,0.006400000000000014,0.006440000000000014,0.006480000000000014,0.0065200000000000145,0.006560000000000015,0.006600000000000015,0.006640000000000015,0.006680000000000015,0.006720000000000015,0.006760000000000015,0.006800000000000015,0.006840000000000015,0.0068800000000000154,0.0069200000000000155,0.006960000000000016,0.007000000000000016,0.007040000000000016,0.007080000000000016,0.007120000000000016,0.007160000000000016,0.007200000000000016,0.007240000000000016,0.0072800000000000165,0.007320000000000017,0.007360000000000017,0.007400000000000017,0.007440000000000017,0.007480000000000017,0.007520000000000017,0.007560000000000017,0.007600000000000017,0.0076400000000000174,0.0076800000000000175,0.007720000000000018,0.007760000000000018,0.007800000000000018,0.007840000000000017,0.007880000000000017,0.007920000000000017,0.007960000000000017,0.008000000000000018,0.008040000000000018,0.008080000000000018,0.008120000000000018,0.008160000000000018,0.008200000000000018,0.008240000000000018,0.008280000000000018,0.008320000000000018,0.008360000000000018,0.008400000000000019,0.008440000000000019,0.008480000000000019,0.008520000000000019,0.008560000000000019,0.008600000000000019,0.00864000000000002,0.00868000000000002,0.00872000000000002,0.00876000000000002,0.00880000000000002,0.00884000000000002,0.00888000000000002,0.00892000000000002,0.00896000000000002,0.00900000000000002,0.00904000000000002,0.00908000000000002,0.00912000000000002,0.00916000000000002,0.00920000000000002,0.00924000000000002,0.009280000000000021,0.009320000000000021,0.009360000000000021,0.009400000000000021,0.009440000000000021,0.009480000000000021,0.009520000000000022,0.009560000000000022,0.009600000000000022,0.009640000000000022,0.009680000000000022,0.009720000000000022,0.009760000000000022,0.009800000000000022,0.009840000000000022,0.009880000000000022,0.009920000000000023,0.009960000000000023,0.010000000000000023,0.010040000000000023,0.010080000000000023,0.010120000000000023,0.010160000000000023,0.010200000000000023,0.010240000000000023,0.010280000000000023,0.010320000000000024,0.010360000000000024,0.010400000000000024,0.010440000000000024,0.010480000000000024,0.010520000000000024,0.010560000000000024,0.010600000000000024,0.010640000000000024,0.010680000000000025,0.010720000000000025,0.010760000000000025,0.010800000000000025,0.010840000000000025,0.010880000000000025,0.010920000000000025,0.010960000000000025,0.011000000000000025,0.011040000000000025,0.011080000000000026,0.011120000000000026,0.011160000000000026,0.011200000000000026,0.011240000000000026,0.011280000000000026,0.011320000000000026,0.011360000000000026,0.011400000000000026,0.011440000000000027,0.011480000000000027,0.011520000000000027,0.011560000000000027,0.011600000000000027,0.011640000000000027,0.011680000000000027,0.011720000000000027,0.011760000000000027,0.011800000000000027,0.011840000000000028,0.011880000000000028,0.011920000000000028,0.011960000000000028,0.012000000000000028],"unit":"V","v":[3.3,3.1706051492026663,3.0462839430758977,2.926837441166619,2.8120745035884966,2.7018114851573394,2.7178692597373324,2.7334959793604616,2.7487032152674935,2.763502228080767,2.7779039761424356,2.7919191236288774,2.805558048447283,2.6955505438769514,2.589856495258276,2.4883067695642,2.3907388655685167,2.2969966538092366,2.3239212791346597,2.3501231397238858,2.3756216374760157,2.400435653465503,2.424583561923172,2.4480832438419324,2.4709521002172563,2.3740646825399927,2.2809762748489377,2.191537915831866,2.10560648503315,2.1376687887171113,2.1688704118090896,2.1992344584218992,2.2287834124614703,2.2575391542756833,2.285522976856284,2.195906339103497,2.10980361997828,2.141753255757127,2.1728452354016294,2.20310258183605,2.232547699957193,2.1450082525226803,2.0609012759183707,1.9800921810379186,1.902451656089322,1.8278554596684682,1.7561842219463795,1.687323253652021,1.6211623625449985,1.5575956770844643,1.4965214770120656,1.4378420305778288,1.3814634381485096,1.3272954819481466,1.2752514816903722,1.2252481558714619,1.1772054885021601,1.131046601065027,1.086697629492409,1.0440876059681705,1.0031483453640504,0.963814336128907,0.9260226354562613,0.8897127685623775,0.8548266319137073,0.8213084002488402,0.789104437246175,0.758163209694362,0.7284352050281713,0.6998728520978242,0.6724304450450054,0.6460640701637378,0.6207315356290848,0.5963923039812287,0.5730074272568866,0.5505394846642597,0.5289525227017832,0.5082119976248527,0.488284720168464,0.4691388024373076,0.4507436068783333,0.4330696972541291,0.4160887915386611,0.3997737166599981,0.38409836501759936,0.3690376527045836,0.3545674793681267,0.3406646896437554,0.327307036101824,0.31447314364688067,0.30214247531295446,0.2902952994000282,0.2789126578991088,0.26797633615536853,0.257468833720811,0.24737333634982073,0.23767368909278325,0.22835437044471885,0.21940046750756326,0.2107976521263492,0.20253215796110158,0.1945907584577565,0.18696074568285306,0.17962990998812853,0.1725865204724763,0.16581930621000146,0.15931743821413463,0.15307051210894332,0.14706853147991056,0.14130189187753905,0.13576136544818296,0.1304380861675133,0.1253235356529875,0.12040952953262005,0.1156882043482411,0.11115200497228593,0.10679367251797883,0.10260623272356575,0.09858298479200749,0.09471749066827488,0.09100356473708723,0.08743526392460818,0.08400687818825965,0.08071292137943552,0.0775481224644934,0.07450741708997628,0.07158593947856653,0.06877901464280409,0.06608215090410917,0.06349103270513823,0.06100151370397157,0.0586096101390816,0.056311494454464525,0.05410348917473413,0.05198206102037659,0.04994381525374947,0.047985490246777195,0.04610395226165034,0.04429619043617651,0.04255931196575853,0.0408905374742899,0.039287196566560045,0.037746723555052306,0.03626665335429649,0.03484461753620625,0.0334783405400888,0.03216563603126241,0.030904403402454365,0.02969262441238128,0.028528359956132388,0.027409746962188033,0.026334995411107735,0.025302385471117204,0.024310264746010588,0.023357045630964007,0.02244120277202913,0.021561270625241425,0.02071584111143717,0.01990356136302636,0.019123131559115946,0.0183733028455191,0.01765287533632208,0.01696069619381077,0.016295657783684393,0.01565669590260432,0.01504278807524168,0.014452951918098709,0.013886243567485551,0.013341756169136998,0.012818618427052184,0.012315993209235102,0.011833076208104814,0.011369094653431723,0.010923306075740342,0.010494997118199727,0.010083482395100363,0.009688103395090802,0.00930822742741901,0.008943246609492183,0.00859257689413491,0.00825565713498909,0.007931948188560044,0.0076209320514718905,0.007322111031551642,0.00703500695141554,0.006759160383283232,0.006494129913795298,0.0062394914376577085,0.005994837478982873,0.005759776539241281,0.005533932470780339,0.005316943874907872,0.0051084635235771145,0.0049081578037477565,0.004715706183533905,0.004530800699284683,0.004353145462776684,0.0041824561877296905,0.004018459734887973,0.0038608936749392085,0.003709505868571594,0.003564054062997153,0.0034243055042955934,0.0032900365649583766,0.0031610323860369947,0.003037086533322814,0.0029180006670082997,0.002803584224301009,0.0026936541144824675,0.002588034425923958,0.0024865561445903844,0.0023890568835817586,0.002295380623279515,0.0022053774616818352,0.0021189033745284648,0.0020358199848311688,0.00195599434144103,0.0018792987062982449,0.0018056103500239773,0.0017348113555271671,0.0016667884293120284,0.0016014327201842855,0.001538639645066039,0.0014783087216405292,0.0014203434075589919,0.0013646509459523035,0.001311142217000201,0.0012597315953205568,0.001210336812950499,0.0011628788277001203,0.0011172816966681096,0.001073472454716909,0.0010313809977129267,0.0009909399703449664,0.00095208465834136,0.0009147528849133265,0.0008788849112588447,0.0008444233409678247,0.0008113130281756073,0.0007795009893178147,0.0007489363183453442,0.000719570105263829,0.0006913553578672125,0.0006642469265401927,0.0006382014320092062,0.0006131771959263347,0.0005891341741750574,0.0005660338927911204,0.0005438393863959868,0.0005225151390443437,0.0005020270273910131,0.0004823422660863195,0.00046342935531253554,0.0004452580303774537,0.00042779921328442184,0.00041102496620134475,0.00039490844675419263,0.00037942386507347584,0.0003645464425249516,0.0003502523720585229,0.000336518780111879,0.0003233236900079162,0.0003106459867873654,0.0002984653834203528,0.00028676238834282386,0.00027551827426588245,0.0002647150482081332,0.0002543354227030725,0.00024436278813545406,0.00023478118616236088,0.0002255752841764519,0.00021673035077051915,0.00020823223216409338,0.00020006732955437563,0.00019222257735525158,0.00018468542228956621,0.00017744380330120228,0.00017048613225481728,0.00016380127539235469,0.0001573785355166557,0.00015120763487366158,0.00014527869870581457,0.00013958223945033892,0.0001341091415571164,0.00012885064690186138,0.00012379834077125342,0.00011894413839760076,0.00011428027202148715,0.00010979927846169956,0.00010549398717254609,0.00010135750876945293,0.00009738322400447935,0.00009356477317410878,0.0000898960459423663,0.0000863711715629776,0.00008298450948492233,0.00007973064032634917,0.00007660435720240862,0.0000736006573931264,0.00007071473433798421,0.00006794196994439737]},{"labels":["open","closed"],"name":"contact","step":true,"t":[0,0,0.000192,0.00048,0.000672,0.00096,0.00112,0.00136,0.00144,0.0016,0.012],"unit":"","v":[0,1,0,1,0,1,0,1,0,1,1]}],"text":"t from the first touch. The contact bounces for 1.6 ms; the pin falls below 0.99 V once, at 2.42 ms; the press is taken at 10.3 ms."},"time_scale":0.002,"title":"The input stage","units":{"answer":"s","power":"W"}},"machine":{"az":40,"blurb":"A gearless permanent-magnet motor, the six-groove sheave, a two-circuit brake on the drum and the encoder. The brake is held shut by springs and lifted by its coil; it may lift only while the drive holds the load.","children":{},"depth":2,"derived":[],"el":22,"facts":[{"k":"brake release","src":"newton","unit":"s","v":0.1617882020958942},{"k":"pull-in current","src":"newton","unit":"A","v":1.7320508075688772},{"k":"brake torque per circuit","src":"lift-brake","unit":"N m","v":1500},{"k":"motor peak torque","src":"gearless-machine","unit":"N m","v":2560},{"k":"voltage","src":"lift-brake","unit":"V","v":200},{"k":"resistance","src":"lift-brake","unit":"ohm","v":100},{"k":"inductance","src":"lift-brake","unit":"H","v":8},{"k":"spring_force","src":"lift-brake","unit":"N","v":15000},{"k":"gap","src":"lift-brake","unit":"m","v":0.0003}],"fade":0.01,"gaps":{"brake":"The brake: its linings, springs and coil as materials; no lower level.","encoder":"The encoder: its disc and optics; no lower level.","motor":"The motor: its windings and magnets; no lower level.","sheave":"The sheave: its grooves and the rope on them; no lower level."},"id":"machine","kept":["start-and-stop"],"loop":6,"missing":[{"part":"motor","why":"The motor: its windings and magnets; no lower level."},{"part":"sheave","why":"The sheave: its grooves and the rope on them; no lower level."},{"part":"brake","why":"The brake: its linings, springs and coil as materials; no lower level."},{"part":"encoder","why":"The encoder: its disc and optics; no lower level."}],"parent":"hoistway","part":"machine","q":"elevator-machine/Machine","r":{"above":{"cited":13,"cited_share":1,"detail":22,"flows":0,"operations":5,"params":13,"parts":0,"scenarios":1,"state":3,"systems":1},"abstracts":[],"chain":["elevator-building/Elevator","elevator-hoistway/Elevator","elevator-machine/Machine"],"fidelity":{"cited":46,"cited_share":1,"detail":67,"flows":2,"operations":6,"params":46,"parts":4,"scenarios":5,"state":8,"systems":5},"increase":{"cited":33,"detail":45,"flows":2,"operations":1,"params":33,"parts":4,"scenarios":4,"state":5,"systems":4},"kept":["start-and-stop"],"level":2,"part":"machine","refined":"elevator-hoistway/Machine","refines":"elevator-hoistway/Elevator","roll_up":[{"budget":18676.315,"how":"sum","parts":[{"part":"motor","value":17617.204301075268},{"part":"sheave","value":0},{"part":"brake","value":400}],"quantity":"power","value":18017.204301075268,"within":true},{"budget":0.3,"how":"max","parts":[{"part":"motor","value":0},{"part":"sheave","value":0},{"part":"brake","value":0.1617882020958942}],"quantity":"answer","value":0.1617882020958942,"within":true}],"system":"elevator-machine/Machine"},"scale_text":"1 m","scene":[{"at":[0,0,0],"id":"bedplate","kind":"box","mat":"steel-dark","part":"bed","size":[0.95,0.7,0.08]},{"at":[0.02,0,0.1],"axis":"x","color":"#2f4f6a","id":"motor","kind":"cylinder","label":"motor","mat":"paint","radius":0.01,"size":[0.45,0.7,0.7]},{"at":[0.06,-0.01,0.09],"count":[7,1,1],"id":"fins","kind":"array","mat":"aluminium","of":{"axis":"x","kind":"cylinder","size":[0.012,0.72,0.72]},"part":"motor","pitch":[0.055,0,0],"size":[0.38,0.72,0.72]},{"at":[0,0.12,0.22],"axis":"x","id":"end-turns","kind":"cylinder","mat":"winding","part":"motor","size":[0.02,0.46,0.46]},{"at":[0.5,0.1,0.2],"axis":"x","id":"sheave","kind":"cylinder","label":"sheave","mat":"steel","size":[0.12,0.5,0.5]},{"at":[0.505,0.095,0.195],"count":[6,1,1],"id":"grooves","kind":"array","mat":"rope","of":{"axis":"x","kind":"cylinder","size":[0.011,0.51,0.51]},"part":"sheave","pitch":[0.019,0,0],"size":[0.11,0.51,0.51]},{"at":[0.505,0.095,-0.2],"count":[6,1,1],"id":"ropes-car","kind":"array","mat":"rope","of":{"axis":"z","kind":"cylinder","size":[0.01,0.01,0.65]},"part":"sheave","pitch":[0.019,0,0],"size":[0.11,0.012,0.65]},{"at":[0.45,0.31,0.41],"axis":"x","id":"shaft","kind":"cylinder","mat":"steel","part":"motor","size":[0.4,0.08,0.08]},{"at":[0.66,0.075,0.175],"axis":"x","id":"brake","kind":"cylinder","label":"brake","mat":"steel-dark","size":[0.15,0.55,0.55]},{"at":[0.66,0.63,0.18],"color":"#6b7a85","count":[1,1,2],"id":"magnets","kind":"array","mat":"paint","of":{"size":[0.15,0.14,0.22]},"part":"brake","pitch":[0,0,0.3],"size":[0.15,0.14,0.52]},{"at":[0.68,0.66,0.2],"count":[1,1,2],"current":0.9,"flow_speed":0.02,"id":"coils","kind":"array","mat":"winding","of":{"axis":"y","kind":"cylinder","size":[0.11,0.1,0.18]},"part":"brake","pitch":[0,0,0.3],"size":[0.11,0.1,0.48]},{"arrive":0.1617882020958942,"at":[0.665,0.627,0.19],"count":[1,1,2],"id":"armatures","kind":"array","mat":"steel","of":{"size":[0.14,0.003,0.2]},"part":"brake","pitch":[0,0,0.3],"size":[0.14,0.003,0.5]},{"at":[0.66,0.6,0.18],"field":{"axis":"y","color":"#ffd166","freq":0.5,"kind":"coil","lines":6},"id":"field","kind":"field","part":"brake","size":[0.15,0.2,0.52]},{"at":[0.83,0.31,0.41],"axis":"x","id":"encoder","kind":"cylinder","label":"encoder","mat":"aluminium","size":[0.05,0.08,0.08]},{"alpha":0.6,"at":[0.87,0.3,0.4],"axis":"x","id":"encoder-disc","kind":"cylinder","mat":"glass","part":"encoder","size":[0.005,0.1,0.1]}],"short":"machine","sim":{"series":[{"name":"coil current","t":[0,0.001,0.002,0.0030000000000000005,0.004,0.005,0.006000000000000001,0.007000000000000001,0.008,0.009000000000000001,0.01,0.011000000000000001,0.012000000000000002,0.013000000000000001,0.014000000000000002,0.015,0.016,0.017,0.018000000000000002,0.019000000000000003,0.02,0.021,0.022000000000000002,0.023000000000000003,0.024000000000000004,0.025,0.026000000000000002,0.027000000000000003,0.028000000000000004,0.029000000000000005,0.03,0.031,0.032,0.033,0.034,0.035,0.036000000000000004,0.037000000000000005,0.038000000000000006,0.03900000000000001,0.04,0.04100000000000001,0.042,0.043,0.044000000000000004,0.045,0.046000000000000006,0.047,0.04800000000000001,0.049,0.05,0.051000000000000004,0.052000000000000005,0.053000000000000005,0.054000000000000006,0.055,0.05600000000000001,0.057,0.05800000000000001,0.059000000000000004,0.06,0.061000000000000006,0.062,0.063,0.064,0.065,0.066,0.067,0.068,0.069,0.07,0.07100000000000001,0.07200000000000001,0.07300000000000001,0.07400000000000001,0.075,0.07600000000000001,0.077,0.07800000000000001,0.079,0.08,0.081,0.08200000000000002,0.083,0.084,0.085,0.086,0.08700000000000001,0.08800000000000001,0.08900000000000001,0.09,0.091,0.09200000000000001,0.09300000000000001,0.094,0.095,0.09600000000000002,0.09700000000000002,0.098,0.099,0.1,0.10100000000000002,0.10200000000000001,0.10300000000000001,0.10400000000000001,0.105,0.10600000000000001,0.10700000000000001,0.10800000000000001,0.109,0.11,0.11100000000000002,0.11200000000000002,0.113,0.114,0.115,0.11600000000000002,0.117,0.11800000000000001,0.11900000000000001,0.12,0.12100000000000001,0.12200000000000001,0.12300000000000001,0.124,0.125,0.126,0.127,0.128,0.129,0.13,0.131,0.132,0.133,0.134,0.135,0.136,0.137,0.138,0.139,0.14,0.14100000000000001,0.14200000000000002,0.14300000000000002,0.14400000000000002,0.145,0.14600000000000002,0.14700000000000002,0.14800000000000002,0.149,0.15,0.15100000000000002,0.15200000000000002,0.153,0.154,0.155,0.15600000000000003,0.157,0.158,0.159,0.16,0.161,0.162,0.163,0.16400000000000003,0.165,0.166,0.16699999999999998,0.168,0.169,0.17,0.171,0.172,0.17300000000000001,0.17400000000000002,0.175,0.17600000000000002,0.177,0.17800000000000002,0.17900000000000002,0.18,0.18100000000000002,0.182,0.183,0.18400000000000002,0.185,0.18600000000000003,0.187,0.188,0.18900000000000003,0.19,0.191,0.19200000000000003,0.193,0.19400000000000003,0.195,0.196,0.19700000000000004,0.198,0.199,0.2],"unit":"A","v":[0,0.024844399012237117,0.04938017594333477,0.07361116455835637,0.09754115099857197,0.12117387437304838,0.14451302734289428,0.16756225669824487,0.19032516392808096,0.21280530578296863,0.2350061948308091,0.2569313000056843,0.2785840471498844,0.2999678195492037,0.3210859584615853,0.34194176363919926,0.36253849384403636,0.38287936735709516,0.4029675624812459,0.4228062180378467,0.44239843385719024,0.46174727126285897,0.48085575355006305,0.4997268664580363,0.5183635586365642,0.5367687421067164,0.5549452927158556,0.5728960505869951,0.5906238205625731,0.608131372642716,0.6254214424180555,0.6424967314971712,0.6593599079287213,0.676013606618332,0.6924604297403054,0.7087029471442159,0.7247436967564536,0.7405851849767802,0.75622988706996,0.7716802475525246,0.7869386805747332,0.8020075702977894,0.8168892712663698,0.8315861087765284,0.8461003792390267,0.860434350538154,0.8745902623860886,0.8885703266728573,0.9023767278119472,0.9160116230816258,0.9294771429620194,0.9427753914680055,0.9559084464779679,0.968878360058472,0.9816871587849016,0.9943368440581182,1.0068293924171812,1.0191667558481878,1.0313508620892753,1.0433836149318318,1.0552668945179706,1.0670025576343034,1.0785924380020684,1.090038346563653,1.1013420717655569,1.1125053798378404,1.1235300150701018,1.1344177000840254,1.1451701361025468,1.155789003215669,1.1662759606429833,1.1766326469929231,1.186860680518802,1.1969616593716668,1.2069371618500144,1.216788746646402,1.2265179530909978,1.2361263013921022,1.2456152928736863,1.2549864102099741,1.2642411176571153,1.2733808612819775,1.2824070691880969,1.2913211517388228,1.3001245017776895,1.3088184948460508,1.3174044893980126,1.3258838270126914,1.334257832603841,1.3425278146268718,1.3506950652833005,1.3587608607226587,1.3667264612418937,1.3745931114822927,1.3823620406239603,1.3900344625778813,1.397611576175596,1.405094565356519,1.4124845993529345,1.4197828328726896,1.4269904062796197,1.4341084457717344,1.4411380635571853,1.448080358028054,1.454936413931975,1.4617073025416323,1.4683940818221468,1.4749977965963854,1.481519478708217,1.48796014718374,1.494320808390507,1.500602456194773,1.506806072116787,1.5129326254841586,1.5189830735833159,1.5249583618090838,1.5308594238124047,1.5366871816462224,1.5424425459095552,1.5481264158897783,1.5537396797031404,1.5592832144335325,1.5647578862695344,1.5701645506397588,1.5755040523465138,1.5807772256978043,1.5859848946376947,1.591127872875052,1.5962069640106893,1.6012229616629297,1.6061766495916119,1.611068801820553,1.6159001827584918,1.6206715473185296,1.625383641036086,1.6300372001853916,1.6346329518945308,1.6391716142590584,1.6436538964542031,1.648080498845677,1.6524521130991099,1.6567694222881226,1.66103310100106,1.665243815446395,1.669402223556827,1.673508975092083,1.6775647117404464,1.6815700672190197,1.6855256673727448,1.689432130272194,1.6932900663101431,1.697100078296947,1.70086276155473,1.7045787040104063,1.7082484862875453,1.7118726817970935,1.715451856826973,1.7189865706305638,1.7224773755140896,1.725924816922915,1.7293294335267746,1.732691757303939,1.7360123136243395,1.7392916213316567,1.7425301928243917,1.7457285341359288,1.7488871450136056,1.7520065189967975,1.7550871434940363,1.7581294998591668,1.7611340634665607,1.764101303785395,1.767031684453006,1.7699256633473353,1.7727836926584726,1.7756062189593125,1.7783936832753322,1.7811465211535022,1.7838651627303415,1.7865500327991277,1.7892015508762713,1.7918201312668667,1.7944061831294271,1.7969601105398179,1.7994823125543926,1.8019731832723473,1.8044331118972998,1.8068624827981024,1.8092616755689008,1.8116310650884466,1.813971021578673,1.8162819106625423,1.818564093421175,1.8208179264502706,1.8230437619158255,1.8252419476091593,1.827412827001259,1.8295567392964465,1.8316740194853793,1.833764998397395,1.8358300027522023]}],"text":"t from the brake command. The coil current rises to 1.73 A in 162 ms, the armature pulls in and the drum is free."},"time_scale":0.03333333333333333,"title":"The traction machine","units":{"answer":"s","power":"W"}}},"root":"building","title":"From the elevator to the electrons in its button","tours":[{"button":"Follow a press at floor 5","id":"press","steps":[{"at":0,"carrier":"electrons drifting through the a-spot","delay":0.0016,"focus":true,"hold":5,"level":"electrons","part":"spot","sim":[0,0.002],"text":"The finger pushes the dome onto the pad: silver meets silver at a spot 20 um across. The pull-up sends 0.702 mA through it; the electrons that carry it drift at a quarter of a millimetre per second while each races about at the Fermi speed. For 1.6 ms the contact bounces, making and breaking.","title":"The contact closes","unit":"m/s","value":0.0002380445262599708},{"at":0.0016,"carrier":"the voltage of the filter capacitor at the pin","delay":0.0087,"focus":true,"hold":5,"level":"input","part":"pin","sim":[0,0.0108],"text":"The bounce never reaches the pin: the 100 nF capacitor empties through 10 kOhm only while the contact is closed. The pin falls below its threshold once, 2.42 ms after the touch; the firmware takes the press after 8 equal samples a millisecond apart.","title":"Filtered and debounced at the pin","unit":"V","value":0.99},{"at":0.0103,"carrier":"differential voltage on the twisted pair","delay":0.0006291253985645836,"focus":true,"hold":5,"level":"board","part":"frame","sim":[0,0.0006291253985645836],"text":"The microcontroller hands the call to its CAN controller: identifier 0x185, floor 5, going down, a 15-bit check and 3 stuffed bits, 63 bits of 8 us. The transceiver drives each dominant bit as 2 V across the pair; at 0.64 c a bit is 1.5 km long, so the 24 m of shaft hold a sixtieth of one.","title":"A frame on the hall bus","unit":"bit","value":63},{"at":0.010929125398564584,"carrier":"estimated time of arrival of the chosen car","delay":0.005570874601435417,"focus":true,"hold":5,"level":"controller","part":"dispatcher","sim":[0,0.007570874601435417],"text":"The call waits for the dispatcher next 10 ms cycle. Car A, idle at floor 0, would arrive in 13.2 s; car B, doors open at 9 with calls at 8 and 7, in 42.6 s. Car A gets it.","title":"The dispatcher chooses car A","unit":"s","value":13.204166666666666},{"at":0.0165,"carrier":"acknowledge frame, then the LED current","delay":0.0006371253985645829,"focus":true,"hold":5,"level":"fixture","part":"lamp","sim":[0.0057,0.007837125398564584],"text":"An acknowledge frame goes back down the same pair to the fixture, whose microcontroller switches the ring on: the person sees the call registered 17.1 ms after pressing, well inside the tenth of a second that feels instant.","title":"The lamp acknowledges the call","unit":"A","value":0.01},{"at":0.0165,"carrier":"winding current","delay":0.040953571199032084,"focus":true,"hold":5,"level":"drive","part":"inverter","sim":[0,0.002],"text":"The contactors close in 40 ms; the IGBTs switch the 540 V link at 8 kHz and the current loop drives the windings to 11.5 A, the 919 N m that holds the car against its heavier counterweight, in under a millisecond.","title":"The drive takes the load","unit":"A","value":11.49216796875},{"at":0.057453571199032084,"carrier":"brake coil current","delay":0.1617882020958942,"focus":true,"hold":5,"level":"machine","part":"brake","sim":[0,0.1860564324102783],"text":"Only now, with the load held, may the brake lift. Its coil current rises with a time constant of 80 ms; at 1.73 A the magnet beats the springs and the armature crosses its 0.3 mm gap: the drum is free.","title":"The brake lifts","unit":"A","value":1.7320508075688772},{"at":0.21924177329492628,"carrier":"car speed","delay":10.9375,"focus":true,"hold":5,"level":"hoistway","part":"trail","sim":[0.21924177329492628,11.156741773294925],"text":"Jerk-limited: the acceleration builds at 1.5 m/s3 to 1 m/s2, the speed to 1.6 m/s, then the car cruises. The frames light up as it passes them.","title":"The car runs up five floors","unit":"m/s","value":1.6},{"at":11.156741773294925,"carrier":"position from the encoder counts: stop error","delay":2.2666666666666666,"focus":true,"hold":5,"level":"hoistway","part":"door","sim":[11.156741773294925,13.423408439961593],"text":"The mirror of the run-up brings the car to rest at 17.5 m; the machine encoder counts 0.19 mm of rope, so the sill stops within 0.38 mm of the landing, far inside the 10 mm allowed.","title":"Slowing and levelling at floor 5","unit":"m","value":0.0003834951969714103},{"at":13.423408439961593,"carrier":"door panel speed","delay":2.025,"focus":true,"hold":5,"level":"hoistway","part":"door","sim":[13.423408439961593,15.448408439961593],"text":"Level and stopped, the door operator opens car and landing doors together, 0.45 m each side at up to 0.4 m/s; the call is served and its lamp goes out, 15.4 s after the press.","title":"The doors open, the lamp goes out","unit":"m/s","value":0.4}],"title":"A press at floor 5"}]};
const qs = new URLSearchParams(location.search);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || qs.has("static");
const fixedT = qs.has("t") ? parseFloat(qs.get("t")) : null;
const cv = document.getElementById("view");
const gl = cv.getContext("webgl2", { antialias: false, alpha: false, depth: true, powerPreference: qs.has("low") ? "low-power" : "high-performance", preserveDrawingBuffer: qs.has("shot") });
if (!gl) {
  document.getElementById("stage").classList.add("nogl");
  document.getElementById("hint").textContent = "This page draws with WebGL2, which this browser does not offer; the levels are listed below.";
  document.documentElement.dataset.ready = "1";
  return;
}
/* shaders, hand-written GLSL ES 3.00 */
const GLSL_HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
const NOISE = `
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const VS_MESH = GLSL_HEAD + `
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_nrm;
layout(location = 2) in vec4 i0;
layout(location = 3) in vec4 i1;
layout(location = 4) in vec4 i2;
layout(location = 5) in vec4 i3;
layout(location = 6) in vec4 i4;
layout(location = 7) in vec4 i5;
layout(location = 8) in vec4 i6;
uniform mat4 u_vp;
uniform mat4 u_view;
uniform vec3 u_origin;
uniform float u_inv;
uniform float u_simt;
out vec3 v_wp;
out vec3 v_n;
out vec3 v_lp;
out vec3 v_lm;
out vec3 v_vn;
out float v_vz;
flat out vec4 v_i0;
flat out vec4 v_i1;
flat out vec4 v_i2;
flat out vec4 v_i3;
flat out vec4 v_i4;
flat out vec4 v_i5;
flat out vec4 v_i6;
uniform float u_px;
vec3 orient(vec3 p, float ax) { return ax < 0.5 ? p.zxy : ax < 1.5 ? p.yzx : p; }
vec3 spinv(vec3 q, float ax, float a) {
  float c = cos(a), s = sin(a);
  if (ax < 0.5) return vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
  if (ax < 1.5) return vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z);
  return vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z);
}
void main() {
  /* a part that appears on its arrival is not drawn before it, in any pass */
  if (i6.z > 0.5 && i3.w >= 0.0 && u_simt < i3.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float ax = i1.w;
  /* a part thinner than its minimum width in pixels is drawn that wide, so a fine axon or wire stays a line */
  vec3 sz = i1.xyz;
  if (i6.x > 0.0 && u_px > 0.0) { float vz0 = max(-(u_view * vec4((i0.xyz - u_origin) * u_inv, 1.0)).z, 1e-6); sz = max(sz, vec3(i6.x * u_px * vz0 / u_inv)); }
  vec3 q = orient(a_pos, ax) * sz;
  vec3 n = normalize(orient(a_nrm, ax) / max(sz, vec3(1e-30)));
  if (i4.z != 0.0 || i4.w != 0.0) {
    float ang = i4.w + u_simt * i4.z * 6.2831853;
    q = spinv(q + orient(vec3(i4.y, 0.0, 0.0), ax), ax, ang);
    n = spinv(n, ax, ang);
  }
  vec3 lm = q + i0.xyz;
  vec3 wp = (lm - u_origin) * u_inv;
  v_wp = wp; v_n = n; v_lp = a_pos; v_lm = lm;
  vec4 vp = u_view * vec4(wp, 1.0);
  v_vz = -vp.z; v_vn = mat3(u_view) * n;
  v_i0 = i0; v_i1 = vec4(sz, i1.w); v_i2 = i2; v_i3 = i3; v_i4 = i4; v_i5 = i5; v_i6 = i6;
  gl_Position = u_vp * vec4(wp, 1.0);
}`;
const FS_DEPTH = GLSL_HEAD + `
out vec4 o;
void main() { o = vec4(1.0); }`;
const FS_MESH = GLSL_HEAD + NOISE + `
in vec3 v_wp;
in vec3 v_n;
in vec3 v_lp;
in vec3 v_lm;
in vec3 v_vn;
in float v_vz;
flat in vec4 v_i0;
flat in vec4 v_i1;
flat in vec4 v_i2;
flat in vec4 v_i3;
flat in vec4 v_i4;
flat in vec4 v_i5;
flat in vec4 v_i6;
uniform vec4 u_mat[184];
uniform highp sampler2DShadow u_shadow;
uniform mat4 u_lvp;
uniform vec3 u_eye;
uniform vec3 u_ldir;
uniform float u_simt;
uniform float u_time;
uniform float u_thermal;
uniform float u_hover;
uniform vec2 u_trange;
uniform float u_alpha;
uniform float u_d;
uniform float u_fade;
uniform float u_shadows;
uniform float u_ghost;
uniform float u_fadePart;
uniform float u_fadeK;
layout(location = 0) out vec4 o_col;
layout(location = 1) out vec4 o_nd;
const float PI = 3.14159265;
vec3 env(vec3 r, float ro) {
  float w = 0.02 + ro * 0.55, k = 1.0 / (1.0 + ro * 6.0);
  vec3 c = mix(vec3(0.010, 0.012, 0.016), vec3(0.075, 0.085, 0.10), smoothstep(-0.35, 0.05, r.z));
  c = mix(c, vec3(0.16, 0.18, 0.21), smoothstep(0.05, 1.0, r.z));
  c += vec3(3.4, 3.3, 3.1) * k * smoothstep(0.93 - w, 0.96, dot(r, normalize(vec3(-0.45, -0.55, 0.70))));
  c += vec3(1.6, 2.4, 2.5) * k * smoothstep(0.90 - w, 0.95, dot(r, normalize(vec3(0.75, 0.55, 0.25))));
  c += vec3(1.3, 1.2, 1.1) * k * smoothstep(0.88 - w, 0.94, dot(r, normalize(vec3(0.2, -0.9, 0.15))));
  return c;
}
vec3 envBRDF(vec3 f0, float ro, float nv) {
  vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022), c1 = vec4(1.0, 0.0425, 1.04, -0.04);
  vec4 r = ro * c0 + c1; float a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a004 + r.zw; return f0 * ab.x + ab.y;
}
float ggx(float nh, float a) { float a2 = a * a; float d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d + 1e-7); }
float smithV(float nv, float nl, float a) { float k = a * 0.5; return 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k) + 1e-5); }
vec3 airy(float cosI, float d, float nf, float ns) {
  float sinT2 = (1.0 - cosI * cosI) / (nf * nf); float cosT = sqrt(max(0.0, 1.0 - sinT2));
  float r01 = (1.0 - nf) / (1.0 + nf), r12 = (nf - ns) / (nf + ns);
  vec3 ph = 4.0 * PI * nf * d * cosT / vec3(650e-9, 532e-9, 450e-9);
  vec3 cp = cos(ph);
  return (r01 * r01 + r12 * r12 + 2.0 * r01 * r12 * cp) / (1.0 + r01 * r01 * r12 * r12 + 2.0 * r01 * r12 * cp);
}
vec3 spectral(float w) { float x = clamp((w - 400.0) / 300.0, 0.0, 1.0); vec3 y = vec3(4.0 * (x - 0.75), 4.0 * (x - 0.5), 4.0 * (x - 0.25)); return max(1.0 - y * y, 0.0); }
vec3 grating(vec3 l, vec3 v, vec3 t, float pitch) {
  float u = abs(dot(l + v, t)) * pitch * 1e9; vec3 c = vec3(0.0);
  for (int m = 1; m <= 4; m++) { float w = u / float(m); c += spectral(w) * (w > 380.0 && w < 720.0 ? 1.0 / float(m) : 0.0); }
  return c;
}
vec3 inferno(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.0002, 0.0016, -0.0194), c1 = vec3(0.1065, 0.5639, 3.9327), c2 = vec3(11.6024, -3.9728, -15.9423);
  vec3 c3 = vec3(-41.7040, 17.4363, 44.3541), c4 = vec3(77.1629, -33.4023, -81.8073), c5 = vec3(-71.3194, 32.6260, 73.2095), c6 = vec3(25.1311, -12.2426, -23.0703);
  return max(c0 + t * (c1 + t * (c2 + t * (c3 + t * (c4 + t * (c5 + t * c6))))), 0.0);
}
float shadowAt(vec3 wp, vec3 n) {
  if (u_shadows < 0.5) return 1.0;
  vec4 lp = u_lvp * vec4(wp + n * 0.002, 1.0); vec3 p = lp.xyz / lp.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0, r = 2.2 / 2048.0, a = h13(gl_FragCoord.xyx) * 6.2831853;
  mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 k[12] = vec2[](vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621), vec2(0.962, -0.195), vec2(0.473, -0.480),
    vec2(0.519, 0.767), vec2(0.185, -0.893), vec2(0.507, 0.064), vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598));
  for (int i = 0; i < 12; i++) s += texture(u_shadow, vec3(p.xy + R * k[i] * r, p.z - 0.0015));
  return s / 12.0;
}
void main() {
  int m = int(v_i0.w + 0.5) * 4;
  vec4 M0 = u_mat[m], M1 = u_mat[m + 1], M2 = u_mat[m + 2], M3 = u_mat[m + 3];
  float type = M0.w;
  vec3 base = M0.rgb * v_i2.rgb;
  float metal = M1.x, ro = M1.y, f0d = M1.z, coat = M1.w;
  vec3 N = normalize(v_n), V = normalize(u_eye - v_wp), L = normalize(u_ldir);
  if (!gl_FrontFacing) N = -N;
  vec3 em = vec3(0.0);
  vec3 lm = v_lm, sz = v_i1.xyz, lp = v_lp;
  vec3 at = abs(N);
  vec2 fuv = at.z > 0.5 ? lm.xy : at.y > 0.5 ? lm.xz : lm.yz;
  float px = max(fwidth(fuv.x), fwidth(fuv.y)) + 1e-30;
  float alpha = v_i2.a;
  if (abs(v_i4.x - u_fadePart) < 0.5) alpha *= u_fadeK;
  vec3 extraSpec = vec3(0.0), filmF0 = vec3(0.0);
  float useFilm = 0.0;
  /* bevelled edges: the normal turns over the last radius of each face */
  float rad = (v_i4.z == 0.0 && v_i4.w == 0.0) ? v_i4.y : 0.0;
  if (rad > 0.0 && type != 4.0) {
    vec3 e = (0.5 - abs(lp)) * sz; vec3 bn = vec3(0.0);
    for (int i = 0; i < 3; i++) { if (at[i] < 0.5 && e[i] < rad) { vec3 d = vec3(0.0); d[i] = sign(lp[i]); bn += d * (1.0 - e[i] / rad); } }
    N = normalize(N + bn * 0.9);
  }
  if (type == 1.0) {
    /* brushed metal: fine streaks along x, faded out once a streak is under a pixel */
    float s = vnoise(vec3(fuv.x * 900.0, fuv.y * 52000.0, 0.0)), f = clamp(1.0 - px * 20000.0, 0.0, 1.0);
    base *= 0.93 + 0.12 * s * f + 0.04 * (1.0 - f); ro = clamp(ro + (s - 0.5) * 0.12 * f, 0.05, 1.0);
  } else if (type == 2.0) {
    /* solder mask over a board: traces on a 1.27 mm grid under the mask, vias, the core showing on the edges */
    if (at.z < 0.5) { base = vec3(0.42, 0.36, 0.17); ro = 0.7; coat = 0.0; }
    else {
      vec2 g = fuv / M2.x; vec2 c = floor(g); float hh = h13(vec3(c, 3.0));
      vec2 f = fract(g); float tw = 0.12, fa = clamp(1.0 - px / M2.x * 3.0, 0.0, 1.0);
      float tr = hh < 0.45 ? step(abs(f.y - 0.5), tw) : hh < 0.9 ? step(abs(f.x - 0.5), tw) : 0.0;
      float via = step(length(f - 0.5), 0.2) * step(0.93, h13(vec3(c, 7.0)));
      base = mix(base, base * vec3(1.9, 1.7, 1.25) + vec3(0.02, 0.03, 0.0), tr * 0.45 * fa);
      base = mix(base, vec3(0.9, 0.62, 0.25), via * fa); metal = mix(metal, 1.0, via * fa);
    }
  } else if (type == 3.0) {
    /* silicon die under its passivation: the film thickness drifts over the die (Airy colour that sweeps across it), memory arrays tile into banks of bright wiring with dark decoder gutters, logic is a fine mottle of cell rows, the top metal power straps run across both; the regular arrays diffract in the plane of their rows */
    float d = v_i5.y > 0.0 ? v_i5.y : M2.y, pitch = v_i5.z > 0.0 ? v_i5.z : M2.z;
    float arr = step(pitch, 0.0000007), top = step(0.5, at.z);
    vec2 blk = floor(fuv / M2.x); float bh = h13(vec3(blk, 11.0));
    float drift = fbm(vec3(fuv / 0.0025, 3.0)), mott = fbm(vec3(fuv / 0.00008, 9.0));
    vec2 bank = fuv / vec2(0.00034, 0.00021), bf = fract(bank); float bid = h13(vec3(floor(bank), 5.0));
    float fBank = clamp(1.0 - px / 0.00006, 0.0, 1.0), fFine = clamp(1.0 - px / 0.000012, 0.0, 1.0);
    float gutter = 1.0 - step(0.06, bf.x) * step(bf.x, 0.94) * step(0.08, bf.y) * step(bf.y, 0.92);
    vec2 sub = fract(fuv / vec2(0.000085, 0.000052)); float subg = 1.0 - step(0.08, sub.x) * step(0.1, sub.y);
    float rows = step(0.5, fract(fuv.y / 0.000018 + h13(vec3(floor(fuv.x / 0.00004), floor(fuv.y / 0.000018), 2.0)) * 0.3));
    float strap = step(fract(fuv.x / 0.00012), 0.13) * fBank;
    vec3 T1 = abs(N.z) > 0.5 ? vec3(1, 0, 0) : vec3(0, 0, 1), T2 = cross(N, T1), Tg = bh < 0.5 ? T1 : T2, Bg = cross(N, Tg);
    float inPlane = exp(-pow(dot(L + V, Bg), 2.0) * 24.0);
    extraSpec = grating(L, V, Tg, pitch * (0.9 + 0.2 * bh)) * inPlane * mix(0.25, 1.0, arr) * (1.0 - gutter * arr * fBank);
    float dd = d * (0.9 + 0.2 * drift + 0.04 * (mott - 0.5) * (1.0 - arr));
    filmF0 = airy(max(dot(N, V), 0.0), dd, 1.46, 4.0); useFilm = 1.0;
    vec3 wiring = vec3(0.075, 0.07, 0.05) * (0.8 + 0.4 * bid) * (1.0 - 0.6 * subg * fFine);
    vec3 logic = vec3(0.03, 0.03, 0.035) + vec3(0.07, 0.06, 0.05) * (mott * 0.7 + rows * 0.3 * fFine);
    base = mix(logic, mix(wiring, vec3(0.015, 0.015, 0.02), gutter * fBank), arr);
    base = mix(base, vec3(0.2, 0.19, 0.18), strap * 0.35);
    filmF0 = mix(filmF0, filmF0 * 0.8 + vec3(0.06), arr * (1.0 - gutter * fBank) * 0.5 + strap * 0.3);
    base = mix(vec3(0.03, 0.032, 0.04), base, top); extraSpec *= top; filmF0 = mix(vec3(0.33), filmF0, top);
    metal = 0.0; ro = mix(0.16 + 0.1 * mott, 0.08, arr) - 0.04 * strap;
  } else if (type == 5.0) {
    /* tissue: sulci and vessels from ridged noise, light scattered under the surface */
    vec3 q = lm / M2.x; float r1 = 1.0 - abs(fbm(q) * 2.0 - 1.0);
    float ves = smoothstep(0.92, 0.985, 1.0 - abs(fbm(q * 2.7 + 5.0) * 2.0 - 1.0));
    base = mix(base, base * 0.45, smoothstep(0.75, 0.98, r1) * 0.8);
    base = mix(base, vec3(0.35, 0.02, 0.03), ves * 0.75);
    N = normalize(N + 0.35 * vec3(dFdx(r1), dFdy(r1), 0.0) / (px / M2.x + 1e-6) * 0.02);
  } else if (type == 6.0) {
    /* stranded steel rope: six strands laid in a helix */
    float ang = atan(lp.y, lp.x), s = sin(ang * 6.0 + lp.z * sz.z / M2.x * 6.2831853);
    base *= 0.75 + 0.25 * s; ro = clamp(ro + 0.1 * s, 0.05, 1.0);
  } else if (type == 9.0) {
    /* lipid membrane: head groups in a close packing, glossy and slightly iridescent */
    vec2 g = fuv / M2.x; vec2 f = fract(g + vec2(0.5 * floor(g.y), 0.0)) - 0.5;
    float hd = smoothstep(0.42, 0.25, length(f)) * clamp(1.0 - px / M2.x * 2.0, 0.0, 1.0);
    base = mix(base * 0.6, base * 1.25, hd); extraSpec = airy(max(dot(N, V), 0.0), M2.y, 1.45, 1.34) * 0.6;
  } else if (type == 10.0) {
    /* mould compound of a chip package: a fine speckle, and the laser marking on its top */
    base *= 0.85 + 0.3 * vnoise(vec3(fuv / 0.00004, 2.0));
    if (at.z > 0.5) { vec2 g = (lm.xy - v_i0.xy) / max(sz.x, sz.y); float row = step(abs(fract(g.y * 7.0) - 0.5), 0.12) * step(abs(g.y), 0.22) * step(abs(g.x), 0.3) * step(0.35, vnoise(vec3(g * 90.0, 3.0))); base += vec3(0.09) * row; }
  } else if (type == 11.0) {
    /* windings: enamelled copper turns */
    float s = 0.5 + 0.5 * sin(dot(lm, vec3(1.0)) / M2.x * 6.2831853); base *= 0.7 + 0.4 * s; ro = 0.25 + 0.2 * s;
  } else if (type == 12.0) {
    /* plasma of colour charge: a flowing glow */
    float fl = fbm(lm / M2.x + vec3(0.0, 0.0, u_time * 0.7));
    em += base * (1.5 + 2.5 * fl) * M3.w;
  }
  /* after its leave time a part is dark again and keeps no tint */
  float gone = v_i6.y >= 0.0 && u_simt >= v_i6.y ? 1.0 : 0.0, lit = (v_i3.w >= 0.0 && u_simt < v_i3.w ? 0.0 : 1.0) * (1.0 - gone);
  float emit = v_i3.x * (M3.w > 0.0 ? M3.w : 1.0) * lit;
  if (v_i5.x > 0.0 && v_i3.w < 0.0) emit *= step(0.5, fract(u_simt * v_i5.x + v_i4.w / 6.2831853));
  em += base * emit;
  if (type == 7.0) em += base * M3.w * max(v_i3.x, 0.3) * lit;
  /* the wave of a simulation: a part lights up when it switches */
  if (v_i3.w >= 0.0 && gone < 0.5) {
    /* with a pulse rate the arrival repeats at that rate and leaves no tint */
    float per = v_i5.x > 0.0 ? 1.0 / v_i5.x : 0.0, ts = per > 0.0 ? mod(u_simt - v_i3.w, per) : u_simt - v_i3.w;
    float a = smoothstep(0.0, u_fade, ts), fl = a * exp(-max(ts, 0.0) / (u_fade * 5.0));
    em += vec3(0.05, 0.85, 0.70) * fl * 3.0; if (per == 0.0) base = mix(base, vec3(0.04, 0.45, 0.4), a * 0.35);
  }
  /* current: a flow of light along the part */
  if (v_i3.z > 0.0) { float fl = vnoise(vec3((lm - v_i0.xyz) / max(max(sz.x, sz.y), sz.z) * 6.0) - vec3(u_simt * v_i5.w, 0.0, 0.0)); em += vec3(0.25, 0.75, 1.0) * v_i3.z * (0.5 + fl) * 0.6; }
  float nv = max(dot(N, V), 1e-4), nl = max(dot(N, L), 0.0);
  vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0);
  float a = max(ro * ro, 0.002);
  vec3 f0 = useFilm > 0.5 ? filmF0 : mix(vec3(f0d), base, metal);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  float sh = shadowAt(v_wp, N);
  vec3 kd = (1.0 - F) * (1.0 - metal);
  vec3 diffuse = base / PI;
  float wrap = type == 5.0 ? 0.45 : 0.0;
  float nlw = max((dot(N, L) + wrap) / (1.0 + wrap), 0.0);
  vec3 col = (kd * diffuse * nlw + F * ggx(nh, a) * smithV(nv, nl, a) * nl) * vec3(2.5, 2.4, 2.3) * sh;
  if (type == 5.0) col += M3.rgb * pow(max(0.0, dot(V, -L) * 0.5 + 0.5), 3.0) * 0.6 * sh;
  vec3 R = reflect(-V, N);
  vec3 spec = env(R, ro) * envBRDF(f0, ro, nv);
  vec3 irr = env(N, 1.0) * 1.1 + vec3(0.02);
  col += kd * base * irr + spec + extraSpec * env(R, ro) * 0.6 + extraSpec * nl * sh * 0.5;
  if (coat > 0.0) { float fc = 0.04 + 0.96 * pow(1.0 - nv, 5.0); col = col * (1.0 - fc * coat) + env(R, 0.05) * fc * coat + coat * ggx(nh, 0.02) * smithV(nv, nl, 0.02) * nl * 0.04 * vec3(3.0) * sh; }
  if (type == 4.0) { float fr = 0.04 + 0.96 * pow(1.0 - nv, 5.0); col = env(R, ro) * fr + base * 0.04; alpha *= clamp(0.10 + fr * 1.3, 0.0, 1.0); }
  if (u_ghost > 0.5 || v_i2.a < 0.99) { float rim = pow(1.0 - nv, 2.0); col = mix(col, vec3(0.2, 0.8, 0.75) * rim * 1.2 + col * 0.4, 0.5 * (1.0 - v_i2.a)); }
  col += em;
  if (u_thermal > 0.5) {
    float T = v_i3.y > 0.0 ? v_i3.y : u_trange.x;
    vec3 rel = (lm - v_i0.xyz) / max(sz, vec3(1e-30));
    float edge = 1.0 - 0.18 * dot(rel, rel) * 4.0;
    float tt = (u_trange.x + (T - u_trange.x) * edge - u_trange.x) / max(u_trange.y - u_trange.x, 1e-6);
    tt += 0.03 * (vnoise(lm / max(max(sz.x, sz.y), 1e-30) * 5.0 + vec3(0.0, 0.0, u_time * 0.6)) - 0.5);
    col = inferno(tt) * (0.55 + 0.45 * nlw) * 2.2 + col * 0.08;
  }
  if (abs(v_i4.x - u_hover) < 0.5) col += vec3(0.1, 0.9, 0.8) * (0.35 + 0.9 * pow(1.0 - nv, 2.0));
  o_col = vec4(col, alpha * u_alpha);
  o_nd = vec4(normalize(v_vn), v_vz);
}`;
const VS_QUAD = GLSL_HEAD + `
out vec2 v_uv;
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_BG = GLSL_HEAD + NOISE + `
in vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
layout(location = 0) out vec4 o_col;
layout(location = 1) out vec4 o_nd;
void main() {
  vec2 p = (v_uv - vec2(0.42, 0.62)) * vec2(u_res.x / u_res.y, 1.0);
  vec3 c = mix(vec3(0.030, 0.050, 0.065), vec3(0.004, 0.006, 0.010), smoothstep(0.0, 1.25, length(p)));
  c += vec3(0.0, 0.012, 0.010) * vnoise(vec3(v_uv * 3.0, u_time * 0.03));
  o_col = vec4(c, 1.0); o_nd = vec4(0.0, 0.0, 1.0, 0.0);
}`;
const FS_SSAO = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_nd;
uniform vec2 u_tan;
uniform float u_radius;
uniform vec3 u_k[12];
out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 posAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * u_tan * z, -z); }
void main() {
  vec4 nd = texture(u_nd, v_uv);
  if (nd.w <= 0.0) { o = vec4(1.0); return; }
  vec3 p = posAt(v_uv, nd.w), n = normalize(nd.xyz);
  float a = h(gl_FragCoord.xy) * 6.2831853;
  vec3 r = normalize(vec3(cos(a), sin(a), 0.0)); vec3 t = normalize(r - n * dot(r, n)); vec3 b = cross(n, t);
  float occ = 0.0, rad = u_radius * nd.w;
  for (int i = 0; i < 12; i++) {
    vec3 s = p + mat3(t, b, n) * u_k[i] * rad;
    vec2 uv = (s.xy / (-s.z) / u_tan) * 0.5 + 0.5;
    float z = texture(u_nd, uv).w;
    if (z <= 0.0) continue;
    float dz = -s.z - z;
    occ += (dz > rad * 0.03 ? 1.0 : 0.0) * smoothstep(0.0, 1.0, rad / abs(nd.w - z));
  }
  o = vec4(vec3(1.0 - occ / 12.0), 1.0);
}`;
const FS_BLUR = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_src;
uniform vec2 u_px;
out vec4 o;
void main() { vec4 s = vec4(0.0); for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) s += texture(u_src, v_uv + (vec2(x, y) + 0.5) * u_px); o = s / 16.0; }`;
const FS_DOWN = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_src;
uniform vec2 u_px;
uniform float u_first;
uniform float u_thresh;
out vec4 o;
vec3 tap(vec2 o2) { return texture(u_src, v_uv + o2 * u_px).rgb; }
void main() {
  vec3 c = tap(vec2(0.0)) * 0.125 + (tap(vec2(-1, -1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1)) + tap(vec2(1, 1))) * 0.125
    + (tap(vec2(-2, 0)) + tap(vec2(2, 0)) + tap(vec2(0, -2)) + tap(vec2(0, 2))) * 0.0625
    + (tap(vec2(-2, -2)) + tap(vec2(2, -2)) + tap(vec2(-2, 2)) + tap(vec2(2, 2))) * 0.03125;
  if (u_first > 0.5) { float l = max(c.r, max(c.g, c.b)); float k = max(l - u_thresh, 0.0); k = k * k / (l * 4.0 * 0.5 + 1e-4) + max(l - u_thresh - 0.5, 0.0); c *= k / max(l, 1e-4); }
  o = vec4(min(c, vec3(60.0)), 1.0);
}`;
const FS_UP = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_src;
uniform vec2 u_px;
out vec4 o;
void main() {
  vec3 c = texture(u_src, v_uv).rgb * 4.0;
  c += (texture(u_src, v_uv + vec2(-1, 0) * u_px).rgb + texture(u_src, v_uv + vec2(1, 0) * u_px).rgb + texture(u_src, v_uv + vec2(0, -1) * u_px).rgb + texture(u_src, v_uv + vec2(0, 1) * u_px).rgb) * 2.0;
  c += texture(u_src, v_uv + vec2(-1, -1) * u_px).rgb + texture(u_src, v_uv + vec2(1, -1) * u_px).rgb + texture(u_src, v_uv + vec2(-1, 1) * u_px).rgb + texture(u_src, v_uv + vec2(1, 1) * u_px).rgb;
  o = vec4(c / 16.0, 1.0);
}`;
const FS_DOF = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_src;
uniform sampler2D u_nd;
uniform vec2 u_px;
uniform float u_focus;
uniform float u_aperture;
out vec4 o;
float coc(float z) { return z <= 0.0 ? 1.0 : clamp(abs(z - u_focus) / z * u_aperture, 0.0, 1.0); }
void main() {
  float c0 = coc(texture(u_nd, v_uv).w); vec3 s = texture(u_src, v_uv).rgb; float w = 1.0;
  for (int i = 0; i < 24; i++) {
    float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) / sqrt(24.0);
    vec2 uv = v_uv + vec2(cos(a), sin(a)) * r * 9.0 * u_px;
    float c = coc(texture(u_nd, uv).w);
    float k = smoothstep(r - 0.15, r, max(c, c0 * 0.5));
    s += texture(u_src, uv).rgb * k; w += k;
  }
  o = vec4(s / w, c0);
}`;
const FS_FINAL = GLSL_HEAD + `
in vec2 v_uv;
uniform sampler2D u_col;
uniform sampler2D u_nd;
uniform sampler2D u_ao;
uniform sampler2D u_bloom;
uniform sampler2D u_dof;
uniform float u_useAo;
uniform float u_useDof;
uniform float u_bloomK;
uniform float u_exposure;
uniform float u_time;
uniform float u_focus;
uniform float u_aperture;
out vec4 o;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 c = texture(u_col, v_uv).rgb;
  float z = texture(u_nd, v_uv).w;
  if (u_useDof > 0.5) { float k = z <= 0.0 ? 1.0 : clamp(abs(z - u_focus) / z * u_aperture, 0.0, 1.0); c = mix(c, texture(u_dof, v_uv).rgb, smoothstep(0.05, 0.5, k)); }
  if (u_useAo > 0.5 && z > 0.0) { float ao = texture(u_ao, v_uv).r; float l = dot(c, vec3(0.3, 0.6, 0.1)); c *= mix(ao, 1.0, clamp(l - 1.5, 0.0, 1.0)) * 0.85 + 0.15; }
  c += texture(u_bloom, v_uv).rgb * u_bloomK;
  c = aces(c * u_exposure);
  vec2 q = v_uv - 0.5; c *= 1.0 - 0.38 * dot(q, q) * 1.6;
  c += (fract(sin(dot(v_uv * 913.0 + u_time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
const VS_PART = GLSL_HEAD + `
layout(location = 0) in vec4 a_seed;
uniform mat4 u_vp;
uniform mat4 u_view;
uniform vec3 u_origin;
uniform float u_inv;
uniform float u_simt;
uniform vec3 u_c;
uniform vec3 u_s;
uniform int u_axis;
uniform float u_speed;
uniform float u_therm;
uniform float u_jit;
uniform float u_psize;
uniform float u_scale;
out float v_k;
out vec3 v_col;
uniform vec3 u_color;
uniform vec3 u_color2;
void main() {
  vec3 r = a_seed.xyz;
  float len = u_s[u_axis];
  float along = fract(r[u_axis] + u_simt * u_speed / len * (0.75 + 0.5 * a_seed.w));
  vec3 p = r; p[u_axis] = along;
  float w = u_therm / max(u_jit, 1e-30) * 0.05;
  vec3 j = vec3(sin(u_simt * w * (1.0 + r.y) + r.z * 40.0), sin(u_simt * w * (1.3 + r.z) + r.x * 30.0), sin(u_simt * w * (0.8 + r.x) + r.y * 50.0));
  vec3 lm = u_c + (p - 0.5) * u_s + j * u_jit;
  lm = clamp(lm, u_c - u_s * 0.5, u_c + u_s * 0.5);
  vec3 wp = (lm - u_origin) * u_inv;
  vec4 vp = u_view * vec4(wp, 1.0);
  gl_Position = u_vp * vec4(wp, 1.0);
  gl_PointSize = clamp(u_psize * u_inv * u_scale / max(-vp.z, 1e-6), 1.5, 48.0);
  v_k = smoothstep(0.0, 0.06, along) * smoothstep(1.0, 0.94, along);
  v_col = a_seed.w < 0.5 ? u_color : u_color2;
}`;
const FS_PART = GLSL_HEAD + `
in float v_k;
in vec3 v_col;
uniform float u_alpha;
uniform float u_glow;
out vec4 o;
void main() { vec2 d = gl_PointCoord - 0.5; float g = exp(-dot(d, d) * 18.0); o = vec4(v_col * g * u_glow * v_k * u_alpha, 1.0); }`;
const VS_LINE = GLSL_HEAD + `
layout(location = 0) in vec4 a_p;
uniform mat4 u_vp;
uniform vec3 u_origin;
uniform float u_inv;
out float v_s;
void main() { v_s = a_p.w; gl_Position = u_vp * vec4((a_p.xyz - u_origin) * u_inv, 1.0); }`;
const FS_LINE = GLSL_HEAD + `
in float v_s;
uniform float u_simt;
uniform float u_freq;
uniform vec3 u_color;
uniform float u_alpha;
out vec4 o;
void main() { float d = 0.35 + 0.65 * pow(0.5 + 0.5 * sin((v_s * 14.0 - u_simt * u_freq) * 6.2831853), 6.0); o = vec4(u_color * d * u_alpha, 1.0); }`;
const FS_VOL = GLSL_HEAD + NOISE + `
in vec3 v_wp;
flat in vec4 v_i0;
flat in vec4 v_i1;
flat in vec4 v_i3;
flat in vec4 v_i5;
uniform vec3 u_eye;
uniform vec3 u_origin;
uniform float u_inv;
uniform float u_simt;
uniform float u_alpha;
out vec4 o;
void main() {
  vec3 c = (v_i0.xyz - u_origin) * u_inv, h = v_i1.xyz * u_inv * 0.5;
  vec3 rd = normalize(v_wp - u_eye), ro = u_eye - c;
  vec3 inv = 1.0 / rd, t0 = (-h - ro) * inv, t1 = (h - ro) * inv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(max(tn.x, tn.y), tn.z), 0.0), b = min(min(tf.x, tf.y), tf.z);
  if (b <= a) discard;
  float acc = 0.0, dt = (b - a) / 8.0, sc = max(max(h.x, h.y), h.z);
  for (int i = 0; i < 8; i++) {
    vec3 p = (ro + rd * (a + dt * (float(i) + 0.5))) / (h * 2.0);
    acc += (0.45 + 0.55 * vnoise(p * 5.0 - vec3(u_simt * v_i5.w, 0.0, 0.0))) * dt / sc;
  }
  float k = v_i3.z * acc * 0.45;
  o = vec4(mix(vec3(0.1, 0.55, 1.0), vec3(0.8, 1.0, 1.0), clamp(k * 0.5, 0.0, 1.0)) * k * u_alpha, 1.0);
}`;
/* the GL layer: programs, meshes, render targets */
const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const M4 = {
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(r, n, f) { const o = new Float32Array(16); o[0] = 1 / r; o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(eye, at, up) {
    const z = V3.norm(V3.sub(eye, at)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x), o = new Float32Array(16);
    o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2];
    o[12] = -V3.dot(x, eye); o[13] = -V3.dot(y, eye); o[14] = -V3.dot(z, eye); o[15] = 1; return o;
  },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
};
function compile(src, type) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader: " + gl.getShaderInfoLog(s));
  return s;
}
function program(vs, fs) {
  const p = gl.createProgram(); gl.attachShader(p, compile(vs, gl.VERTEX_SHADER)); gl.attachShader(p, compile(fs, gl.FRAGMENT_SHADER)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link: " + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace("[0]", ""); u[nm] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
function use(pr, vals) {
  gl.useProgram(pr.p);
  for (const k in vals) {
    const l = pr.u[k]; if (!l) continue; const v = vals[k];
    if (typeof v === "number") gl.uniform1f(l, v);
    else if (v.t === "i") gl.uniform1i(l, v.v);
    else if (v.length === 16 && !v.arr) gl.uniformMatrix4fv(l, false, v);
    else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v);
    else if (v.v3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v);
  }
}
const I = v => ({ t: "i", v });

/* unit meshes: a box, a cylinder along z and a sphere, all inside [-0.5, 0.5] */
function meshCube() {
  const P = [], N = [], X = [];
  const f = (n, u, v) => { const b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 3; i++) { P.push((n[i] + u[i] * a + v[i] * c) * 0.5); N.push(n[i]); } } X.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  f([1, 0, 0], [0, 1, 0], [0, 0, 1]); f([-1, 0, 0], [0, 0, 1], [0, 1, 0]); f([0, 1, 0], [0, 0, 1], [1, 0, 0]);
  f([0, -1, 0], [1, 0, 0], [0, 0, 1]); f([0, 0, 1], [1, 0, 0], [0, 1, 0]); f([0, 0, -1], [0, 1, 0], [1, 0, 0]);
  return { P, N, X };
}
function meshCyl(M) {
  const P = [], N = [], X = [];
  for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push(c * 0.5, s * 0.5, -0.5, c * 0.5, s * 0.5, 0.5); N.push(c, s, 0, c, s, 0); }
  for (let i = 0; i < M; i++) { const b = i * 2; X.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  for (const z of [-0.5, 0.5]) {
    const c0 = P.length / 3; P.push(0, 0, z); N.push(0, 0, Math.sign(z));
    for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI; P.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5, z); N.push(0, 0, Math.sign(z)); }
    for (let i = 0; i < M; i++) z > 0 ? X.push(c0, c0 + 1 + i, c0 + 2 + i) : X.push(c0, c0 + 2 + i, c0 + 1 + i);
  }
  return { P, N, X };
}
function meshSphere(A, B) {
  const P = [], N = [], X = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
    const t = j / B * Math.PI, p = i / A * 2 * Math.PI, n = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)];
    P.push(n[0] * 0.5, n[1] * 0.5, n[2] * 0.5); N.push(...n);
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
  return { P, N, X };
}
const FLOATS = 28;
function meshBufs(m) {
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.P), gl.STATIC_DRAW);
  const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.N), gl.STATIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  const big = m.P.length / 3 > 65535; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(m.X) : new Uint16Array(m.X), gl.STATIC_DRAW);
  return { pb, nb, ib, count: m.X.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
}
let lastInst = null;
function batchVao(mb, data) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, mb.pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, mb.nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mb.ib);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); lastInst = inst;
  for (let k = 0; k < 7; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, FLOATS * 4, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
  gl.bindVertexArray(null);
  return vao;
}
/* a render target: colour textures and an optional depth buffer */
function target(w, h, fmts, depth) {
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  const tex = fmts.map((f, i) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    return t;
  });
  let db = null;
  if (depth === true) { db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db); }
  else if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  if (fmts.length) gl.drawBuffers(fmts.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return { fb, tex, db, w, h };
}
function free(t) { if (!t) return; gl.deleteFramebuffer(t.fb); t.tex.forEach(x => gl.deleteTexture(x)); if (t.db) gl.deleteRenderbuffer(t.db); }
/* levels: each scene node becomes instances of a unit mesh, particles, field lines or a tube */
const MI = {}; T.mats.forEach((m, i) => { MI[m.name] = i; });
const MAT = new Float32Array(184 * 4);
T.mats.forEach((m, i) => {
  const o = i * 16;
  MAT.set([m.base[0], m.base[1], m.base[2], m.type, m.metal, m.rough, m.f0, m.coat], o);
  MAT.set([m.p[0], m.p[1], m.p[2], m.p[3], m.sss[0], m.sss[1], m.sss[2], m.emit], o + 8);
});
function lin(c) { if (Array.isArray(c)) return c.map(x => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); const v = parseInt(String(c).slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); }
const AX = { x: 0, y: 1, z: 2 };
function thinAxis(s) { return s[0] <= s[1] && s[0] <= s[2] ? 0 : s[1] <= s[2] ? 1 : 2; }
function rand(i, k) { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }

function bounds(ns) {
  const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const n of ns) for (let i = 0; i < 3; i++) { b.min[i] = Math.min(b.min[i], n.at[i]); b.max[i] = Math.max(b.max[i], n.at[i] + n.size[i]); }
  return b;
}
function partOf(n) { return n.part !== undefined ? n.part : n.id; }

/* the instance record of one solid */
function inst(out, n, c, s, l, extra) {
  const m = MI[n.mat] !== undefined ? MI[n.mat] : MI["default"], mb = T.mats[m].base;
  let tint = [1, 1, 1];
  if (n.color) { const c2 = lin(n.color); tint = c2.map((x, i) => Math.min(60, x / Math.max(mb[i], 0.02))); }
  const ax = n.axis !== undefined ? AX[n.axis] : (n.kind === "cyl" || n.kind === "cylinder") ? thinAxis(s) : 2;
  const a = n.ghost ? 0.18 : n.alpha !== undefined ? n.alpha : 1;
  const e = extra || {};
  out.push(c[0], c[1], c[2], m, s[0], s[1], s[2], ax, tint[0], tint[1], tint[2], a,
    n.emit || 0, n.heat || 0, n.current || 0, e.arrive !== undefined ? e.arrive : (n.arrive !== undefined ? n.arrive : -1),
    l.pick[partOf(n)] !== undefined ? l.pick[partOf(n)] : -10, e.offset !== undefined ? e.offset : (n.radius || 0), n.spin || 0, e.phase !== undefined ? e.phase : (n.phase || 0),
    n.pulse || 0, n.film || 0, n.grating || 0, n.flow_speed || 0.5,
    n.min_px || 0, e.leave !== undefined ? e.leave : (n.leave !== undefined ? n.leave : -1), n.appear ? 1 : 0, 0);
}
/* the edges and regions of a level (scene3d): a region is a see-through box with lit edges and its label, never picked; an edge an arc between the centres of its ends, coloured by its kind, glowing and pulsing when highlighted */
const KINDC = ["#2DD4BF", "#F59E0B", "#60A5FA", "#F472B6", "#A3E635", "#C084FC"];
function kindColor(k) { let h = 0; for (const ch of String(k || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return KINDC[h % KINDC.length]; }
function expandScene(l) {
  if (l.expanded) return; l.expanded = true;
  const rs = l.regions || [], es = l.edges || [];
  if (!rs.length && !es.length) return;
  const solid = l.scene.filter(n => n.at && n.size), fb = bounds(solid), diag = V3.len(V3.sub(fb.max, fb.min)) || 1, box = {}, ext = [];
  solid.forEach(n => { box[n.id] = { min: n.at, max: V3.add(n.at, n.size) }; });
  rs.forEach(r => {
    let b;
    if (r.at && r.size) b = { min: r.at, max: V3.add(r.at, r.size) };
    else { const ins = solid.filter(n => (r.contains || []).includes(n.id)); if (!ins.length) return; const bb = bounds(ins), p = diag * 0.012 * Math.max(1, 4 - (r.level || 0)); b = { min: V3.sub(bb.min, [p, p, p]), max: V3.add(bb.max, [p, p, p]) }; }
    box[r.id] = b;
    const lv = r.level || 0, col = r.color || KINDC[(lv + 2) % KINDC.length], s = V3.sub(b.max, b.min), t = diag * (lv ? 0.0012 : 0.0018), id = "region:" + r.id;
    ext.push({ id, part: id, kind: "box", at: b.min, size: s, mat: "glass", alpha: 0.05, color: col, region: true, label: r.label || r.id, data: Object.assign({ region: r.id, level: lv, holds: (r.contains || []).join(", ") }, r.data || {}) });
    for (let k = 0; k < 3; k++) {
      const a = (k + 1) % 3, c = (k + 2) % 3;
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const at = [0, 0, 0], sz = [0, 0, 0];
        at[k] = b.min[k]; sz[k] = s[k]; at[a] = b.min[a] + u * s[a] - t / 2; sz[a] = t; at[c] = b.min[c] + v * s[c] - t / 2; sz[c] = t;
        ext.push({ id: id + ":" + k + u + v, part: id, kind: "box", at, size: sz, mat: "default", color: col, emit: 0.5, region: true });
      }
    }
  });
  es.forEach((e, i) => {
    const a = box[e.from], b = box[e.to]; if (!a || !b) return;
    const ca = V3.mul(V3.add(a.min, a.max), 0.5), cb = V3.mul(V3.add(b.min, b.max), 0.5), h = V3.len(V3.sub(cb, ca)) * 0.18, path = [];
    for (let j = 0; j <= 12; j++) { const u = j / 12, p = V3.add(ca, V3.mul(V3.sub(cb, ca), u)); p[2] += 4 * h * u * (1 - u); path.push(p); }
    ext.push({ id: "edge:" + i, kind: "tube", path, radius: e.radius || diag * (e.highlight ? 0.004 : 0.0022), mat: "default", color: e.color || kindColor(e.kind), emit: e.highlight ? 0.9 : 0.3, pulse: e.highlight ? 1.2 : 0 });
  });
  l.scene = l.scene.concat(ext);
}
function buildLevel(l) {
  if (l.built) return l;
  expandScene(l);
  /* a tube without its box gets the box of its path and radius */
  for (const n of l.scene) if (n.kind === "tube" && n.path && (!n.at || !n.size)) { const r = n.radius || 0.001, lo = [0, 1, 2].map(k => Math.min(...n.path.map(p => p[k])) - r), hi = [0, 1, 2].map(k => Math.max(...n.path.map(p => p[k])) + r); n.at = lo; n.size = hi.map((x, k) => x - lo[k]); }
  l.pick = {}; l.parts = [];
  for (const n of l.scene) { const p = partOf(n); if (n.label !== undefined && l.pick[p] === undefined && n.kind !== "particles" && n.kind !== "field") { l.pick[p] = l.parts.length; l.parts.push({ part: p, label: n.label, nodes: [] }); } }
  for (const n of l.scene) { const k = l.pick[partOf(n)]; if (k !== undefined) l.parts[k].nodes.push(n); }
  l.parts.forEach(p => { p.box = bounds(p.nodes.filter(n => n.kind !== "particles" && n.kind !== "field")); p.child = (l.children || {})[p.part]; p.gap = (l.gaps || {})[p.part]; p.region = p.nodes.some(n => n.region); p.data = (p.nodes.find(n => n.data) || {}).data; });
  l.parts.forEach(p => { p.box0 = p.box; p.moving = p.nodes.some(n => n.track && n.track.move); });
  const fb = l.frame ? bounds(l.scene.filter(n => partOf(n) === l.frame)) : bounds(l.scene.filter(n => n.kind !== "field"));
  l.c = V3.mul(V3.add(fb.min, fb.max), 0.5); l.rad = V3.len(V3.sub(fb.max, fb.min)) / 2;
  const B = { cube: [[], []], cyl: [[], []], sphere: [[], []] };
  l.parts3 = []; l.lines = []; l.tubes = []; l.trk = [];
  const tmax = [];
  for (const n of l.scene) {
    const tr = (n.ghost || n.mat === "glass" || (n.alpha !== undefined && n.alpha < 1) || (n.track && n.track.alpha)) ? 1 : 0;
    if (n.heat) tmax.push(n.heat);
    if (n.kind === "particles") { l.parts3.push(particleNode(n)); continue; }
    if (n.kind === "field") { l.lines.push(fieldNode(n)); continue; }
    if (n.kind === "tube") { const t = tubeNode(n, l); l.tubes.push(t); if (n.track) l.trk.push({ n, tube: t, idx: 0, c: [0, 0, 0] }); continue; }
    if (n.kind === "array") {
      const o = n.of || {}, cnt = n.count || [1, 1, 1], pt = n.pitch || [0, 0, 0], sz = o.size || n.size, kind = o.kind || "box";
      const el = Object.assign({}, n, o, { kind });
      const b = B[kind === "cyl" || kind === "cylinder" ? "cyl" : kind === "sphere" ? "sphere" : "cube"][tr];
      let k = 0;
      for (let z = 0; z < cnt[2]; z++) for (let y = 0; y < cnt[1]; y++) for (let x = 0; x < cnt[0]; x++, k++) {
        if (n.holes && rand(k, 5) < n.holes) continue;
        const c = [n.at[0] + x * pt[0] + sz[0] / 2, n.at[1] + y * pt[1] + sz[1] / 2, n.at[2] + z * pt[2] + sz[2] / 2];
        const ex = {};
        if (n.arrive_list) ex.arrive = n.arrive_list[k] !== undefined ? n.arrive_list[k] : -1;
        if (n.phase_list && n.phase_list[k] !== undefined) ex.phase = n.phase_list[k];
        if (n.leave_list && n.leave_list[k] !== undefined) ex.leave = n.leave_list[k];
        if (n.spin_offset !== undefined) { ex.offset = n.spin_offset; ex.phase = k / (cnt[0] * cnt[1] * cnt[2]) * 2 * Math.PI; c[0] = n.at[0] + sz[0] / 2; c[1] = n.at[1] + sz[1] / 2; c[2] = n.at[2] + sz[2] / 2; }
        if (n.track) l.trk.push({ n, mesh: b === B.cyl[tr] ? "cyl" : b === B.sphere[tr] ? "sphere" : "cube", tr, idx: b.length / FLOATS, c: c.slice() });
        inst(b, el, c, sz, l, ex);
      }
      continue;
    }
    const kind = n.kind === "cyl" || n.kind === "cylinder" ? "cyl" : n.kind === "sphere" ? "sphere" : "cube";
    if (n.track) l.trk.push({ n, mesh: kind, tr, idx: B[kind][tr].length / FLOATS, c: V3.add(n.at, V3.mul(n.size, 0.5)) });
    inst(B[kind][tr], n, V3.add(n.at, V3.mul(n.size, 0.5)), n.size, l);
  }
  l.trange = l.trange || [293, Math.max(330, ...tmax)];
  l.batches = [];
  for (const k of ["cube", "cyl", "sphere"]) for (const tr of [0, 1]) if (B[k][tr].length) l.batches.push({ mesh: k, tr, data: new Float32Array(B[k][tr]), n: B[k][tr].length / FLOATS });
  l.tubes.forEach(t => { t.batch = { mesh: t.mesh, tr: t.tr, data: t.data, n: 1 }; l.batches.push(t.batch); });
  /* each tracked instance finds its batch: the solids by mesh and see-through bucket, a tube its own */
  for (const e of l.trk) e.batch = e.tube ? e.tube.batch : l.batches.find(b => b.mesh === e.mesh && b.tr === e.tr);
  l.vol = [];
  for (const b of l.batches) for (let i = 0; i < b.n; i++) if (b.data[i * FLOATS + 14] > 0) l.vol.push(...b.data.subarray(i * FLOATS, (i + 1) * FLOATS));
  l.volData = new Float32Array(l.vol);
  l.built = true;
  return l;
}
function particleNode(n) {
  const f = n.flow || {}, cnt = Math.max(1, Math.min(f.count || n.count || 200, 12000));
  const seeds = new Float32Array(cnt * 4);
  for (let i = 0; i < cnt; i++) seeds.set([rand(i, 1), rand(i, 2), rand(i, 3), (f.mix || 0) > rand(i, 4) ? 1 : rand(i, 6) * 0.49], i * 4);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const sp = f.speed || 0;
  return { vao, cnt, c: V3.add(n.at, V3.mul(n.size, 0.5)), s: n.size, axis: AX[f.axis || "x"], speed: sp * (f.sign || 1), therm: f.thermal || 0, jit: f.jitter || 0,
    psize: f.size || Math.min(...n.size) * 0.3, color: lin(f.color || n.color || "#7fd8ff"), color2: lin(f.color2 || f.color || n.color || "#7fd8ff"), glow: f.glow || 3, node: n, from: f.from !== undefined ? f.from : n.from, until: f.until !== undefined ? f.until : n.until };
}
function fieldNode(n) {
  const f = n.field || {}, c = V3.add(n.at, V3.mul(n.size, 0.5)), ax = AX[f.axis || "z"], u = (ax + 1) % 3, v = (ax + 2) % 3;
  const s = Math.max(n.size[u], n.size[v]) / 2, h = n.size[ax] / 2, pts = [], L = f.lines || 8;
  const P = (r, z, a) => { const p = c.slice(); p[u] += r * Math.cos(a); p[v] += r * Math.sin(a); p[ax] += z; return p; };
  const seg = (list) => { for (let i = 0; i + 1 < list.length; i++) { pts.push(...list[i], i / list.length, ...list[i + 1], (i + 1) / list.length); } };
  if (f.kind === "dipole" || f.kind === "coil") {
    for (let k = 0; k < L; k++) for (const sc of [0.35, 0.6, 0.85]) {
      const a = k / L * 2 * Math.PI, R = s * sc * 2.2, list = [];
      for (let i = 0; i <= 40; i++) { const t = 0.12 * Math.PI + i / 40 * 0.76 * Math.PI, r = R * Math.sin(t) * Math.sin(t); list.push(P(r * Math.sin(t), Math.min(h, Math.max(-h, r * Math.cos(t) * h / s)), a)); }
      seg(list);
    }
  } else if (f.kind === "loop") {
    for (let k = 1; k <= L; k++) { const list = []; for (let i = 0; i <= 48; i++) list.push(P(s * k / L, (k % 3 - 1) * h * 0.5, i / 48 * 2 * Math.PI)); seg(list); }
  } else {
    for (let k = 0; k < L; k++) for (let j = 0; j < L; j++) { const p0 = c.slice(); p0[u] += (k / (L - 1) - 0.5) * n.size[u]; p0[v] += (j / (L - 1) - 0.5) * n.size[v]; const a = p0.slice(), b = p0.slice(); a[ax] -= h; b[ax] += h; seg([a, V3.mul(V3.add(a, b), 0.5), b]); }
  }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  return { vao, n: pts.length / 4, color: lin(f.color || n.color || "#2dd4bf"), freq: f.freq || 0.3 };
}
function tubeNode(n, l) {
  const path = n.path, r = n.radius || 0.001, M = 10, P = [], N = [], X = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], t = V3.norm(V3.sub(b, a));
    const up = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = V3.norm(V3.cross(up, t)), y = V3.cross(t, x);
    for (let k = 0; k <= M; k++) { const g = k / M * 2 * Math.PI, d = V3.add(V3.mul(x, Math.cos(g)), V3.mul(y, Math.sin(g))); P.push(...V3.add(path[i], V3.mul(d, r))); N.push(...d); }
  }
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
  const mesh = meshBufs({ P, N, X }), data = [];
  inst(data, Object.assign({}, n, { kind: "tube", axis: "z" }), [0, 0, 0], [1, 1, 1], l);
  return { mesh, data: new Float32Array(data), tr: n.ghost ? 1 : 0 };
}

/* where each level sits in its parent: the twin of the part it details, else centred in the box of that part at true scale */
function place(l) {
  if (l.off) return l.off;
  if (!l.parent) { l.off = [0, 0, 0]; return l.off; }
  const p = buildLevel(T.nodes[l.parent]); buildLevel(l);
  const pp = p.parts[p.pick[l.part]], pb = pp ? pp.box : bounds(p.scene), fr = bounds(l.scene.filter(n => n.kind !== "field"));
  const twin = pp && l.scene.find(n => n.id === pp.nodes[0].id && n.kind === pp.nodes[0].kind);
  l.off = twin ? V3.sub(pp.nodes[0].at, twin.at)
    : [pb.min[0] + (pb.max[0] - pb.min[0] - (fr.max[0] - fr.min[0])) / 2 - fr.min[0], pb.min[1] + (pb.max[1] - pb.min[1] - (fr.max[1] - fr.min[1])) / 2 - fr.min[1], pb.min[2] - fr.min[2]];
  return l.off;
}
function pathTo(id) { const out = []; let x = T.nodes[id]; while (x) { out.unshift(x.id); x = x.parent ? T.nodes[x.parent] : null; } return out; }
/* the renderer: shadow map, scene with materials, see-through parts, particles, field lines, glow volumes, then ambient occlusion, depth of field, bloom and tone mapping */
const hdr = !!gl.getExtension("EXT_color_buffer_float");
gl.getExtension("OES_texture_float_linear");
const CF = hdr ? gl.RGBA16F : gl.RGBA8;
const PR = {
  mesh: program(VS_MESH, FS_MESH), depth: program(VS_MESH, FS_DEPTH), bg: program(VS_QUAD, FS_BG), ssao: program(VS_QUAD, FS_SSAO),
  blur: program(VS_QUAD, FS_BLUR), down: program(VS_QUAD, FS_DOWN), up: program(VS_QUAD, FS_UP), dof: program(VS_QUAD, FS_DOF),
  fin: program(VS_QUAD, FS_FINAL), part: program(VS_PART, FS_PART), line: program(VS_LINE, FS_LINE), vol: program(VS_MESH, FS_VOL)
};
const MB = { cube: meshBufs(meshCube()), cyl: meshBufs(meshCyl(40)), sphere: meshBufs(meshSphere(28, 16)) };
const quadVao = gl.createVertexArray();
const KER = new Float32Array(36);
for (let i = 0; i < 12; i++) { const a = rand(i, 9) * 6.2831853, z = rand(i, 10), r = Math.sqrt(1 - z * z), s = 0.25 + 0.75 * Math.pow((i + 1) / 12, 2); KER.set([Math.cos(a) * r * s, Math.sin(a) * r * s, z * s], i * 3); }
KER.v3 = true;
MAT.arr = true;
function prepare(l) {
  buildLevel(l);
  if (l.ready) return l;
  for (const b of l.batches) { b.mb = typeof b.mesh === "string" ? MB[b.mesh] : b.mesh; b.vao = batchVao(b.mb, b.data); b.buf = lastInst; }
  if (l.volData.length) l.volVao = batchVao(MB.cube, l.volData);
  l.ready = true; return l;
}
let RT = null, SH = null;
function targets(W, H) {
  if (RT && RT.W === W && RT.H === H) return RT;
  if (RT) { free(RT.main); free(RT.fwd); free(RT.ao); free(RT.ao2); free(RT.dof); RT.bl.forEach(free); }
  const main = target(W, H, [CF, gl.RGBA16F], true);
  const fwd = target(W, H, [], main.db); gl.bindFramebuffer(gl.FRAMEBUFFER, fwd.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, main.tex[0], 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  const h2 = [Math.max(1, W >> 1), Math.max(1, H >> 1)];
  const bl = []; let w = h2[0], h = h2[1]; for (let i = 0; i < 5; i++) { bl.push(target(w, h, [CF])); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
  RT = { W, H, main, fwd, ao: target(h2[0], h2[1], [gl.RGBA8]), ao2: target(h2[0], h2[1], [gl.RGBA8]), dof: target(h2[0], h2[1], [CF]), bl };
  return RT;
}
function shadowTarget() {
  if (SH) return SH;
  const fb = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, 2048, 2048);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  SH = { fb, t }; return SH;
}
function tex(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return I(unit); }
function quad(pr, vals, t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : RT.W, t ? t.h : RT.H); use(pr, vals); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3); }

/* one frame: cam has eye (view units, target at the origin), view and projection; layers [{l, alpha, origin, fade}] */
/* a track: keyframes over level time (t, seconds) of a node: move (a displacement from where it is declared), emit, alpha, color; linear between keys, held before the first and after the last, or held to each key with step */
function trackAt(tk, key, t) {
  const ts = tk.t, vs = tk[key]; if (!ts || !vs || !vs.length) return undefined;
  const n = Math.min(ts.length, vs.length); if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
  let i = 1; while (i < n - 1 && ts[i] < t) i++;
  const a = vs[i - 1], b = vs[i]; if (tk.step) return a;
  const u = (t - ts[i - 1]) / ((ts[i] - ts[i - 1]) || 1);
  if (typeof a === "number") return a + (b - a) * u;
  if (typeof a === "string") { const x = lin(a), y = lin(b); return x.map((v, k) => v + (y[k] - v) * u); }
  return a.map((v, k) => v + (b[k] - v) * u);
}
function applyTracks(l, t) {
  if (!l.trk || !l.trk.length || l.trkT === t) return; l.trkT = t;
  const dirty = new Set(), moved = {};
  for (const e of l.trk) {
    if (!e.batch) continue;
    const tk = e.n.track, d = e.batch.data, o = e.idx * FLOATS;
    const mv = trackAt(tk, "move", t); if (mv) { for (let k = 0; k < 3; k++) d[o + k] = e.c[k] + mv[k]; moved[partOf(e.n)] = mv; }
    const em = trackAt(tk, "emit", t); if (em !== undefined) d[o + 12] = em;
    const al = trackAt(tk, "alpha", t); if (al !== undefined) d[o + 11] = al;
    const co = trackAt(tk, "color", t); if (co !== undefined) { const c = typeof co === "string" ? lin(co) : (e.n.track.color && typeof e.n.track.color[0] === "string" ? co : lin(co)), mb = T.mats[d[o + 3]].base; for (let k = 0; k < 3; k++) d[o + 8 + k] = Math.min(60, c[k] / Math.max(mb[k], 0.02)); }
    dirty.add(e.batch);
  }
  for (const b of dirty) if (b.buf) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data); }
  for (const p of l.parts) if (p.moving && moved[p.part]) { const mv = moved[p.part]; p.box = { min: V3.add(p.box0.min, mv), max: V3.add(p.box0.max, mv) }; }
}
function render(cam, layers, opt) {
  for (const ly of layers) if (ly.l.ready) applyTracks(ly.l, ly.simt);
  const W = cv.width, H = cv.height, rt = targets(W, H), q = opt.q;
  const common = { u_view: cam.view, u_vp: cam.vp, u_inv: 1 / cam.d, u_eye: cam.eye, u_time: opt.time, u_px: 2 * Math.tan(cam.fov / 2) / Math.max(1, cv.height) };
  /* shadows from the key light */
  const Ld = V3.norm([-0.45, -0.6, 0.85]);
  const lv = M4.look(V3.mul(Ld, cam.shadowR * 3), [0, 0, 0], Math.abs(Ld[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1]);
  const lvp = M4.mul(M4.ortho(cam.shadowR, 0.01, cam.shadowR * 6), lv);
  if (q.shadows) {
    const sh = shadowTarget(); gl.bindFramebuffer(gl.FRAMEBUFFER, sh.fb); gl.viewport(0, 0, 2048, 2048);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    for (const ly of layers) { if (ly.alpha < 0.5) continue; use(PR.depth, Object.assign({}, common, { u_vp: lvp, u_origin: ly.origin, u_simt: ly.simt }));
      for (const b of ly.l.batches) if (!b.tr) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); } }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  /* the scene: background, then every opaque part */
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.main.fb); gl.viewport(0, 0, W, H);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); quad(PR.bg, { u_res: [W, H], u_time: opt.time }, rt.main);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  const shadowU = tex(5, q.shadows ? shadowTarget().t : null);
  const meshU = ly => Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_mat: MAT, u_shadow: shadowU, u_lvp: lvp, u_ldir: Ld, u_thermal: opt.thermal ? 1 : 0,
    u_hover: ly.hover !== undefined ? ly.hover : -1, u_trange: ly.l.trange, u_alpha: ly.alpha, u_d: cam.d, u_fade: ly.l.fade || 0.02, u_shadows: q.shadows ? 1 : 0, u_ghost: 0,
    u_fadePart: ly.fadePart !== undefined ? ly.fadePart : -99, u_fadeK: ly.fadeK !== undefined ? ly.fadeK : 1 });
  for (const ly of layers) {
    if (ly.alpha < 0.995) continue;
    use(PR.mesh, meshU(ly));
    for (const b of ly.l.batches) if (!b.tr) { if (b.mesh !== "cube") gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); }
  }
  /* see-through parts and levels fading in or out, then light: particles, field lines, glow volumes */
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fwd.fb); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE);
  for (const ly of layers) {
    if (ly.alpha < 0.005) continue;
    use(PR.mesh, meshU(ly));
    for (const b of ly.l.batches) if (b.tr || ly.alpha < 0.995) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); }
  }
  gl.blendFunc(gl.ONE, gl.ONE);
  const asp = W / H;
  for (const ly of layers) {
    if (ly.alpha < 0.005) continue;
    for (const p of ly.l.parts3) {
      /* particles run only between their start and end times, when they have them */
      if ((p.from !== undefined && ly.simt < p.from) || (p.until !== undefined && ly.simt >= p.until)) continue;
      use(PR.part, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_c: p.c, u_s: p.s, u_axis: I(p.axis), u_speed: p.speed, u_therm: p.therm, u_jit: p.jit,
        u_psize: p.psize, u_scale: H / 2 / Math.tan(cam.fov / 2), u_color: p.color, u_color2: p.color2, u_alpha: ly.alpha, u_glow: p.glow }));
      gl.bindVertexArray(p.vao); gl.drawArrays(gl.POINTS, 0, Math.round(p.cnt * (q.particles || 1)));
    }
    for (const f of ly.l.lines) { use(PR.line, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_freq: f.freq, u_color: f.color, u_alpha: ly.alpha * 1.6 })); gl.bindVertexArray(f.vao); gl.drawArrays(gl.LINES, 0, f.n); }
    if (ly.l.volVao) {
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      use(PR.vol, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_alpha: ly.alpha }));
      gl.bindVertexArray(ly.l.volVao); gl.drawElementsInstanced(gl.TRIANGLES, MB.cube.count, MB.cube.type, 0, ly.l.volData.length / FLOATS);
      gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE);
    }
  }
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  /* post: ambient occlusion, depth of field, bloom, tone mapping */
  const half = [1 / rt.ao.w, 1 / rt.ao.h];
  if (q.ssao) {
    quad(PR.ssao, { u_nd: tex(0, rt.main.tex[1]), u_tan: [Math.tan(cam.fov / 2) * asp, Math.tan(cam.fov / 2)], u_radius: 0.045, u_k: KER }, rt.ao);
    quad(PR.blur, { u_src: tex(0, rt.ao.tex[0]), u_px: half }, rt.ao2);
  }
  if (q.dof) quad(PR.dof, { u_src: tex(0, rt.main.tex[0]), u_nd: tex(1, rt.main.tex[1]), u_px: half, u_focus: cam.focus, u_aperture: cam.aperture }, rt.dof);
  if (q.bloom) {
    let src = rt.main.tex[0], px = [1 / W, 1 / H];
    rt.bl.forEach((t, i) => { quad(PR.down, { u_src: tex(0, src), u_px: px, u_first: i === 0 ? 1 : 0, u_thresh: 1.1 }, t); src = t.tex[0]; px = [1 / t.w, 1 / t.h]; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = rt.bl.length - 1; i > 0; i--) { const s = rt.bl[i], d = rt.bl[i - 1]; quad(PR.up, { u_src: tex(0, s.tex[0]), u_px: [1 / s.w, 1 / s.h] }, d); }
    gl.disable(gl.BLEND);
  }
  quad(PR.fin, { u_col: tex(0, rt.main.tex[0]), u_nd: tex(1, rt.main.tex[1]), u_ao: tex(2, rt.ao2.tex[0]), u_bloom: tex(3, rt.bl[0].tex[0]), u_dof: tex(4, rt.dof.tex[0]),
    u_useAo: q.ssao ? 1 : 0, u_useDof: q.dof ? 1 : 0, u_bloomK: q.bloom ? 0.32 : 0, u_exposure: 1.0, u_time: opt.time % 100, u_focus: cam.focus, u_aperture: cam.aperture }, null);
}
/* navigation: a level in view, flights down into a part and back up, orbit, hover and labels */
const FOV = 0.62;
const nav = { cur: T.root, trans: null, daz: 0, del: 0, hover: -1, sel: null, arrived: performance.now(), queue: [], tour: null, zoom: 1, pin: -1 };
const labelsEl = document.getElementById("labels"), tipEl = document.getElementById("tip"), crumbsEl = document.getElementById("crumbs"), hintEl = document.getElementById("hint"), hint0 = hintEl.textContent;
const panel = document.getElementById("panel"), scaleEl = document.getElementById("scale"), stepEl = document.getElementById("step");
function fit(l, W, H) { return l.rad / Math.sin(FOV / 2) * (W >= H ? 1.05 : 1.05 * H / W * 0.85); }
function dirOf(az, el) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)]; }
function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function lerp(a, b, t) { return a + (b - a) * t; }

/* the camera and the layers drawn: one level, or a parent and its child during a flight */
function view(now, W, H) {
  const tr = nav.trans;
  let P, C = null, e = 0;
  if (tr) { e = smooth((now - tr.t0) / tr.dur); if (tr.dir < 0) e = 1 - e; P = T.nodes[tr.parent]; C = T.nodes[tr.child]; }
  else P = T.nodes[nav.cur];
  prepare(P); if (C) { prepare(C); place(C); }
  let c, d, az, el, focusL = P;
  if (!C) {
    c = P.c; d = fit(P, W, H) * nav.zoom; az = P.az + nav.daz; el = P.el + nav.del;
    const fz = tourFocus(P, now);
    if (fz) { const pc = V3.mul(V3.add(fz.b.min, fz.b.max), 0.5), pd = Math.max(V3.len(V3.sub(fz.b.max, fz.b.min)) / 2 / Math.sin(FOV / 2) * 1.6, d * 0.04); c = V3.add(c, V3.mul(V3.sub(pc, c), fz.k)); d = Math.exp(lerp(Math.log(d), Math.log(Math.min(pd, d)), fz.k)); }
  }
  else {
    const da = fit(P, W, H), db = fit(C, W, H), cb = V3.add(C.c, C.off);
    d = Math.exp(lerp(Math.log(da), Math.log(db), e));
    const s = Math.abs(da - db) > da * 1e-9 ? (da - d) / (da - db) : e;
    c = V3.add(P.c, V3.mul(V3.sub(cb, P.c), s));
    az = lerp(P.az, C.az, e) + nav.daz * (1 - Math.abs(e - (tr.dir > 0 ? 0 : 1))); el = lerp(P.el, C.el, e) + nav.del * (1 - Math.abs(e - (tr.dir > 0 ? 0 : 1)));
    focusL = e > 0.5 ? C : P;
  }
  el = Math.max(-80, Math.min(88, el));
  const dir = dirOf(az, el), eye = dir, up = Math.abs(dir[2]) > 0.995 ? [0, 1, 0] : [0, 0, 1];
  const vw = M4.look(eye, [0, 0, 0], up), pj = M4.persp(FOV, W / H, 0.01, 80);
  const flying = C ? Math.sin(e * Math.PI) : 0;
  const cam = { eye, view: vw, vp: M4.mul(pj, vw), d, fov: FOV, c, base: P, focus: 1, aperture: flying * 0.9, shadowR: Math.min(12, 1.25 * (C && e > 0.5 ? C.rad : P.rad) / d + 0.2) };
  const layers = [];
  const pAlpha = C ? 1 - smooth((e - 0.45) / 0.4) : 1;
  const tP = levelTime(P, now), lp = { l: P, alpha: pAlpha, origin: c, simt: tP };
  if (C) { lp.fadePart = P.pick[C.part]; lp.fadeK = 1 - smooth((e - 0.1) / 0.3); }
  else lp.hover = nav.hover >= 0 ? nav.hover : nav.pin;
  layers.push(lp);
  if (C) layers.push({ l: C, alpha: smooth((e - 0.12) / 0.4), origin: V3.sub(c, C.off), simt: levelTime(C, now) });
  return { cam, layers, e, P, C };
}
/* the simulated time of a level: shown seconds since it came into view, looped, times its time scale */
function levelTime(l, now) {
  const s = tourNow(l);
  if (s && s.sim && fixedT === null && !reduce) { const k = Math.max(0, Math.min(1, (now - nav.tour.t0) / ((s.hold || 5) * 1000))); return s.sim[0] + (s.sim[1] - s.sim[0]) * k; }
  if (s && s.sim) return s.sim[1];
  const loop = l.loop || 8, ts = fixedT !== null ? fixedT : reduce ? loop * 0.55 : ((now - nav.arrived) / 1000) % loop;
  return ts * (l.time_scale || 1);
}
/* the step of the trace on this level, when one plays here: its sim [from, to] runs the level time over the hold; focus moves the camera onto its part */
function tourNow(l) { const tr = nav.tour; if (!tr || nav.trans) return null; const s = tr.steps[tr.i]; return s && s.level === l.id ? s : null; }
function tourFocus(l, now) {
  const s = tourNow(l); if (!s || !s.focus || s.part === undefined || l.pick[s.part] === undefined) return null;
  const k = reduce ? 1 : smooth((now - nav.tour.t0) / 1400);
  return { b: l.parts[l.pick[s.part]].box, k };
}
function go(id, how) {
  if (!T.nodes[id] || id === nav.cur && !nav.trans) return;
  nav.queue = [];
  /* another scene of the switch: no flight between them, the view changes at once */
  if (pathTo(id)[0] !== pathTo(nav.cur)[0]) { nav.trans = null; nav.cur = id; arrive(); return; }
  const a = pathTo(nav.trans ? (nav.trans.dir > 0 ? nav.trans.child : nav.trans.parent) : nav.cur), b = pathTo(id);
  let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
  for (let i = a.length - 1; i >= k; i--) nav.queue.push({ parent: T.nodes[a[i]].parent, child: a[i], dir: -1 });
  for (let i = k; i < b.length; i++) nav.queue.push({ parent: T.nodes[b[i]].parent, child: b[i], dir: 1 });
  if (!nav.trans) next(how);
}
function next(how) {
  const s = nav.queue.shift();
  if (!s) return;
  const fast = how === "jump" || reduce;
  if (fast) { nav.cur = s.dir > 0 ? s.child : s.parent; nav.trans = null; arrive(); next(how); return; }
  nav.trans = Object.assign(s, { t0: performance.now(), dur: (nav.tour ? 1300 : 1700) * (nav.queue.length ? 0.7 : 1) });
}
function arrive() {
  nav.arrived = performance.now(); nav.daz = 0; nav.del = 0; nav.hover = -1; nav.zoom = 1; nav.pin = -1; nav.sel = null;
  const l = T.nodes[nav.cur]; prepare(l);
  const pa = pathTo(nav.cur), h = "#/" + (pa[0] === T.root ? pa.slice(1) : pa).join("/");
  hintEl.textContent = l.browse ? "Hover a part for its data · scroll to zoom · drag to turn" : hint0;
  if (location.hash !== h && !(location.hash === "" && h === "#/")) history.replaceState(null, "", h);
  showPanel(l); crumbs(); stats.reset();
}
function up() { const l = T.nodes[nav.cur]; if (l.parent) go(l.parent); }
function dive(part) { const l = T.nodes[nav.cur], ch = (l.children || {})[part]; if (ch) go(ch); else { nav.sel = part; nav.pin = l.pick[part] !== undefined ? l.pick[part] : -1; showPanel(l); } }

/* picking: the ray through the pointer against each part box, in the own metres of the level */
function pick(mx, my, W, H, cam) {
  if (nav.trans) return -1;
  const l = T.nodes[nav.cur], t = Math.tan(FOV / 2), x = (mx / W * 2 - 1) * t * W / H, y = (1 - my / H * 2) * t;
  const f = V3.norm(V3.sub([0, 0, 0], cam.eye)), r = V3.norm(V3.cross(f, Math.abs(cam.eye[2]) > 0.995 ? [0, 1, 0] : [0, 0, 1])), u = V3.cross(r, f);
  const dir = V3.norm(V3.add(f, V3.add(V3.mul(r, x), V3.mul(u, y)))), o = V3.add(cam.c, V3.mul(cam.eye, cam.d));
  let best = -1, bt = Infinity;
  l.parts.forEach((p, i) => { if (p.region || p.nodes.every(n => n.ghost)) return; const t0 = hitBox(o, dir, p.box); if (t0 < bt) { bt = t0; best = i; } });
  return best;
}
/* where a ray enters a box, or Infinity */
function hitBox(o, dir, b) {
  let t0 = 0, t1 = Infinity;
  for (let k = 0; k < 3; k++) { const a = (b.min[k] - o[k]) / dir[k], c = (b.max[k] - o[k]) / dir[k]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
  return t1 >= t0 ? t0 : Infinity;
}
/* the boxes of the solid nodes of a part, an array by its whole extent; its own box when it has many nodes or moves */
function solidBoxes(q) {
  if (q.sboxes) return q.sboxes;
  const ns = q.nodes.filter(n => n.at && n.size && !n.ghost && !(n.alpha < 0.9) && n.kind !== "particles" && n.kind !== "field");
  if (q.moving || ns.length > 48 || !ns.length) return [q.box];
  q.sboxes = ns.map(n => { if (n.kind !== "array") return { min: n.at, max: V3.add(n.at, n.size) }; const o = n.of || {}, c = n.count || [1, 1, 1], pt = n.pitch || [0, 0, 0], sz = o.size || n.size; return { min: n.at, max: [0, 1, 2].map(k => n.at[k] + (c[k] - 1) * pt[k] + sz[k]) }; });
  return q.sboxes;
}
/* whether another solid part hides a point from the eye */
function hidden(l, p, pt, o) {
  const d = V3.sub(pt, o), len = V3.len(d), dir = V3.mul(d, 1 / len);
  /* a part whose box holds the point or the whole part is its housing, not in the way */
  const inside = (b, x) => [0, 1, 2].every(k => x[k] >= b.min[k] - 1e-12 && x[k] <= b.max[k] + 1e-12);
  /* a part hides the point when the ray meets one of its own solid nodes, not merely its box (a part of many nodes, or a moving one, by its box) */
  return l.parts.some(q => q !== p && !q.region && !q.nodes.every(n => n.ghost || n.alpha < 0.9) && !inside(q.box, pt) && !(inside(q.box, p.box.min) && inside(q.box, p.box.max)) && hitBox(o, dir, q.box) < len * 0.985 && solidBoxes(q).some(b => !inside(b, pt) && hitBox(o, dir, b) < len * 0.985));
}
function project(cam, p, W, H) {
  const v = cam.view, x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], z = v[2] * p[0] + v[6] * p[1] + v[10] * p[2] + v[14];
  if (z > -0.01) return null; const f = H / 2 / Math.tan(FOV / 2); return [W / 2 + x / -z * f, H / 2 - y / -z * f, -z];
}
/* labels of the level in view, one per part, the larger first, none on top of another */
const labelEls = new Map();
function labels(cam, W, H, fade) {
  const l = T.nodes[nav.cur], placed = [], seen = new Set();
  const order = l.parts.map((p, i) => ({ p, i, s: V3.len(V3.sub(p.box.max, p.box.min)) })).sort((a, b) => b.s - a.s);
  for (const { p, i } of order) {
    /* the first anchor that is on screen and not hidden: the top of the part, its middle, the top of each of its nodes */
    const eyeL = V3.add(cam.c, V3.mul(cam.eye, cam.d)), cx = (p.box.min[0] + p.box.max[0]) / 2, cy = (p.box.min[1] + p.box.max[1]) / 2;
    const an = p.nodes.find(n => n.anchor), mv = p.moving ? V3.sub(p.box.min, p.box0.min) : [0, 0, 0];
    /* a declared anchor (a point in the metres of the level, on the node that names it) comes first */
    const cands = (an ? [V3.add(an.anchor, mv)] : []).concat([[cx, cy, p.box.max[2]], [cx, cy, (p.box.min[2] + p.box.max[2]) / 2]].concat(p.nodes.filter(n => n.at && n.size).slice(0, 6).map(n => [n.at[0] + n.size[0] / 2, n.at[1] + n.size[1] / 2, n.at[2] + n.size[2]])));
    let top = cands[0], s = project(cam, V3.mul(V3.sub(top, cam.c), 1 / cam.d), W, H), vis = false;
    for (const c of cands) { const sc = project(cam, V3.mul(V3.sub(c, cam.c), 1 / cam.d), W, H); if (sc && sc[0] > 0 && sc[0] < W && sc[1] > 0 && sc[1] < H && !hidden(l, p, c, eyeL)) { top = c; s = sc; vis = true; break; } }
    let el = labelEls.get(l.id + "/" + p.part);
    if (!el) {
      el = document.createElement("button"); el.type = "button"; el.className = "lab" + (p.child ? " can" : p.gap ? " gap" : "");
      el.innerHTML = "<i></i>" + esc(p.label); el.addEventListener("click", () => dive(p.part));
      el.addEventListener("mouseenter", () => { nav.hover = i; }); el.addEventListener("mouseleave", () => { nav.hover = -1; });
      labelsEl.appendChild(el); labelEls.set(l.id + "/" + p.part, el);
    }
    seen.add(el);
    const wpx = s ? V3.len(V3.sub(p.box.max, p.box.min)) / cam.d / s[2] * H : 0;
    /* a label whose anchor is on screen is kept inside the margins; a part that leads to a lower level is labelled however small */
    if (s && vis) s = [Math.max(40, Math.min(W - 40, s[0])), Math.max(96, Math.min(H - 70, s[1])), s[2]];
    let ok = s && fade > 0.02 && (wpx > 18 || i === nav.hover || p.child) && (i === nav.hover || vis);
    if (ok) { const w = p.label.length * 7 + 26; ok = !placed.some(r => Math.abs(r[0] - s[0]) < (r[2] + w) / 2 + 4 && Math.abs(r[1] - s[1]) < 22); if (ok) placed.push([s[0], s[1], w]); }
    el.style.opacity = ok ? String(fade) : "0"; el.style.pointerEvents = ok && fade > 0.5 ? "auto" : "none";
    if (ok) el.style.transform = "translate(" + Math.round(s[0]) + "px," + Math.round(s[1] - 14) + "px) translate(-50%,-100%)";
    el.classList.toggle("hot", i === nav.hover);
  }
  for (const [k, el] of labelEls) if (!seen.has(el)) { el.style.opacity = "0"; el.style.pointerEvents = "none"; }
}

/* numbers with SI prefixes */
function si(v, unit) {
  if (v === null || v === undefined || typeof v !== "number" || isNaN(v)) return v === undefined || v === null ? "n/a" : esc(String(v));
  if (unit === "m2") { const a = Math.abs(v); return a >= 1e-3 ? fix(v * 1e4) + " cm²" : a >= 1e-8 ? fix(v * 1e6) + " mm²" : a >= 1e-14 ? fix(v * 1e12) + " µm²" : fix(v * 1e18) + " nm²"; }
  if (unit === "m3") return Math.abs(v) >= 1e-6 ? fix(v * 1e3) + " L" : v.toExponential(2) + " m³";
  const u = unit === "ohm" ? "Ω" : unit || "", a = Math.abs(v);
  if (a === 0) return "0" + (u ? " " + u : "");
  const P = [[1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"], [1e-18, "a"]];
  if (!u || a >= 1e15 || a < 1e-20 || !SIU.includes(u)) return (a >= 1e5 || a < 1e-3 ? v.toExponential(2).replace("e+", "e") : fix(v)) + (u ? " " + u : "");
  for (const [m, p] of P) if (a >= m * 0.9995) return fix(v / m) + " " + p + u;
  return v.toExponential(2) + " " + u;
}
const SIU = ["m", "s", "W", "V", "A", "Hz", "J", "F", "C", "Ω", "B", "B/s", "m/s", "A/V2", "g", "N", "T", "Pa", "eV", "bit/s"];
function fix(x) { const a = Math.abs(x); return a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2); }
function esc(s) { return String(s).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split(String.fromCharCode(34)).join("&quot;"); }
const Q = String.fromCharCode(34);
function attr(s) { return Q + esc(s) + Q; }
/* the free data of a node as rows: a list joined, a map as its text */
function dataRows(d) { if (!d || typeof d !== "object") return ""; const ks = Object.keys(d); return ks.length ? "<table class=data>" + ks.map(k => "<tr><td>" + esc(k) + "</td><td>" + esc(Array.isArray(d[k]) ? d[k].join(", ") : d[k] !== null && typeof d[k] === "object" ? JSON.stringify(d[k]) : d[k]) + "</td></tr>").join("") + "</table>" : ""; }

function crumbs() {
  /* the path from the top; with several scenes to switch, the scenes first, the one in view marked */
  const pa = pathTo(nav.cur), sw = T.switch || [], name = id => esc(T.nodes[id].short || T.nodes[id].title);
  const link = (id, cur) => cur ? "<b>" + name(id) + "</b>" : "<button type=button data-to=" + esc(id) + ">" + name(id) + "</button>";
  const head = sw.length > 1 ? "<span class=switch role=group aria-label=Scenes>" + sw.map(id => id === pa[0] ? (pa.length === 1 ? "<b aria-current=page>" + name(id) + "</b>" : "<button type=button class=on data-to=" + esc(id) + ">" + name(id) + "</button>") : link(id, false)).join("") + "</span>" : "";
  const rest = (sw.length > 1 ? pa.slice(1) : pa).map((id, i, a) => link(id, i === a.length - 1));
  crumbsEl.innerHTML = head + (head && rest.length ? "<span>›</span>" : "") + rest.join("<span>›</span>");
  crumbsEl.querySelectorAll("button").forEach(b => b.addEventListener("click", () => go(b.dataset.to)));
}
function series(l) { return (l.sim && l.sim.series) || []; }
function valueAt(s, t) {
  const n = s.t.length; if (!n) return null; const T0 = s.t[0], T1 = s.t[n - 1], D = T1 - T0 || 1, x = T0 + ((t - T0) % D + D) % D;
  let i = 0; while (i < n - 2 && s.t[i + 1] < x) i++;
  const a = s.t[i], b = s.t[i + 1] === undefined ? a : s.t[i + 1], k = b > a ? (x - a) / (b - a) : 0;
  return s.step ? s.v[i] : s.v[i] + (s.v[Math.min(i + 1, n - 1)] - s.v[i]) * k;
}
function showPanel(l) {
  const r = l.r, path = pathTo(l.id).map(id => T.nodes[id]);
  let h = "<p class=eyebrow>" + (l.browse ? "Scene" : "Level " + (path.length - 1)) + (l.scale_text ? " <span class=sc>· " + esc(l.scale_text) + "</span>" : "") + "</p><h2>" + esc(l.title) + "</h2><p>" + esc(l.blurb) + "</p>";
  if (l.q) h += "<p class=muted><code>" + esc(l.q) + "</code>" + (r ? " refines <code>" + esc(r.refines) + "</code>" + (r.part ? ", part <code>" + esc(r.part) + "</code>" : "") : l.parent ? "" : ", the top of the tree") + "</p>";
  if (nav.sel && l.gaps && l.gaps[nav.sel] !== undefined) h += "<div class=gapnote><b>" + esc(nav.sel) + "</b>: no lower level yet. " + esc(l.gaps[nav.sel]) + "</div>";
  { const sp = nav.sel !== null && l.pick && l.pick[nav.sel] !== undefined ? l.parts[l.pick[nav.sel]] : null; if (sp && sp.data) h += "<div class=selnote><b>" + esc(sp.label) + "</b>" + dataRows(sp.data) + "</div>"; }
  if (l.kept && l.kept.length) h += "<h3>Contract kept</h3><p>" + (r ? "The " + l.kept.length + " scenarios of <code>" + esc(r.refined) + "</code> run here as obligations: " : "Its scenarios, which every level below runs as obligations: ") + l.kept.map(esc).join(", ") + ".</p>";
  if (r && r.roll_up && r.roll_up.length) {
    h += "<h3>Rolled up</h3><table><tr><th>quantity</th><th>here</th><th>budget above</th><th></th></tr>";
    for (const x of r.roll_up) h += "<tr><td>" + esc(x.quantity) + " <span class=muted>(" + x.how + ")</span></td><td>" + si(x.value, (l.units || {})[x.quantity]) + "</td><td>" + si(x.budget, (l.units || {})[x.quantity]) + "</td><td class=" + (x.within ? "ok>within" : "bad>over") + "</td></tr>";
    h += "</table>";
  }
  if (l.derived && l.derived.length) {
    h += "<h3>Built up again</h3><table><tr><th>quantity above</th><th>derived</th><th>declared</th><th>error</th></tr>";
    for (const x of l.derived) h += "<tr><td>" + esc(x.quantity) + "</td><td>" + si(x.derived, x.unit) + "</td><td>" + si(x.declared, x.unit) + "</td><td class=" + (x.within ? "ok>" : "bad>") + (x.error * 100).toFixed(1) + " %</td></tr>";
    h += "</table><p class=muted>From the model of the parts up to the level above, held to the stated error bound.</p>";
  }
  if (r && r.fidelity) {
    const added = x => x.r && x.r.increase ? x.r.increase.detail : 0, mx = Math.max(1, ...path.map(added));
    h += "<h3>Fidelity</h3><p class=muted>Detail (systems, number params, state, operations, flows): " + r.fidelity.detail + " here, " + r.above.detail + " above; " + Math.round(r.fidelity.cited_share * 100) + " % of the params cite a source. Added per level on this path:</p><div class=bars>";
    for (const x of path) { const dd = added(x), cur = x === l; h += "<span class=" + (cur ? "cur" : "n") + ">" + esc(x.short || x.id) + "</span><span class=" + (cur ? "bar-cur" : "bar") + "><i style=width:" + (dd / mx * 100).toFixed(1) + "%></i></span><span class=" + (cur ? "cur" : "n") + ">" + dd + "</span>"; }
    h += "</div>";
  }
  if (l.facts && l.facts.length) {
    h += "<h3>Cited values</h3><table class=facts>";
    for (const f of l.facts) h += "<tr><td>" + esc(f.k) + "</td><td>" + si(f.v, f.unit) + "</td><td class=src title=" + attr(f.cite || f.src || "") + ">" + esc(f.src || "") + "</td></tr>";
    h += "</table>";
  }
  if ((l.sim && l.sim.text) || series(l).length) h += "<h3>Simulation</h3><p>" + esc((l.sim && l.sim.text) || "") + "</p>" + (series(l).length ? "<canvas id=plot></canvas>" : "");
  h += "<p class=simline id=simline></p>";
  if (l.time_scale && l.time_scale !== 1) h += "<p class=muted>Time runs " + slow(l.time_scale) + " here.</p>";
  if (l.parts && l.parts.length) {
    h += "<h3>Parts</h3><div class=plist>";
    for (const p of l.parts) h += "<button type=button data-part=" + esc(p.part) + " class=" + (p.child ? "can" : l.browse ? "info" : "gap") + ">" + esc(p.label) + "<span>" + (p.child ? "dive ↓" : l.browse ? (p.region ? "region" : "") : "no lower level yet") + "</span></button>";
    h += "</div>";
  }
  if (l.edges && l.edges.length) h += "<h3>Relations</h3><ul class=miss>" + l.edges.map(e => "<li><b>" + esc(e.from) + "</b> → <b>" + esc(e.to) + "</b> " + esc(e.label || e.kind || "") + (e.highlight ? " <span class=hl>highlighted</span>" : "") + "</li>").join("") + "</ul>";
  if (l.regions && l.regions.length) h += "<h3>Regions</h3><ul class=miss>" + l.regions.map(r => "<li><b>" + esc(r.label || r.id) + "</b> level " + (r.level || 0) + (r.within ? ", within " + esc(r.within) : "") + ": " + esc((r.contains || []).join(", ")) + "</li>").join("") + "</ul>";
  if (l.missing && l.missing.length) h += "<h3>Missing below</h3><ul class=miss>" + l.missing.map(m => "<li><b>" + esc(m.part) + "</b> " + esc(m.why || "") + "</li>").join("") + "</ul>";
  panel.innerHTML = h;
  panel.querySelectorAll(".plist button").forEach(b => { b.addEventListener("click", () => dive(b.dataset.part)); b.addEventListener("mouseenter", () => { nav.hover = l.pick[b.dataset.part]; }); b.addEventListener("mouseleave", () => { nav.hover = -1; }); });
}
function slow(k) { const x = 1 / k; return x >= 1 ? si(x, "") + " times slower" : si(k, "") + " times faster"; }
function plot(l, t) {
  const c = document.getElementById("plot"), ss = series(l); if (!c || !ss.length) return;
  const W = c.clientWidth, H = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * dpr)) { c.width = W * dpr; c.height = H * dpr; }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  ss.slice(0, 3).forEach((s, k) => {
    const T0 = s.t[0], T1 = s.t[s.t.length - 1], lo = Math.min(...s.v), hi = Math.max(...s.v), sp = hi - lo || 1;
    const X = x => 4 + (x - T0) / (T1 - T0 || 1) * (W - 8), Y = v => H - 14 - (v - lo) / sp * (H - 26);
    g.strokeStyle = k === 0 ? css("--teal") : k === 1 ? css("--muted") : css("--ink"); g.lineWidth = k === 0 ? 2 : 1; g.beginPath();
    s.t.forEach((x, i) => { if (s.step && i) g.lineTo(X(x), Y(s.v[i - 1])); i ? g.lineTo(X(x), Y(s.v[i])) : g.moveTo(X(x), Y(s.v[i])); }); g.stroke();
    if (k === 0) { const D = T1 - T0 || 1, x = T0 + ((t - T0) % D + D) % D; g.fillStyle = css("--ink"); g.beginPath(); g.arc(X(x), Y(valueAt(s, t)), 3, 0, 6.2832); g.fill();
      g.fillStyle = css("--muted"); g.font = "11px system-ui, sans-serif"; g.fillText(s.name + " (" + (s.unit || "") + ")", 6, 11); g.fillText(si(T1 - T0, "s"), W - 52, H - 2); }
  });
}
function simLine(l, t) {
  const el = document.getElementById("simline"); if (!el) return;
  if (l.browse && !series(l).length) { el.textContent = ""; return; }
  el.textContent = "t = " + si(t, "s") + (series(l).length ? " · " : "") + series(l).map(s => s.name + " " + (s.labels ? s.labels[Math.round(valueAt(s, t))] || "" : si(valueAt(s, t), s.unit))).join(" · ");
}

/* the trace: declared steps across levels, the camera following them with the own times of the simulation */
function tourStep() {
  const tr = nav.tour; if (!tr) return;
  const s = tr.steps[tr.i];
  if (!s) { nav.tour = null; stepEl.hidden = true; return; }
  go(s.level); tr.t0 = performance.now(); tr.part = s.part;
  stepEl.hidden = false;
  stepEl.innerHTML = "<p class=eyebrow>" + esc(tr.title) + " · step " + (tr.i + 1) + " of " + tr.steps.length + "</p><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p><p class=nums><b>" + si(s.at, "s") + "</b> after the press · takes " + si(s.delay, "s") + " · carried by " + esc(s.carrier) + ": <b>" + si(s.value, s.unit) + "</b></p>"
    + "<div class=tl>" + tr.steps.map((x, i) => "<i class=" + (i < tr.i ? "done" : i === tr.i ? "now" : "") + " title=" + attr(x.title) + "></i>").join("") + "</div><button type=button id=tourstop>Stop</button>";
  document.getElementById("tourstop").addEventListener("click", () => { nav.tour = null; stepEl.hidden = true; });
}
function tourTick(now) {
  const tr = nav.tour; if (!tr || nav.trans || nav.queue.length) return;
  if (tr.armed !== tr.i) { tr.armed = tr.i; tr.t0 = now; }
  const s = tr.steps[tr.i], l = T.nodes[nav.cur];
  if (s && s.part !== undefined) nav.hover = l.pick[s.part] !== undefined ? l.pick[s.part] : -1;
  if (now - tr.t0 > (s.hold || 5) * 1000 + 1800) { tr.i++; tourStep(); }
}
function startTour(id) { const t = (T.tours || []).find(x => x.id === id) || (T.tours || [])[0]; if (!t) return; nav.tour = { id: t.id, title: t.title, steps: t.steps, i: 0 }; tourStep(); }
/* quality, frame time, input and the frame loop */
const q = { dpr: Math.min(2, devicePixelRatio || 1), ssao: true, dof: true, bloom: true, shadows: true, particles: 1, name: "high" };
function setQuality(name) {
  q.name = name;
  if (name === "low") Object.assign(q, { dpr: 1, ssao: false, dof: false, bloom: true, shadows: false, particles: 0.35 });
  else if (name === "medium") Object.assign(q, { dpr: Math.min(1.25, devicePixelRatio || 1), ssao: true, dof: false, bloom: true, shadows: true, particles: 0.7 });
  else Object.assign(q, { dpr: Math.min(2, devicePixelRatio || 1), ssao: true, dof: true, bloom: true, shadows: true, particles: 1 });
  const b = document.getElementById("quality"); if (b) b.textContent = "Quality: " + name;
}
setQuality(qs.has("low") ? "low" : qs.get("quality") || "high");
const stats = {
  ms: [], frames: 0, reset() { this.ms = []; },
  add(dt) { this.frames++; this.ms.push(dt); if (this.ms.length > 240) this.ms.shift(); },
  read() { const s = this.ms.slice().sort((a, b) => a - b), n = s.length, avg = n ? s.reduce((a, b) => a + b, 0) / n : 0; return { frames: this.frames, n, avg_ms: avg, p95_ms: n ? s[Math.floor(n * 0.95)] : 0, fps: avg ? 1000 / avg : 0, quality: q.name, hdr }; }
};
let thermal = qs.has("heat"), lastT = performance.now(), adaptN = 0;
const heatBtn = document.getElementById("heat");
heatBtn.addEventListener("click", () => { thermal = !thermal; heatBtn.setAttribute("aria-pressed", String(thermal)); });
document.getElementById("quality").addEventListener("click", () => setQuality(q.name === "high" ? "medium" : q.name === "medium" ? "low" : "high"));
const tourBtn = document.getElementById("tour");
if (!(T.tours || []).length) tourBtn.hidden = true; else { tourBtn.textContent = T.tours[0].button || "Play the trace"; tourBtn.addEventListener("click", () => startTour(T.tours[0].id)); }
let drag = null, last = { W: 1, H: 1, cam: null };
cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, az: nav.daz, el: nav.del, moved: false }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => {
  const r = cv.getBoundingClientRect();
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; nav.daz = drag.az - dx * 0.3; nav.del = drag.el + dy * 0.25; return; }
  if (last.cam) nav.hover = pick(e.clientX - r.left, e.clientY - r.top, r.width, r.height, last.cam);
  const l = T.nodes[nav.cur], p = l.parts && l.parts[nav.hover];
  tipEl.hidden = !p;
  if (p) { tipEl.innerHTML = "<b>" + esc(p.label) + "</b>" + (p.child ? " · click to dive in" : l.browse ? "" : " · no lower level yet") + dataRows(p.data); tipEl.style.transform = "translate(" + (e.clientX - r.left + 14) + "px," + (e.clientY - r.top + 12) + "px)"; }
  cv.style.cursor = p && p.child ? "zoom-in" : "default";
});
cv.addEventListener("pointerup", e => { const d = drag; drag = null; if (d && !d.moved && nav.hover >= 0) dive(T.nodes[nav.cur].parts[nav.hover].part); });
cv.addEventListener("pointerleave", () => { tipEl.hidden = true; if (!drag) nav.hover = -1; });
let wheelAt = 0;
cv.addEventListener("wheel", e => {
  e.preventDefault();
  /* a level to browse, or the wheel with Ctrl held, zooms; otherwise the wheel dives in and climbs out */
  if (T.nodes[nav.cur].browse || e.ctrlKey) { if (!nav.trans) nav.zoom = Math.max(0.05, Math.min(6, nav.zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004))); return; }
  const now = performance.now(); if (now - wheelAt < 900 || nav.trans) return; wheelAt = now;
  const l = T.nodes[nav.cur];
  if (e.deltaY > 0) up(); else { const p = l.parts[nav.hover] || l.parts.find(x => x.part === l.focus); if (p && p.child) dive(p.part); }
}, { passive: false });
addEventListener("keydown", e => {
  if (e.key === "Escape" || e.key === "Backspace") up();
  else if (e.key === "Enter" && nav.hover >= 0) dive(T.nodes[nav.cur].parts[nav.hover].part);
  else if (e.key === "h") heatBtn.click();
  else if (e.key === "+" || e.key === "=") nav.zoom = Math.max(0.05, nav.zoom / 1.25); else if (e.key === "-") nav.zoom = Math.min(6, nav.zoom * 1.25); else if (e.key === "0") nav.zoom = 1;
  else if (e.key === "ArrowLeft") nav.daz -= 8; else if (e.key === "ArrowRight") nav.daz += 8; else if (e.key === "ArrowUp") nav.del += 6; else if (e.key === "ArrowDown") nav.del -= 6;
});
function fromHash() {
  const h = (location.hash || "").replace("#/", "").split("/").filter(Boolean); let id = T.root;
  if (h.length && h[0] !== T.root && (T.switch || []).includes(h[0])) id = h.shift();
  /* a segment is the part of the level above or the id of the level below it */
  for (const seg of h) { const ch = (T.nodes[id].children || {})[seg] || (T.nodes[seg] && T.nodes[seg].parent === id ? seg : null); if (!ch) break; id = ch; }
  return id;
}
addEventListener("hashchange", () => { const id = fromHash(); if (id !== nav.cur) go(id); });
function frame(now) {
  const dt = now - lastT; lastT = now;
  const W = Math.max(1, Math.round(cv.clientWidth * q.dpr)), H = Math.max(1, Math.round(cv.clientHeight * q.dpr));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  if (nav.trans && now - nav.trans.t0 >= nav.trans.dur) { nav.cur = nav.trans.dir > 0 ? nav.trans.child : nav.trans.parent; nav.trans = null; arrive(); next(); }
  tourTick(now);
  const v = view(now, W, H);
  render(v.cam, v.layers, { q, time: now / 1000, thermal });
  last = { W: cv.clientWidth, H: cv.clientHeight, cam: v.cam };
  const fade = nav.trans ? 0 : 1;
  labels(v.cam, cv.clientWidth, cv.clientHeight, fade);
  scaleEl.textContent = "view " + si(2 * v.cam.d * Math.tan(FOV / 2) * cv.clientWidth / cv.clientHeight, "m") + " across";
  const l = T.nodes[nav.cur], t = levelTime(l, now);
  simLine(l, t); plot(l, t);
  if (!nav.trans && dt < 200) stats.add(dt);
  if (!nav.trans && !qs.has("quality") && q.name !== "low" && stats.ms.length >= 90 && ++adaptN % 90 === 0) { const s = stats.read(); if (s.avg_ms > 21) { setQuality(q.name === "high" ? "medium" : "low"); stats.reset(); } }
  document.documentElement.dataset.ready = "1";
  if (fixedT === null && !(reduce && !nav.trans) || nav.trans || nav.tour) requestAnimationFrame(frame);
  else idle = true;
}
let idle = false;
function wake() { if (idle) { idle = false; lastT = performance.now(); requestAnimationFrame(frame); } }
["pointermove", "pointerdown", "keydown", "resize", "hashchange", "click"].forEach(k => addEventListener(k, wake));
window.__bv = { stats: () => stats.read(), go: id => { go(id); wake(); }, cur: () => nav.cur, levels: () => [T.root].concat(Object.keys(T.nodes).filter(k => k !== T.root)), root: () => T.root, quality: setQuality, tour: id => { startTour(id); wake(); }, trans: () => !!nav.trans,
  switch: () => T.switch || [], zoom: () => nav.zoom, pin: () => nav.pin,
  /* the parts a track moves: where each is at the first and at the last key of the tracks of the level in view */
  moved: () => { const l = T.nodes[nav.cur]; if (!l.ready || !l.trk || !l.trk.length) return []; const ps = l.parts.filter(p => p.moving); if (!ps.length) return []; const ts = l.trk.flatMap(e => e.n.track.t || []), a = Math.min(...ts), b = Math.max(...ts); applyTracks(l, a); const m0 = ps.map(p => p.box.min.slice()); applyTracks(l, b); const m1 = ps.map(p => p.box.min.slice()); l.trkT = null; return ps.map((p, i) => ({ part: p.part, from: m0[i], to: m1[i] })); },
  hovered: () => { const p = T.nodes[nav.cur].parts[nav.hover]; return p ? { part: p.part, label: p.label, keys: Object.keys(p.data || {}) } : null; },
  /* where the centre of the first part with data shows on the canvas, in CSS pixels */
  probe: () => { const l = T.nodes[nav.cur], c = last.cam; if (!c) return null; for (const p of l.parts) { if (p.region || !p.data) continue; const m = V3.mul(V3.add(p.box.min, p.box.max), 0.5), s = project(c, V3.mul(V3.sub(m, c.c), 1 / c.d), last.W, last.H); if (s && s[0] > 40 && s[0] < last.W - 40 && s[1] > 80 && s[1] < last.H - 80) return { part: p.part, x: s[0], y: s[1] }; } return null; } };
nav.cur = fromHash();
if (qs.has("path")) { let id = T.root; for (const seg of qs.get("path").split("/").filter(Boolean)) { const ch = (T.nodes[id].children || {})[seg]; if (ch) id = ch; } nav.cur = id; }
if (qs.has("scene") && T.nodes[qs.get("scene")]) nav.cur = qs.get("scene");
arrive();
/* a view frozen by the URL: azimuth and elevation in degrees, zoom (below 1 nearer), a node selected and lit */
{ const l = T.nodes[nav.cur], num = k => qs.has(k) && isFinite(parseFloat(qs.get(k))) ? parseFloat(qs.get(k)) : null;
  if (num("az") !== null) nav.daz = num("az") - l.az; if (num("el") !== null) nav.del = num("el") - l.el; if (num("zoom") !== null && num("zoom") > 0) nav.zoom = num("zoom");
  if (qs.has("node") && l.pick && l.pick[qs.get("node")] !== undefined) { nav.sel = qs.get("node"); nav.pin = l.pick[nav.sel]; showPanel(l); } }
if (qs.has("trace")) startTour(qs.get("trace"));
requestAnimationFrame(frame);
})();

