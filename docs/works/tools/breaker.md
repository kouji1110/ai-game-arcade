## いま押したらブレーカーは落ちる？ (`/tools/breaker/`)

- What a press would do is written on the thing **before** it is pressed (「落ちる」 in red): that is the use of the page. The dark house, with only the eyes left looking at whoever pressed, is what makes it worth pressing anyway.
- Sums: `src/lib/breaker.ts`. Two breakers: the house (the contract) and 20 A a room; the air conditioner has its own line, the microwave oven only by the checkbox. Amperes are round figures from power companies' lists (checked 2026-12-27 by search; the TEPCO page itself cannot be opened from the cloud). `BASE` 1.5 is lamps, router and boiler, our own guess.
- The page must keep saying: a little too much may hold for minutes; an extension cord takes 15 A; a breaker that falls again at once is a leak, not too much use, and nobody should push it up again; four regions have no contract by amperes.
- `plan` tries every order up to six jobs, above that 1500 shuffles, always the same ones. `sooner` names one thing to switch off when it saves 5 minutes or more.
- Pictures `src/lib/breaker-art.ts`: things 80×84 with feet at 84; `.bk-lit` fades in the dark, `.bk-eyes` appears. Next door the lights stay on.
