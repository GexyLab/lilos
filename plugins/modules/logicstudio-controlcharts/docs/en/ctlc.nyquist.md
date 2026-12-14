# Nyquist diagram

`ctlc.nyquist` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The frequency response G(jω) on the **complex plane**: real part horizontal, imaginary part vertical, with the frequency growing along the curve. It marks the **critical point −1**, the branch of the **negative frequencies** (the mirror) and, on request, the **M circles** of the closed-loop gain. Like MATLAB's `nyquist`. The two axes have the same scale.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Frequency in** (`freqUnit`) | rad/s, Hz | rad/s | The unit of the frequencies in the box and in the tables. |
| **Negative frequencies too (dashed)** (`mirror`) | yes/no | yes | Draws the mirror branch (imaginary part with the sign changed), which closes the curve on the real axis. |
| **Mark the critical point −1** (`critical`) | yes/no | yes | A cross at −1 + 0j. |
| **Closed-loop gain circles (M)** (`mGrid`) | yes/no | no | Draws the M circles. |
| **M circles (dB)** (`mLevels`) | numbers separated by spaces, commas or semicolons | `-20 -10 -6 -4 -2 0 2 4 6 10 20` | The levels, in dB. Active only with the M circles. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **responses (Frequency response)** (`data`) | any | Replaces all the systems. |
| one port for each **system** (added inputs, up to 8) | object | The response of one system; the name of the port is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click, or the one reached with the arrows and **Enter**: `series` (the system), `w` (rad/s), `re`, `im`, `db`, `phase` (degrees) and `index`. |

## What to send to the chart

The same **responses** as the [Bode diagram](ctlc.bode): frequencies `w` (rad/s) or `f` (Hz), magnitude `db` or `mag` (or `re` and `im`) and phase `phase` in degrees; one response, a list or an object name → response. From the **response** output of [Frequency response (Bode)](ctl.response) or of [sig.response](sig.response). Without a phase the point cannot be drawn well: always send `phase` too.

## How it works

- **Curve.** One point per frequency, joined by a line. Points with a very large magnitude (above the 97th percentile of the magnitude, with a minimum of 1.5, enlarged by 15%) do not count for the scale: near a pole on the imaginary axis the curve goes to infinity and the chart does not get squashed, the curve leaves the box.
- **Arrows.** Two arrows per branch, at a third and at two thirds of the visible part, show the direction of growing frequency (on the mirror branch, the opposite direction).
- **Mirror branch.** The negative frequencies are the symmetric of the curve about the real axis, dashed, joined to the first point of the positive frequencies.
- **Critical point.** The cross at −1: by the Nyquist criterion the number of turns of the curve (mirror branch included) around −1 tells how many unstable poles the closed loop has.
- **M circles.** The locus where |G / (1 + G)| equals M, for each level in the list: a circle of centre −M²/(M² − 1) and radius |M/(M² − 1)|. The 0 dB level is the line Re = −½ and writes "0 dB". Each circle has its label in dB, when there is room. They hold for a unity negative feedback.
- **Zoom with the mouse.** Wheel, drag, Shift + drag, double click, two fingers; **+**, **−**, **0** from the keyboard.
- **Box.** Over the curve: the frequency, the real and imaginary parts, the magnitude in dB and the phase.

## How to read it

The Nyquist diagram tells whether the closed loop is stable by looking at the open loop L(jω): if the curve (with its mirror branch) does not encircle the point −1 in the wrong way, the closed loop is stable (with L stable: no turns around −1). The farther the curve stays from −1, the more robust the stability: the smallest distance from −1 is a single number that sums up the margins. Where the curve crosses the unit circle it gives the phase margin, where it crosses the negative real axis the gain margin. The M circles show the resonance peak of the closed loop: a curve that just touches the circle of level M has that peak.

## Examples

### 1. Stability of an open loop

```
[Transfer function: 10 / (s^3 + 3 s^2 + 2 s)] system ──▶ system [Frequency response (Bode)] response ──▶ data [Nyquist diagram]
```

### 2. With the M circles

Turn on **Closed-loop gain circles (M)** and write `-3 0 3 6` in **M circles (dB)**: only those four circles stay on the chart.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one point to the next (the box appears), **Enter** sends the point to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: system, frequency, real part, imaginary part; PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.66.0 or later".

## See also

- [Bode diagram](ctlc.bode) and [Nichols chart](ctlc.nichols)
- [Frequency response (Bode)](ctl.response)
- [Control charts](logicstudio-controlcharts)
