# Transfer function

`ctl.tf` · Automatic control · [Automatic control](logicstudio-control) · version 1

Defines a **linear system** from its numerator and denominator, like MATLAB's `tf`. They are written as expressions in `s` (`s^2 + 2*s + 5`) or as lists of coefficients. The system can be continuous (Ts = 0) or discrete (Ts > 0) and have a pure delay. It is the starting point of almost every project: its result goes to the connection, analysis and time-response blocks.

## Inputs

| Port | Type | Description |
|---|---|---|
| **send** (`send`) | pulse | A pulse makes the system be sent again. Hidden by default. |
| **numerator** (`num`) | any | The numerator in place of the one in the Properties: a text, a number or a list of coefficients. Hidden by default. |
| **denominator** (`den`) | any | The denominator in place of the one in the Properties. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system `{ kind: 'lti', num, den, Ts, delay }`. See [Automatic control](logicstudio-control). |
| **as text** (`text`) | text | The system written out, for example `30 / (s^3 + 6 s^2 + 11 s + 6)`. Hidden by default. |
| **Exception** (`error`) | object | Invalid numerator or denominator, zero denominator, invalid Ts or delay. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Numerator (in s, or coefficients)** (`num`) | text | 1 | The numerator: an expression (`s + 2`, `(s+1)*(s+3)`) or coefficients in descending powers (`1 2`, `1; 2`, `[1, 2]`). |
| **Denominator (in s, or coefficients)** (`den`) | text | s + 1 | The denominator, written the same way. |
| **Sampling time Ts (s, 0: continuous)** (`Ts`) | 0 or more | 0 | 0 for a continuous system; a value above 0 for a discrete system (the variable becomes `z`). |
| **Delay (s)** (`delay`) | 0 or more | 0 | A pure delay `e^(−sτ)`. |

## How it works

- The system is sent **once when the program starts** if none of the ports **send**, **numerator** and **denominator** is linked. With **send** linked, each pulse sends it again; a value on **numerator** or **denominator** sends it with that value.
- Expressions accept the decimal comma (`0,5*s + 1`) and `s (s+2)` is read as a **product**. `z` may be used in place of `s`. An expression that is not a polynomial (`1/s`, `sin(s)`) gives an error.
- A list of coefficients is written with spaces, with `;` or in square brackets: `1 3 2`, `1; 3; 2`, `[1, 3, 2]`. A comma between two digits is decimal: `1,5 2` is two numbers.
- The system is **normalised**: the denominator becomes monic (the first coefficient is 1) and leading zeros disappear.
- In a **discrete** system the delay becomes whole samples: `round(delay / Ts)` samples, written as `z^−n` in the denominator. A delay shorter than half a sample leaves no delay.

## A bit of theory

A linear time-invariant single-input single-output system is described by its **transfer function** `G(s) = Y(s)/U(s) = (bₘ sᵐ + … + b₀) / (sⁿ + aₙ₋₁ sⁿ⁻¹ + … + a₀)`, the ratio of the Laplace transforms of output and input with zero initial conditions. The roots of the denominator are the **poles**, those of the numerator the **zeros**. The system is **proper** if the numerator degree does not exceed the denominator's. In discrete time the variable is `z` (Z transform) and `Ts` is the sampling step. A pure delay is `e^(−sτ)`, which is not rational: the other blocks keep it exact where they can (frequency and time responses) or approximate it with Padé.

## Examples

### 1. A third-order plant

Numerator `30`, denominator `(s+1)*(s+2)*(s+3)`: the system is `30 / (s^3 + 6 s^2 + 11 s + 6)`, with `den = [1, 6, 11, 6]`.

```
[Transfer function] system ──▶ system [Feedback]
```

### 2. A discrete system

Numerator `0,5`, denominator `z - 0,9`, Ts `0,1`: the system is `0.5 / (z − 0.9)` with `Ts = 0.1`. With **Delay** 0.25 and denominator `z - 0,5` the system has 3 samples of delay: `1 / (z^4 − 0.5 z^3)`.

### 3. A pure delay

Numerator `1`, denominator `s + 1`, delay `0,5`: `1 / (s + 1) · e^(−0.5 s)`, with `delay = 0.5`.

## Errors

| Message | When |
|---|---|
| Il numeratore manca / Il denominatore manca ("The numerator / denominator is missing") | The value that arrived on the port is a text made only of spaces. |
| Il numeratore: «…» non è un numero ("… is not a number") | A list of coefficients has an element that is not a number. |
| Il numeratore: «…» non è un polinomio in s ("… is not a polynomial in s") | The expression contains more than sums, products, integer powers and numbers (for example `1/s`, `sin(s)`). For the denominator: "Il denominatore: …". |
| Il numeratore: Espressione non valida al carattere N: … ("Invalid expression at character N") | The expression has a typing error (for example a missing operator). Also for the denominator. |
| Il denominatore è zero ("The denominator is zero") | All the coefficients of the denominator are 0. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | A coefficient is not finite. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo ("The sampling time must be 0 (continuous) or positive") | **Ts** is negative. |
| Il ritardo deve essere positivo o zero ("The delay must be positive or zero") | **Delay** is negative. |

## See also

- [Zeros, poles and gain](ctl.zpk) and [State space](ctl.ss), the other ways to define a system
- [Series](ctl.series), [Parallel](ctl.parallel), [Feedback](ctl.feedback) to combine systems
- [Discretise (c2d)](ctl.c2d) to go from continuous to discrete
- [Frequency response (Bode)](ctl.response) and [Step response](ctl.step) to study it
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
