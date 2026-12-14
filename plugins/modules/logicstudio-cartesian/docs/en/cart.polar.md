# Polar chart

`cart.polar` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

**Values by direction**: each value is the distance from the centre, along an angle. It suits the **radiation patterns** of antennas, microphone arrays, loudspeakers and sonars (in dB), wind by direction, vibrations by the angle of a shaft. It can mark the **−3 dB width** of the main lobe and the highest **side lobe**.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 320 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They do not show in the window editor. |
| **Angles of the data in** (`angleUnit`) | Degrees, Radians | Degrees | The unit of the angles in the data (on the chart they are always degrees). |
| **Where 0° is** (`zero`) | From the data (else on the right), On the right (mathematics), At the top (antennas, compass) | From the data | **From the data**: if the data say so (as the pattern of an array does: at the top) it follows them, otherwise 0° is on the right. |
| **Angles grow** (`direction`) | From the data (else anticlockwise), Anticlockwise, Clockwise | From the data | As above: the data may say "clockwise"; otherwise anticlockwise. |
| **Angles shown** (`span`) | All round (360°), Front half (−90° to 90°) | All round | Front half: only −90° to 90° round the zero (the front of an antenna); the other points are not drawn. |
| **Distance from the centre** (`rScale`) | From the data (dB if the data are { angle, db }), Linear (the value), Decibels | From the data | **From the data**: dB if the data are `{ angle, db }`, otherwise linear. Linear: the distance is the value. Decibels: the values are dB and the centre is the minimum chosen below. |
| **The values are** (`dbFrom`) | Already in dB, Amplitudes (20 log₁₀), Powers (10 log₁₀) | Already in dB | If the scale is in dB: how to turn the values into dB. Active only with the Decibels or From the data scale. |
| **dB at the centre** (`floor`) | a number less than or equal to 0 | −40 | The dB value of the centre of the chart. Active only with the Decibels or From the data scale. |
| **Value at the centre (empty: 0)** (`rMin`) | number | empty | With the linear scale: the value of the centre. Active only with the Linear or From the data scale. |
| **Value at the edge (empty: the largest)** (`rMax`) | number | empty | The value of the outer circle (in dB: the maximum rounded up to 10 dB, when empty). |
| **The largest value becomes 0 dB (or 1)** (`normalize`) | yes/no | no | Divides each series by its maximum: 0 dB at the top (or 1 in linear). |
| **Filled** (`fill`) | yes/no | no | Fills, faint, the figure of each series. |
| **Points** (`markers`) | When there are few, Always, Never | When there are few | A dot on each value; "when there are few": up to 40 per series. |
| **Show the −3 dB width of the main lobe** (`beamwidth`) | yes/no | no | Two dashed rays and the number in degrees on the right (for the first series). |
| **Show the highest side lobe** (`sidelobe`) | yes/no | no | A dot on the highest side lobe, with its level against the main one and its angle (for the first series). |
| **Unit of the values** (`unit`) | text | empty | After the values in the box (in dB there is "dB"). |
| **Decimals** (`decimals`) | 0 to 10 | empty | Digits after the point in the box. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **series { angle, value } (all)** (`data`) | any | Replaces all the series: one series, a list (also `{ name, data }`) or an object name → series; a JSON text works too. |
| one port for each **series** (added inputs, up to 8) | any | A series; the port's name is the name in the legend. The empty text removes it. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click (within 16 pixels): `angle` (in degrees, between −180 and 180), `value` (the value as you sent it, not in dB) and `series`. |

## What to send to the chart

A series is a list of angles and values, in one of these shapes:

- `{ "angle": [...], "value": [...] }` (also `theta` and `r`, `angles` and `values`);
- `{ "angle": [...], "db": [...] }`: values already in dB; it also tells the chart to use dB;
- `[{ "angle": 0, "value": 1 }, …]`;
- `[[angle, value], …]`.

The data can also say **how they are drawn**, with `zero` (`"top"` or `"right"`) and `direction` (`"cw"` or `"ccw"`). With the properties **Where 0° is**, **Angles grow** and **Distance from the centre** on **From the data** (the default) the chart does what the data of the **first series** say: [Array pattern (beamforming)](sig.arrayPattern) of the package [Signals](logicstudio-signals) sends `{ angle, db, zero: "top", direction: "cw" }`, and the chart turns by itself into that of an antenna, in dB, with 0° at the top and the angles clockwise. If the data say nothing: 0° on the right, anticlockwise, linear scale. A value chosen in the Properties wins.

Which block goes to this chart:

| Block | Output |
|---|---|
| [Array pattern (beamforming)](sig.arrayPattern) (`logicstudio-signals`) | **pattern (for the Polar chart)** (`pattern`) |

## How it works

- **Angles.** They are brought between −180° and 180° (with 0° where you said); the points are joined in order of angle, and the figure closes by itself if the points go all round.
- **Distance.** In dB: from the value **dB at the centre** to the maximum rounded up to 10 dB (or **Value at the edge**); a −∞ value sits at the centre. In linear: from **Value at the centre** (0, or the minimum if it is negative) to **Value at the edge** (or the maximum, rounded).
- **−3 dB width.** Round the largest value of the first series: the width of the angle in which the value stays within 3 dB of the maximum (in linear: within 1/√2 of the maximum). Two dashed red rays mark it.
- **Side lobe.** The highest point outside the main lobe (which ends at the first minimum on each side) and lower than it, relative to the maximum: in dB the difference, in linear the ratio; with its angle. A lobe as high as the main one (a grating lobe) counts as main.
- **Box.** Near a point (within 16 pixels): the angle in degrees and the value (in dB, or with the unit).

## How to read it

The distance from the centre tells **how much** in that direction. An antenna pattern has a main lobe (where it points) and side lobes (leaks toward other directions): the narrower the main lobe, the more directive the antenna, and the lower the side lobes (in dB below the main one), the better the interference is avoided. For a wind or a vibration, a long figure tells where it comes from most.

## Examples

### 1. The pattern of an array of antennas

```
[Array pattern (beamforming)] pattern (for the Polar chart) ──▶ data [Polar chart]
```

With **Show the −3 dB width** and **Show the highest side lobe** on, the chart also writes the width of the beam and the level of the first side lobe.

### 2. Two patterns compared

Press **Add input** twice ("8 elements" and "16 elements"):

```
[Array pattern: 8 elements] pattern ──▶ 8 elements [Polar chart]
[Array pattern: 16 elements] pattern ──▶ 16 elements [Polar chart]
```

The marks and the width refer to the first.

## Accessibility and keyboard

**Tab** to reach it. The box and the picked point are used with the mouse. **Show as a table**: series, angle (in degrees or radians, as in the data) and value; PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## See also

- [Array pattern (beamforming)](sig.arrayPattern) of the package [Signals](logicstudio-signals)
- [Cartesian plane](cart.plane) and [Contour plot](cart.contour)
- [Cartesian charts](logicstudio-cartesian)
