# Absolute value (Math.abs)

`core.abs` · Math · [Core blocks](logicstudio-core) · version 1

Removes the sign from a number.

## Inputs

| Port | Type | Description |
|---|---|---|
| **value** (`value`) | number | The number to work on. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **result** (`result`) | number | The number without its sign. |
| **Exception** (`error`) | object | In practice this block never sends anything here. |

## How it works

At every value that arrives, the block converts it to a number, does the operation and sends the result on **result**.

The conversion follows the rules of the [Add (+)](core.add) block: `"2,5"` is 2.5; `true` is 1 and `false` is 0; an empty text and `null` are 0. A value that cannot be converted (`"ciao"`, an object) does **not** give an error: the result is `NaN` ("not a number").

- A positive number stays as it is: 3 → 3; −3 → 3.

## Examples

### 1. A distance without a sign

The difference between two heights, 120 − 150 = −30 → 30.

### 2. A comparison that ignores the sign

```
[Subtract (−)] result ──▶ value [Absolute value (Math.abs)] result ──▶ a [Compare (== != < >): a < b]
```

## Errors

This block has no errors of its own.

## See also

- [Negate (−x)](core.negate) to flip the sign
- [Subtract (−)](core.subtract)
- [Clamp](core.clamp) to keep a number between a minimum and a maximum
- [Math functions](core.math), the old single block (obsolete)
- [How a block works](ide/blocks)
