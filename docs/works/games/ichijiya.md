## 「一字屋」

- 「一字屋」 (`public/play/ichijiya/`): the letters that make a word of the shop with the one in the hand stand out of the board; nobody can know the words of the shop. So a puzzle must fork: `luck()` is the chance that somebody pressing any raised letter sells within the octopus's eight legs (one a move), and `make` throws away what is above the level's `luck` (before, six of ten had one road only). A new word changes every puzzle: run the test, which measures it.
- 「ぎりぎり」 (level 3, `tight`, 第529回): only as many legs are awake as the shortest way has (`game.legs`; the others sleep, z). `luck` 0.04 there; at 0.02 one puzzle took 0.6 s to make on this computer, seconds on a phone. `save.sold` and `save.best` are read by `LEVELS`, so a new level goes at the end.
