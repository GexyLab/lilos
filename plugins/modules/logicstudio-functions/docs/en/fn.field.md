# Vector field (u, v)

`fn.field` · Functions · [Functions and derivatives](logicstudio-functions) · version 1

Computes a **vector field** in the plane, a vector `(u, v)` at every point of a grid: from its two components `u(x, y)` and `v(x, y)`, or as the **gradient** of a function `f(x, y)`. It sends the field `{ x, y, u, v }`, ready for arrows or field lines.

## Inputs

| Port | Type | Description |
|---|---|---|
| **u(x, y)** (`u`) | text | The first component, as a text. When it is not linked the **u(x, y)** setting is used. |
| **v(x, y)** (`v`) | text | The second component, as a text. When it is not linked the **v(x, y)** setting is used. |
| **f(x, y) (gradient)** (`f`) | text | The function whose gradient to take, in the **The gradient** mode. When it is not linked the **Function** setting is used. Hidden by default: show it with the eye in Properties. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **field { x, y, u, v }** (`field`) | object | The field: `x` and `y` are the values of the nodes and `u[j][i]`, `v[j][i]` the two components at `(x[i], y[j])` (`null` where there is no finite value). Link it to [Vector field](cart.vector) or [Field lines](cart.streamlines). |
| **strength \|F\| (grid)** (`magnitude`) | object | A grid `{ x, y, z }` with the length of the vector `√(u² + v²)` at every node (`null` where u or v is missing): to colour the background with a [Colour map](cart.colormap) or with [Contour plot](cart.contour). Hidden by default: show it with the eye in Properties. |
| **Exception** (`error`) | object | The error of the block, with one of the messages of the **Errors** section. Hidden by default: show it with the eye in Properties. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Field** (`mode`) | Its components u(x, y) and v(x, y) / The gradient of f(x, y) | Its components | Where the field comes from. |
| **u(x, y) (when u is not linked)** (`exprU`) | a text | `-y` | The first component. Shown only in the **components** mode. |
| **v(x, y) (when v is not linked)** (`exprV`) | a text | `x` | The second component. Shown only in the **components** mode. |
| **Function (when f is not linked)** (`expr`) | a text | `x * exp(-x^2 - y^2)` | The function whose gradient to take. Shown only in the **gradient** mode. |
| **Variables** (`variables`) | two names | `x, y` | The names of the two variables. |
| **x from**, **x to** (`xFrom`, `xTo`) | numbers or expressions | `-2`, `2` | The ends of x (**x to** larger than **x from**). |
| **Nodes along x** (`nx`) | integer from 2 to 250 | 21 | How many values of x. |
| **y from**, **y to** (`yFrom`, `yTo`) | numbers or expressions | `-2`, `2` | The ends of y. |
| **Nodes along y** (`ny`) | integer from 2 to 250 | 21 | How many values of y. |

## How it works

- In the **Its components** mode the field is `(u(x, y), v(x, y))`: by default `(−y, x)`, a rotation round the origin. If **u** or **v** is linked but nothing has arrived yet, the block waits.
- In the **The gradient** mode the field is `∇f = (∂f/∂x, ∂f/∂y)`: the partial derivatives are symbolic, and where the function cannot be differentiated in closed form central differences are used.
- The nodes are equally spaced between the ends, as in [Grid z = f(x, y)](fn.grid), but by default they are **21 × 21** (arrows too close together cannot be read); each side at most 250.
- Where a component has no finite value, it is `null`, without an error.
- Values and nodes are rounded to 15 significant digits.
- If nothing is linked to the inputs, the block runs **once when the schema starts** with the settings.

## Examples

### 1. A rotation

**u** = `y`, **v** = `-x`, x and y = −2, 0, 2 (3 nodes): `u` is `[[-2,-2,-2],[0,0,0],[2,2,2]]` and `v` is `[[2,0,-2],[2,0,-2],[2,0,-2]]`.

```
[Vector field (u, v)] field ──▶ data [Vector field]
```

### 2. The gradient of a paraboloid

**The gradient** mode, function `x^2 + y^2`, x and y from 0 to 2 with 3 nodes: `u` is `[[0,2,4],[0,2,4],[0,2,4]]` (that is `2x`) and `v` is `[[0,0,0],[2,2,2],[4,4,4]]` (that is `2y`). The arrows point outwards.

### 3. Field lines with a coloured background

```
[Vector field (u, v)] field ──▶ data [Field lines]
[Vector field (u, v)] strength |F| (grid) ──▶ grid or field [Field lines]
```

The strength reaches an added port **grid or field** of the chart and colours the background under the lines when **Colours of the grids under the lines** is on.

## Errors

| Message | When |
|---|---|
| Espressione vuota ("Empty expression") | A component (or the function) is empty. |
| Espressione non valida al carattere N: … ("Invalid expression at character N: …") | A function is badly written (see the page [Functions and derivatives](logicstudio-functions)). |
| f deve essere un'espressione di testo, come «x^2 + 1» ("f must be a text expression, like «x^2 + 1»") | Something that is neither a text nor a number arrives on an input. |
| Parametro senza valore: … (dagli un valore con il blocco Funzione f(x); le variabili sono x, y) ("Parameter without a value: …") | A function contains a name that is not one of the two variables. |
| Variabili: servono due nomi, come «x, y» / Variabili: i due nomi devono essere diversi ("Variables: two names are needed, like «x, y»" / "the two names must be different") | **Variables** is not good. |
| Nome di variabile non valido: «…» / «…» è una costante, non può essere la variabile ("Invalid variable name" / "is a constant, it cannot be the variable") | A name is not good (it must start with a letter or `_`; not `pi` or `e`). |
| x da: serve un numero (o un'espressione come pi/2), non «…» ("x from: a number is needed (or an expression like pi/2), not «…»") | An end is not a number (for the others: «x a», «y da», «y a»; empty: «x da: serve un numero»). |
| x: «a» deve essere più grande di «da» ("x: «to» must be larger than «from»") | **x to** is not larger than **x from** (for the y axis: «y: …»). |
| Nodi lungo x: da 2 a 250 ("Nodes along x: from 2 to 250") | **Nodes along x** is not an integer between 2 and 250 (for the y axis: «Nodi lungo y»). |

## See also

- [Grid z = f(x, y)](fn.grid) for a surface `z = f(x, y)`
- [Vector field](cart.vector) and [Field lines](cart.streamlines) to draw the field
- [Gradient ∇f](num.gradient) for the gradient at a single point
- [Functions and derivatives](logicstudio-functions), the syntax of expressions and all the blocks
- [How a block works](ide/blocks)
