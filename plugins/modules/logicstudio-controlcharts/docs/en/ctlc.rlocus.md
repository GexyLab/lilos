# Root locus

`ctlc.rlocus` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The **root locus**: where the **closed-loop poles** go as the gain k grows from 0. Each branch starts from an open-loop pole (×) and ends at a zero (○) or at infinity. A **click** picks a gain k and sends it out; the **k** input marks the poles for a given k. Like MATLAB's `rlocus`, with `sgrid` or `zgrid`. The two axes have the same scale. It draws **one** locus only: it has no ports to add.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the plain grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Grid of damping and frequency** (`pzGrid`) | Automatic (s or z), s plane (sgrid), z plane (zgrid), None | Automatic | Automatic: z if the locus is discrete, otherwise s. |
| **Damping lines (ζ)** (`zetas`) | numbers separated by spaces, commas or semicolons | `0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9` | The values of ζ to draw (between 0 and 1). |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **locus (Root locus)** (`data`) | any | The locus to draw (see below). |
| **gain k (its poles are marked)** (`k`) | number | Marks with a square, on each branch, the pole for that k (k from 0 up; between two computed points it interpolates). If it is not a valid number or is negative, the squares go away. |
| **clear** (`clear`) | pulse | Removes the locus. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point of the locus nearest to the click (within 14 pixels), or the one reached with the arrows and **Enter**: `k`, `re`, `im`, `zeta`, `wn` (rad/s), `poles` (the poles of all the branches for that k) and `index`. |
| **picked gain k** (`gain`) | number | The k of the picked point, at each pick. |

## What to send to the chart

A locus object: `branches` (a list of branches, each a list of roots `{ re, im }`, one per gain), `gains` (the gains, one per point of the branches), `poles` and `zeros` of the open loop and, if discrete, `Ts` in seconds. It is the **locus** (`locus`) output of [Root locus](ctl.rlocus). If several arrive, the first counts; a JSON text works too.

## How it works

- **Branches.** Each branch has a colour, in order. The chart is centred on the poles, the zeros and the parts of the branches near them: a branch that goes to infinity along an asymptote leaves the box (zoom and drag help follow it).
- **Poles and zeros.** × and ○ in the text colour.
- **Poles at a k.** With the **k** input, a filled square in the branch's colour, for each branch, where the closed-loop poles are at that k.
- **Grid.** As in the [Pole-zero map](ctlc.pzmap): circles of ωn and rays of ζ on the s plane; unit circle and curves on the z plane.
- **Click and box.** Over the locus the box shows "k = …" and, for the nearest point, the pole (real and imaginary part), the damping and the natural frequency; the other branches are marked with a dot at the same k. The click (or **Enter**) sends **picked point** and **picked gain k**.
- **Zoom with the mouse.** Wheel, drag, Shift + drag, double click, two fingers; **+**, **−**, **0** from the keyboard.

## How to read it

The locus gives the **stability as the gain changes**: each point of a branch is a closed-loop pole for a certain k. Where a branch crosses into the right half plane (on the s plane) or outside the unit circle (on the z plane) the closed loop becomes unstable: the k where it crosses the axis is the critical gain. Moving k you see the response change: poles further left, faster; poles leaving the real axis, oscillation begins, with the damping read on the rays of ζ. You pick the k that brings the dominant poles where you want them (for example ζ = 0.7). For design, the locus also shows the effect of adding a pole or a zero to the controller.

## Examples

### 1. Choosing the gain with a click

```
[Transfer function: 1 / (s (s + 2) (s + 4))] system ──▶ system [Root locus] locus ──▶ data [Root locus (chart)]
[Root locus (chart)] picked gain k ──▶ value [Print (console.log)]
```

A click on a branch writes the k of that point.

### 2. The poles of a given k

```
[Constant · Variable: 12] value ──▶ k [Root locus (chart)]
```

The squares say where the closed-loop poles are with k = 12.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one point to the next (the box appears), **Enter** sends the point to **picked point** and **picked gain k**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: a row per gain, with the real and imaginary part of each branch; PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.66.0 or later".

## See also

- [Root locus](ctl.rlocus) (the block that computes it)
- [Pole-zero map](ctlc.pzmap) and [Time response](ctlc.time)
- [Control charts](logicstudio-controlcharts)
