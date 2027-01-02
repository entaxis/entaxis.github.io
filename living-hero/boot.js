"use strict";
const background = new URLSearchParams(location.search).has("background");
if (background) document.body.classList.add("background");
LivingHero.mount(document.getElementById("stage"), {
  shift: background ? 0 : "auto",
  shiftY: background ? 0 : "auto",
  status: document.getElementById("status"),
  legend: document.getElementById("legend"),
});
