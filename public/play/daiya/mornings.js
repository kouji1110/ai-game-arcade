// scripts/daiya-asa.mjs が書いたもの。手で直さない。
(function (root) {
  root.DaiyaMornings = [
    {"seg":[5,4],"two":[1,1,1],"end":20,"trains":[{"c":0,"from":0,"to":2,"start":4},{"c":1,"from":2,"to":0,"start":1}]},
    {"seg":[6,4,4],"two":[1,1,1,1],"end":20,"trains":[{"c":0,"from":0,"to":3,"start":2},{"c":1,"from":3,"to":0,"start":4}]},
    {"seg":[4,4,6],"two":[1,1,1,1],"end":23,"trains":[{"c":0,"from":0,"to":3,"start":1},{"c":1,"from":3,"to":0,"start":4},{"c":2,"from":0,"to":3,"start":6}]},
    {"seg":[5,6,3],"two":[1,1,1,1],"end":23,"trains":[{"c":0,"from":0,"to":3,"start":3},{"c":1,"from":3,"to":0,"start":3},{"c":2,"from":0,"to":3,"start":9}]},
    {"seg":[3,3,6],"two":[1,1,0,1],"end":22,"trains":[{"c":0,"from":0,"to":3,"start":4},{"c":1,"from":3,"to":0,"start":3},{"c":2,"from":0,"to":3,"start":2}]},
    {"seg":[3,3,4,6],"two":[1,1,1,1,1],"end":22,"trains":[{"c":0,"from":0,"to":4,"start":2},{"c":1,"from":4,"to":0,"start":4},{"c":2,"from":0,"to":3,"start":0,"slow":2}]},
    {"seg":[4,3,4,3],"two":[1,1,1,1,1],"end":25,"trains":[{"c":0,"from":0,"to":4,"start":3},{"c":1,"from":4,"to":0,"start":4},{"c":2,"from":0,"to":4,"start":8},{"c":3,"from":4,"to":0,"start":6}]},
    {"seg":[4,4,4,6],"two":[1,1,1,1,1],"end":24,"trains":[{"c":0,"from":0,"to":4,"start":4},{"c":1,"from":4,"to":0,"start":1},{"c":2,"from":0,"to":3,"start":2},{"c":3,"from":4,"to":1,"start":5}]},
    {"seg":[3,4,4,4],"two":[1,1,1,1,1],"end":25,"trains":[{"c":0,"from":0,"to":4,"start":1},{"c":1,"from":4,"to":0,"start":4},{"c":2,"from":0,"to":3,"start":5},{"c":3,"from":4,"to":1,"start":7,"slow":2}]},
    {"seg":[3,6,6,3],"two":[1,0,1,1,1],"end":28,"trains":[{"c":0,"from":0,"to":4,"start":2},{"c":1,"from":4,"to":0,"start":1},{"c":2,"from":0,"to":4,"start":8},{"c":3,"from":4,"to":0,"start":9}]},
    {"seg":[6,5,3,5],"two":[1,1,0,1,1],"end":34,"trains":[{"c":0,"from":0,"to":4,"start":2},{"c":1,"from":4,"to":0,"start":2,"by":24},{"c":2,"from":0,"to":4,"start":6},{"c":3,"from":4,"to":0,"start":7}]},
    {"seg":[6,6,4,3],"two":[1,1,1,1,1],"end":32,"trains":[{"c":0,"from":0,"to":4,"start":3},{"c":1,"from":4,"to":0,"start":0},{"c":2,"from":0,"to":4,"start":12},{"c":3,"from":4,"to":1,"start":5},{"c":4,"from":0,"to":3,"start":9}]},
    {"seg":[6,5,3,3],"two":[1,0,1,1,1],"end":35,"trains":[{"c":0,"from":0,"to":4,"start":2},{"c":1,"from":4,"to":0,"start":1},{"c":2,"from":0,"to":4,"start":10},{"c":3,"from":4,"to":0,"start":9},{"c":4,"from":0,"to":4,"start":5,"slow":2}]},
    {"seg":[6,6,5,3,3],"two":[1,1,0,1,0,1],"end":39,"trains":[{"c":0,"from":0,"to":5,"start":2},{"c":1,"from":5,"to":0,"start":0},{"c":2,"from":0,"to":4,"start":9},{"c":3,"from":5,"to":0,"start":5}]},
    {"seg":[5,6,5,3,3],"two":[1,0,1,1,1,1],"end":34,"trains":[{"c":0,"from":0,"to":5,"start":2},{"c":1,"from":5,"to":0,"start":2},{"c":2,"from":0,"to":5,"start":6},{"c":3,"from":5,"to":1,"start":9},{"c":4,"from":0,"to":4,"start":9}]},
    {"seg":[5,6,4,5,3],"two":[1,1,0,1,1,1],"end":41,"trains":[{"c":0,"from":0,"to":5,"start":1},{"c":1,"from":5,"to":0,"start":0},{"c":2,"from":0,"to":5,"start":11},{"c":3,"from":5,"to":1,"start":7},{"c":4,"from":0,"to":5,"start":6,"by":35}]},
    {"seg":[4,4,6,5,4],"two":[1,1,1,1,1,1],"end":39,"trains":[{"c":0,"from":0,"to":5,"start":2},{"c":1,"from":5,"to":0,"start":1},{"c":2,"from":0,"to":5,"start":11},{"c":3,"from":5,"to":1,"start":7},{"c":4,"from":0,"to":5,"start":5,"slow":2}]},
    {"seg":[5,5,5,3,4],"two":[1,1,1,1,1,1],"end":35,"trains":[{"c":0,"from":0,"to":5,"start":3,"by":25},{"c":1,"from":5,"to":0,"start":0,"by":23},{"c":2,"from":0,"to":5,"start":11},{"c":3,"from":5,"to":0,"start":8},{"c":4,"from":0,"to":4,"start":9}]},
    {"seg":[4,6,6,4,3],"two":[1,1,1,0,0,1],"end":38,"trains":[{"c":0,"from":0,"to":5,"start":3},{"c":1,"from":5,"to":0,"start":0},{"c":2,"from":0,"to":5,"start":0},{"c":3,"from":5,"to":0,"start":8},{"c":4,"from":0,"to":5,"start":11}]},
    {"seg":[4,3,5,5,4],"two":[1,0,0,1,1,1],"end":40,"trains":[{"c":0,"from":0,"to":5,"start":1},{"c":1,"from":5,"to":0,"start":1},{"c":2,"from":0,"to":4,"start":11},{"c":3,"from":5,"to":0,"start":5},{"c":4,"from":0,"to":5,"start":8,"slow":2}]},
  ];
})(typeof window !== 'undefined' ? window : globalThis);
