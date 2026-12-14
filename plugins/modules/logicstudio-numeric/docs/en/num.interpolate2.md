# Interpolation on a grid (interp2)

`num.interpolate2` · Numerical analysis · [Numerical analysis](logicstudio-numeric) · version 1

Takes a **grid** of `z` values given on a net of (x, y) points and gives the value **in between**: at a single point, at a list of points or on a new, finer grid. It is MATLAB's `interp2`, with three methods: bilinear, nearest node, bicubic spline.

## Inputs

| Port | Type | Description |
|---|---|---|
| **grid { x, y, z }** (`grid`) | any | The grid: an object `{ x, y, z }` with `z[j][i]` the value at `(x[i], y[j])`, like the one of [Grid z = f(x, y)](fn.grid) and of [Scattered points to a grid (griddata)](num.griddata). A bare matrix is fine too (the x are 1, 2, 3… and so are the y), or a JSON text. The x and y must grow (if they run backwards, the grid is turned round). |
| **x (number or list)** (`x`) | any | Where to compute along x: a number, an expression, a list of numbers or a text of numbers separated by spaces or semicolons. If it is not linked, the **x** setting is used. |
| **y (number or list)** (`y`) | any | The same for the y. If it is not linked, the **y** setting is used. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **grid (new)** (`grid`) | object | The new grid `{ x, y, z }`, when x or y is a list (or is empty, to refine). Link it to [3D surface](p3d.surface), [Contour plot](cart.contour) or [Colour map](cart.colormap). |
| **value at (x, y)** (`value`) | number | The value, when x and y are two numbers. |
| **Exception** (`error`) | object | The error of the block, with one of the messages of the **Errors** section. Hidden by default: show it with the eye in Properties. |

Only one of the two comes out: **value at (x, y)** with two numbers, **grid (new)** in all other cases.

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Method** (`method`) | Linear (bilinear) / Nearest node / Cubic (bicubic spline) | Linear (bilinear) | **Linear** looks at the 4 nodes around the point. **Nearest node** gives the value of the nearest node (halfway, the one with the larger x and y). **Cubic** runs a not-a-knot cubic spline along x and then along y: smoother, and it does not accept holes in the grid. |
| **x (when the input is not linked; empty: refine)** (`x`) | a text (number, expression or list) | empty | Where to compute along x when the **x** input is not linked. Empty: the x of the grid are used, refined. |
| **y (when the input is not linked; empty: refine)** (`y`) | a text | empty | The same for the y. |
| **Refine k times (without x and y)** (`refine`) | integer from 2 to 10 | 4 | How many points for each interval of the grid when x or y is empty: between two nodes k − 1 more values are put. |

## How it works

The block waits until all the linked inputs have a value; with nothing linked it computes once when the schema starts, with the settings.

- With x and y **empty** (the default) the grid is **refined**: a 3 × 3 grid with **Refine** 4 becomes 9 × 9, with the original nodes in their places. If only one of the two is empty, only that axis is refined.
- With a **number** for x and for y only the **value** comes out. With a list (or a number and a list) a **grid** comes out on the points asked for: `z[j][i]` is the value at `(x[i], y[j])`.
- A point **outside the grid** is not an error: the value is `null` (a hole, which the charts skip). Near a hole of the grid (a `null` or non-numeric value) the linear and nearest methods give `null` too.
- The **Cubic** method is exact for polynomials up to the third degree in x and in y (the paraboloid `x² + y²` comes back exact); along an axis with fewer than 3 nodes it uses a straight line. If the grid has a hole it is an error.
- The values come out rounded to 12 significant digits.
- Limits: the starting grid at most 1000 × 1000 nodes; the new one at most 1000 values per axis and 250000 nodes in all.

## Examples

### 1. A value in between

The grid `z = x² + y²` with x, y = 0, 1, 2 (`z` is `[[0,1,4],[1,2,5],[4,5,8]]`), at (0.5, 0.5):

```
[Grid z = f(x, y): x^2 + y^2, 0 → 2] grid ──▶ grid [Interpolation on a grid (interp2): x 0.5, y 0.5]
[Interpolation on a grid (interp2)] value at (x, y) ──▶ value [Print (console.log)]
```

**Linear** gives `1`, **Nearest node** `2`, **Cubic** `0.5` (the exact value of `0.5² + 0.5²`).

### 2. A finer grid

```
[Grid z = f(x, y)] grid ──▶ grid [Interpolation on a grid (interp2): Cubic, refine 4] grid (new) ──▶ data [3D surface]
```

With x and y empty the 3 × 3 grid becomes 9 × 9; the surface is much smoother than with the 9 nodes alone.

### 3. A row of values

**x** `0.5 1.5` and **y** `1` (as texts in the settings) on the grid of example 1: the grid `{ "x": [0.5, 1.5], "y": [1], "z": [[1.5, 3.5]] }` comes out.

## Errors

| Message | When |
|---|---|
| Serve una griglia sull'ingresso griglia ("A grid is needed on the grid input") | The **grid** input is not linked. |
| Serve una griglia { x, y, z } o una matrice ("A grid { x, y, z } or a matrix is needed") | The input is neither a grid nor a matrix. |
| Griglia troppo grande: al massimo 1000 × 1000 ("Grid too big: at most 1000 × 1000") | The starting grid has more than 1000 rows or columns. |
| La griglia non torna: … valori di x e … di y, ma z è … × … ("The grid does not match: … x and … y values, but z is … × …") | The lists x and y do not have the length of the columns and rows of `z`. |
| Le x e le y della griglia devono essere numeri ("The x and y of the grid must be numbers") | A value of x or y is not a number. |
| Le x della griglia devono crescere, senza ripetizioni ("The x of the grid must grow, without repeats") | The x (or, for the y, «Le y della griglia…») are not in order or not all different. |
| La griglia deve avere almeno 2 righe e 2 colonne ("The grid must have at least 2 rows and 2 columns") | With **Cubic**, the grid is too small. |
| La griglia ha dei buchi: il metodo cubico non li accetta (usa lineare o più vicino) ("The grid has holes: the cubic method does not accept them (use linear or nearest)") | With **Cubic**, a value of `z` is not a number. |
| Infittisci: da 2 a 10 ("Refine: from 2 to 10") | **Refine k times** is not an integer between 2 and 10. |
| x: serve un numero (o un'espressione come pi/2), non «…» ("x: a number is needed (or an expression like pi/2), not «…»") | A value of x is a text that is not a number (for a list: «x, elemento N: …»). The same for «y». |
| La lista delle x ha più di 10000 elementi ("The list of the x has more than 10000 items") | The list is too long. |
| Troppi valori di x: al massimo 1000 ("Too many x values: at most 1000") | The list has more than 1000 values (the same for y). |
| Griglia troppo grande: … × … nodi, al massimo 250000 ("Grid too big: … × … nodes, at most 250000") | The new grid has too many nodes. |

## See also

- [Scattered points to a grid (griddata)](num.griddata) to get the grid from measured points
- [Grid z = f(x, y)](fn.grid) for a grid from a formula
- [3D surface](p3d.surface), [Contour plot](cart.contour) and [Colour map](cart.colormap) to draw it
- [Interpolation](num.interpolate) for data in one variable
- [Numerical analysis](logicstudio-numeric), all the blocks of the package
- [How a block works](ide/blocks)
