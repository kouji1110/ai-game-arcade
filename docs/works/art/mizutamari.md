## 「水たまり」

- 「水たまり」 (`public/art/mizutamari/`): the number is the year, 1–9999, of one and the same place; above the ground it is always the car park of 2026. `scene.js` holds the ages (`AGES`: last year, name, who walks past) and paints a year standing upright; `index.html` lays it upside down into the water. Never move the borders of the ages lightly: a link to a year is a link to its house. The hill has one shape in all years. The tree is a sprout in 850, felled in 2019 (the stump stands in the car park) and comes up again from it.
- The ground is mixed once into a sheet (`lay`), again only while its number runs; each frame then costs a few texture reads. Keep noise out of `FRAG`.
- 9999 is a car park again: no page says so. `?still` holds a picture (`&t=` seconds for the walker). `first` in `work.json` is the number a first visit opens with.
- No real event, shop or person: the future is made up, and the note says so.
- On a tall screen (the whole-screen view of a phone) the canvas itself grows: more sky (`above`), more ground; in the shader the 3:4 picture stays 0–1 (`p`), the whole canvas is `s`. Turned over, the number is painted turned over too, so that it reads.
