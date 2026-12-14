# Grid z = f(x, y)

`fn.grid` · Functions · [Functions and derivatives](logicstudio-functions) · version 1

Computes a function of **two variables** `z = f(x, y)` on a grid of equally spaced points and sends the grid `{ x, y, z }`: ready for a 3D surface, for contour lines or for a colour map.

## Inputs

| Port | Type | Description |
|---|---|---|
| **f (function)** (`f`) | text | The function, as a text (for example `x*exp(-x^2 - y^2)`). When it is not linked the **Function** setting is used. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **grid { x, y, z }** (`grid`) | object | The grid: `x` are the x values of the nodes, `y` those of y, and `z[j][i]` the value of the function at `(x[i], y[j])`; `null` where the function has no finite value. Link it to [3D surface](p3d.surface), [Contour plot](cart.contour) or [Colour map](cart.colormap). |
| **Exception** (`error`) | object | The error of the block, with one of the messages of the **Errors** section. Hidden by default: show it with the eye in Properties. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Function (when f is not linked)** (`expr`) | a text (up to 2000 characters) | `x * exp(-x^2 - y^2)` | The function, when **f** is not linked. |
| **Variables** (`variables`) | two names separated by a comma or a space | `x, y` | The names of the two variables: the first is the x axis, the second the y axis. |
| **x from** (`xFrom`) | a number or an expression | `-2` | The first value of x. |
| **x to** (`xTo`) | a number or an expression | `2` | The last value of x (larger than **x from**). |
| **Nodes along x** (`nx`) | integer from 2 to 250 | 41 | How many values of x, ends included. |
| **y from** (`yFrom`) | a number or an expression | `-2` | The first value of y. |
| **y to** (`yTo`) | a number or an expression | `2` | The last value of y (larger than **y from**). |
| **Nodes along y** (`ny`) | integer from 2 to 250 | 41 | How many values of y, ends included. |

## How it works

The function comes from the **f** input or, when **f** is not linked, from the **Function** setting. If **f** is linked but nothing has arrived yet, the block waits. How to write a function is explained in the page [Functions and derivatives](logicstudio-functions), section «Expressions».

- The two variables are the ones of the **Variables** setting (`x` and `y` by default): any other name in the function is a parameter without a value and gives an error.
- The nodes are equally spaced: the x of node `i` (from 0 to n−1) is `from + (to − from) · i / (n − 1)`, so the first is exactly **from** and the last exactly **to**. The ends can be expressions like `pi/2`.
- Where the function has no finite value (`1/x` at 0, `sqrt(x)` below zero) the value is `null` and the block gives **no** error: the charts leave a hole.
- Each side has at most **250 nodes** (62500 in all): for a smooth surface 40-100 are enough.
- Values and nodes are rounded to 15 significant digits.
- If nothing is linked to **f**, the block runs **once when the schema starts** with the settings.

## Examples

### 1. A small grid

Function `x*y`, x and y from −2 to 2 with 3 nodes: the grid has x and y `[-2, 0, 2]` and z `[[4, 0, -4], [0, 0, 0], [-4, 0, 4]]` (the row is the y, the column the x).

### 2. Where the function does not exist

Function `1/x`, x from −1 to 1 with 3 nodes: every row of z is `[-1, null, 1]`.

### 3. A surface

```
[Grid z = f(x, y)] grid ──▶ data [3D surface]
```

With the default function, a peak and a pit: x and y from −2 to 2, 41 × 41 nodes. To see it as a colour map or with contour lines link the same grid to [Colour map](cart.colormap) or [Contour plot](cart.contour).

### 4. Finer with interpolation

```
[Grid z = f(x, y): 11 × 11 nodes] grid ──▶ grid [Interpolation on a grid (interp2)] grid (new) ──▶ data [3D surface]
```

## Errors

| Message | When |
|---|---|
| Espressione vuota ("Empty expression") | The function is empty. |
| Espressione non valida al carattere N: … ("Invalid expression at character N: …") | The function is badly written (see the page [Functions and derivatives](logicstudio-functions)). |
| Espressione troppo lunga (al massimo 2000 caratteri) ("Expression too long (at most 2000 characters)") | The function has more than 2000 characters. |
| f deve essere un'espressione di testo, come «x^2 + 1» ("f must be a text expression, like «x^2 + 1»") | Something that is neither a text nor a number arrives on **f**. |
| Parametro senza valore: … (dagli un valore con il blocco Funzione f(x); le variabili sono x, y) ("Parameter without a value: …") | The function contains a name that is not one of the two variables. |
| Variabili: servono due nomi, come «x, y» ("Variables: two names are needed, like «x, y»") | **Variables** does not have two names. |
| Variabili: i due nomi devono essere diversi ("Variables: the two names must be different") | The two names are the same. |
| Nome di variabile non valido: «…» ("Invalid variable name: «…»") | A name is not good (it must start with a letter or `_`). |
| «…» è una costante, non può essere la variabile ("«…» is a constant, it cannot be the variable") | A name is `pi` or `e`. |
| x da: serve un numero (o un'espressione come pi/2), non «…» ("x from: a number is needed (or an expression like pi/2), not «…»") | An end is not a number (for the others: «x a», «y da», «y a»). |
| x da: serve un numero ("x from: a number is needed") | An end is empty. |
| x: «a» deve essere più grande di «da» ("x: «to» must be larger than «from»") | **x to** is not larger than **x from** (for the y axis: «y: …»). |
| Nodi lungo x: da 2 a 250 ("Nodes along x: from 2 to 250") | **Nodes along x** is not an integer between 2 and 250 (for the y axis: «Nodi lungo y»). |

## See also

- [Vector field (u, v)](fn.field) for the arrows of a field of two variables
- [Table of values](fn.table) for a function of one variable
- [3D surface](p3d.surface), [Contour plot](cart.contour) and [Colour map](cart.colormap) to draw the grid
- [Interpolation on a grid (interp2)](num.interpolate2) for a finer grid
- [Functions and derivatives](logicstudio-functions), the syntax of expressions and all the blocks
- [How a block works](ide/blocks)
