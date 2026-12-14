# Cartesian charts

`logicstudio-cartesian` · needs the engine (`logicstudio-engine`) and the [Standard UI components](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.65.0 or later

The **cartesian plane** for the windows (`.lsui`) of your projects: points (x, y) on one, two or four quadrants, with the origin 0 and a maximum for each axis. It suits paths, positions, curves, clouds of points, one measure against another. It is a **UI component**: it sits in a window, and a schema talks to it through its **object** (see [UI component](core.component)).

| Component | Type | What it is for |
|---|---|---|
| [Cartesian plane](cart.plane) | `cart.plane` | Points and lines on axes with 0 in the middle (or at the bottom left), locked or automatic scale, linear or logarithmic axes, zoom with the mouse, up to 8 streams each with its own style. |
| [Contour plot](cart.contour) | `cart.contour` | The lines of constant value of a grid, also as filled bands and with the values written. |
| [Colour map](cart.colormap) | `cart.colormap` | A colour for each cell of a grid, as cells or smooth. |
| [Vector field](cart.vector) | `cart.vector` | The arrows of a field (u, v), with a grid of colours under them. |
| [Field lines](cart.streamlines) | `cart.streamlines` | The lines that follow a field, from automatic points or points you choose. |
| [Polar chart](cart.polar) | `cart.polar` | Values by direction: antenna patterns in dB, −3 dB width and side lobe. |

The drawing is done by lilOS's chart library (lilOS 1.65.0 or later): it follows the light or dark theme and the viewer's language, and it works from the keyboard too. On an older lilOS the chart says "Needs lilOS 1.65.0 or later". The **logarithmic axes** (Cartesian plane 1.1.0) need lilOS 1.66.0: on an older lilOS the axes are drawn linear. The **field** charts and the **polar chart** (Cartesian charts 1.2.0) need lilOS 1.67.0 (SDK 0.51.0): on an older lilOS they say "Needs lilOS 1.67.0 or later".

Which block goes to which chart:

| Chart | Block | Output |
|---|---|---|
| Contour plot, Colour map | [Grid z = f(x, y)](fn.grid) (`logicstudio-functions`), [Scattered points to a grid](num.griddata) and [Interpolation on a grid](num.interpolate2) (`logicstudio-numeric`) | **grid** (`grid`) |
| Vector field, Field lines | [Vector field (u, v)](fn.field) (`logicstudio-functions`) | **field { x, y, u, v }** (`field`); the grid **strength \|F\|** (`magnitude`, hidden) for the colours under it |
| Polar chart | [Array pattern (beamforming)](sig.arrayPattern) (`logicstudio-signals`) | **pattern** (`pattern`) |

## How to install it

The package does **not** come with Logic Studio IDE: an administrator installs it from **AppStore → Kernel** ("Cartesian charts"). The AppStore also installs the engine and the Standard UI components with it. Then the Cartesian plane and the other charts are in the **Components** tab of the window editor, in the **Charts** group.

## How to use it

1. Open a window of the project in **Design**, choose **Cartesian plane** (or one of the other charts) in the **Components** tab and put it in a container (for example a [Column](ui.column)).
2. In **Properties** choose the quadrants, the scale (locked or automatic), the names and units of the axes.
3. Still in Properties, section **Ports**, press **Add input** once for each **stream** (a series of points): each stream is a port, with the name you give it. The ⚙ button beside the port opens the **settings of the stream**: points, line, colour. In the field charts and the polar chart the added port is a **series** (a grid, a field, a pattern), up to 8, with no settings of its own.
4. Section **Objects in the schemas** → **Create its object**, and link to each port the data to show.

In the window editor the chart shows **made-up data**, one stream per port, with the styles chosen (the field charts show a peak, a vortex, the pattern of an array of antennas); in **Preview**, in a **Test** and in the real window it starts empty and shows only what reaches it.

## See also

- [Charts](logicstudio-charts): lines, scatter, real time and the other charts
- [3D charts](logicstudio-plot3d): surface, bars, line and waterfall, to turn with the mouse
- [Standard UI components](logicstudio-ui)
