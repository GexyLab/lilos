# Pole-zero map

`ctlc.pzmap` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The **poles** (×) and **zeros** (○) of one or more systems on the complex plane, with the grid of **damping** and **natural frequency**: on the s plane for a continuous system, on the z plane (with the unit circle) for a discrete one. Like MATLAB's `pzmap`, with `sgrid` or `zgrid`. The two axes have the same scale.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the plain grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Grid of damping and frequency** (`pzGrid`) | Automatic (s or z), s plane (sgrid), z plane (zgrid), None | Automatic | Automatic: z if at least one system is discrete, otherwise s. |
| **Damping lines (ζ)** (`zetas`) | numbers separated by spaces, commas or semicolons | `0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9` | The values of ζ to draw (between 0 and 1). |
| **Natural frequencies (rad/s, empty: automatic)** (`wns`) | numbers | empty | The circles of ωn on the s plane. Empty: round values chosen by the chart. It does not count on the z plane, where the curves are k·π/(10·T). |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **poles and zeros (Poles and zeros)** (`data`) | any | Replaces all the systems. |
| one port for each **system** (added inputs, up to 8) | object | The poles and zeros of one system; the name of the port is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The pole or zero nearest to the click (within 16 pixels), or the one reached with the arrows and **Enter**: `series`, `type` (`pole` or `zero`), `re`, `im`, `zeta` (damping), `wn` (rad/s) and `index`. |

## What to send to the chart

An object `{ poles, zeros, Ts }`: the lists of roots, each written as `{ re, im }`, as `[re, im]` or as a number (real); `Ts` is the sampling time in seconds (above 0: a discrete system; absent or 0: continuous). It is the **poles and zeros (map)** (`roots`) output of [Poles and zeros](ctl.poles). One map, a list of maps (also `{ name, data }`) or an object name → map; a JSON text works too.

## How it works

- **Symbols.** × for poles, ○ for zeros, in the system's colour.
- **s plane.** Circles of natural frequency ωn centred on the origin (in the left half plane, with the label on the real axis) and rays of damping ζ, with the label near the edge.
- **z plane.** The **unit circle** and the curves of natural frequency (k·π/10 divided by T, k from 1 to 10; the last is π/T) and of damping ζ (from 0 included to 1 excluded). The stability boundary is the circle: poles inside are stable.
- **Damping and ωn** of a discrete pole: from s = ln(z) / Ts.
- **Zoom with the mouse.** Wheel, drag, Shift + drag, double click, two fingers; **+**, **−**, **0** from the keyboard.
- **Box.** Over a symbol: real part, imaginary part, damping and natural frequency.

## How to read it

The **poles** tell *how* the system responds: each one is a mode that dies out (on the left of the s plane, inside the circle of the z plane) or grows (on the right, outside). The farther a pole is from the imaginary axis on the left, the faster the mode; the imaginary part gives the oscillation. A complex pair near the imaginary axis (small ζ) rings for long; along a ray of constant ζ the overshoot is always the same. The **dominant poles** (the nearest to the axis) decide the response; the **zeros** change the coefficients of the modes, not their speed. A system is stable if **all** its poles are on the left (or inside the unit circle).

## Examples

### 1. Poles and zeros of a closed loop

```
[Transfer function: 4 / (s^2 + 2 s + 4)] system ──▶ system [Poles and zeros] poles and zeros (map) ──▶ data [Pole-zero map]
```

The pole is a complex pair with ζ = 0.5 and ωn = 2 rad/s: the box says so.

### 2. Before and after discretising

Press **Add input** twice ("continuous" and "discrete"):

```
[Transfer function] system ──▶ system [Poles and zeros] poles and zeros (map) ──▶ continuous [Pole-zero map]
[Transfer function] system ──▶ system [Discretise (c2d)] system ──▶ system [Poles and zeros] poles and zeros (map) ──▶ discrete [Pole-zero map]
```

Since one system is discrete, the automatic grid is the z one.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one symbol to the next, in order of real part (the box appears), **Enter** sends the root to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: system, kind (pole or zero), real part, imaginary part, damping and natural frequency; PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.66.0 or later".

## See also

- [Poles and zeros](ctl.poles)
- [Root locus](ctlc.rlocus) and [Time response](ctlc.time)
- [Control charts](logicstudio-controlcharts)
