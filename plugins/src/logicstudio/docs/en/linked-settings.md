# Linked settings

The **settings** of a block are written in the **Properties** and usually stay fixed: the **Speed (baud)** of a serial port, the **Field** of Get property, the **Delay** of setTimeout. With **Link** a setting becomes an **input** of the block, and its value can come from a link while the program runs: from a Select of the window, from a calculation, from a file.

## Linking a setting

1. Select the block.
2. In the **Properties**, press the **Link** button (the link icon) beside the setting.

A new input appears on the block, after the other inputs, under a dashed line. It has a **diamond** instead of a circle and the setting's name without the part in brackets: «Speed (baud)» becomes **Speed**. Link it like any other input.

The field in the Properties stays and can still be changed: it is the **value at the start**, the one the block uses until something arrives on the input.

To make it a fixed setting again press **Link** again, or **Unlink** beside the input in the table of ports. If the input has links, the IDE asks before removing them.

### Settings that already have an input

Some blocks already have an input that does what the setting does: for example **path** of [SerialPort (COM port)](logicstudio-hardware/hw.serial), which takes the place of **Port**. For these settings **Link** does not add a new input: it shows the one already there (if it was hidden) and, pressed again, hides it. A line under the setting says which input sets it. What that input does is on the block's page.

### Settings that cannot be linked

The **Link** button is off (its tooltip says why) for:

- **passwords** (they would leave their seal);
- **code** (an SQL query, a MongoDB filter…): the program would pick it from the data;
- the choice of the **console**;
- **Open at start**, **Connect at start** and the other settings read only when the block starts;
- the settings the block does not allow to link: its page says so.

The objects of components, Schema inputs and outputs, drawings and the other special blocks have no linkable settings.

## When a value arrives

| What arrives | What happens |
|---|---|
| A valid value | It becomes the block's setting. It is checked and converted as if it were written in the Properties: the text `"115200"` becomes the number 115200. |
| A value that is not right | The setting stays as it was. The message goes out on **Exception**, for example «Velocità (baud) non valido: 12 (da 50 a 4000000)». |
| `null` | The setting goes back to the value at the start. |

How the value is checked:

| Kind of setting | What is right |
|---|---|
| Number | A number or a text with a number, between the setting's minimum and maximum; whole when the setting goes in whole steps. |
| Yes/no | `true`/`false`, `1`/`0`, `"yes"`, `"sì"`/`"no"`, `"on"`/`"off"`. |
| Choice | The value of a choice (`rtscts`) or its label in any language (`Hardware (RTS/CTS)`). |
| JSON | Any value; a text that is JSON is read as JSON. |
| Text, colour, long text | A text (a number or an object become their text); at most 64 KB. |

The engine's messages are in Italian, like its other messages.

### The value counts from the next use

The block uses the new value **the next time it needs it**. For example, the speed of a serial port already open does not change until another pulse arrives on **open**, which closes the port and opens it again with the new speed. If a block uses the value at once, its page says so.

### «starts it» is off

A setting's input **does not start the block**: it only changes the setting. If you want the block to run again at each value (for example Get property, sending the last object again with the new field), turn **starts it** on for that input in the Properties. The **start value** works as for the other inputs. See [How a block works](ide/blocks).

### Until when

- The value that arrived stays while the program runs, also when its [group](ide/groups) starts again from **Run**.
- When the program stops, everything goes back to the Properties.
- The saved project never changes.

## Example: port and speed chosen in the window

```
[At start (main)]       pulse   ──▶ list  [SerialPort.list (serial ports)] paths ──▶ options [Select: portChoice]
[Select: portChoice]    value   ──▶ path
[Select: speedChoice]   value   ──▶ Speed  [SerialPort (COM port)]
[Button: Connect]       pressed ──▶ open
```

On SerialPort, **Link** beside **Port** shows the input **path**, and **Link** beside **Speed (baud)** adds the input **Speed**. The speed Select has the options `9600`, `57600`, `115200`. **Connect** opens the port with the chosen values; to change them later, choose again and press **Connect** again.

## See also

- [How a block works](ide/blocks)
- [Links and port types](ide/links)
- [Schemas](ide/schemas)
- [File formats](ide/formats)
