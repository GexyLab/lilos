# State space

`ctl.ss` · Automatic control · [Automatic control](logicstudio-control) · version 1

Defines a system from the four matrices **A, B, C, D**, like MATLAB's `ss`: `ẋ = A·x + B·u`, `y = C·x + D·u`. The system has **one input and one output**. Besides the equivalent transfer function the block keeps the matrices, which the [Initial condition response](ctl.initial) needs.

## Inputs

| Port | Type | Description |
|---|---|---|
| **send** (`send`) | pulse | A pulse makes the system be sent again. Hidden by default. |
| **A** (`A`) | matrix | The state matrix, square `n × n`. Hidden by default. |
| **B** (`B`) | matrix | A column of `n` values. Hidden by default. |
| **C** (`C`) | matrix | A row of `n` values. Hidden by default. |
| **D** (`D`) | matrix | A single value. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system `{ kind: 'lti', num, den, Ts, delay, ss }`: `ss` carries `{ A, B, C, D }`. |
| **as text** (`text`) | text | The transfer function written out. Hidden by default. |
| **Exception** (`error`) | object | Matrices of the wrong shape or with values that are not numbers. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **A (rows separated by ;)** (`A`) | text | 0 1; -2 -3 | The matrix A: rows separated by `;`, numbers separated by spaces, or JSON `[[0, 1], [-2, -3]]`. |
| **B (a column)** (`B`) | text | 0; 1 | The matrix B: a column (`0; 1`). A row of `n` values is accepted and read as a column. |
| **C (a row)** (`C`) | text | 1 0 | The matrix C: a row. |
| **D** (`D`) | text | 0 | A single value. Empty means 0. |
| **Sampling time Ts (s, 0: continuous)** (`Ts`) | 0 or more | 0 | 0 for a continuous system. With Ts above 0 the matrices are read as a **discrete** system `x[k+1] = A·x[k] + B·u[k]`. |

## How it works

- As in the other model blocks, the system is sent **once at start** if none of the ports is linked; then at each pulse or input value.
- The transfer function is computed with `G(s) = C·(sI − A)⁻¹·B + D` (Faddeev–LeVerrier method): the denominator is the characteristic polynomial of A.
- The matrices are kept in the `ss` field only **right out of this block**. [Series](ctl.series), [Parallel](ctl.parallel), [Feedback](ctl.feedback), [Delay](ctl.delay) and [Discretise](ctl.c2d) produce a system without `ss`: the [Initial condition response](ctl.initial) wants the system straight from here.
- Time simulations use this block's matrices as they are (their state basis).
- There is no delay: to have one, pass the system through the [Delay](ctl.delay) block.

## A bit of theory

State space describes the system with `n` internal variables, the **state** `x`. The matrices tell how the state evolves (`A`), how the input moves it (`B`), how it is observed (`C`) and how much of the input goes straight to the output (`D`). The **poles** are the eigenvalues of `A`. The same transfer function has infinitely many state-space realisations (just change basis): the form used here is the one you give. The advantage over the transfer function is that you can start from a **non-zero initial state**.

## Examples

### 1. A second-order system

`A = 0 1; -2 -3`, `B = 0; 1`, `C = 1 0`, `D = 0`: the transfer function is `1 / (s^2 + 3 s + 2)`, with poles −1 and −2.

```
[State space] system ──▶ system [Initial condition response]
```

### 2. With a direct feed-through

`A = -1`, `B = 1`, `C = 1`, `D = 0,5`: `(0.5 s + 1.5) / (s + 1)`.

### 3. A third-order system

`A = 0 1 0; 0 0 1; -6 -11 -6`, `B = 0; 0; 1`, `C = 30 0 0`, `D = 0`: it is `30 / (s^3 + 6 s^2 + 11 s + 6)`, the same as the [Transfer function](ctl.tf) one.

## Errors

| Message | When |
|---|---|
| A deve essere quadrata ("A must be square") | The rows of A do not all have as many values as there are rows. |
| B deve essere una colonna di N valori (un solo ingresso) ("B must be a column of N values (one input only)") | B does not have N rows of one value. |
| C deve essere una riga di N valori (una sola uscita) ("C must be a row of N values (one output only)") | C is not a row of N values. |
| D deve essere un solo valore ("D must be a single value") | D has more than one value. |
| A: «…» non è un numero ("… is not a number") | An element of a text is not a number (the same for B, C, D). |
| A: non è una matrice ("is not a matrix") | An invalid JSON text or a value that is not a matrix. |
| A: c'è un valore che non è un numero ("there is a value that is not a number") | A matrix given by a port has a non-numeric element. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo ("The sampling time must be 0 (continuous) or positive") | **Ts** is negative. |

## See also

- [Transfer function](ctl.tf) and [Zeros, poles and gain](ctl.zpk), the other ways to define a system
- [Initial condition response](ctl.initial), which uses the initial state
- [Poles and zeros](ctl.poles) for the eigenvalues of A
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
