# Cartesian charts

`logicstudio-cartesian` · needs the engine (`logicstudio-engine`) and the [Standard UI components](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.65.0 or later

The **cartesian plane** for the windows (`.lsui`) of your projects: points (x, y) on one, two or four quadrants, with the origin 0 and a maximum for each axis. It suits paths, positions, curves, clouds of points, one measure against another. It is a **UI component**: it sits in a window, and a schema talks to it through its **object** (see [UI component](core.component)).

| Component | Type | What it is for |
|---|---|---|
| [Cartesian plane](cart.plane) | `cart.plane` | Points and lines on axes with 0 in the middle (or at the bottom left), locked or automatic scale, linear or logarithmic axes, zoom with the mouse, up to 8 streams each with its own style. |

The drawing is done by lilOS's chart library (lilOS 1.65.0 or later): it follows the light or dark theme and the viewer's language, and it works from the keyboard too. On an older lilOS the chart says "Needs lilOS 1.65.0 or later". The **logarithmic axes** (Cartesian plane 1.1.0) need lilOS 1.66.0: on an older lilOS the axes are drawn linear.

## How to install it

The package does **not** come with Logic Studio IDE: an administrator installs it from **AppStore → Kernel** ("Cartesian charts"). The AppStore also installs the engine and the Standard UI components with it. Then the Cartesian plane is in the **Components** tab of the window editor, in the **Charts** group.

## How to use it

1. Open a window of the project in **Design**, choose **Cartesian plane** in the **Components** tab and put it in a container (for example a [Column](ui.column)).
2. In **Properties** choose the quadrants, the scale (locked or automatic), the names and units of the axes.
3. Still in Properties, section **Ports**, press **Add input** once for each **stream** (a series of points): each stream is a port, with the name you give it. The ⚙ button beside the port opens the **settings of the stream**: points, line, colour.
4. Section **Objects in the schemas** → **Create its object**, and link to each stream port the points to show.

In the window editor the chart shows **made-up data**, one stream per port, with the styles chosen; in **Preview**, in a **Test** and in the real window it starts empty and shows only what reaches it.

## See also

- [Charts](logicstudio-charts): lines, scatter, real time and the other charts
- [Standard UI components](logicstudio-ui)
