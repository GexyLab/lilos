# Scattered points to a grid (griddata)

`num.griddata` · Numerical analysis · [Numerical analysis](logicstudio-numeric) · version 1

From **scattered** measured points `(x, y, z)` (a map of temperatures taken in a few places, the heights of a survey) it makes a **regular grid** `{ x, y, z }`, ready for a surface or a colour map. It is MATLAB's `griddata`, with three methods: linear on the Delaunay triangles, nearest point, biharmonic spline (`v4`).

## Inputs

| Port | Type | Description |
|---|---|---|
| **x (or the points { x, y, z })** (`x`) | list | The list of the x. Or, **without** linking **y** and **z**, a list of points `[{ x, y, z }, …]` or `[[x, y, z], …]`. |
| **y** (`y`) | list | The list of the y. |
| **z** (`z`) | list | The list of the z values. |
| **x of the grid (empty: automatic)** (`xq`) | list | The x of the nodes of the grid: growing numbers. Hidden by default: show it with the eye in Properties. |
| **y of the grid (empty: automatic)** (`yq`) | list | The y of the nodes of the grid. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **grid { x, y, z }** (`grid`) | object | The grid: `z[j][i]` is the value at `(x[i], y[j])`, `null` where there is no value. Link it to [3D surface](p3d.surface), [Contour plot](cart.contour) or [Colour map](cart.colormap). |
| **triangles** (`triangles`) | number | How many Delaunay triangles make the net of the points. Hidden by default: show it with the eye in Properties. |
| **Exception** (`error`) | object | The error of the block, with one of the messages of the **Errors** section. Hidden by default: show it with the eye in Properties. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Method** (`method`) | Linear (Delaunay triangles) / Nearest point / Smooth (biharmonic spline, at most 500 points) | Linear (Delaunay triangles) | **Linear**: the points are joined into triangles (Delaunay) and inside each one the value lies on the plane through the three corners. **Nearest point**: the value of the nearest point. **Smooth**: a smooth surface that passes through all the points, good for a few points. |
| **Outside the points (the convex hull)** (`outside`) | Empty (as MATLAB) / The value of the nearest point | Empty (as MATLAB) | What to put in the nodes outside the **convex hull** of the points (the rubber band stretched round all of them): `null` or the value of the nearest point. |
| **Nodes along x (automatic grid)** (`nx`) | integer from 2 to 1000 | 50 | How many nodes in x when **x of the grid** is not linked. |
| **Nodes along y (automatic grid)** (`ny`) | integer from 2 to 1000 | 50 | How many nodes in y when **y of the grid** is not linked. |

## How it works

The block waits until all the linked inputs have a value and computes at every new value; it does not start by itself when the schema starts.

- Every point must have numeric x, y and z: if one has not, the block stops with an error that says which. The points with **the same (x, y)** are merged into one, with the **mean** of their z. At least **3 different points** are needed, at most **5000**.
- If **x of the grid** or **y of the grid** is not linked, the nodes are **evenly spaced** between the minimum and the maximum of the points (with the settings **Nodes along x** and **Nodes along y**): the four corners of the rectangle are usually outside the convex hull. When linked, the nodes are the ones given (from 1 to 1000 growing numbers).
- **Linear** and **Nearest point** give a value only in the nodes **inside the convex hull** of the points; outside it is `null` (or, with **Outside the points: the value of the nearest point**, the value of the nearest point). **Smooth** too gives a value only inside the hull: outside it is `null` or the value of the nearest point, as for the other two.
- **Smooth** passes through all the points and uses them all together: at most **500 points**, and with many points it is slow. With the linear and nearest methods the points can be 5000.
- The number of nodes (`x × y`) can be 250000 at most.
- The values come out rounded to 12 significant digits.

## Examples

### 1. Five points, a 3 × 3 grid

The points (0, 0, 0), (1, 0, 1), (0, 1, 1), (1, 1, 2) and (0.5, 0.5, 1), **Nodes along x** and **y** 3, method **Linear**:

