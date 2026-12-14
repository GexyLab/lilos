# PID controller

`ctl.pid` · Automatic control · [Automatic control](logicstudio-control) · version 1

Produces the transfer function of a **PID controller** (Proportional, Integral, Derivative), like MATLAB's `pid`: `C(s) = Kp + Ki/s + Kd·s / (Tf·s + 1)`. With **Ts** above 0 the controller is discretised with Tustin's method. Put the result in [Series](ctl.series) with the plant and close the loop with [Feedback](ctl.feedback).

## Inputs

| Port | Type | Description |
|---|---|---|
| **send** (`send`) | pulse | A pulse makes the controller be sent again. Hidden by default. |
| **Kp** (`Kp`) | number | The proportional gain in place of the one in the Properties. Hidden by default. |
| **Ki** (`Ki`) | number | The integral gain. Hidden by default. |
| **Kd** (`Kd`) | number | The derivative gain. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The controller as a system `{ kind: 'lti', num, den, Ts, delay }`. |
| **as text** (`text`) | text | The controller written out. Hidden by default. |
| **Exception** (`error`) | object | A gain is not a number; a discrete PID with an unfiltered derivative. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Proportional gain Kp** (`Kp`) | number | 1 | The proportional term. |
| **Integral gain Ki** (`Ki`) | number | 0 | The integral term. With 0 there is no integrator. |
| **Derivative gain Kd** (`Kd`) | number | 0 | The derivative term. With 0 there is no derivative. |
| **Derivative filter Tf (s, 0: none)** (`Tf`) | 0 or more | 0 | The time constant of the low-pass filter on the derivative. With 0 the derivative is pure (and the controller is not proper). |
| **Sampling time Ts (s, 0: continuous; else Tustin)** (`Ts`) | 0 or more | 0 | 0 for a continuous controller. Above 0: the continuous controller is discretised with Tustin. |

## How it works

- The controller is sent **once at start** if none of the ports **send**, **Kp**, **Ki**, **Kd** is linked; then at each pulse or input value.
- Terms with gain 0 do not appear: with `Kp = 2` and the rest at 0 the system is the constant `2`; with `Kp = 2`, `Ki = 1` it is `(2 s + 1) / s`.
- With **Kd** not 0 and **Tf** = 0 the derivative is pure and the system is not proper (the numerator has a higher degree than the denominator): fine in continuous time, but it cannot be simulated in time or discretised with ZOH.
- With **Ts** above 0, if the derivative is unfiltered, the error "Un PID discreto vuole il filtro della derivata (Tf > 0)" comes out.
- The **Tf** filter has no effect if **Kd** is 0.

## A bit of theory

The PID computes the control action from three terms on the error `e`: `u = Kp·e + Ki·∫e + Kd·de/dt`. The **proportional** term reacts to the error now, the **integral** accumulates the past error and brings the steady-state error to zero, the **derivative** anticipates the future error and damps oscillations, but amplifies noise: that is why a low-pass filter `1/(Tf·s + 1)` is added. In digital form the **bilinear transform** (Tustin) `s → (2/Ts)(z−1)/(z+1)` is used, which keeps the stability of the continuous controller.

## Examples

### 1. A PID with a filter

`Kp = 2`, `Ki = 1`, `Kd = 0,5`, `Tf = 0,1`: the controller is `(7 s^2 + 21 s + 10) / (s^2 + 10 s)`.

```
[PID controller] system ──▶ first [Series] system ──▶ system [Feedback]
[Transfer function: plant] system ──▶ second [Series]
```

### 2. The same, discrete

With `Ts = 0,01` the controller becomes `(6.7669 z^2 − 13.3329 z + 6.5669) / (z^2 − 1.9048 z + 0.9048)` (rounded coefficients).

### 3. A PI

`Kp = 2`, `Ki = 1`: `(2 s + 1) / s`.

## Errors

| Message | When |
|---|---|
| Kp non è un numero ("Kp is not a number") | The value that arrived on the Kp port is not a number. The same for Ki and Kd. |
| Un PID discreto vuole il filtro della derivata (Tf > 0) ("A discrete PID needs the derivative filter (Tf > 0)") | **Ts** is above 0, **Kd** is not 0 and **Tf** is 0. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo ("The sampling time must be 0 (continuous) or positive") | **Ts** is negative. |

## See also

- [Series](ctl.series) to put the controller in front of the plant
- [Feedback](ctl.feedback) to close the loop
- [Discretise (c2d)](ctl.c2d), for other discretisation methods
- [Step response](ctl.step) to see the controller's effect
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
