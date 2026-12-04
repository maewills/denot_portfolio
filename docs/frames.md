# The carved frames on the Art page

Every picture on [/art](https://denot.app/art) hangs in a carved wooden
frame of its own, as on the wall of an old house where nothing quite
matches. The frames are drawn in code (`src/lib/frames`), rendered once to
small WebP pictures in `public/frames`, and hung with CSS (`border-image`) in
`src/app/site-pages.css`, under "The frames".

| Frame       | Wood                 | Carving                                                                   |
| ----------- | -------------------- | ------------------------------------------------------------------------- |
| `oak`       | old oak, with flecks | bead and reel, an acanthus scroll, a row of pearls; acanthus at each corner |
| `walnut`    | dark walnut          | rope twist, a plain frieze, leaf tips on a slip of pale fruitwood         |
| `mahogany`  | mahogany             | bead and reel, egg and dart, a polished ogee, reeds                       |
| `ebony`     | ebonised pear        | the rippled and waved mouldings of 1600s Holland, with a wide mat         |
| `chestnut`  | chestnut             | rococo C-scrolls round a shell, acanthus; a shell at each corner          |
| `fruitwood` | cherry               | a bobbin frame: a row of turned balls                                     |
| `pine`      | stripped pine        | gadroons, reeds and leaf tips                                             |
| `oval`      | walnut               | pearls, a laurel wreath tied with a bow at the crown, beads               |

No gold, no silver: wood all through.

Wood is wood in every season ([seasons.md](seasons.md)): the frames'
pictures never change, so each frame's `--wood` (the colour laid under its
carving) is written out in the CSS rather than made a season's token. The
mat and the shadows are tokens, and follow the season like all the paper.

## Changing a frame

1. Change its carving (`designs.ts`, or `oval.ts`) or its wood (`woods.ts`).
2. Render the pictures again:

   ```bash
   npm run frames
   ```

   `npm run frames -- oak` renders one frame; `npm run frames -- --svg` also
   writes each frame's SVG beside its picture, to open in a browser.

3. Commit the pictures with the code. `src/lib/frames/manifest.json` notes
   what each picture was drawn from, and the tests fail on a picture the
   code has moved on from (`npm run frames -- --check` says the same).

Which picture hangs in which frame is `src/lib/frames/wall.ts`: the frames go
round the wall in order, no two neighbours alike, and a landscape never goes
in the oval.

## How a frame is made

A frame is drawn as a **height map**: red is how high the wood stands (black
is the bottom of a cut, full red the top of a bead), green marks a slip of a
second wood, blue lays the grain. One SVG filter (`woodFilter` in
`woods.ts`) then:

1. lights the carving from the top left, as from a window (diffuse light,
   with the relief the map gives it);
2. colours it: the wood, the slip, the grain;
3. ages it: dust and old wax settle in every hollow, darker the deeper it
   sits;
4. gives it the soft sheen of wax polish (specular light).

`carving.ts` is the carver's kit: profiles across a moulding (`torus`,
`cove`, `ogee`, `ramp`, `flat`) and ornaments along it (bead and reel, egg
and dart, rope, pearls, ripples, gadroons, balls, leaf tips, acanthus leaves,
shells, C-scrolls, spirals). `svg.ts` has the drawing helpers.

### Rectangular frames

A rectangular frame is four lengths of the same moulding, mitred at the
corners, as a framer makes one (`build.ts`). Its picture is a square cut
into nine by `border-image`:

```
+-----+-------+-----+
|  ⌜  |  top  |  ⌝  |   T: the moulding's width, 60 units (100 pixels: the slice)
+-----+-------+-----+   P: one repeat of its carving
| left|       |right|   the picture is T + P + T square
+-----+-------+-----+
|  ⌞  | bottom|  ⌟  |   The browser keeps the corners and repeats each
+-----+-------+-----+   side's middle, so it must hold exactly one repeat.
```

So that the repeats meet without a seam, each length is carved as one
continuous run of whole repeats, from before the frame to beyond it, and lit
before it is cut to its mitre. Every ground is laid before any ornament is
cut, a wash over the carving covers exactly one repeat, and the grain is
drawn the same at both ends of a repeat. The tests check the join in the
finished pictures.

### The oval

The oval is drawn whole (`oval.ts`) and hung as the background of its mount.
Its ring is a tenth of its width all round, and its window is 3 by 4, so the
CSS sets the picture in 80% of the width with a margin of 10% (a margin in
percent is of the width, above and below too).

## Adding a frame

1. Write its moulding in `designs.ts` (60 wide, its repeat in whole units so
   the picture cuts to whole pixels: `P` a multiple of 3), and its wood in
   `woods.ts` if it needs a new one.
2. Add it to `FRAMES` in `src/lib/frames/index.ts`, with a line on what it
   is.
3. Give it a rule in `site-pages.css` beside the others:

   ```css
   .pg-mount[data-frame="name"] {
     border-image-source: url("/frames/name.webp");
   }
   ```

4. Hang it somewhere on the wall (`wall.ts`), then run `npm run frames` and
   `npm test`.
