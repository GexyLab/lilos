# Templates, cut, copy and paste

A **template** is a piece of work saved to be used again: a part of a schema, a whole schema, a window, a part of a window or a whole project. The **clipboard** moves blocks and components from one place to another, also between different projects.

## Cut, copy and paste

### In a schema

1. Select blocks and groups (selection rectangle, or **Shift+click**).
2. **Ctrl+C** copies, **Ctrl+X** cuts (copies and deletes). They are also in the right-click menu and in the **Home** tab → **Clipboard**.
3. **Ctrl+V** pastes where the pointer is (if it is on the sheet), otherwise in the centre of the view. With a right click on the sheet, **Paste here** pastes at that point.

What happens:

- the pasted blocks get **new names** (`add1` becomes the first free `add`) and stay **selected**, ready to be moved;
- they bring along the **links between them**; links to blocks that were not copied are lost, as with **Ctrl+D**;
- a selected **group** is copied with all its blocks;
- pasting **inside the frame of an open group**, the free blocks join the group;
- pasting twice at the same point, the new copy goes 30 pixels lower and to the right so it does not cover the first one;
- all in **one step**: **Ctrl+Z** undoes it.

### In a window

In **Design**, with a component selected:

- **Ctrl+C** copies the component with everything it contains; **Ctrl+X** cuts it;
- **Ctrl+V** pastes **into the selected container**, or **after the selected component**, or at the end of the window. In a **Free area** the copy goes where the original was, a little lower and to the right if the place is taken.

The component's **objects** in the schemas:

- with **Cut** they stay in the schemas: pasting the component **into the same window** gets back its name and its objects, links included;
- with **Copy** the copy gets a new name and has no objects, and a component pasted into another window has no objects: you add them from the schema (see [Components](ide/components)).

### Where the clipboard lives

The clipboard belongs to Logic Studio: it works **across all the open Logic Studio windows**, also with different projects. **Ctrl+V** only pastes what was copied in Logic Studio.

Every copy also goes to the **system clipboard**, as text (format `lilos-lsclip/1`, see [File formats](ide/formats)): you can paste it into a message or a file. The blocks' **passwords** (the encrypted settings, like the databases' ones) **never** go to the system clipboard; they stay only in the Logic Studio clipboard, so pasting in the same lilOS the block still has them.

## Saving a template

| What | Where |
|---|---|
| **Part of a schema**: the selected blocks and groups | Right click on the selection → **Save the selection as template…**, or **Home** → **Selection** → **Save as template** |
| Whole **schema** | Right click on the schema in the **Project** list → **Save as template…**, or **File** → **Templates** → **Save as template…** with the schema open |
| Whole **window** | Right click on the background of the window in Design → **Save the window as template…**, or as for the schema |
| **Part of a window**: a component with what it contains | Right click on the component → **Save as template…**, or the component's tab in the Ribbon |
| Whole **project** | **File** → **Templates** → **Save the project as template…** (or **Save as template…** with the Map open) |

The window that opens shows a **preview**, what is inside («Part of a schema · 3 blocks · 1 group · 2 links») and the warnings, then asks for:

- **Name** (required);
- **Description** (optional: it shows in the palette's tooltip and in **My templates**);
- **Category** (optional: it suggests the ones you already have). A category is a subfolder; in the palette it becomes a subcategory of **Templates**.

If the same category already has a template with the same name, Logic Studio asks whether to **replace** it.

### What does not go into a template

- The blocks' **passwords**: they are not saved. Where you use the template you write them again (the warning says how many blocks).
- **Links to blocks outside the selection**: they are lost, as with Ctrl+D.
- **UI component objects** in a part of a schema or in a schema: where the window or the component is not there, **Window** and **Component** must be chosen again in Properties.
- **Images** of the `risorse/` folder: the ones the components use go into the template (in a project, the whole folder), **up to 10 MB in all**; the ones beyond are left out and the warning lists them.
- In the template of a **project**, the app options (**Make app…**) are emptied; the **project type** stays (App with windows, Service, Command-line program), and **My templates** and **New project** show it beside the name. A template saved before the types existed is an App with windows.

## Using a template

| Template | How to use it |
|---|---|
| Part of a schema, Schema | From the **Blocks** palette, category **Templates**: drag it onto the sheet or click it (it goes to the centre of the view). Or **New schema** → **Start from**. |
| Part of a window, Window | From the **Components** palette, category **Templates**, in Design: drag it where it goes or click it (it goes into the selected container, after the selected component or at the end). Or **New window** → **Start from** (whole windows only). |
| Project | **New project** → in the list, below the types of project, **Project templates**. |

Every template can also be used from **My templates** → **Use**, with the right editor open.

When it places a template, Logic Studio fits it to the project and says so in a notification:

- **consoles** the project does not have: the blocks write to the **Main** one;
- **packages not installed**: their blocks stay, dashed, until you install them;
- **buttons** that open a window the project does not have: they do nothing (action **Nothing**);
- **images**: they go to `risorse/`; if an identical file is already there it is used, if a different file has the same name they get a new name. A schema opened on its own, outside a project, has no `risorse/`: the images are not copied;
- the components' **translated texts** are added to the project's ones.

The usual limits apply: if a schema would go over the maximum number of blocks, or a window over that of components, the template is not placed.

## My templates

**File** → **Templates** → **My templates** opens the window with all your templates:

- on the left the filters: **All**, every kind (Parts of schemas, Schemas, Windows, Parts of windows, Projects) and every category;
- in the middle the cards with the preview;
- on the right the chosen template: kind, packages it uses, date, file, description, and the commands **Use**, **Rename**, **Description…**, **Category…** and **Delete** (the file goes to the trash; also with **Del**);
- at the top **Import…** (adds a `.lstpl` file chosen in the home) and **Open the folder** (in the File Manager).

The same menu is on the right click of a card and of a template in the palette.

## Where the files are

Every template is a **`.lstpl`** file in `~/Logic Studio/Template/`; a category is a subfolder. They are copied, moved and shared like any other file: opening with a double click a `.lstpl` that is somewhere else, Logic Studio asks whether to **add** it to yours (it copies it into the templates folder). Templates are **yours**: other users do not see them until you give them the file.

## See also

- [Schemas](ide/schemas)
- [Groups](ide/groups)
- [Windows](ide/windows)
- [Projects](ide/projects)
- [File formats](ide/formats)
- [Keyboard shortcuts](ide/shortcuts)