```
[Constant · Variable (JSON): [0, 1, 0, 1, 0.5]] ──▶ x [Scattered points to a grid (griddata)]
[Constant · Variable (JSON): [0, 0, 1, 1, 0.5]] ──▶ y
[Constant · Variable (JSON): [0, 1, 1, 2, 1]]   ──▶ z
[Scattered points to a grid (griddata)] grid ──▶ data [3D surface]
```

The grid has x and y `[0, 0.5, 1]` and z `[[0, 0.5, 1], [0.5, 1, 1.5], [1, 1.5, 2]]` (the plane `z = x + y`); the **triangles** are 4.

### 2. Outside the points

The points (0, 0, 0), (2, 0, 2), (0, 2, 2), a 3 × 3 grid (a single triangle):

- with **Outside the points: Empty**: z is `[[0, 1, 2], [1, 2, null], [2, null, null]]`;
- with **The value of the nearest point**: `[[0, 1, 2], [1, 2, 2], [2, 2, 2]]`.

### 3. Points as a list of objects

Just link to **x** a list of points `[{ "x": 0, "y": 0, "z": 1 }, { "x": 1, "y": 0, "z": 2 }, …]`, without **y** and **z**.

### 4. A colour map

```
[Scattered points to a grid (griddata)] grid ──▶ data [Colour map]
```

The scattered measures become a colour map; with **Smooth** the passage from one colour to the next is smooth.

## Errors

| Message | When |
|---|---|
| Servono i punti: le liste x, y e z, oppure una lista di punti { x, y, z } su x ("The points are needed: the lists x, y and z, or a list of points { x, y, z } on x") | **x** is not a list. |
| Servono le liste x, y e z ("The lists x, y and z are needed") | **y** or **z** is not a list (and **x** is not a list of points). |
| Le liste x, y e z devono essere lunghe uguali (…, …, …) ("The lists x, y and z must have the same length (…, …, …)") | The three lists do not have the same number of items. |
| Troppi punti (al massimo 5000) ("Too many points (at most 5000)") | There are more than 5000 points. |
| Servono almeno 3 punti diversi ("At least 3 different points are needed") | After merging the equal points fewer than 3 are left. |
| I punti sono tutti su una linea: non fanno una superficie ("The points are all on a line: they do not make a surface") | The points are all aligned. |
| Il metodo biarmonico accetta al massimo 500 punti (ne sono arrivati …): usa il lineare ("The biharmonic method accepts at most 500 points (… arrived): use linear") | With **Smooth**, more than 500 points. |
| Il sistema non ha una sola soluzione (punti ripetuti?) ("The system does not have a single solution (repeated points?)") | With **Smooth**, the points do not allow the surface to be computed. |
| Nodi lungo x: da 2 a 1000 ("Nodes along x: from 2 to 1000") | **Nodes along x** (or **y**: «Nodi lungo y») is not an integer between 2 and 1000. |
| Il punto N non ha x, y e z numerici ("Point N has no numeric x, y and z") | Point N (counting from 1) has an x, a y or a z that is not a number. |
| xq: serve una lista di numeri (vuota: griglia automatica) ("xq: a list of numbers is needed (empty: automatic grid)") | Something that is not a list reached **x of the grid** (for **y of the grid**: «yq: …»). |
| Troppi valori di xq: al massimo 1000 ("Too many xq values: at most 1000") | The list **x of the grid** (for **y of the grid**: «yq») has more than 1000 values. |
| I valori di xq devono crescere, senza ripetizioni ("The xq values must grow, without repeats") | The nodes given are not in growing order (for **y of the grid**: «yq»). |
| xq, elemento N: serve un numero (o un'espressione come pi/2), non «…» ("xq, item N: a number is needed (or an expression like pi/2), not «…»") | A node given is not a number (for **y of the grid**: «yq, elemento N: …»). |
| Griglia troppo grande: … × … nodi, al massimo 250000 ("Grid too big: … × … nodes, at most 250000") | There are too many nodes. |

## See also

- [Interpolation on a grid (interp2)](num.interpolate2) for the values in between a grid
- [Interpolation](num.interpolate) for data in one variable
- [3D surface](p3d.surface), [Contour plot](cart.contour) and [Colour map](cart.colormap) to draw the grid
- [Numerical analysis](logicstudio-numeric), all the blocks of the package
- [How a block works](ide/blocks)
